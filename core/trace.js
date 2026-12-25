// Trace hitungan: data solver diubah jadi lastMath terstruktur (langkah, aturan, alasan).
// Tidak ada jawaban per soal: semua kalimat disusun dari angka dan operator soalnya sendiri.
const round = (x) => Number(x.toPrecision(10));
export const pretty = (s) => String(s).replace(/\*/g, "×").replace(/\//g, "÷");
export const OPS = { "^": "pangkat", "√": "akar", "!": "faktorial", "*": "kali", "/": "bagi", "+": "tambah", "-": "kurang" };
const LEVEL = { pangkat: 3, akar: 3, faktorial: 3, kali: 2, bagi: 2, tambah: 1, kurang: 1 };
const DONE = { kali: "dikali", bagi: "dibagi", tambah: "ditambah", kurang: "dikurangi", pangkat: "dipangkatkan", akar: "diakarkan", faktorial: "difaktorialkan" };
const tight = (s) => String(s).replace(/\s+/g, "");
const sum = (list) => round(list.reduce((a, b) => a + b, 0));
const step = (description, value, op, rule, why, extra = {}) => ({ description, value, op, ruleApplied: rule, why, ...extra });

const CATEGORY = { aritmatika: "aritmatika", aljabar: "aljabar", kpk: "kpk_fpb", fpb: "kpk_fpb", faktor: "kpk_fpb", mean: "statistik", median: "statistik", modus: "statistik", min: "statistik", max: "statistik", geometri: "geometri", konversi: "konversi", diskon: "persen", untung: "persen", gerak: "soal_cerita", bagirata: "soal_cerita", satuan: "soal_cerita", deret: "deret" };

// ---- aritmatika ----
function arithmeticSteps(expression, meta) {
  const percents = meta.percents ?? [];
  let current = tight(expression);
  const ops = meta.detail.map((d) => OPS[d.op]);
  return meta.detail.map((d, i) => {
    const before = current, key = tight(d.text), value = String(d.value);
    current = current.includes(`(${key})`) ? current.replace(`(${key})`, value) : current.replace(key, value);
    const op = OPS[d.op];
    const percent = d.op === "/" && percents.find((p) => key === `${p}/100`);
    // Setingkat dengan operasi lain yang juga ada di soal = urutannya ditentukan kiri ke kanan.
    const peer = ops.find((other, j) => j > i && other !== op && LEVEL[other] === LEVEL[op]);
    const weaker = ops.some((other, j) => j > i && LEVEL[other] < LEVEL[op]);
    let rule, why;
    if (percent !== false && percent !== undefined) [rule, why] = ["persen", `${percent}% artinya ${percent} per 100`];
    else if (d.inParen) [rule, why] = ["kurung", "yang di dalam kurung selalu dikerjakan paling dulu"];
    else if (LEVEL[op] === 3) [rule, why] = [op === "akar" ? "akar" : op === "faktorial" ? "faktorial" : "pangkat", `${op} dikerjakan sebelum kali, bagi, tambah, dan kurang`];
    else if (peer) [rule, why] = ["kiri_ke_kanan", `${op} dan ${peer} setingkat, jadi dikerjakan dari kiri ke kanan`];
    else if (weaker) [rule, why] = [LEVEL[op] === 2 ? "kali/bagi" : "tambah/kurang", "kali dan bagi lebih kuat daripada tambah dan kurang"];
    else [rule, why] = [LEVEL[op] === 2 ? "kali/bagi" : "tambah/kurang", i ? "tinggal operasi ini yang tersisa" : "tidak ada operasi lain yang harus didahulukan"];
    return step(pretty(`${d.text} = ${d.value}`), d.value, op, rule, why, { beforeExpr: before, afterExpr: current, inParen: d.inParen });
  });
}

// ---- persamaan linear ----
const evalSide = (side, v, x) => {
  // Parser kecil untuk + - * / ^ dan kurung; sisi persamaan sudah divalidasi solver.
  const tokens = side.replaceAll(v, "v").match(/\d+(?:\.\d+)?|[v()+\-*/^]/g) ?? [];
  let i = 0;
  const add = () => { let a = mul(); while (tokens[i] === "+" || tokens[i] === "-") a = tokens[i++] === "+" ? a + mul() : a - mul(); return a; };
  const mul = () => { let a = un(); while (tokens[i] === "*" || tokens[i] === "/") a = tokens[i++] === "*" ? a * un() : a / un(); return a; };
  const un = () => {
    if (tokens[i] === "-") { i++; return -un(); }
    if (tokens[i] === "+") { i++; return un(); }
    const t = tokens[i++];
    let a = t === "(" ? add() : t === "v" ? x : Number(t);
    if (t === "(") i++;
    if (tokens[i] === "^") { i++; a **= un(); }
    return a;
  };
  return add();
};
export function linear({ v, sides }) {
  const [l, r] = sides.map((side) => {
    const b = evalSide(side, v, 0), a = evalSide(side, v, 1) - b;
    return { a: round(a), b: round(b), straight: Math.abs(evalSide(side, v, 7) - (7 * a + b)) < 1e-6 };
  });
  return { l, r, straight: l.straight && r.straight };
}
export const evalEquation = (meta, x) => meta.sides.map((side) => round(evalSide(side, meta.v, x)));
// Koefisien 0.25 ditulis x/4 supaya sama dengan bentuk soalnya.
const term = (a, v) => {
  if (a === 1 || a === -1) return a < 0 ? `-${v}` : v;
  const k = round(1 / a);
  return Math.abs(a) < 1 && Number.isInteger(k) ? `${v}/${k}` : `${a}${v}`;
};
const sideText = ({ a, b }, v) => (!a ? String(b) : `${term(a, v)}${b ? ` ${b < 0 ? "-" : "+"} ${Math.abs(b)}` : ""}`);

function equationSteps(c) {
  const { meta } = c, { v } = meta;
  const raw = linear(meta);
  if (!raw.straight) return fallbackSteps(c);
  let { l, r } = raw;
  if (!l.a) [l, r] = [r, l];
  const steps = [];
  const written = tight(c.expression), tidy = `${sideText(l, v)} = ${sideText(r, v)}`;
  if (/\(/.test(written)) steps.push(step(`Buka kurungnya dan rapikan: ${tidy}`, null, null, "sederhanakan", "bentuknya harus dirapikan dulu supaya variabelnya kelihatan"));
  let A = l.a, R = r.b;
  if (r.a) {
    A = round(l.a - r.a);
    steps.push(step(`Pindahkan ${term(r.a, v)} ke kiri: ${sideText({ a: A, b: l.b }, v)} = ${r.b}`, null, r.a > 0 ? "kurang" : "tambah", "pindah_ruas", `semua yang ada ${v}-nya dikumpulkan di satu sisi`));
  }
  if (l.b) {
    const next = round(R - l.b), op = l.b > 0 ? "kurang" : "tambah", n = Math.abs(l.b);
    steps.push(step(`${l.b > 0 ? "Kurangi" : "Tambah"} kedua ruas dengan ${n}: ${term(A, v)} = ${R} ${l.b > 0 ? "-" : "+"} ${n} = ${next}`, next, op, "pindah_ruas", `supaya ${term(A, v)} sendirian, ${l.b > 0 ? "+" : "-"}${n} dihilangkan dengan operasi kebalikannya di kedua ruas`, { operand: n }));
    R = next;
  }
  if (A !== 1) {
    const x = c.result, inverse = round(1 / A);
    steps.push(Number.isInteger(inverse) && Math.abs(A) < 1
      ? step(`Kalikan kedua ruas dengan ${inverse}: ${v} = ${R} × ${inverse} = ${x}`, x, "kali", "isolasi_variabel", `${v} masih dibagi ${inverse}, kebalikannya dikali`, { operand: inverse })
      : step(`Bagi kedua ruas dengan ${A}: ${v} = ${R} ÷ ${A} = ${x}`, x, "bagi", "isolasi_variabel", `${v} masih dikali ${A}, kebalikannya dibagi`, { operand: A }));
  }
  if (!steps.length) steps.push(step(`${v} = ${c.result}`, c.result, null, "langsung", "nilainya sudah langsung terlihat"));
  return steps;
}

// ---- teori bilangan ----
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const powers = (factors) => factors.reduce((m, p) => m.set(p, (m.get(p) ?? 0) + 1), new Map());
const showPowers = (map) => [...map].sort((a, b) => a[0] - b[0]).map(([p, k]) => `${p}${k > 1 ? [...String(k)].map((d) => SUP[d]).join("") : ""}`).join(" × ") || "1";

function numberSteps(c) {
  const { type, list, factors } = c.meta;
  const maps = factors.map(powers);
  const steps = list.map((x, i) => step(`${x} = ${showPowers(maps[i])}`, x, "bagi", "faktorisasi_prima", "tiap angka dipecah dulu jadi faktor prima (dibagi bilangan prima sampai habis)"));
  if (type === "faktor") return steps;
  const chosen = new Map();
  for (const p of new Set(factors.flat())) {
    const ks = maps.map((m) => m.get(p) ?? 0);
    const k = type === "kpk" ? Math.max(...ks) : Math.min(...ks);
    if (k) chosen.set(p, k);
  }
  const rule = type === "kpk" ? "semua faktor prima, pakai pangkat terbesar" : "faktor prima yang dimiliki semua angka, pakai pangkat terkecil";
  const why = type === "kpk" ? "KPK harus bisa dibagi habis oleh semua angkanya, jadi tiap faktor diambil yang paling banyak" : "FPB harus bisa membagi semua angkanya, jadi cuma faktor bersama yang boleh diambil";
  steps.push(step(chosen.size ? `${type.toUpperCase()} → ${rule}: ${showPowers(chosen)} = ${c.result}` : `Tidak ada faktor prima yang sama, jadi FPB-nya 1`, c.result, "kali", type === "kpk" ? "pangkat_terbesar" : "pangkat_terkecil", why));
  return steps;
}

// ---- statistik ----
function statSteps(c) {
  const { type, list, sorted, name } = c.meta, n = list.length;
  if (type === "mean") {
    const total = sum(list);
    return [
      step(`Jumlahkan semua data: ${list.join(" + ")} = ${total}`, total, "tambah", "jumlah_data", "rata-rata butuh total dari seluruh data"),
      step(`Bagi dengan banyak data (${n}): ${total} ÷ ${n} = ${c.result}`, c.result, "bagi", "bagi_banyak_data", `rata-rata = total dibagi rata ke ${n} data`, { operand: n })
    ];
  }
  const order = step(`Urutkan datanya: ${sorted.join(", ")}`, null, null, "urutkan", "datanya harus diurutkan dulu");
  if (type === "median") {
    const a = sorted[(n - 1) >> 1], b = sorted[n >> 1];
    return [order, step(n % 2 ? `Ambil yang pas di tengah (urutan ke-${(n + 1) / 2}): ${c.result}` : `Datanya genap, jadi rata-ratakan dua yang di tengah: (${a} + ${b}) ÷ 2 = ${c.result}`, c.result, n % 2 ? null : "bagi", "nilai_tengah", "median artinya nilai yang posisinya di tengah")];
  }
  if (type === "modus") {
    const count = [...sorted.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map())];
    return [step(`Hitung kemunculannya: ${count.map(([x, k]) => `${x} (${k}×)`).join(", ")}`, null, null, "frekuensi", "modus dilihat dari seberapa sering tiap nilai muncul"),
      step(c.result === null ? "Semua muncul sekali, jadi tidak ada modus" : `Yang paling sering: ${c.formattedResult}`, c.result, null, "paling_sering", "modus artinya nilai yang paling sering muncul")];
  }
  return [order, step(`Ambil yang paling ${type === "min" ? "depan (terkecil)" : "belakang (terbesar)"}: ${c.result}`, c.result, null, "nilai_ekstrem", `${name} artinya nilai yang paling ${type === "min" ? "kecil" : "besar"}`)];
}

// ---- geometri ----
const FORMULAS = {
  "luas persegi": "sisi × sisi", "keliling persegi": "4 × sisi", "volume kubus": "sisi × sisi × sisi",
  "luas persegi panjang": "panjang × lebar", "keliling persegi panjang": "2 × (panjang + lebar)",
  "luas segitiga": "½ × alas × tinggi", "keliling segitiga": "sisi a + sisi b + sisi c", "volume balok": "panjang × lebar × tinggi",
  "luas lingkaran": "π × r² (r = jari-jari)", "keliling lingkaran": "2 × π × r (r = jari-jari)", "volume tabung": "π × r² × tinggi"
};
const WHY_SHAPE = {
  luas: "luas itu ukuran isi permukaannya, jadi ukurannya saling dikalikan", keliling: "keliling itu panjang seluruh tepinya, jadi sisi-sisinya dijumlahkan", volume: "volume itu isi ruangnya, jadi luas alas dikali tinggi"
};
function geometrySteps(c, raw) {
  const { what, shape, formula } = c.meta, key = `${what} ${shape}`;
  const why = key === "luas segitiga" ? "segitiga itu setengah dari persegi panjang dengan alas dan tinggi yang sama" : WHY_SHAPE[what];
  const steps = [step(`Rumus ${key} = ${FORMULAS[key]}`, null, null, "rumus", why)];
  if (shape === "lingkaran" || shape === "tabung") {
    if (/diameter/i.test(raw)) steps.push(step(`Yang diketahui diameter, jadi r = diameter ÷ 2 = ${c.meta.dims[0]}`, c.meta.dims[0], "bagi", "jari_jari", "rumusnya pakai jari-jari, yaitu setengah diameter"));
  }
  steps.push(step(`Masukkan angkanya: ${formula} = ${c.result}`, c.result, /[×]/.test(formula) ? "kali" : "tambah", "substitusi", "angka dari soal dimasukkan ke rumus"));
  return steps;
}

// ---- konversi, cerita, deret ----
function storySteps(c) {
  const m = c.meta, r = c.result;
  if (m.type === "konversi") {
    const up = m.factor >= 1, k = round(up ? m.factor : 1 / m.factor);
    return [step(`1 ${up ? m.from : m.to} = ${k} ${up ? m.to : m.from}`, k, null, "faktor_konversi", "itu patokan antar satuannya"),
      step(`${m.n} ${up ? "×" : "÷"} ${k} = ${r} ${m.to}`, r, up ? "kali" : "bagi", "konversi", up ? `pindah ke satuan yang lebih kecil, angkanya jadi lebih besar, jadi dikali` : `pindah ke satuan yang lebih besar, angkanya jadi lebih kecil, jadi dibagi`, { operand: k })];
  }
  if (m.type === "diskon") {
    const off = round(m.price * m.pct / 100);
    return [step(`Potongan = ${m.pct}% × ${m.price} = ${off}`, off, "kali", "hitung_persen", `diskon ${m.pct}% artinya dipotong ${m.pct} dari tiap 100`),
      step(`Harga bayar = ${m.price} - ${off} = ${r}`, r, "kurang", "kurangi_potongan", "diskon itu mengurangi harga awal")];
  }
  if (m.type === "untung") {
    const diff = round(m.sell - m.buy), p = round(Math.abs(diff) / m.buy * 100);
    return [step(`Selisih = ${m.sell} - ${m.buy} = ${diff}`, diff, "kurang", "selisih", "untung atau rugi dilihat dari harga jual dikurangi modal"),
      step(`Persentase = ${Math.abs(diff)} ÷ ${m.buy} × 100 = ${p}%`, p, "bagi", "hitung_persen", "persentasenya dibandingkan terhadap modal")];
  }
  if (m.type === "gerak") {
    if (m.ask === "jarak") return [step(`Jarak = kecepatan × waktu = ${m.v} × ${m.t} = ${r} km`, r, "kali", "rumus", "tiap jam menempuh sejauh kecepatannya, jadi dikali lama waktunya")];
    if (m.ask === "kecepatan") return [step(`Kecepatan = jarak ÷ waktu = ${m.d} ÷ ${m.t} = ${r} km/jam`, r, "bagi", "rumus", "kecepatan itu jarak yang ditempuh tiap satu jam")];
    return [step(`Waktu = jarak ÷ kecepatan = ${m.d} ÷ ${m.v} = ${r} jam`, r, "bagi", "rumus", "dicari berapa jam sampai jaraknya terpenuhi")];
  }
  if (m.type === "bagirata") return [step(`${m.total} ÷ ${m.people} = ${r} per ${m.who}`, r, "bagi", "bagi_rata", `dibagi rata berarti tiap ${m.who} dapat bagian yang sama`, { operand: m.people })];
  if (m.type === "satuan") {
    const each = round(m.total / m.a), label = m.money ? "Harga" : "Nilai";
    return [step(`${label} 1 ${m.item} = ${m.total} ÷ ${m.a} = ${each}`, each, "bagi", "cari_satuan", `cari dulu ${label.toLowerCase()} satu ${m.item}`, { operand: m.a }),
      step(`${m.b} ${m.item} = ${m.b} × ${each} = ${r}`, r, "kali", "kalikan_jumlah", `baru dikali jumlah yang ditanya`, { operand: m.b })];
  }
  // deret
  const { list, kind, step: d } = m, last = list.at(-1);
  return [step(kind === "beda" ? `Cari bedanya: ${list[1]} - ${list[0]} = ${d} (sama di tiap suku)` : `Cari rasionya: ${list[1]} ÷ ${list[0]} = ${d} (sama di tiap suku)`, d, kind === "beda" ? "kurang" : "bagi", "pola", "polanya harus ketemu dulu"),
    step(`Suku berikutnya = ${last} ${kind === "beda" ? "+" : "×"} ${d} = ${r}`, r, kind === "beda" ? "tambah" : "kali", "lanjutkan_pola", "pola yang sama diteruskan dari suku terakhir")];
}

const fallbackSteps = (c) => c.steps.map((s) => step(pretty(s), c.result, null, "langkah", "itu urutan pengerjaannya"));

function stepsFor(c, raw) {
  const type = c.meta?.type;
  if (type === "aritmatika") return arithmeticSteps(c.expression, c.meta);
  if (type === "aljabar") return equationSteps(c);
  if (type === "kpk" || type === "fpb" || type === "faktor") return numberSteps(c);
  if (["mean", "median", "modus", "min", "max"].includes(type)) return statSteps(c);
  if (type === "geometri") return geometrySteps(c, raw);
  return type ? storySteps(c) : fallbackSteps(c);
}

export function buildLastMath(c, rawExpression) {
  const raw = String(rawExpression ?? "").slice(0, 240);
  const orderedSteps = stepsFor(c, raw).map((s, i) => ({ stepNo: i + 1, beforeExpr: null, afterExpr: null, ...s }));
  const kategoriSoal = c.meta?.type === "aritmatika" && c.meta.percents.length ? "persen" : CATEGORY[c.meta?.type] ?? "aritmatika";
  return {
    ...c, kategoriSoal, rawExpression: raw, normalizedExpression: c.expression, orderedSteps,
    precedenceUsed: [...new Set(orderedSteps.map((s) => s.ruleApplied))],
    numbersInExpression: (c.expression.match(/\d+(?:\.\d+)?/g) ?? []).map(Number),
    timestamp: Date.now()
  };
}

export const doneWord = (op) => DONE[op] ?? "dihitung";
