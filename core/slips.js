// Analisis salah hitung aritmatika dari pohon ekspresi (AST): hasil antara, bagian yang
// kelewat, dan "5(…)" yang kebaca ditambah. Semua angka diambil dari soalnya sendiri.
import { pretty } from "./trace.js";

const round = (x) => Number(x.toPrecision(10));
const APPLY = { "+": (a, b) => a + b, "-": (a, b) => a - b, "*": (a, b) => a * b, "/": (a, b) => a / b, "^": (a, b) => a ** b };
const COMMUTE = new Set(["+", "*"]);
const VERB = { "+": "ditambah", "-": "dikurangi", "*": "dikali", "/": "dibagi", "^": "dipangkatkan" };
const MAX_OPS = 12;

export function parse(expression) {
  const tokens = String(expression).match(/\d+(?:\.\d+)?|[()+\-*/^!√]/g) ?? [];
  let i = 0, id = 0;
  const bin = (op, l, r) => ({ op, l, r, id: id++ });
  const chain = (next, ops) => () => {
    let node = next();
    while (ops.includes(tokens[i])) node = bin(tokens[i++], node, next());
    return node;
  };
  const unary = () => {
    if (tokens[i] === "-") { i++; return { neg: unary() }; }
    if (tokens[i] === "√") { i++; return { root: unary() }; }
    let node;
    if (tokens[i] === "(") { i++; node = { ...sum(), paren: true }; i++; } else node = { n: Number(tokens[i++]) };
    while (tokens[i] === "!") { i++; node = { fact: node }; }
    if (tokens[i] === "^") { i++; node = bin("^", node, unary()); }
    return node;
  };
  const term = chain(unary, ["*", "/"]);
  const sum = chain(term, ["+", "-"]);
  const tree = sum();
  return i >= tokens.length ? tree : null;
}

export function valueOf(node) {
  if (node.n !== undefined) return node.n;
  if (node.neg) return -valueOf(node.neg);
  if (node.root) return Math.sqrt(valueOf(node.root));
  if (node.fact) { const v = valueOf(node.fact); let f = 1; for (let k = 2; k <= Math.min(v, 170); k++) f *= k; return f; }
  return APPLY[node.op](valueOf(node.l), valueOf(node.r));
}

export function render(node, root = true) {
  let out;
  if (node.n !== undefined) return String(node.n);
  if (node.neg) out = `-${render(node.neg, false)}`;
  else if (node.root) out = `√${render(node.root, false)}`;
  else if (node.fact) out = `${render(node.fact, false)}!`;
  else out = `${render(node.l, false)} ${pretty(node.op)} ${render(node.r, false)}`;
  return node.paren && !root ? `(${out})` : out;
}

const children = (node) => [node.neg, node.root, node.fact, node.l, node.r].filter(Boolean);
const countOps = (node) => (node.n !== undefined ? 0 : 1 + children(node).reduce((a, b) => a + countOps(b), 0));
const hasBinary = (node) => Boolean(node.op) || children(node).some(hasBinary);
const same = (a, b) => Number.isFinite(a) && Math.abs(round(a) - b) < 1e-9;

// Jalur dari akar ke operasi (bukan akar) yang nilainya sama dengan tebakan, urut pengerjaan.
function pathTo(node, x, trail = []) {
  for (const child of children(node)) {
    const found = pathTo(child, x, [...trail, { parent: node, child }]);
    if (found) return found;
  }
  return trail.length && node.n === undefined && same(valueOf(node), x) ? { node, trail } : null;
}

// "4 itu hasil antara 12 ÷ 3, belum ditambah 4".
export function intermediate(expression, x) {
  const tree = parse(expression);
  const found = tree && pathTo(tree, x);
  if (!found) return null;
  const rest = found.trail.reverse().map(({ parent, child }) => {
    if (!parent.op) return parent.root ? "diakarkan" : parent.fact ? "difaktorialkan" : "diberi tanda minus";
    const left = parent.l === child, other = render(left ? parent.r : parent.l, false);
    if (left || COMMUTE.has(parent.op)) return `${VERB[parent.op]} ${other}`;
    return `dipakai di ${other} ${pretty(parent.op)} (hasil ini)`;
  });
  return { from: render(found.node), rest };
}

// Semua versi pohon dengan maksimal dua operasi dilewati.
function variants(node) {
  if (node.n !== undefined) return [{ node, drops: [] }];
  if (!node.op) return [{ node, drops: [] }];
  const left = variants(node.l), right = variants(node.r), out = [];
  for (const a of left) for (const b of right) {
    if (a.drops.length + b.drops.length <= 2) out.push({ node: { ...node, l: a.node, r: b.node }, drops: [...a.drops, ...b.drops] });
  }
  const skip = (kept, other, fromLeft) => {
    for (const k of kept) {
      if (k.drops.length < 2) out.push({ node: k.node, drops: [...k.drops, { op: node.op, text: render(other, false), inParen: Boolean(node.paren), fromLeft }] });
    }
  };
  skip(left, node.r, false);
  if (COMMUTE.has(node.op)) skip(right, node.l, true);
  return out;
}

// Bagian mana yang kalau kelewat menghasilkan tebakan itu. Paling sedikit yang dilewati yang menang,
// dan bagian depan dianggap lebih jarang kelewat daripada bagian belakang.
export function skipped(expression, x) {
  const tree = parse(expression);
  if (!tree || countOps(tree) > MAX_OPS) return null;
  const score = (v) => v.drops.length * 10 + v.drops.filter((d) => d.fromLeft).length * 5;
  const best = variants(tree).filter((v) => v.drops.length && hasBinary(v.node) && same(valueOf(v.node), x)).sort((a, b) => score(a) - score(b))[0];
  if (!best) return null;
  const parts = best.drops.map((d) => `“${pretty(d.op)} ${d.text}”${d.inParen ? " di dalam kurung" : ""}`);
  return { why: `${parts.join(" dan ")} kelewat`, path: `${render(best.node)} = ${x}` };
}

// "5 (…)" tanpa tanda: artinya kali, sering kebaca tambah.
export function implicitAsSum(expression, raw, x) {
  const written = String(raw).replace(/\s+/g, "");
  const tree = parse(expression);
  if (!tree || !/[\d)]\(/.test(written)) return null;
  let hit = null;
  const swapped = (node) => {
    if (node.n !== undefined) return node;
    if (!node.op) return node;
    const l = swapped(node.l);
    const implicit = !hit && node.op === "*" && node.r.paren && l.n !== undefined && written.includes(`${l.n}(`);
    if (implicit) hit = l.n;
    return { ...node, op: implicit ? "+" : node.op, l, r: swapped(node.r) };
  };
  const other = swapped(tree);
  if (hit === null || !same(valueOf(other), x)) return null;
  return { why: `angka ${hit} yang nempel di depan kurung dibaca ditambah, padahal artinya dikali`, path: `${render(other)} = ${x}` };
}
