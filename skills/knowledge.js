import { getConcepts } from "../core/knowledge.js";
import { pick, isSerious } from "../core/personality.js";
// Pengetahuan lokal yang ditulis manual.
export const FACTS = {
  javascript: "JavaScript adalah bahasa pemrograman yang membuat halaman web interaktif. Jalan di browser, juga di server lewat Node.js.",
  html: "HTML adalah bahasa markup untuk menyusun struktur halaman web: judul, paragraf, tombol, form.",
  css: "CSS mengatur tampilan halaman web: warna, ukuran, tata letak, animasi.",
  python: "Python adalah bahasa pemrograman bersintaks ringkas, sering dipakai untuk otomasi, data, dan web.",
  variabel: "Variabel adalah nama untuk menyimpan nilai, contoh: let umur = 20;",
  function: "Function adalah blok kode bernama yang bisa dipanggil berulang, contoh: function sapa() {}",
  array: "Array adalah daftar berurutan, contoh: [\"a\", \"b\"]. Indeksnya mulai dari 0.",
  loop: "Loop mengulang kode selama syaratnya terpenuhi, contoh: for dan while.",
  api: "API adalah antarmuka supaya satu program bisa memakai fitur program lain.",
  llm: "LLM adalah model bahasa besar yang dilatih dari banyak teks. Pandung bukan LLM.",
  pwa: "PWA adalah web yang bisa di-install dan bisa jalan offline."
};

const ASKS = [
  /\b(?:apa itu|apa sih|apaan itu|(?:jelasin|jelaskan|pengertian)(?:\s+(?:apa\s+(?:itu|sih)|itu|soal|tentang))?)\s+([a-z]+)/,
  /\b([a-z]+)\s+(?:itu\s+apa|apaan)\b/
];

export function findTopic(input) {
  const text = String(input).toLowerCase();
  return ASKS.map((pattern) => text.match(pattern)?.[1]).find((topic) => topic && Object.hasOwn(FACTS, topic)) ?? null;
}

// ---- Knowledge Atlas ----
const SYN = { knp: "kenapa", knpa: "kenapa", knapa: "kenapa", napa: "kenapa", mengapa: "kenapa", kok: "kenapa", gmn: "gimana", gmna: "gimana", bagaimana: "gimana", aer: "air", lautan: "laut", samudra: "laut", samudera: "laut", mendidih: "didih", ngambang: "mengapung", terapung: "mengapung", tanaman: "tumbuhan", guntur: "petir", geledek: "petir", halilintar: "petir", gledek: "petir", kilat: "petir", kilatan: "petir", nyamber: "nyambar", samber: "nyambar", disambar: "nyambar", tersambar: "nyambar", bianglala: "pelangi", dedaunan: "daun", ijo: "hijau", oranye: "jingga", orange: "jingga", orens: "jingga", kemerahan: "merah", kemerah: "merah", berhembus: "bertiup", hembus: "bertiup", sore: "senja", petang: "senja", rembulan: "bulan", lemes: "lemas", ujan: "hujan", bs: "bisa", klo: "kalau" };
const CUES = new Set(["kenapa", "apa", "apaan", "gimana", "jelasin", "jelaskan", "proses", "pengertian", "penyebab", "sebab", "alasan", "terangkan", "terangin", "asal", "datang", "datangnya", "asalnya"]);
const STOP = new Set([...CUES, ..."terbentuk muncul sih dong deh ya yah yak gaes bre lur nih itu ini bisa dapat yang warna berwarna rasanya rasa terasa terjadi ada dan di ke saat setelah sesudah waktu pas tiba lalu terus c derajat celsius lengkap lengkapnya detail singkat aja tolong coba banget bro menyebabkan penyebab disebabkan membuat bikin mula alasannya terjadinya munculnya sama sebenarnya sebenernya kenapasih jadi menyambar nyambar tampak terlihat kelihatan keliatan nampak berubah mengalami tetap sendiri usul dari mana darimana kalau sm y selalu sering emang memang gulita".split(" ")]);
// Frasa sehari-hari disamakan dulu dengan istilah pack.
const PHRASES = [
  // Pembuka "gue mau nanya, ..." bukan bagian dari topik.
  [/^(?:(?:eh|bro|bre|kak|min|woi) )*(?:(?:gue|gua|gw|aku|saya) )?(?:(?:mau|mo|pengen|izin) )?(?:nanya|tanya)(?: (?:dong|nih|ya))? /g, ""],
  [/\b(?:tidak|nggak|ngga|gak|ga|enggak) (?:bisa |mau )?tenggelam\b/g, "mengapung"],
  [/\b(?:ada )?di (?:atas|permukaan) (?:permukaan )?air\b/g, "mengapung di air"],
  [/\b(?:matahari )?(?:terbenam|tenggelam)(?= (?:warna|jingga|merah|oranye))/g, "senja"],
  [/\bgimana (?:cara|caranya) (?:bisa|kok)\b/g, "kenapa bisa"],
  [/\bbikin makan(?:an(?:nya)?)? sendiri\b/g, "membuat makanan"]
];
// Kata sah yang mirip istilah pack; jangan dianggap typo.
const REAL = new Set(["hutan", "hujat", "lagi", "laun"]);

const plainWords = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/([aiueo])\1+\b/g, "$1").trim();
const words = (text) => PHRASES.reduce((t, [re, to]) => t.replace(re, to), plainWords(text)).split(" ").filter(Boolean).map((w) => SYN[w] ?? w).map(root);
// "warnanya", "terjadinya", "petirnya": akhiran -nya tidak mengubah topik.
function root(w) {
  if (w.length < 6 || !w.endsWith("nya")) return w;
  const base = w.slice(0, -3);
  return SYN[base] ?? base;
}
const content = (list) => [...new Set(list.filter((w) => !STOP.has(w)))];

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    row = next;
  }
  return row[b.length];
}

let cache = null;
function index() {
  const list = getConcepts();
  if (cache?.list === list) return cache;
  const docs = list.map((concept) => ({ concept, aliases: concept.aliases.map((a) => content(words(a))), context: new Set(words((concept.context ?? []).join(" "))) }));
  const df = new Map();
  for (const d of docs) for (const t of new Set(d.aliases.flat())) df.set(t, (df.get(t) ?? 0) + 1);
  const extra = new Set(docs.flatMap((d) => [...d.context]));
  return (cache = { list, docs, df, extra, weight: (t) => Math.log(1 + list.length / (df.get(t) ?? 0.5)) });
}

function search(all) {
  const { docs, df, extra, weight } = index();
  let query = content(all).map((t) => (df.has(t) || extra.has(t) || REAL.has(t) || t.length < 4) ? t
    : [...df.keys()].find((v) => v[0] === t[0] && distance(t, v) <= (t.length >= 8 ? 2 : 1)) ?? t);
  if (!query.length) return null;
  // "penyebab petir dan guntur" jadi satu kata "petir" setelah sinonim.
  query = [...new Set(query)];
  const sum = (list) => list.reduce((n, t) => n + weight(t), 0);
  let best = null;
  for (const { concept, aliases, context } of docs) {
    for (const alias of aliases) {
      const hit = alias.filter((t) => query.includes(t));
      // Kata konteks milik konsep ini tidak dihitung sebagai kata asing.
      const asked = query.filter((t) => hit.includes(t) || !context.has(t));
      const score = hit.length ? (sum(hit) / sum(alias)) * (sum(hit) / sum(asked)) : 0;
      // Seri: konsep yang menjelaskan lebih banyak kata pertanyaan yang menang.
      if (score > (best?.score ?? 0) || (score && score === best?.score && hit.length > best.hits)) best = { concept, score, hits: hit.length };
    }
  }
  // Tanpa kata tanya, hanya kecocokan penuh yang diterima.
  const min = all.some((w) => CUES.has(w)) || all.join(" ").includes("dari mana") ? 0.7 : 0.99;
  return best && best.score >= min ? { concept: best.concept, score: Number(best.score.toFixed(2)) } : null;
}

const FOLLOW = /^(?:(?:jelasin|jelaskan|coba|kasih|beri|berikan|pakai|pake|apa|ada)\s+)*(?:(?:yang|dengan)\s+)?(?:lebih\s+)?(?:lengkap|detail|panjang|singkat|simpel|pendek|gampang|mudah|lagi|kenapa bisa|contoh analogi|contoh|analogi|perumpamaan|perbandingan|ibarat|bandingkan|bandingin|bahasa anak kecil|akibat|lanjut)(?:nya)?(?:\s+(?:dong|aja|deh|sih|bre|lur|begitu|gitu|sehari|hari|dengan|sesuatu|gampang|sederhana|simpel|yang))*$/;
const DEPTHS = [["analogi", /contoh|analogi|banding|perumpamaan|ibarat|gampang|mudah|anak kecil|anak sd/], ["singkat", /singkat|simpel|pendek/], ["akibat", /akibat/], ["lanjut", /lanjut/], ["lengkap", /lengkap|detail|panjang/]];
// Pertanyaan dengan "tidak": tawarkan versi positifnya, jangan dijawab seolah sama.
export function nearMiss(input) {
  const all = words(input);
  const rest = all.filter((w) => !["tidak", "nggak", "gak", "bukan"].includes(w));
  return rest.length < all.length ? search(rest)?.concept.aliases[0] ?? null : null;
}
let last = null;
export const atlasSize = () => getConcepts().length;
export const resetAtlas = () => { last = null; };
// Hanya ID konsep yang disimpan; isinya diambil lagi dari Atlas saat dipakai.
export const snapshotAtlas = () => last && { ...last };
export const restoreAtlas = (saved) => { last = saved; };

// Buang ekor permintaan ("... jelaskan lebih lengkap") sebelum retrieval.
const TAIL = /(?:[?.!,;]\s*|\s+)(?:(?:tolong|coba)\s+)?(?:(?:jelasin|jelaskan)(?:\s+(?:yang|secara|dengan|pakai|pake|lebih|lengkap|detail|singkat|simpel|gampang|analogi|perumpamaan|dong|ya))*|(?:(?:kasih|beri|berikan|dengan|pakai|pake)\s+(?:contoh\s+)?|(?=analogi|perumpamaan))(?:analogi|perumpamaan|ibarat|perbandingan)(?:nya)?(?:\s+(?:yang\s+)?(?:gampang|sederhana|simpel))?|(?:yang\s+)?lebih\s+(?:lengkap|detail|singkat|gampang))(?:\s+(?:dong|ya|bro|bre))*[\s?.!]*$/i;
export function findAtlas(input, previousIntent) {
  const all = words(input);
  const text = all.join(" ");
  const depth = DEPTHS.find(([, re]) => re.test(text))?.[0] ?? "normal";
  if (previousIntent === "knowledge" && last && FOLLOW.test(text)) {
    const concept = getConcepts().find((c) => c.id === last.id);
    if (concept) return { concept, score: last.score, depth: depth === "normal" ? "lengkap" : depth };
  }
  const found = search(words(String(input).replace(TAIL, "")));
  return found && { ...found, depth, question: String(input) };
}

const STYLE = {
  badung: [["Nah, ini gue tau.", "Gas, gue bongkar.", "Dengerin nih, bre."], ["Udah, nambah pinter dikit lu.", "Kalau kurang, bilang \"jelasin lengkapnya\".", "Sains, bre."]],
  gaul: [["Oke, jadi gini.", "Simpelnya gini ya.", "Nih penjelasannya."], ["Kebayang kan?", "Mau versi lengkap? Bilang aja.", "Gitu deh."]],
  sopan: [["Baik, berikut penjelasannya.", "Pertanyaan yang bagus.", "Izinkan saya menjelaskan."], ["Semoga membantu.", "Silakan bertanya bila ingin lebih rinci.", "Demikian penjelasannya."]],
  jawa: [["Ngene lho, Lur.", "Oke, tak jelasne.", "Rungokno ya."], ["Mugo cetha, ya.", "Yen kurang, takon maneh.", "Ngono kuwi, Lur."]]
};

// Sebagian pertanyaan menyorot satu sisi (mis. suara guntur); jawab sisi itu kalau pack punya.
const angleOf = (concept, question) => {
  const asked = plainWords(question ?? "").split(" ");
  return concept.angles?.find((angle) => angle.words.some((w) => asked.includes(w)))?.text;
};
export function composeAnswer(hit, mode) {
  last = { id: hit.concept.id, score: hit.score, depth: hit.depth };
  const { concept, depth, question } = hit;
  const { simple, detailed } = concept.explanation;
  const next = getConcepts().find((c) => c.id === concept.related?.[0]);
  const body = depth === "singkat" ? simple
    // Analogi diminta: pakai analoginya, atau bilang terus terang belum ada (jangan diganti fakta/rumus).
    : depth === "analogi" ? (concept.analogy ? `${simple}\nIbaratnya: ${concept.analogy}.` : `Analoginya belum ada di Atlas. Versi gampangnya: ${simple}`)
    : depth === "akibat" ? `Catatan khusus soal akibatnya belum ada. Yang gue punya: ${concept.facts.join(" ")}`
    : depth === "lanjut" ? (next ? `Yang nyambung: coba tanya “${next.aliases[0]}?”` : "Belum ada topik sambungannya di Atlas.")
    : depth === "lengkap" ? `${detailed}\n\n${concept.facts.map((f) => `• ${f}`).join("\n")}`
    : `${simple} ${angleOf(concept, question) ?? concept.facts[0]}`;
  if (isSerious()) return body;
  const style = Object.hasOwn(STYLE, mode) ? mode : "badung";
  return [pick(STYLE[style][0], `atlas-open:${style}`), body, pick(STYLE[style][1], `atlas-close:${style}`)].join("\n\n");
}
