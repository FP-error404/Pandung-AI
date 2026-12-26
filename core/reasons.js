// Alasan di balik angka: kenapa nilai lain bisa muncul, cek balik, versi gampang, dan analogi.
// Semuanya dihitung ulang dari angka soal yang sedang dibahas.
import { pretty, doneWord, evalEquation } from "./trace.js";
import { implicitAsSum, skipped } from "./slips.js";

const round = (x) => Number(x.toPrecision(10));
const sum = (list) => round(list.reduce((a, b) => a + b, 0));
export const same = (value, asked) => {
  if (!Number.isFinite(value)) return false;
  const digits = String(asked).split(".")[1]?.length ?? 0;
  return Math.abs(value - asked) < 1e-9 || (digits > 0 && Math.abs(value - asked) <= 0.6 / 10 ** digits);
};

// ---- variasi salah hitung untuk aritmatika ----
const NORMAL = [["+", "-"], ["*", "/"], ["^"]];
const APPLY = { "+": (a, b) => a + b, "-": (a, b) => a - b, "*": (a, b) => a * b, "/": (a, b) => a / b, "^": (a, b) => a ** b };
function compute(tokens, { levels = NORMAL, fromRight = false, root = Math.sqrt } = {}) {
  let i = 0;
  const level = (k) => {
    if (k === levels.length) return unary();
    const first = level(k + 1);
    const rest = [];
    while (levels[k].includes(tokens[i])) rest.push([tokens[i++], level(k + 1)]);
    if (!fromRight || !rest.length) return rest.reduce((a, [op, b]) => APPLY[op](a, b), first);
    const values = [first, ...rest.map(([, b]) => b)];
    return rest.reduceRight((b, [op], j) => APPLY[op](values[j], b), values.at(-1));
  };
  const unary = () => {
    if (tokens[i] === "-") { i++; return -unary(); }
    if (tokens[i] === "√") { i++; return root(unary()); }
    const t = tokens[i++];
    let v = t === "(" ? level(0) : Number(t);
    if (t === "(") i++;
    while (tokens[i] === "!") { i++; let f = 1; for (let k = 2; k <= Math.min(v, 170); k++) f *= k; v = f; }
    return v;
  };
  const value = level(0);
  return i >= tokens.length && Number.isFinite(value) ? round(value) : NaN;
}

function arithmeticSlips(c) {
  const tokens = c.expression.match(/\d+(?:\.\d+)?|[()+\-*/^!√]/g) ?? [];
  const flat = tokens.filter((t) => t !== "(" && t !== ")");
  const straight = [["+", "-", "*", "/", "^"]];
  const list = [];
  const add = (value, why, path) => list.push([value, why, path]);
  const percents = c.meta.percents;
  if (percents.length) {
    add(compute(c.expression.replace(/\/100\)/g, ")").match(/\d+(?:\.\d+)?|[()+\-*/^!√]/g)), "persennya lupa dibagi 100");
  }
  if (tokens.includes("(")) add(compute(flat), "kurungnya diabaikan", pretty(flat.join(" ")));
  add(compute(tokens, { levels: straight }), "dihitung lurus dari kiri tanpa lihat urutan operasi");
  add(compute(tokens, { levels: [["*", "/"], ["+", "-"], ["^"]] }), "tambah/kurang didahulukan sebelum kali/bagi");
  if (tokens.includes("(")) add(compute(flat, { levels: straight }), "kurung dan urutan operasinya diabaikan");
  add(compute(tokens, { fromRight: true }), "operasi yang setingkat dikerjakan dari kanan");
  if (tokens.includes("^")) add(compute(tokens.map((t) => (t === "^" ? "*" : t))), "pangkat dibaca sebagai perkalian");
  if (tokens.includes("√")) {
    add(compute(tokens, { root: (x) => x / 2 }), "akar dianggap sama dengan dibagi 2");
    add(compute(tokens, { root: (x) => x }), "tanda akarnya kelewat");
  }
  const swap = { "+": "-", "-": "+", "*": "/", "/": "*" };
  tokens.forEach((t, i) => {
    if (!swap[t]) return;
    const changed = tokens.map((u, j) => (j === i ? swap[t] : u));
    add(compute(changed), `tanda ${pretty(t)} kebaca jadi ${pretty(swap[t])}`, pretty(changed.join(" ")).replace(/\( /g, "(").replace(/ \)/g, ")"));
  });
  if (tokens.length > 4 && swap[tokens.at(-2)]) add(compute(tokens.slice(0, -2)), `bagian terakhir (${pretty(tokens.slice(-2).join(" "))}) kelewat`);
  return list;
}

function equationSlips(c) {
  const { v } = c.meta;
  const m = c.expression.replace(/\s+/g, "").match(new RegExp(`^(\\d+(?:\\.\\d+)?)?${v}(?:([+-])(\\d+(?:\\.\\d+)?))?=(-?\\d+(?:\\.\\d+)?)$`));
  if (!m) return [];
  const a = Number(m[1] ?? 1), b = m[2] ? Number(`${m[2]}${m[3]}`) : 0, r = Number(m[4]);
  return [
    [round((r + b) / a), `tanda ${Math.abs(b)} kebalik waktu dipindah`],
    [round(r / a), `angka ${Math.abs(b)} lupa dipindahkan`],
    [round(r - b), `lupa dibagi ${a} di langkah terakhir`],
    [round((r - b) * a), `harusnya dibagi ${a}, malah dikali`],
    [round(r / a - b), `dibagi ${a} dulu tapi ${Math.abs(b)}-nya tidak ikut dibagi`]
  ];
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
function numberSlips(c, x) {
  const { type, list } = c.meta;
  if (type === "faktor" || !Number.isInteger(x) || x <= 0) return null;
  const g = list.reduce(gcd), l = list.reduce((a, b) => (a / gcd(a, b)) * b);
  const not = list.filter((n) => (type === "kpk" ? x % n : n % x));
  if (type === "kpk") {
    if (x === g) return `${x} itu FPB-nya (faktor bersama), bukan KPK.`;
    if (!not.length) return `${x} memang kelipatan ${list.join(" dan ")} juga, tapi bukan yang paling kecil.`;
    if (x === sum(list)) return `${x} itu cuma ${list.join(" + ")}; KPK tidak dicari dengan menjumlahkan.`;
    return `${x} tidak habis dibagi ${not.join(" dan ")}, jadi bukan kelipatan bersama.`;
  }
  if (x === l) return `${x} itu KPK-nya (kelipatan bersama), bukan FPB.`;
  if (!not.length) return `${x} memang bisa membagi ${list.join(" dan ")}, tapi bukan yang paling besar.`;
  return `${not.join(" dan ")} tidak habis dibagi ${x}, jadi bukan faktor bersama.`;
}

function statSlips(c) {
  const { type, list, sorted } = c.meta, n = list.length, total = sum(list);
  const mean = round(total / n), median = round((sorted[(n - 1) >> 1] + sorted[n >> 1]) / 2);
  if (type === "mean") return [[total, "itu baru jumlah semua data, belum dibagi banyaknya"], [n, "itu banyaknya data"], [median, "itu median (nilai tengah), bukan rata-rata"], [round(total / (n - 1)), `dibagi ${n - 1}, padahal datanya ada ${n}`], [round(total / (n + 1)), `dibagi ${n + 1}, padahal datanya ada ${n}`]];
  if (type === "median") return [[round((list[(n - 1) >> 1] + list[n >> 1]) / 2), "datanya belum diurutkan dulu"], [mean, "itu rata-rata, bukan median"]];
  if (type === "modus") return [[mean, "itu rata-rata, bukan modus"], [median, "itu median, bukan modus"]];
  return [[type === "min" ? sorted.at(-1) : sorted[0], `itu yang paling ${type === "min" ? "besar" : "kecil"}`], [mean, "itu rata-ratanya"]];
}

function geometrySlips(c) {
  const { what, shape, dims } = c.meta, [a, b, t] = dims, pi = Math.PI;
  if (shape === "persegi panjang") return what === "luas" ? [[2 * (a + b), "itu kelilingnya, bukan luas"], [a + b, "panjang dan lebar dijumlah, padahal harusnya dikali"]] : [[a * b, "itu luasnya, bukan keliling"], [a + b, "itu baru setengah keliling, belum dikali 2"]];
  if (shape === "persegi") return what === "luas" ? [[4 * a, "itu kelilingnya, bukan luas"], [2 * a, "sisinya dikali 2, padahal harusnya sisi × sisi"]] : [[a * a, "itu luasnya, bukan keliling"], [2 * a, "baru dua sisi, persegi punya empat"]];
  if (shape === "segitiga") return what === "luas" ? [[a * b, "lupa dikali ½"], [(a + b) / 2, "alas dan tingginya dijumlah, bukan dikali"]] : [];
  if (shape === "lingkaran") return what === "luas" ? [[2 * pi * a, "itu kelilingnya, bukan luas"], [a * a, "lupa dikali π"], [pi * (2 * a) ** 2, "diameter dipakai sebagai jari-jari"]] : [[pi * a * a, "itu luasnya, bukan keliling"], [pi * a, "lupa dikali 2"], [2 * a, "lupa dikali π"]];
  if (shape === "kubus") return [[6 * a * a, "itu luas permukaan, bukan volume"], [a * a, "itu baru luas satu sisi"], [3 * a, "sisinya cuma dikali 3"]];
  if (shape === "balok") return [[a * b, "itu baru luas alas, belum dikali tinggi"], [a + b + t, "ketiganya dijumlah, bukan dikali"]];
  return [[pi * a * a, "itu baru luas alas, belum dikali tinggi"], [a * a * b, "lupa dikali π"]];
}

function storySlips(c) {
  const m = c.meta, r = c.result;
  if (m.type === "konversi") return [[m.n / m.factor, "arah konversinya kebalik (dibagi dan dikali tertukar)"], [r * 10, "kebanyakan satu nol"], [r / 10, "kurang satu nol"]];
  if (m.type === "diskon") return [[m.price * m.pct / 100, "itu potongannya, bukan yang harus dibayar"], [m.price + m.price * m.pct / 100, "diskon malah ditambahkan, harusnya dikurangi"], [m.price - m.pct, "persennya dikurangi langsung seperti rupiah"], [m.price, "itu harga sebelum diskon"]];
  if (m.type === "untung") return [[m.sell, "itu harga jualnya, bukan selisih"], [m.buy, "itu modalnya"], [m.sell + m.buy, "harga jual dan modal dijumlah, padahal dikurangi"]];
  if (m.type === "gerak") return m.ask === "jarak" ? [[m.v / m.t, "harusnya dikali waktu, malah dibagi"], [m.v + m.t, "dijumlah, padahal dikali"]] : m.ask === "kecepatan" ? [[m.d * m.t, "harusnya dibagi waktu, malah dikali"], [m.t / m.d, "pembagiannya kebalik"]] : [[m.d * m.v, "harusnya dibagi, malah dikali"], [m.v / m.d, "pembagiannya kebalik"]];
  if (m.type === "bagirata") return [[m.total * m.people, "harusnya dibagi, malah dikali"], [m.total - m.people, "dikurangi, padahal dibagi rata"]];
  if (m.type === "satuan") return [[m.total / m.a, `itu baru nilai 1 ${m.item}, belum dikali ${m.b}`], [m.total, `itu untuk ${m.a} ${m.item}, bukan ${m.b}`], [m.total * m.b, `lupa dibagi ${m.a} dulu`], [m.total + (m.b - m.a), "selisih jumlah barangnya malah ditambahkan ke harga"]];
  const last = m.list.at(-1);
  return [[last, "itu suku terakhir yang sudah ada di soal"], [m.step, `itu ${m.kind === "beda" ? "bedanya" : "rasionya"}, bukan suku berikutnya`], [m.kind === "beda" ? last + 2 * m.step : last * m.step * m.step, "loncat dua suku"]];
}

// Dari mana angka itu bisa muncul. kind: correct | intermediate | theory | slip | implicit | given | skipped | none.
export function diagnose(c, x) {
  if (same(c.result, x)) return { kind: "correct", text: `${x} itu memang hasil yang benar.` };
  const type = c.meta?.type;
  const bisa = (kind, why, path) => ({ kind, why, path, text: `${x} itu bisa nongol kalau ${why}, jadi keliru.` });
  const at = c.orderedSteps.slice(0, -1).findIndex((s) => s.op && s.ruleApplied !== "faktorisasi_prima" && s.value !== null && same(s.value, x));
  if (at >= 0) {
    const step = c.orderedSteps[at];
    return { kind: "intermediate", step, next: c.orderedSteps[at + 1], why: `berhenti di hasil antara (${step.description})`,
      text: `${x} memang muncul, tapi baru hasil di tengah jalan (${step.description}), belum hasil akhirnya.` };
  }
  if (type === "kpk" || type === "fpb") {
    const note = numberSlips(c, x);
    if (note) return { kind: "theory", why: note.replace(/\.$/, ""), text: note };
  }
  const slips = type === "aritmatika" ? arithmeticSlips(c) : type === "aljabar" ? equationSlips(c)
    : ["mean", "median", "modus", "min", "max"].includes(type) ? statSlips(c)
    : type === "geometri" ? geometrySlips(c) : ["konversi", "diskon", "untung", "gerak", "bagirata", "satuan", "deret"].includes(type) ? storySlips(c) : [];
  const given = (c.rawExpression.replace(/(\d)\.(?=\d{3}\b)/g, "$1").match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  const slip = slips.find(([value]) => same(value, x));
  if (slip) return bisa("slip", slip[1], slip[2] && `${slip[2]} = ${x}`);
  const implicit = type === "aritmatika" && implicitAsSum(c.expression, c.rawExpression, x);
  if (implicit) return bisa("implicit", implicit.why, implicit.path);
  if (given.includes(x)) return { kind: "given", why: "angka dari soal dikira hasil akhir", text: `${x} itu angka yang ada di soalnya, bukan hasil hitungannya.` };
  const skip = type === "aritmatika" && skipped(c.expression, x);
  if (skip) return bisa("skipped", skip.why, skip.path);
  return { kind: "none", text: `${x} tidak muncul di langkah mana pun kalau dihitung dengan benar.` };
}

// Satu kalimat jujur tentang angka yang ditanyakan pengguna.
export const explainValue = (c, x) => diagnose(c, x).text;

// Cek balik: dibuktikan dari arah sebaliknya. null kalau tidak ada cara ringkas.
export function verify(c) {
  const m = c.meta, r = c.result;
  if (m?.type === "aritmatika") {
    const one = c.expression.match(/^\s*(\d+(?:\.\d+)?)\s*([+\-*/])\s*(\d+(?:\.\d+)?)\s*$/);
    if (!one || (one[2] === "*" && !Number(one[3]))) return null;
    const [, a, op, b] = one, back = { "+": "-", "-": "+", "*": "÷", "/": "×" }[op];
    return `${r} ${back} ${b} = ${a}`;
  }
  if (m?.type === "aljabar") {
    const [left, right] = evalEquation(m, r);
    const shown = c.expression.replace(/\s*=\s*/, " = ").replace(new RegExp(`(\\d|\\))\\s*${m.v}`, "g"), `$1×${m.v}`).replaceAll(m.v, r < 0 ? `(${r})` : String(r));
    return left === right ? `masukkan ${m.v} = ${r} ke soalnya: ${pretty(shown)}, kedua ruasnya sama-sama ${left}` : null;
  }
  if (m?.type === "kpk") return `${m.list.map((n) => `${r} ÷ ${n} = ${r / n}`).join(" dan ")}, semuanya habis`;
  if (m?.type === "fpb") return `${m.list.map((n) => `${n} ÷ ${r} = ${n / r}`).join(" dan ")}, semuanya habis`;
  if (m?.type === "mean") return `${r} × ${m.list.length} = ${round(r * m.list.length)}, cocok dengan total datanya (${sum(m.list)})`;
  if (m?.type === "konversi") return `${r} ${m.to} dibalik ke ${m.from} jadi ${round(r / m.factor)} ${m.from}`;
  if (m?.type === "diskon") return `potongan ${round(m.price - r)} + bayar ${r} = harga awal ${m.price}`;
  if (m?.type === "satuan") return `${r} ÷ ${m.b} = ${round(r / m.b)}, sama dengan ${m.total} ÷ ${m.a}`;
  if (m?.type === "bagirata") return `${r} × ${m.people} = ${round(r * m.people)}`;
  return null;
}

// Versi satu-dua kalimat tanpa istilah.
export function simple(c) {
  const m = c.meta, r = c.formattedResult;
  if (m?.type === "aritmatika" && c.orderedSteps.every((s) => s.op)) {
    const parts = m.detail.map((d) => {
      const s = d.text.split(" ");
      const op = { "+": "tambah", "-": "kurang", "*": "kali", "/": "bagi", "^": "pangkat" }[s[1]];
      return op ? `${s[0]} ${doneWord(op)} ${s[2]} dapat ${d.value}` : `${pretty(d.text)} dapat ${d.value}`;
    });
    return `${parts.join(", terus ")}. Sudah, jadinya ${r}.`;
  }
  if (m?.type === "aljabar") return `cari nilai ${m.v} yang bikin kiri dan kanan sama. ${c.orderedSteps.map((s) => s.description).join(". ")}.`;
  if (m?.type === "faktor") return `${m.list[0]} dipecah jadi perkalian bilangan prima: ${r}.`;
  if (m?.type === "geometri") return `tinggal pakai rumusnya, ${m.formula} = ${r}.`;
  if (m?.type === "konversi") return `${c.orderedSteps[0].description}, jadi ${m.n} ${m.from} sama dengan ${r}.`;
  if (m?.type === "untung") return `modal ${m.buy}, dijual ${m.sell}, selisihnya ${Math.abs(round(m.sell - m.buy))}. Jadi ${r}.`;
  if (m?.type === "gerak") return m.ask === "jarak" ? `tiap jam dapat ${m.v} km, jalan ${m.t} jam, jadi ${r}.` : m.ask === "kecepatan" ? `${m.d} km ditempuh ${m.t} jam, jadi tiap jamnya ${r}.` : `jaraknya ${m.d} km, tiap jam dapat ${m.v} km, jadi butuh ${r}.`;
  if (m?.type === "bagirata") return `${m.total} dibagi ke ${m.people} ${m.who}, masing-masing dapat ${round(c.result)}.`;
  if (m?.type === "deret") return `angkanya ${m.kind === "beda" ? `selalu ditambah ${m.step}` : `selalu dikali ${m.step}`}, jadi setelah ${m.list.at(-1)} datang ${r}.`;
  if (m?.type === "kpk") return `KPK itu angka terkecil yang bisa dibagi habis oleh ${m.list.join(" dan ")}. Jawabannya ${r}.`;
  if (m?.type === "fpb") return `FPB itu angka terbesar yang bisa membagi habis ${m.list.join(" dan ")}. Jawabannya ${r}.`;
  if (m?.type === "mean") return `Semua angkanya dikumpulkan jadi ${sum(m.list)}, lalu dibagi rata ke ${m.list.length}. Tiap bagian ${r}.`;
  if (m?.type === "median") return `Urutkan dari kecil ke besar, lalu ambil yang di tengah: ${r}.`;
  if (m?.type === "modus") return `Cari yang paling sering nongol: ${r}.`;
  if (m?.type === "min" || m?.type === "max") return `Cari yang paling ${m.type === "min" ? "kecil" : "besar"}: ${r}.`;
  if (m?.type === "diskon") return `Harga awal ${m.price}, dipotong ${m.pct}%, jadi tinggal bayar ${r}.`;
  if (m?.type === "satuan") return `Cari harga satuannya dulu (${round(m.total / m.a)}), baru dikali ${m.b}. Jadi ${r}.`;
  return `${c.orderedSteps.at(-1).description}.`;
}

// Perumpamaan benda sehari-hari; hanya dipakai kalau angkanya masuk akal dibayangkan.
export function analogy(c) {
  const m = c.meta, r = c.result, whole = (...n) => n.every((x) => Number.isInteger(x) && x >= 0 && x <= 1e6);
  if (m?.type === "aritmatika") {
    const lines = [];
    for (const d of m.detail) {
      const s = d.text.split(" "), a = Number(s[0]), b = Number(s[2]);
      const percent = s[1] === "/" && b === 100 && m.percents.includes(a);
      if (percent) { lines.push(`${a}% itu ibarat ambil ${a} dari tiap 100`); continue; }
      if (s[1] === "^" && whole(a, b) && b >= 2 && b <= 6) { lines.push(`${a} pangkat ${b} itu ${a} dikali dirinya sendiri (${Array(b).fill(a).join(" × ")}) jadi ${d.value}`); continue; }
      if (d.op === "√") { lines.push(`persegi yang luasnya ${d.text.slice(1)}, panjang sisinya ${d.value}`); continue; }
      if (d.op === "!") { const k = Number(d.text.slice(0, -1)); lines.push(k >= 2 && k <= 8 ? `${k}! itu ${Array.from({ length: k }, (_, i) => k - i).join(" × ")} = ${d.value}, alias banyaknya cara menata ${k} buku` : `${d.text} = ${d.value}`); continue; }
      if (s[1] === "*" && !Number.isInteger(a) && whole(b)) { lines.push(`ambil ${a} bagian dari ${b}, dapat ${d.value}`); continue; }
      if (!whole(a, b, d.value)) return null;
      const line = { "+": `punya ${a} kelereng, dikasih ${b} lagi, jadi ${d.value}`, "-": `punya ${a} kelereng, diambil ${b}, sisa ${d.value}`, "*": `ada ${a} kantong isi ${b} kelereng, totalnya ${d.value}`, "/": `${a} kelereng dibagi rata ke ${b} orang, tiap orang ${d.value}` }[s[1]];
      if (!line) return null;
      lines.push(line);
    }
    return `Bayangkan pakai kelereng: ${lines.join("; lalu ")}.`;
  }
  if (m?.type === "aljabar") {
    const form = c.expression.replace(/\s+/g, "").match(new RegExp(`^(\\d+)?${m.v}(?:\\+(\\d+))?=(\\d+)$`));
    const a = Number(form?.[1] ?? 1), b = Number(form?.[2] ?? 0);
    if (form && whole(r)) return `Bayangkan ${a} kotak yang isinya sama${b ? `, ditambah ${b} kelereng di luar` : ""}, totalnya ${form[3]}. ${b ? `Singkirkan yang ${b}, ` : ""}sisanya dibagi rata ke ${a} kotak, tiap kotak isinya ${r}.`;
    return `Ibaratkan timbangan: kiri dan kanan "${c.expression}" harus selalu seimbang, jadi apa pun yang dilakukan di kiri dilakukan juga di kanan. ${c.orderedSteps.map((s) => s.description).join(". ")}.`;
  }
  if (m?.type === "faktor") return `Ibarat membongkar balok susun sampai kepingan terkecil yang gak bisa dipecah lagi: ${c.formattedResult}.`;
  if (m?.type === "min" || m?.type === "max") return `Ibarat baris dari yang paling kecil, ambil yang paling ${m.type === "min" ? "depan" : "belakang"}: ${c.formattedResult}.`;
  if (m?.type === "konversi") return `Ibarat tukar uang pecahan: nilainya tetap, cuma satuannya yang ganti. ${c.orderedSteps[0].description}, jadi ${m.n} ${m.from} = ${c.formattedResult}.`;
  if (m?.type === "untung") return `Ibarat dompet: keluar ${m.buy} buat beli, masuk ${m.sell} waktu dijual, bedanya ${Math.abs(round(m.sell - m.buy))}.`;
  if (m?.type === "gerak") return `Bayangkan naik motor: ${simple(c)}`;
  if (m?.type === "bagirata") return `Bayangkan bagi-bagi satu per satu ke ${m.people} ${m.who} sampai habis dari ${m.total}: tiap ${m.who} pegang ${r}.`;
  if (m?.type === "deret") return `Ibarat naik tangga dengan loncatan yang sama terus: ${simple(c)}`;
  if (m?.type === "kpk") return `Bayangkan lampu yang kedip tiap ${m.list.join(" detik dan tiap ")} detik. Mereka kedip barengan lagi di detik ke-${r}.`;
  if (m?.type === "fpb") return `Bayangkan ada ${m.list.join(" permen dan ")} permen mau dibungkus sama rata. Paling banyak bisa jadi ${r} bungkus.`;
  if (m?.type === "mean") return `Bayangkan ${m.list.length} orang punya ${m.list.join(", ")} permen. Dikumpulkan lalu dibagi rata, tiap orang dapat ${r}.`;
  if (m?.type === "median") return `Bayangkan orang baris dari yang paling pendek: median itu yang berdiri pas di tengah, di sini ${c.formattedResult}.`;
  if (m?.type === "modus") return `Ibarat voting: yang paling banyak dipilih itu yang menang, di sini ${c.formattedResult}.`;
  if (m?.type === "geometri") return m.what === "luas" ? `Bayangkan memasang ubin 1×1 sampai permukaannya penuh: yang dibutuhkan sekitar ${r} ubin.` : m.what === "keliling" ? `Bayangkan jalan kaki menyusuri tepinya sampai balik ke titik awal: jaraknya ${r}.` : `Bayangkan diisi kubus kecil 1×1×1 sampai penuh: muat sekitar ${r} kubus.`;
  if (m?.type === "diskon") return `Ibarat tiap 100 rupiah belanja, ${m.pct} rupiahnya dikembalikan. Dari ${m.price}, yang keluar dari dompet cuma ${r}.`;
  if (m?.type === "satuan") return `Ibarat beli eceran: tahu dulu satu ${m.item} berapa (${round(m.total / m.a)}), baru ambil ${m.b} biji, jadi ${r}.`;
  return null;
}
