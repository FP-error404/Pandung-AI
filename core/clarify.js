// Klarifikasi & follow-up: semua isi jawaban diambil dari konteks (trace hitungan, konsep Atlas, temuan kode).
import { memory } from "./memory.js";
import { pick } from "./personality.js";
import { calculateMath } from "../skills/math.js";
import { snapshotAtlas } from "../skills/knowledge.js";
import { getConcepts } from "./knowledge.js";

const OPS = { "^": "pangkat", "*": "kali", "/": "bagi", "+": "tambah", "-": "kurang" };
const TIER = { pangkat: 3, kali: 2, bagi: 2, tambah: 1, kurang: 1 };
const tight = (s) => String(s).replace(/\s+/g, "");
const groups = (expression) => tight(expression).match(/\([^()]*\)/g) ?? [];

// Disusun dari langkah yang dicatat parser, jadi urutannya sama dengan evaluasi asli.
export function traceMath({ expression, steps }) {
  let current = tight(expression);
  const trace = steps.map((detail) => {
    const [left, value] = detail.split(" = ");
    const symbol = detail.match(/^\S+ ([-+*/^]) \S+ = /)?.[1];
    const before = current, key = tight(left);
    current = current.includes(`(${key})`) ? current.replace(`(${key})`, value) : current.replace(key, value);
    return { op: OPS[symbol] ?? null, detail, expressionBefore: before, expressionAfter: current, value };
  });
  const first = trace[0];
  const inside = first?.op && groups(expression).some((g) => g.includes(tight(first.detail.split(" = ")[0])));
  const peer = first?.op && trace.some((s) => s.op && s.op !== first.op && TIER[s.op] === TIER[first.op]);
  const firstOp = inside ? "kurung" : peer ? "kiri_ke_kanan" : first?.op ?? null;
  const precedenceNote = firstOp === "kiri_ke_kanan" ? "operasi setingkat dikerjakan dari kiri" : "kurung, pangkat, kali/bagi, lalu tambah/kurang";
  return { normalizedExpression: expression, firstOp, trace, precedenceNote, numbers: (expression.match(/\d+(?:\.\d+)?/g) ?? []).map(Number) };
}

const clean = (s) => String(s).toLowerCase().replace(/[?!]|[.,-](?!\d)/g, " ").replace(/\b(bre|bro|dong|ya|sih|deh|lur|nih|tuh|bang)\b/g, " ").replace(/\s+/g, " ").trim();
const RULES = [
  ["order", /^(?=.*\bdulu\b)(?=.*\b(bukannya|bukan|kan|mana|kok|bener|jadi|harusnya|mestinya)\b)(?=.*(kurung|pangkat|eksponen|kali|bagi|tambah|kurang|mana))/],
  ["meaning", /^(?:maksud(?:nya)? error(?: ini| itu)?(?:nya)?|kok bisa error|kenapa (?:bisa )?error|yang salah (?:mana|apa)(?:nya)?)$/],
  ["line", /^(?:(?:di )?baris (?:mana|berapa)(?: yang salah)?)$/],
  ["fix", /^(?:cara (?:benerin|fix|benarkan|perbaiki)(?:nya)?(?: gimana)?|(?:gimana )?(?:benerin|fix|perbaiki)(?:nya)?(?: gimana)?)$/],
  ["steps", /^(?:(?:kenapa|kok) (?:(?:bisa|jadi|hasilnya|dapat|dapet|segitu|gitu)(?: |$))+(?:-?[\d.,]+)?|(?:kenapa|kok) -?[\d.,]+|(?:gimana )?(?:caranya|langkahnya|langkah langkahnya)(?: gimana)?|step by step|dari mana(?: angka| asal)?(?: -?[\d.,]+)?(?: nya)?)$/],
  ["doubt", /^(?:(?:lu |kamu )?yakin(?: (?:gak|ga|nggak|tidak) salah| bener| benar)?|beneran|salah (?:gak|ga|nggak)|(?:coba )?(?:cek|hitung) (?:lagi|ulang)|masa|(?:lho |loh )?kok gitu)$/],
  ["example", /^(?:(?:kasih )?(?:contoh|analogi)(?:nya)?(?: apa| gimana)?)$/],
  ["simple", /^(?:(?:gue |gua |aku |saya )?(?:(?:masih )?(?:gak|ga|nggak|tidak|belum) (?:paham|ngerti)|maksudnya|(?:bahasa )?(?:gampang|simpel)(?:nya)?|singkat(?:nya)?|terlalu ribet|ribet)(?: (?:gampangnya|simpelnya|apa|aja|gimana))*)$/]
];
const CLAIMS = [["kurung", /kurung/], ["pangkat", /pangkat|eksponen/], ["kali", /\b(?:per|di)?kali(?:an)?\b/], ["bagi", /\b(?:di)?bagi\b|pembagian/], ["tambah", /\b(?:pen|di)?tambah(?:an)?\b/], ["kurang", /\b(?:di)?kurang(?:i|an)?\b|pengurangan/]];
const TOPICS = { math: "math", explain: "math", knowledge: "knowledge", coding: "coding", codeask: null, problem: null, unknown: null, opinion: null, opinion_followup: null };

const VOICES = {
  santai: {
    yes: ["Iya, {first} dulu", "Yoi, {first} duluan", "Betul bre, yang jalan pertama {first}"],
    no: ["Bukan {claim} bre, di {expr} yang dulu {first}", "Eits, belum {claim}. Buat {expr}, {first} dulu", "Hampir, tapi {expr} mulainya dari {first}, bukan {claim}"],
    steps: ["Gini jalannya {expr}, mulai dari {first}", "Gue bongkar {expr}, pertama {first}", "Buat {expr}, {first} dikerjain dulu"],
    doubt: ["Udah gue hitung ulang {expr}, tetap sama. Mulai dari {first}", "Gue cek lagi {expr}, aman. Pertama {first}", "Yakin, {expr} gue verifikasi ulang: {first} dulu"],
    plain: ["Gini langkah {expr}", "Urutan buat {expr}", "Nih rincian {expr}"],
    then: ["Lalu", "Terus", "Abis itu"], end: ["Hasilnya", "Jadinya", "Ketemu"],
    idea: ["Gampangnya soal “{topic}”", "Gini deh soal “{topic}”", "Versi santai “{topic}”"],
    code: ["Dari kode tadi", "Balik ke temuan tadi", "Yang gue tangkep tadi"], none: "Belum ada temuan spesifik. Tempel kode atau error-nya, bre."
  },
  formal: {
    yes: ["Benar, {first} didahulukan", "Tepat, urutan pertama adalah {first}", "Betul, pengerjaan diawali {first}"],
    no: ["Kurang tepat. Pada {expr}, yang didahulukan adalah {first}, bukan {claim}", "Bukan {claim}; ekspresi {expr} diawali {first}", "Perlu dikoreksi: pada {expr}, {first} dikerjakan sebelum {claim}"],
    steps: ["Perhitungan {expr} diawali {first}", "Berikut urutan {expr}, dimulai dari {first}", "Untuk {expr}, tahap pertama adalah {first}"],
    doubt: ["Sudah diperiksa ulang, {expr} tetap sama. Diawali {first}", "Verifikasi ulang {expr} selesai. Tahap pertama {first}", "Hasil {expr} konsisten setelah dicek. Dimulai dari {first}"],
    plain: ["Berikut langkah {expr}", "Rincian penyelesaian {expr}", "Urutan pengerjaan {expr}"],
    then: ["Kemudian", "Selanjutnya", "Setelah itu"], end: ["Hasilnya", "Diperoleh", "Hasil akhirnya"],
    idea: ["Penjelasan sederhana mengenai “{topic}”", "Mengenai “{topic}”", "Secara ringkas, “{topic}”"],
    code: ["Berdasarkan pemeriksaan kode sebelumnya", "Merujuk temuan sebelumnya", "Dari hasil pemeriksaan tadi"], none: "Belum ada temuan spesifik. Silakan kirim kode atau pesan error-nya."
  },
  sopan: {
    yes: ["Iya Kak, {first} dulu", "Betul Kak, mulai dari {first}", "Tepat Kak, {first} didahulukan"],
    no: ["Maaf Kak, bukan {claim}. Di {expr} yang dulu {first}", "Belum tepat Kak, {expr} diawali {first}, bukan {claim}", "Sedikit koreksi Kak: di {expr}, {first} dulu, baru yang lain"],
    steps: ["Begini Kak, {expr} mulai dari {first}", "Saya uraikan {expr} ya Kak, pertama {first}", "Untuk {expr}, Kak, awali dengan {first}"],
    doubt: ["Sudah saya cek ulang Kak, {expr} tetap sama. Mulai {first}", "Saya hitung lagi {expr}, aman Kak. Pertama {first}", "Iya Kak, {expr} sudah diverifikasi: {first} dulu"],
    plain: ["Begini langkah {expr} Kak", "Rincian {expr} Kak", "Urutan {expr}, Kak"],
    then: ["Lalu", "Kemudian", "Setelah itu"], end: ["Hasilnya", "Jadi", "Diperoleh"],
    idea: ["Gampangnya soal “{topic}”, Kak", "Begini Kak soal “{topic}”", "Singkatnya “{topic}”"],
    code: ["Dari kode tadi Kak", "Merujuk temuan tadi", "Yang tadi saya temukan"], none: "Belum ada temuan spesifik Kak. Boleh kirim kode atau error-nya."
  },
  jawa: {
    yes: ["Iyo, {first} dhisik", "Bener Lur, sing disik {first}", "Pas, diwiwiti {first}"],
    no: ["Dudu {claim} Lur, ning {expr} sing dhisik {first}", "Durung {claim}. {expr} diwiwiti {first}", "Keliru sithik: {expr} kuwi {first} dhisik, dudu {claim}"],
    steps: ["Ngene Lur, {expr} diwiwiti {first}", "Tak udhari {expr}, sepisan {first}", "Kanggo {expr}, {first} dhisik"],
    doubt: ["Wis tak itung maneh {expr}, tetep padha. Wiwit {first}", "Tak cek maneh {expr}, aman. Sepisan {first}", "Yakin Lur, {expr}: {first} dhisik"],
    plain: ["Ngene carane {expr}", "Urutane {expr}", "Iki rinciane {expr}"],
    then: ["Terus", "Banjur", "Sakwise kuwi"], end: ["Asile", "Dadine", "Ketemu"],
    idea: ["Gampange bab “{topic}”", "Ngene lho bab “{topic}”", "Cekake “{topic}”"],
    code: ["Saka kode mau", "Bali menyang temuan mau", "Sing tak temokake mau"], none: "Durung ana temuan. Kirim kode utawa error-e ya, Lur."
  }
};

const pretty = (s) => String(s).replace(/\*/g, "×").replace(/\//g, "÷");
const say = (tone, key, slots = {}) => pick(VOICES[tone][key], `clarify:${tone}:${key}`).replace(/\{(\w+)\}/g, (_, name) => slots[name]);
const NAMES = { kiri_ke_kanan: "kiri ke kanan" };

function mathReply(type, text, math, tone) {
  const info = traceMath(math);
  const claim = type === "order" ? CLAIMS.find(([, re]) => re.test(text))?.[0] ?? null : null;
  const first = info.trace[0];
  const named = info.firstOp === "kiri_ke_kanan" ? `${NAMES.kiri_ke_kanan} (${first.op})` : info.firstOp;
  const right = claim === "kurung" ? groups(math.expression).length > 0 : claim === first?.op;
  let key = !info.firstOp ? "plain" : claim ? (right ? "yes" : "no") : type === "doubt" ? "doubt" : "steps";
  // Cek ulang betul-betul menghitung lagi; kalau beda, hasil baru yang dipakai.
  const again = type === "doubt" ? calculateMath(math.expression) : null;
  const result = again?.ok ? again.formattedResult : math.formattedResult;
  const asked = type === "steps" ? text.match(/-?\d+(?:[.,]\d+)?/)?.[0].replace(",", ".") : null;
  const middle = asked && info.trace.find((s) => s.value === asked);
  const note = !asked || asked === String(math.result) ? "" : middle ? `${asked} muncul dari ${pretty(middle.detail)}. ` : `Hasilnya bukan ${asked}. `;
  const steps = info.trace.map((s) => pretty(s.detail));
  const rest = steps.slice(1).join(", lalu ");
  const lead = say(tone, key, { first: named, claim, expr: pretty(math.expression) });
  return {
    text: `${note}${lead}: ${steps[0]}.${rest ? ` ${say(tone, "then")} ${rest}.` : ""} ${say(tone, "end")} ${result}.`,
    info: { userClaim: claim, actualFirstOp: info.firstOp, referencedContext: "lastMath", stepsCount: steps.length }
  };
}

function knowledgeReply(type, concept, tone) {
  const { simple, detailed } = concept.explanation;
  const examples = [concept.analogy, ...concept.facts].filter(Boolean);
  const body = type === "example" ? pick(examples, `clarify:example:${concept.id}`)
    : type === "simple" ? simple
    : type === "steps" ? `${detailed} ${concept.facts[0]}`
    : `${concept.facts[0]} ${simple}`;
  return { text: `${say(tone, "idea", { topic: concept.aliases[0] })}: ${body}`, info: { referencedContext: "lastConcept", konsep: concept.id } };
}

function codeReply(type, findings, tone) {
  const lines = findings.map((f, i) => `${i + 1}. ${type === "fix" ? f.fix ?? f.message : f.message}${type !== "fix" && type !== "line" && f.fix ? `\n   → ${f.fix}` : ""}`);
  return { text: lines.length ? `${say(tone, "code")}:\n${lines.join("\n")}` : VOICES[tone].none, info: { referencedContext: "lastIssue", stepsCount: lines.length } };
}

// null = bukan klarifikasi, atau tidak ada konteks yang masih segar (3 giliran topik).
export function clarify(input, math, tone) {
  const text = clean(input);
  const type = text.split(" ").length <= 9 && RULES.find(([, re]) => re.test(text))?.[0];
  if (!type) return null;
  const turn = memory.turns.filter((t) => t.intent !== "followup" && !t.private).slice(-3).reverse()
    .find((t) => t.findings.length || Object.hasOwn(TOPICS, t.intent));
  if (!turn) return null;
  const topic = turn.findings.length ? "coding" : TOPICS[turn.intent];
  const codeType = ["line", "fix", "meaning"].includes(type);
  let out = null, intent;
  if (topic === "math" && math && !codeType) { out = mathReply(type, text, math, tone); intent = "explain"; }
  else if (topic === "knowledge" && !codeType && type !== "order") {
    const concept = getConcepts().find((c) => c.id === snapshotAtlas()?.id);
    if (concept) { out = knowledgeReply(type, concept, tone); intent = "knowledge"; }
  } else if (topic === "coding" && type !== "order") { out = codeReply(type, turn.findings, tone); intent = "followup"; }
  return out && { ...out, intent, info: { clarificationType: type, contextUsed: true, ...out.info } };
}
