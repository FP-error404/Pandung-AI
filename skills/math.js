// Math Engine: deterministik, parser sendiri (tanpa eval/Function), tanpa API.
const N = "(\\d+(?:\\.\\d+)?)";
const re = (pattern) => new RegExp(pattern.replaceAll("N", N));
const round = (x) => {
  if (!Number.isFinite(x)) throw new Error("Hasil perhitungan tidak valid atau terlalu besar.");
  return Number(x.toPrecision(10));
};
const rupiah = (x) => `Rp${round(x).toLocaleString("id-ID")}`;
const numbers = (text) => (text.match(/\d+(?:\.\d+)?/g) || []).map(Number);
// `meta` = angka mentah soalnya, dipakai core/trace.js untuk menjelaskan ulang langkahnya.
const out = (expression, result, steps = [], formattedResult = String(result), unit = "-", meta = null) =>
  ({ expression, result, steps: steps.length ? steps : [`${expression} = ${formattedResult}`], formattedResult, unit, meta });

export const UNITS = { km: ["panjang", 1000], m: ["panjang", 1], meter: ["panjang", 1], cm: ["panjang", 0.01], mm: ["panjang", 0.001],
  ton: ["berat", 1e6], kg: ["berat", 1000], ons: ["berat", 100], g: ["berat", 1], gram: ["berat", 1], mg: ["berat", 0.001],
  hari: ["waktu", 86400], jam: ["waktu", 3600], menit: ["waktu", 60], detik: ["waktu", 1], liter: ["volume", 1000], l: ["volume", 1000], ml: ["volume", 1] };
export const UNIT_PATTERN = Object.keys(UNITS).join("|");

// Sapaan/interjeksi hanya dibuang di tepi kalimat agar kata di tengah soal tidak hilang.
const EDGE_WRAPPERS = new Set([
  "oy", "woi", "woy", "bre", "bos", "bang", "kak", "dong", "sih", "ya", "p", "tolong", "coba", "hitung", "bro",
  "yak", "gaes", "guys", "gan", "cuy", "coy", "nih", "deh", "lur", "halo", "hai", "hi"
]);
function stripMathWrappers(input) {
  let text = String(input ?? "").trim();
  let changed = true;
  while (changed && text) {
    changed = false;
    const start = text.match(/^[\s,;:!?¿¡.]*([a-z]+)\b/i);
    if (start && EDGE_WRAPPERS.has(start[1].toLowerCase())) {
      text = text.slice(start[0].length).replace(/^[\s,;:!?¿¡.]+/, "").trim();
      changed = true;
    }
    const end = text.match(/(?:^|\s)([a-z]+)[!?¿¡,;:]*\.?$/i);
    if (end && EDGE_WRAPPERS.has(end[1].toLowerCase())) {
      text = text.slice(0, end.index).replace(/[\s,;:]+$/, "").trim();
      changed = true;
    }
  }
  return text;
}

// Titik = pemisah ribuan (150.000), rb/jt dikalikan. Koma dibiarkan dulu karena bisa pemisah daftar.
function prepare(input) {
  return stripMathWrappers(input).toLowerCase().slice(0, 240)
    .replace(/×/g, "*").replace(/÷/g, "/").replace(/\brp\.?\s*(?=\d)/g, "")
    .replace(/\b(?:brp|brapa|brapakah)\b/g, "berapa").replace(/\bdi\s+(kali|bagi|tambah|kurang)(kan|i)?\b/g, "di$1")
    .replace(/(?<![\d.,])[1-9]\d{0,2}(?:\.\d{3})+(?!\.?\d)/g, (n) => n.replaceAll(".", ""))
    .replace(/(\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta)\b/g, (_, n, u) => String(round(Number(n.replace(",", ".")) * (u[0] === "j" ? 1e6 : 1e3))))
    .replace(/\b(berapa hasil dari|hasil dari|berapa hasil|kalkulasi|pandung|bro|lur|gue|gua|deh|pengeluaran)\b/g, " ")
    .replace(/\s+/g, " ").replace(/^[\s,:]+/, "").trim();
}
const COMMAND = /^(?:(?:tolong|coba|bantu|bisa|mohon|pandung)\s+)*(?:selesaikan(?:lah)?|selesaiin|pecahkan|hitunglah|hitungkan|hitung|kerjakan|jawab(?:lah)?|carilah|carikan|cari|tentukan(?:lah)?|berapakah)\b\s*(?:(?:persamaan|soal|nilai(?!\s*(?:terkecil|terbesar|terendah|tertinggi))|berikut|ini|dari)\b\s*)*:?\s*/;
const HOW = "(?:cara|langkah(?:-langkah)?)(?:\\s*(?:nge(?:rjain|rjakan|hitung)|ngitung|menghitung|hitung|kerjain|nyari|cari)(?:in)?)?(?:nya)?";
const ASK_BEFORE = new RegExp(`^(?:(?:terus|trus|lalu|gimana|bagaimana|jelasin|jelaskan|ajarin|kasih)\\s+)*${HOW}(?:\\s+(?:dari|soal))?(?=\\s|$)`);
const ASK_AFTER = new RegExp(`[,\\s]+(?:(?:gimana|bagaimana|sama|beserta|pakai)\\s+)?${HOW}[\\s?.!]*$`);
export const asksSteps = (input) => { const s = prepare(input); return ASK_BEFORE.test(s) || ASK_AFTER.test(s); };
const times = (s) => s.replace(s.includes("=") ? /(?<=[\d)]\s*)x(?=\s*[\d√])|(?<=[\d)]\s+)x(?=\s*\()/g : /(?<=[\d)!]\s*)x(?=\s*[\d(√])/g, "*");
const decimal = (s) => s.replace(/(?<=\d),(?=\d)/g, ".");

function evaluate(expression, variable) {
  const pattern = /\d+(?:\.\d+)?|[()+\-*/^!√xyn]/g;
  const tokens = expression.match(pattern) || [];
  if (!tokens.length || expression.replace(pattern, "").trim()) throw new Error("Gunakan angka, operator + - * / ^ √ !, dan kurung saja.");
  let i = 0, depth = 0;
  for (const t of tokens) if ((depth += t === "(" ? 1 : t === ")" ? -1 : 0) < 0) break;
  if (depth) throw new Error("Kurung tidak seimbang.");
  const steps = [], detail = [];
  let nested = 0;
  const log = (text, value, op) => {
    steps.push(`${text} = ${round(value)}`);
    detail.push({ text, value: round(value), op, inParen: nested > 0 });
    return value;
  };
  const sum = () => {
    let v = term();
    while (tokens[i] === "+" || tokens[i] === "-") {
      const op = tokens[i++], r = term();
      v = log(`${round(v)} ${op} ${round(r)}`, op === "+" ? v + r : v - r, op);
    }
    return v;
  };
  const term = () => {
    let v = unary();
    while (tokens[i] === "*" || tokens[i] === "/") {
      const op = tokens[i++], r = unary();
      if (op === "/" && r === 0) throw new Error("Tidak bisa membagi dengan nol.");
      v = log(`${round(v)} ${op} ${round(r)}`, op === "*" ? v * r : v / r, op);
    }
    return v;
  };
  const unary = () => {
    if (tokens[i] === "+") { i++; return unary(); }
    if (tokens[i] === "-") { i++; return -unary(); }
    if (tokens[i] === "√") {
      i++;
      const v = unary();
      if (v < 0) throw new Error("Akar bilangan negatif tidak ada di bilangan real.");
      return log(`√${round(v)}`, Math.sqrt(v), "√");
    }
    let v = primary();
    while (tokens[i] === "!") {
      i++;
      if (!Number.isInteger(v) || v < 0 || v > 170) throw new Error("Faktorial hanya untuk bilangan bulat 0–170.");
      let f = 1;
      for (let k = 2; k <= v; k++) f *= k;
      v = log(`${v}!`, f, "!");
    }
    if (tokens[i] !== "^") return v;
    i++;
    const p = unary();
    return log(`${round(v)} ^ ${round(p)}`, v ** p, "^");
  };
  const primary = () => {
    const t = tokens[i++];
    if (t === "(") { nested++; const v = sum(); nested--; i++; return v; }
    if (/^[xyn]$/.test(t) && variable !== undefined) return variable;
    if (!/^\d/.test(t ?? "")) throw new Error("Ekspresi belum lengkap.");
    return Number(t);
  };
  const value = sum();
  if (i < tokens.length) throw new Error(`Token "${tokens[i]}" tidak terduga.`);
  return { value: round(value), steps, detail };
}

function statistics(s) {
  const m = s.match(/^(rata[- ]?rata|mean|median|modus|min(?:imum)?|ma(?:x|ks)(?:imum)?|nilai (?:terkecil|terbesar|terendah|tertinggi))\b(.*\d.*)/);
  if (!m) return null;
  const body = /\d\s+\d/.test(m[2]) ? decimal(m[2]) : m[2];
  const list = (body.match(/(?<!\d)-?\d+(?:\.\d+)?|\d+(?:\.\d+)?/g) || []).map(Number);
  const sorted = [...list].sort((a, b) => a - b), n = list.length, name = m[1];
  const label = `${name} dari ${list.join(", ")}`;
  const meta = (type) => ({ type, name, list, sorted });
  if (/^(rata|mean)/.test(name)) {
    const total = list.reduce((a, b) => a + b, 0), v = round(total / n);
    return out(label, v, [`Jumlah = ${round(total)}`, `Banyak data = ${n}`, `${round(total)} / ${n} = ${v}`], String(v), "-", meta("mean"));
  }
  if (name === "median") {
    const v = round((sorted[(n - 1) >> 1] + sorted[n >> 1]) / 2);
    return out(label, v, [`Urutkan: ${sorted.join(", ")}`, `Nilai tengah = ${v}`], String(v), "-", meta("median"));
  }
  if (name === "modus") {
    const count = new Map();
    for (const x of sorted) count.set(x, (count.get(x) ?? 0) + 1);
    const top = Math.max(...count.values());
    const modes = [...count].filter(([, c]) => c === top).map(([x]) => x);
    if (top === 1) return out(label, null, ["Semua nilai muncul sekali."], "tidak ada modus", "-", meta("modus"));
    return out(label, modes[0], [`Paling sering muncul (${top}x): ${modes.join(", ")}`], modes.join(", "), "-", meta("modus"));
  }
  const low = /min|kecil|rendah/.test(name);
  const v = low ? sorted[0] : sorted[n - 1];
  return out(label, v, [`Urutkan: ${sorted.join(", ")}`, `Hasil = ${v}`], String(v), "-", meta(low ? "min" : "max"));
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
function primes(n) {
  const factors = [];
  for (let d = 2; d * d <= n; d++) while (n % d === 0) { factors.push(d); n /= d; }
  if (n > 1) factors.push(n);
  return factors;
}
function theory(s) {
  const m = s.match(/\b(kpk|fpb|faktorisasi(?: prima)?|faktor prima)\b.*\d/);
  if (!m) return null;
  const list = numbers(s);
  if (!list.every((x) => Number.isInteger(x) && x > 0 && x <= 1e9)) throw new Error("Pakai bilangan bulat positif (maksimal 1 miliar).");
  if (m[1] === "kpk" || m[1] === "fpb") {
    if (list.length < 2) throw new Error(`${m[1].toUpperCase()} butuh minimal dua angka, contoh: ${m[1]} 12 dan 18.`);
    const v = round(list.reduce((a, b) => (m[1] === "fpb" ? gcd(a, b) : (a / gcd(a, b)) * b)));
    const rule = m[1] === "kpk" ? "semua faktor prima dengan pangkat terbesar" : "faktor prima yang sama dengan pangkat terkecil";
    return out(`${m[1].toUpperCase()} ${list.join(" dan ")}`, v, [...list.map((x) => `${x} = ${primes(x).join(" × ") || x}`), `${m[1].toUpperCase()}: ambil ${rule} → ${v}`], String(v), "-", { type: m[1], list, factors: list.map(primes) });
  }
  let n = list[0];
  if (n < 2) throw new Error("Faktorisasi prima mulai dari 2.");
  const factors = primes(n);
  return out(`faktorisasi ${list[0]}`, null, [], factors.join(" × "), "-", { type: "faktor", list: [list[0]], factors: [factors] });
}

const SHAPE = /\b(persegi ?panjang|persegi|bujur ?sangkar|segi ?tiga|lingkaran|kubus|balok|tabung)\b/;
const MEASURE = /\b(luas|keliling|volume)(?:nya)?\b/;
// Bangun disebut dulu ("persegi sisi 12, luasnya berapa?") hanya dianggap soal kalau jelas menanyakan ukurannya.
const ASKS_MEASURE = /\b(?:luas|keliling|volume)nya\b|\b(?:berapa|hitung(?:lah|kan)?|cari|tentukan)\s+(?:luas|keliling|volume)\b|\b(?:luas|keliling|volume)[\s?.!]*$/;
// Kebalikan (ukuran ditanyakan dari luas/volume) belum didukung; jangan sampai luasnya dikira sisi.
const REVERSE = /\b(?:sisi|panjang|lebar|tinggi|alas|rusuk|jari(?:-jari)?|diameter)(?:nya)?\s+(?:itu\s+)?berapa\b|\b(?:luas|keliling|volume)(?:nya)?\s*(?:adalah|=|:|sebesar)?\s*\d/;

function geometry(s) {
  const shapeAt = s.match(SHAPE), whatAt = s.match(MEASURE);
  if (!shapeAt || !whatAt || !/\d/.test(s)) return null;
  const forward = whatAt.index < shapeAt.index;
  if (!forward && !ASKS_MEASURE.test(s)) return null;
  if (REVERSE.test(s)) throw new Error("Gue baru bisa ngitung luas/keliling/volume dari ukurannya, belum kebalikannya.");
  const what = whatAt[1];
  let shape = shapeAt[1].replace(/^persegi ?panjang$/, "persegi panjang").replace(/^bujur ?sangkar$/, "persegi").replace(/^segi ?tiga$/, "segitiga");
  if (shape === "persegi" && /\bpanjang\b/.test(s) && /\blebar\b/.test(s)) shape = "persegi panjang";
  // "cm2"/"m3" adalah satuan, bukan angka ukuran.
  const clean = s.replace(/\b(mm|cm|km|m)\s?(?:2|3|²|³)(?![\d.])/g, "$1");
  const after = clean.slice(clean.search(SHAPE)).replace(SHAPE, "");
  const tail = forward && /\d/.test(after) ? after : clean.replace(SHAPE, " ");
  const list = numbers(decimal(tail));
  const named = (key) => decimal(tail).match(re(`${key}\\D{0,6}?N`))?.[1];
  const need = (count) => { if (list.length !== count) throw new Error(`${what} ${shape} butuh ${count} angka. Tulis ukurannya lebih jelas.`); return list; };
  // Satuan ikut ditampilkan kalau soalnya menyebut tepat satu satuan panjang.
  const units = new Set([...tail.matchAll(/(?<=\d\s*)(mm|cm|km|meter|m)\b/g)].map((u) => (u[1] === "meter" ? "m" : u[1])));
  const unit = units.size === 1 ? `${[...units][0]}${what === "luas" ? "²" : what === "volume" ? "³" : ""}` : "";
  const done = (formula, v, dims = list) => out(`${what} ${shape}`, round(v), [`${formula} = ${round(v)}`], unit ? `${round(v)} ${unit}` : String(round(v)), "-", { type: "geometri", what, shape, dims, formula });
  const key = `${what} ${shape}`;
  if (key === "luas persegi" || key === "keliling persegi" || key === "volume kubus") {
    const [a] = need(1);
    return what === "luas" ? done(`${a} × ${a}`, a * a) : what === "keliling" ? done(`4 × ${a}`, 4 * a) : done(`${a} × ${a} × ${a}`, a ** 3);
  }
  if (key === "luas persegi panjang" || key === "keliling persegi panjang") {
    const [p, l] = need(2);
    return what === "luas" ? done(`${p} × ${l}`, p * l) : done(`2 × (${p} + ${l})`, 2 * (p + l));
  }
  if (key === "luas segitiga") { const [a, t] = need(2); return done(`½ × ${a} × ${t}`, a * t / 2); }
  if (key === "keliling segitiga") { const [a, b, c] = need(3); return done(`${a} + ${b} + ${c}`, a + b + c); }
  if (key === "volume balok") { const [p, l, t] = need(3); return done(`${p} × ${l} × ${t}`, p * l * t); }
  if (shape === "lingkaran" && what !== "volume") {
    const [x] = need(1), r = /diameter/.test(tail) ? x / 2 : x;
    return what === "luas" ? done(`π × ${r}²`, Math.PI * r * r, [r]) : done(`2 × π × ${r}`, 2 * Math.PI * r, [r]);
  }
  if (key === "volume tabung") {
    const [a, b] = need(2), d = named("diameter");
    const r = d ? d / 2 : Number(named("jari(?:-jari)?") ?? a), t = Number(named("tinggi") ?? b);
    return done(`π × ${r}² × ${t}`, Math.PI * r * r * t, [r, t]);
  }
  throw new Error(`Rumus ${key} belum ada.`);
}

// ---- Persamaan linear: koefisien dikumpulkan secara simbolik sebagai pecahan eksak (BigInt). ----
const NOT_LINEAR = "Baru bisa persamaan linear satu variabel.";
const big = (a) => (a < 0n ? -a : a);
const bigGcd = (a, b) => (b ? bigGcd(b, a % b) : big(a));
function frac(n, d = 1n) {
  if (d === 0n) throw new Error("Tidak bisa membagi dengan nol.");
  if (d < 0n) [n, d] = [-n, -d];
  const g = bigGcd(big(n), d) || 1n;
  if (big(n / g) > 10n ** 300n || d / g > 10n ** 300n) throw new Error("Angkanya terlalu besar.");
  return { n: n / g, d: d / g };
}
const fromText = (text) => {
  const [whole, part = ""] = String(text).split(".");
  return frac(BigInt(whole + part), 10n ** BigInt(part.length));
};
const add = (x, y) => frac(x.n * y.d + y.n * x.d, x.d * y.d);
const neg = (x) => ({ n: -x.n, d: x.d });
const mul = (x, y) => frac(x.n * y.n, x.d * y.d);
const div = (x, y) => frac(x.n * y.d, x.d * y.n);
const toNumber = (x) => round(Number(x.n) / Number(x.d));
const ZERO = frac(0n), ONE = frac(1n);
// Nilai tak eksak (akar, pangkat pecahan) diambil 15 digit lalu dianggap pecahan desimal.
const approx = (value) => {
  if (!Number.isFinite(value) || Math.abs(value) >= 1e15 || (value && Math.abs(value) < 1e-9)) throw new Error("Angkanya di luar jangkauan hitungan ini.");
  return fromText(value.toFixed(12));
};

// Satu sisi persamaan menjadi { a, b } yang berarti a·v + b.
export function linearForm(expression) {
  const tokens = expression.match(/\d+(?:\.\d+)?|[()+\-*/^!√xyn]/g) ?? [];
  let i = 0, depth = 0;
  for (const t of tokens) if ((depth += t === "(" ? 1 : t === ")" ? -1 : 0) < 0) break;
  if (depth) throw new Error("Kurung tidak seimbang.");
  const constant = (side) => { if (side.a.n !== 0n) throw new Error(NOT_LINEAR); return side.b; };
  const sum = () => {
    let v = term();
    while (tokens[i] === "+" || tokens[i] === "-") {
      const sign = tokens[i++] === "-" ? neg : (x) => x, r = term();
      v = { a: add(v.a, sign(r.a)), b: add(v.b, sign(r.b)) };
    }
    return v;
  };
  const term = () => {
    let v = unary();
    while (tokens[i] === "*" || tokens[i] === "/") {
      const op = tokens[i++], r = unary();
      if (op === "/") {
        const k = constant(r);
        v = { a: div(v.a, k), b: div(v.b, k) };
      } else {
        const [x, k] = r.a.n === 0n ? [v, r.b] : [r, constant(v)];
        v = { a: mul(x.a, k), b: mul(x.b, k) };
      }
    }
    return v;
  };
  const unary = () => {
    if (tokens[i] === "+") { i++; return unary(); }
    if (tokens[i] === "-") { i++; const v = unary(); return { a: neg(v.a), b: neg(v.b) }; }
    if (tokens[i] === "√") {
      i++;
      const k = constant(unary());
      if (k.n < 0n) throw new Error("Akar bilangan negatif tidak ada di bilangan real.");
      return { a: ZERO, b: approx(Math.sqrt(toNumber(k))) };
    }
    let v = primary();
    while (tokens[i] === "!") {
      i++;
      const k = constant(v);
      if (k.d !== 1n || k.n < 0n || k.n > 20n) throw new Error("Faktorial di persamaan hanya untuk bilangan bulat 0–20.");
      let f = 1n;
      for (let n = 2n; n <= k.n; n++) f *= n;
      v = { a: ZERO, b: frac(f) };
    }
    if (tokens[i] !== "^") return v;
    i++;
    const power = constant(unary());
    if (v.a.n !== 0n) {
      if (power.d === 1n && power.n === 1n) return v;
      if (power.n === 0n) return { a: ZERO, b: ONE };
      throw new Error(NOT_LINEAR);
    }
    if (power.d !== 1n || big(power.n) > 64n) return { a: ZERO, b: approx(toNumber(v.b) ** toNumber(power)) };
    const k = big(power.n), raised = frac(v.b.n ** k, v.b.d ** k);
    return { a: ZERO, b: power.n < 0n ? div(ONE, raised) : raised };
  };
  const primary = () => {
    const t = tokens[i++];
    if (t === "(") { const v = sum(); i++; return v; }
    if (/^[xyn]$/.test(t ?? "")) return { a: ONE, b: ZERO };
    if (!/^\d/.test(t ?? "")) throw new Error("Ekspresi belum lengkap.");
    return { a: ZERO, b: fromText(t) };
  };
  const value = sum();
  if (i < tokens.length) throw new Error(`Token "${tokens[i]}" tidak terduga.`);
  return value;
}

// Kata perintah di sekitar persamaan ("cari x:", "tentukan x pada", "..., berapa x?") dibuang;
// yang tersisa harus murni matematika.
const EQ_WORD = "(?:cari(?:lah|kan|in)?|tentukan(?:lah)?|tentuin|selesaikan(?:lah)?|selesaiin|pecahkan|hitung(?:lah|kan)?|temukan|kerjakan|kerjain|jawab(?:lah)?|berapa(?:kah)?|nilai|variabel|persamaan|linear|aljabar|soal|berikut|ini|itu|dari|pada|dalam|untuk|jika|kalau|kalo|klo|bila|maka|jadi|adalah|yang|memenuhi|di|mana|nya|tolong|coba|bantu(?:in)?|dong|ya|yak|sih|bre|bro|nih|deh)";
const EQ_HEAD = new RegExp(`^[\\s:,;]*(?:${EQ_WORD}\\b|[xyn](?=\\s*[:,]|\\s+${EQ_WORD}\\b))[\\s:,;]*`);
const EQ_ASKED = /[,;.]?\s*(?:\b[xyn](?:nya|\s+nya)?\s+(?:itu\s+)?(?:berapa(?:kah)?|adalah)|\bberapa(?:kah)?\s+(?:nilai\s+)?[xyn](?:nya)?)$/;
const EQ_FOOT = new RegExp(`[\\s:,;]*(?:\\b${EQ_WORD}|(?<=\\b${EQ_WORD}\\s+|[,;]\\s*)[xyn])[\\s:,;]*$`);
function equationText(s) {
  let text = decimal(s).replace(/[,;]?\s*[xyn]\s*=\s*\?+\s*$/, "").replace(/[\s?.!,;]+$/, "").replace(EQ_ASKED, "");
  for (let before = ""; before !== text;) {
    before = text;
    text = text.replace(EQ_HEAD, "").replace(EQ_FOOT, "").replace(/[\s?.!,;:]+$/, "");
  }
  return text.trim();
}

function equation(s) {
  if (!s.includes("=")) return null;
  const text = equationText(s);
  const vars = new Set(text.match(/[xyn]/g));
  if (vars.size !== 1 || !/^[^=]*[^=\s][^=]*=\s*[^=]*[^=\s][^=]*$/.test(text) || !/^[\d\s.+\-*/^()=xyn√!]+$/.test(text) || !/\d/.test(text)) return null;
  const v = [...vars][0];
  const sides = text.split("=").map((side) => side.trim().replace(/(\d|\)|[xyn])\s*(?=[xyn(√])/g, "$1*").replace(/([xyn])\s*(?=\d)/g, "$1*"));
  const [left, right] = sides.map(linearForm);
  // ax + b = cx + d  →  (a - c)x = d - b
  const a = add(left.a, neg(right.a)), b = add(left.b, neg(right.b));
  if (a.n === 0n) throw new Error(`Persamaan ini tidak punya satu jawaban (${b.n === 0n ? `berlaku untuk semua ${v}` : `tidak ada ${v} yang cocok`}).`);
  const exact = div(neg(b), a), x = toNumber(exact) || 0;
  let rest = exact.d;
  for (const p of [2n, 5n]) while (rest % p === 0n) rest /= p;
  // Hasil yang desimalnya tidak berhenti ditulis juga sebagai pecahan.
  const fraction = rest !== 1n && exact.d <= 100000n ? `${exact.n}/${exact.d}` : null;
  const A = toNumber(a), B = toNumber(b);
  return out(text, x, [`Kumpulkan ke satu sisi: ${A}${v} + (${B}) = 0`, `${A}${v} = ${-B || 0}`, `${v} = ${-B || 0} / ${A} = ${fraction ? `${fraction} ≈ ${x}` : x}`], `${fraction ? `${fraction} ≈ ${x}` : x} (nilai ${v})`, "-", { type: "aljabar", v, sides, ...(fraction && { fraction }) });
}

function sequence(s) {
  const m = s.match(/^((?:lanjutan|lanjutkan|deret|pola|barisan)(?: angka)?\s*:?\s*)?((?:-?\d+(?:\.\d+)?\s*[,;]\s*){2,}-?\d+(?:\.\d+)?)\s*(,?\s*(?:\.{2,}|…))?[\s?]*$/);
  if (!m || !(m[1] || m[3])) return null;
  const a = m[2].split(/[,;]/).map(Number), last = a.at(-1);
  const d = a[1] - a[0], q = a[1] / a[0];
  if (a.every((x, i) => !i || Math.abs(x - a[i - 1] - d) < 1e-9)) return out(`deret ${a.join(", ")}`, round(last + d), [`Aritmetika, beda ${round(d)}`, `${last} + (${round(d)}) = ${round(last + d)}`], String(round(last + d)), "-", { type: "deret", list: a, kind: "beda", step: round(d) });
  if (a[0] && a.every((x, i) => !i || Math.abs(x - a[i - 1] * q) < 1e-9)) return out(`deret ${a.join(", ")}`, round(last * q), [`Geometri, rasio ${round(q)}`, `${last} × ${round(q)} = ${round(last * q)}`], String(round(last * q)), "-", { type: "deret", list: a, kind: "rasio", step: round(q) });
  throw new Error("Polanya bukan aritmetika atau geometri, gue belum bisa nebak.");
}

function conversion(s) {
  const m = decimal(s).match(re(`^(?:(?:konversi|ubah)\\s+)?N\\s*(${UNIT_PATTERN})\\b\\s*(?:ke|=|berapa|jadi berapa|itu berapa|dalam|sama dengan(?: berapa)?)\\s*(${UNIT_PATTERN})\\b[\\s?.]*$`));
  if (!m) return null;
  const [, n, from, to] = m, [kind, a] = UNITS[from], [other, b] = UNITS[to];
  if (kind !== other) throw new Error(`${from} (${kind}) nggak bisa diubah ke ${to} (${other}).`);
  const v = round(n * a / b);
  return out(`${n} ${from}`, v, [`${n} ${from} × ${round(a / b)} = ${v} ${to}`], `${v} ${to}`, to, { type: "konversi", n: Number(n), from, to, factor: a / b });
}

function story(raw) {
  // "6 buah apel ... 10 apel": kata penggolong tidak mengubah barangnya.
  const s = decimal(raw).replace(/(\d\s+)(?:buah|biji|butir|pcs)\s+(?=[a-z]{2,})/g, "$1");
  let m;
  const pct = s.match(re("N\\s*(?:%|persen)"));
  if (/\b(diskon|potongan)\b/.test(s) && pct) {
    const price = s.replace(pct[0], " ").match(re("N"))?.[1];
    if (price) {
      if (pct[1] > 100) throw new Error("Diskon tidak bisa lebih dari 100%.");
      const off = price * pct[1] / 100;
      return out(`${rupiah(+price)} diskon ${pct[1]}%`, round(price - off), [`Potongan = ${pct[1]}% × ${rupiah(+price)} = ${rupiah(off)}`, `Bayar = ${rupiah(+price)} - ${rupiah(off)} = ${rupiah(price - off)}`], `${rupiah(price - off)} (hemat ${rupiah(off)})`, "-", { type: "diskon", price: +price, pct: +pct[1] });
    }
  }
  if ((m = s.match(re("(?:modal|harga beli|beli)\\D{0,15}?N.*?jual\\D{0,15}?N")))) {
    const buy = +m[1], sell = +m[2], diff = sell - buy;
    if (!buy) throw new Error("Modal nol, persentasenya tidak bisa dihitung.");
    const word = diff > 0 ? "Untung" : diff < 0 ? "Rugi" : "Impas", p = round(Math.abs(diff) / buy * 100);
    return out(`modal ${rupiah(buy)}, jual ${rupiah(sell)}`, round(Math.abs(diff)), [`Selisih = ${rupiah(sell)} - ${rupiah(buy)} = ${rupiah(diff)}`, `Persen = selisih / modal × 100 = ${p}%`], `${word} ${rupiah(Math.abs(diff))} (${p}%)`, "-", { type: "untung", buy, sell });
  }
  if (/\b(?:(?:jarak|kecepatan|waktu)(?:nya)?|(?:me|di)?nempuh|menempuh|ditempuh|tempuh|berapa lama|melaju)\b/.test(s) && /\d/.test(s)) {
    const speed = s.match(re("N\\s*km\\s*(?:/|per)\\s*jam"));
    const rest = speed ? s.replace(speed[0], " ") : s;
    const dist = rest.match(re("N\\s*km\\b"))?.[1];
    const hours = [...rest.matchAll(/(\d+(?:\.\d+)?)\s*(jam|menit)\b/g)].reduce((t, [, n, u]) => t + (u === "jam" ? +n : n / 60), 0);
    const v = speed && +speed[1];
    if (v && hours && !dist) return out(`jarak = ${v} km/jam × ${round(hours)} jam`, round(v * hours), [], `${round(v * hours)} km`, "km", { type: "gerak", ask: "jarak", v, t: round(hours) });
    if (dist && hours && !speed) return out(`kecepatan = ${dist} km / ${round(hours)} jam`, round(dist / hours), [], `${round(dist / hours)} km/jam`, "-", { type: "gerak", ask: "kecepatan", d: +dist, t: round(hours) });
    if (dist && v && !hours) return out(`waktu = ${dist} km / ${v} km/jam`, round(dist / v), [], `${round(dist / v)} jam`, "jam", { type: "gerak", ask: "waktu", d: +dist, v });
  }
  if ((m = s.match(re("N\\D*?bagi(?: rata)?\\s+(?:(?:ke|untuk|buat|sama)\\s+)?N\\s*(orang|anak|teman)")))) {
    if (!+m[2]) throw new Error("Tidak bisa membagi dengan nol.");
    const v = round(m[1] / m[2]);
    return out(`${m[1]} dibagi ${m[2]} ${m[3]}`, v, [], `${v.toLocaleString("id-ID")} per ${m[3]}`, "-", { type: "bagirata", total: +m[1], people: +m[2], who: m[3] });
  }
  // Makin banyak pekerja makin cepat (berbalik nilai): perbandingan lurus di bawah akan salah.
  if (/\b(orang|pekerja|tukang|kuli|mesin|keran)\b/.test(s) && /\bberapa\s+(?:hari|jam|menit|minggu|bulan|lama)\b/.test(s) && /\d\D*\d\D*\d/.test(s)) {
    throw new Error("Ini kelihatannya perbandingan berbalik nilai (pekerja dan waktu), yang belum gue dukung.");
  }
  const priced = /\b(harga(?:nya)?|seharga|total(?:nya)?|beli|bayar)\b/.test(s) && /\?\s*$/.test(s);
  if ((/\bberapa\b/.test(s) || priced) && (m = s.match(re("N\\s+([a-z]{2,})\\s+(?:(?:harganya|harga|seharga|total(?:nya)?|habis|bayar|cuma|dengan harga|=)\\s*)*N(?!\\.?\\d)\\D*?(?:N\\s+\\2\\b|(?:kalau|kalo|klo|jika)\\s+(?:beli\\s+)?N(?=\\s*(?:berapa|\\?|$)))")))) {
    const [, a, item, total] = m, b = m[4] ?? m[5];
    if (!+a) throw new Error("Jumlah awal tidak boleh nol.");
    const each = total / a, v = round(each * b), show = +total >= 100 ? rupiah : round;
    return out(`${b} ${item}`, v, [`1 ${item} = ${total} / ${a} = ${round(each)}`, `${b} ${item} = ${b} × ${round(each)} = ${v}`], String(show(v)), "-", { type: "satuan", a: +a, b: +b, item, total: +total, money: +total >= 100 });
  }
  if (/\b(diskon|bagi rata|harga beli|modal|kecepatan)\b.*\d|\d.*\b(diskon|bagi rata)\b/.test(s)) {
    throw new Error("Soalnya belum kebaca. Tulis angkanya lebih jelas, contoh: \"harga 150rb diskon 20%\" atau \"60 km/jam selama 2 jam, jaraknya?\".");
  }
  return null;
}

function arithmetic(s) {
  // times() sudah mengubah "3 x 4" jadi perkalian; x/y/n yang tersisa adalah variabel.
  const loose = s.replace(/\b(berapa|hasilnya|hasil)\b/g, " ").replace(/[\s?.!]+$/, "").trim();
  if (/^[\d\s.+\-*/^()xyn]+$/.test(loose) && /[+\-*/^]/.test(loose) && /(?:^|[+\-*/^(]\s*)\d*[xyn](?![a-z])|\d*[xyn]\s*(?:[+\-/^)]|$)/.test(loose)) {
    throw new Error(`“${loose}” baru ekspresi, belum persamaan lengkap, jadi nilainya belum bisa dicari. Tulis persamaannya, contoh: ${loose} = 10.`);
  }
  // "144 : 12" (berspasi) adalah pembagian; "10:30" tetap dibaca sebagai jam.
  let e = decimal(s).replace(/(?<=[\d)])\s+:\s+(?=[\d(√])/g, " / ")
    .replace(/\b(berapa|hasilnya|hasil|sih|dong|bre|bro|ya|yak|deh|nih|gaes|guys|cuy)\b/g, " ")
    .replace(/(\d+(?:\.\d+)?)\s*(?:%|persen)\s*(?:dari|x|\*|kali)\s*/g, "($1/100)*")
    .replace(/\bakar(?: kuadrat)?(?: dari)?\s*(?=[\d(])/g, "√")
    .replace(/\bfaktorial(?: dari)?\s*(\d+)/g, "$1!")
    .replace(/\b(?:di)?pangkat\b/g, "^").replace(/\bkuadrat\b/g, "^2")
    .replace(/\b(dikali|kali)\b/g, "*").replace(/\b(ditambah|tambah)\b/g, "+")
    .replace(/\b(dikurangi|kurang)\b/g, "-").replace(/\b(dibagi|bagi)\b/g, "/")
    .replace(/\bx\b/g, "*")
    .replace(/(?<=[\d)!])\s*(?=[(√])|(?<=\))\s*(?=\d)/g, "*")
    .replace(/[\s,.?=]+$/, "").replace(/\s+/g, " ").trim();
  if (/[+\-*/^]/.test(e)) e = e.replace(/(?<=\d\s*)!+$/, "");
  if (!/\d/.test(e) || !/[+\-*/^√!()]/.test(e) || /[^\d\s.+\-*/^√!()]/.test(e)) return null;
  const { value, steps, detail } = evaluate(e);
  const percents = [...decimal(s).matchAll(/(\d+(?:\.\d+)?)\s*(?:%|persen)/g)].map((m) => Number(m[1]));
  return out(e, value, steps, String(value), "-", { type: "aritmatika", detail, percents });
}

const SOLVERS = [statistics, theory, geometry, sequence, conversion, story, equation, arithmetic];

function solve(input) {
  const text = times(prepare(input).replace(COMMAND, "").replace(ASK_BEFORE, "").replace(ASK_AFTER, "").trim());
  for (const solver of SOLVERS) {
    const found = solver(text);
    if (found) return found;
  }
  return null;
}

export function calculateMath(input) {
  const expression = String(input ?? "").trim();
  try {
    const found = solve(input);
    if (found) return { ok: true, ...found };
    return { ok: false, expression, error: "Soalnya belum kebaca. Tulis angka dan operasinya lebih jelas." };
  } catch (error) {
    return { ok: false, expression, error: error.message };
  }
}

export function isMathRequest(input) {
  try { return solve(input) !== null; } catch { return true; }
}
