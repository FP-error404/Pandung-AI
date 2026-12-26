// Benchmark tetap: kalimat dari laporan uji v6.7.6 plus variasinya. Jalankan tiap versi baru.
// Ini BUKAN 65 soal asli penguji (daftar lengkapnya belum ada di repo).
import { readFile } from "node:fs/promises";

const store = new Map();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) } });
const { proses, resetConversationState } = await import("../core/engine.js");
const { loadKnowledge } = await import("../core/knowledge.js");
await loadKnowledge(async (p) => JSON.parse(await readFile(new URL(`../knowledge/${p}`, import.meta.url), "utf8")));

const konsep = (id) => (r) => r.trace.length === 1 && r.trace[0].konsep === `science.${id}`;
const punya = (...parts) => (r) => parts.every((p) => r.text.includes(p));
const niat = (intent, ...parts) => (r) => r.intent === intent && punya(...parts)(r);
const bukan = (intent) => (r) => r.intent !== intent;

// [kategori, urutan pesan, syarat untuk balasan terakhir]
const CASES = [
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

const score = new Map();
let failed = 0;
for (const [category, messages, ok] of CASES) {
  store.clear();
  resetConversationState();
  let reply;
  for (const message of messages) reply = proses(message);
  const passed = ok(reply);
  const [done, total] = score.get(category) ?? [0, 0];
  score.set(category, [done + passed, total + 1]);
  if (!passed) { failed++; console.log(`GAGAL [${category}] ${messages.join(" -> ")}\n      ${reply.intent}: ${reply.text}`); }
}
for (const [category, [done, total]] of score) console.log(`${category}: ${done}/${total}`);
console.log(`Benchmark: ${CASES.length - failed}/${CASES.length}`);
process.exit(failed ? 1 : 0);
