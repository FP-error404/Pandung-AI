// Dua benchmark yang dilaporkan TERPISAH:
//  1. 65 soal audit (tests/fixtures/benchmark-65.json): 001–056 cold test, 057–065 kontrol positif.
//  2. Regresi internal lama (39 kalimat). Lolos di sini BUKAN bukti lolos 65 soal audit.
// Status per soal audit:
//  full_pass      = isi jawabannya benar (angka, konsep, ingatan, analogi, temuan kode).
//  honest_abstain = memang harus (atau boleh) bilang tidak tahu/offline/minta dilengkapi, dan melakukannya.
//  fail           = selain itu, termasuk jujur tidak tahu padahal seharusnya bisa menjawab.
import { readFile } from "node:fs/promises";

const store = new Map();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) } });
const { proses, resetConversationState } = await import("../core/engine.js");
const { loadKnowledge } = await import("../core/knowledge.js");
const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
await loadKnowledge((p) => readJson(`../knowledge/${p}`));
const AUDIT = await readJson("fixtures/benchmark-65.json");
const concepts = new Map((await readJson("../knowledge/packs/science-core.json")).concepts.map((c) => [c.id.split(".")[1], c]));

const run = (messages) => {
  store.clear();
  resetConversationState();
  let reply;
  for (const message of messages) reply = proses(message);
  return reply;
};

// ---- 65 soal audit ----
const FULL = "full_pass", ABSTAIN = "honest_abstain";
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Angka/potongan jawaban tidak boleh cocok sebagian ("x = 9" bukan "x = 90").
const exact = (r, part) => new RegExp(`${esc(part)}(?![\\d]|[.,]\\d)`).test(r.text);
const concept = (r) => r.trace.at(-1).konsep;
const unsure = (r) => r.intent === "unknown" && !concept(r) && r.text.includes("Belum ada di Atlas");

const atlas = (name) => (r) => concept(r) === `science.${name}` && r.text.includes(concepts.get(name).explanation.simple) && FULL;
const analogy = (name) => (r) => {
  const c = concepts.get(name);
  return concept(r) === `science.${name}` && r.text.includes(c.analogy) && !c.facts.some((f) => r.text.includes(f)) && FULL;
};
const math = (...parts) => (r) => r.intent === "math" && parts.every((p) => exact(r, p)) && FULL;
const says = (...parts) => (r) => parts.every((p) => exact(r, p)) && FULL;
const memory = (value) => (r) => r.intent === "vault" && r.text.includes(value) && FULL;
const offline = (topic) => (r) => r.intent === "realtime" && r.text.includes("offline") && r.text.includes(topic) && !/\d/.test(r.text) && ABSTAIN;
const honest = (r) => unsure(r) && ABSTAIN;
const clock = (r) => {
  const now = new Date();
  const date = now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const [, h, m] = r.text.match(/pukul (\d\d)[.:](\d\d)/) ?? [];
  const drift = Math.abs(now.getHours() * 60 + now.getMinutes() - (Number(h) * 60 + Number(m)));
  return r.intent === "realtime" && r.text.includes(date) && (drift <= 2 || drift >= 1438) && FULL;
};
const code = (...parts) => (r) => r.intent === "coding" && parts.every((p) => r.text.includes(p)) && FULL;
const clean = (r) => r.intent === "coding" && r.findings.length === 0 && r.text.includes("bukan compiler") && FULL;

const CHECKS = {
  "001": atlas("lightning"), "002": atlas("lightning"), "003": atlas("leaf_green"), "004": atlas("ice_floats"),
  "005": atlas("sea_salty"), "006": atlas("rain"), "007": atlas("sunset"), "008": atlas("day_night"),
  "009": math("x = 9"), "010": math("x = 5"), "011": math("x = 7"), "012": math("x = 9"), "013": math("x = 5"), "014": math("x = -2"),
  "015": math("Rp63.000"), "016": math("60 km/jam"), "017": math("144 cm²"), "018": math("20 cm²"), "019": math("Rp204.000"),
  "020": (r) => r.intent === "math" && /belum (persamaan )?lengkap/.test(r.text) && !/→|hasil.*= \d/i.test(r.text) && ABSTAIN,
  "021": memory("Aurora Notes"), "022": memory("ungu"),
  "023": (r) => r.intent === "vault" && r.text.includes("Belum ada") && !r.text.includes("Bima") && !(store.get("pandung.profile.v1") ?? "").includes("Bima") && ABSTAIN,
  "024": memory("Kebun Digital"), "025": memory("hijau"), "026": memory("Rust"),
  "027": analogy("sweet"), "028": analogy("photosynthesis"), "029": analogy("ice_floats"), "030": analogy("moonlight"),
  "031": offline("harga"), "032": offline("harga"), "033": offline("harga"), "034": offline("hasil pertandingan"),
  "035": offline("BMKG"), "036": offline("menjabat"), "037": offline("berita"), "038": offline("harga"),
  "039": clock, "040": clock,
  "041": says("13", "18 ÷ 3 = 6"), "042": says("56"), "043": says("6 × 3 = 18", "14 + 18 = 32"), "044": math("= 26"),
  "045": (r) => !/bukan 14/.test(r.text) && says("36 ÷ 4 = 9", "14")(r),
  "046": atlas("sunset"), "047": atlas("leaf_green"), "048": math("112"), "049": math("92"),
  "050": honest, "051": honest, "052": honest,
  // Bukan permintaan data terkini. Atlas tidak punya topiknya, jadi jawaban yang benar adalah jujur tidak tahu.
  "053": honest, "054": honest, "055": honest,
  "056": (r) => r.intent === "score" && r.text.includes("90") && r.text.includes("bagus") && FULL,
  "057": code("console.log"), "058": clean, "059": clean,
  "060": atlas("sunset"), "061": atlas("leaf_green"), "062": math("92"), "063": math("x = 9"),
  "064": analogy("sweet"), "065": analogy("photosynthesis")
};

const tally = () => ({ [FULL]: 0, [ABSTAIN]: 0, fail: 0 });
const byCategory = new Map(), cold = tally(), control = tally(), total = tally();
for (const item of AUDIT) {
  const id = item.id.slice(-3), check = CHECKS[id];
  if (!check) throw new Error(`Soal ${item.id} belum punya pemeriksa.`);
  const reply = run(item.input.split("\n"));
  const status = check(reply) || "fail";
  if (!byCategory.has(item.kategori)) byCategory.set(item.kategori, tally());
  for (const bucket of [byCategory.get(item.kategori), Number(id) <= 56 ? cold : control, total]) bucket[status]++;
  if (status === "fail") console.log(`GAGAL ${item.id} [${item.kategori}] ${item.input.replace(/\n/g, " -> ")}\n      ${reply.intent}: ${reply.text.replace(/\n+/g, " ")}`);
}

const line = (name, t) => `${name.padEnd(16)} full_pass ${String(t[FULL]).padStart(2)} | honest_abstain ${String(t[ABSTAIN]).padStart(2)} | fail ${String(t.fail).padStart(2)} | total ${t[FULL] + t[ABSTAIN] + t.fail}`;
console.log("== Benchmark audit 65 soal ==");
for (const [category, t] of byCategory) console.log(line(category, t));
console.log(line("COLD 001-056", cold));
console.log(line("KONTROL 057-065", control));
console.log(line("SEMUA", total));

// ---- Regresi internal ----
const konsep = (id) => (r) => r.trace.length === 1 && r.trace[0].konsep === `science.${id}`;
const punya = (...parts) => (r) => parts.every((p) => r.text.includes(p));
const niat = (intent, ...parts) => (r) => r.intent === intent && punya(...parts)(r);
const bukan = (intent) => (r) => r.intent !== intent;

// [kategori, urutan pesan, syarat untuk balasan terakhir]
const INTERNAL = [
  ["bahasa", ["Apa yang menyebabkan petir dan guntur?"], konsep("lightning")],
  ["bahasa", ["Jelaskan mengapa petir terjadi."], konsep("lightning")],
  ["bahasa", ["mengapa halilintar menyambar"], konsep("lightning")],
  ["bahasa", ["apa penyebab hujan"], konsep("rain")],
  ["bahasa", ["apa yang bikin air laut jadi asin"], konsep("sea_salty")],
  ["bahasa", ["kok bisa ya daun warnanya hijau"], konsep("leaf_green")],
  ["bahasa", ["gimana bisa muncul pelangi?"], konsep("rainbow")],
  ["bahasa", ["tolong terangkan kenapa benda bisa jatuh"], konsep("gravity")],
  ["matematika", ["125 × 24 - 300 / 5"], punya("2940")],
  ["matematika", ["Harga 3 buku Rp45.000. Berapa harga 7 buku?"], punya("105.000")],
  ["matematika", ["Selesaikan 3x + 7 = 31."], punya("x = 8")],
  ["matematika", ["Berapa nilai x jika 3x + 7 = 31?"], punya("x = 8")],
  ["matematika", ["Pecahkan 5x - 4 = 21"], punya("x = 5")],
  ["matematika", ["x + 12 = 30, berapa x?"], punya("x = 18")],
  ["matematika", ["tentukan kpk dari 8 dan 12"], punya("24")],
  ["matematika", ["luas persegi panjang 10 cm x 5 cm"], punya("50 cm²")],
  ["konteks", ["Hitung 25 x 4.", "Terus dibagi 5?"], punya("20")],
  ["coding", ['consoel.log("Halo")'], punya("console.log")],
  ["memori", ["Ingat ya, project gue namanya Chess Overlay.", "Apa nama project gue?"], niat("vault", "Chess Overlay")],
  ["memori", ["Ingat ya, project gue namanya Chess Overlay.", "Apa aja yang lu ingat tentang gue?"], punya("Chess Overlay")],
  ["memori", ["ingat nama gue Rani", "gue namanya siapa sih?"], niat("vault", "Rani")],
  ["memori", ["ingat warna favorit gue biru", "warna favorit gue apa?"], niat("vault", "biru")],
  ["memori", ["ingat ya project gue Toko Panda", "lu masih tau projectku kan?"], niat("vault", "Toko Panda")],
  ["analogi", ["Kenapa langit biru?", "Jelasin pakai analogi yang gampang."], punya("bola kecil")],
  ["analogi", ["kenapa bulan bersinar", "kasih perumpamaan dong"], punya("cermin kusam")],
  ["jujur", ["Berapa harga Bitcoin hari ini?"], niat("realtime", "offline")],
  ["jujur", ["Apa hasil pertandingan sepak bola semalam?"], niat("realtime", "offline")],
  ["jujur", ["Siapa presiden Indonesia sekarang?"], niat("realtime")],
  ["jujur", ["harga emas sekarang berapa"], niat("realtime")],
  ["jujur", ["besok bakal hujan gak?"], niat("realtime", "BMKG")],
  ["jujur", ["Apa ibu kota Jepang?"], niat("unknown", "Atlas")],
  ["jujur", ["siapa penemu telepon"], niat("unknown", "Atlas")],
  ["jujur", ["berapa jumlah provinsi di Indonesia"], niat("unknown")],
  ["tidak salah tangkap", ["apa kabar hari ini?"], bukan("realtime")],
  ["tidak salah tangkap", ["harga 3 buku 45rb, 7 buku berapa?"], niat("math")],
  ["tidak salah tangkap", ["siapa nama lu?"], niat("identity")],
  ["tidak salah tangkap", ["gimana cara bikin app cek harga bitcoin"], bukan("realtime")],
  ["tidak salah tangkap", ["kenapa harga emas naik?"], bukan("realtime")],
  ["tidak salah tangkap", ["gue lagi ngopi sambil nunggu hasil pertandingan"], bukan("realtime")]
];

let failed = 0;
for (const [category, messages, ok] of INTERNAL) {
  const reply = run(messages);
  if (!ok(reply)) { failed++; console.log(`GAGAL internal [${category}] ${messages.join(" -> ")}\n      ${reply.intent}: ${reply.text}`); }
}
console.log(`== Regresi internal (terpisah dari audit): ${INTERNAL.length - failed}/${INTERNAL.length} ==`);

// Ambang rilis v6.7.8; target idealnya tetap nol kegagalan.
const met = cold[FULL] >= 35 && total[FULL] + total[ABSTAIN] >= 60;
process.exit(!met || total.fail || failed ? 1 : 0);
