// Klarifikasi & follow-up: semua isi jawaban diambil dari konteks (trace hitungan, konsep Atlas, temuan kode).
import { pick } from "./personality.js";
import { calculateMath } from "../skills/math.js";
import { snapshotAtlas } from "../skills/knowledge.js";
import { getConcepts } from "./knowledge.js";
import { buildLastMath, pretty } from "./trace.js";
import { explainValue, diagnose, verify, simple, analogy } from "./reasons.js";

const VOICES = {
  santai: {
    yes: ["Iya, {first} dulu", "Yoi, {first} duluan", "Betul bre, yang jalan pertama {first}"],
    no: ["Bukan {claim} bre, di {expr} yang dulu {first}", "Eits, belum {claim}. Buat {expr}, {first} dulu", "Hampir, tapi {expr} mulainya dari {first}, bukan {claim}"],
    steps: ["Gini jalannya {expr}, mulai dari {first}", "Gue bongkar {expr}, pertama {first}", "Buat {expr}, {first} dikerjain dulu"],
    doubt: ["Udah gue hitung ulang {expr}, tetap sama", "Gue cek lagi {expr}, aman", "Yakin, {expr} udah gue verifikasi ulang"],
    plain: ["Gini hitungannya {expr}", "Santai, ini urutan {expr}", "Nih rincian {expr}"],
    notIt: ["Hasilnya bukan {value} bre, tapi {result}", "Bukan {value}, yang bener {result}"],
    others: ["Kalau soal angka lainnya:", "Nah, soal angka yang lu sebut:"],
    check: ["Cek baliknya", "Buktinya kalau dibalik"],
    end: ["Makanya hasilnya", "Jadinya", "Ketemu deh"],
    easy: ["Gampangnya gini", "Versi santainya", "Singkatnya"],
    failed: ["Hitungan tadi belum bisa jalan, bre", "Yang tadi mentok, bre"],
    idea: ["Gampangnya soal “{topic}”", "Gini deh soal “{topic}”", "Versi santai “{topic}”"],
    code: ["Dari kode tadi", "Balik ke temuan tadi", "Yang gue tangkep tadi"], none: "Belum ada temuan spesifik. Tempel kode atau error-nya, bre."
  },
  formal: {
    yes: ["Benar, {first} didahulukan", "Tepat, urutan pertama adalah {first}", "Betul, pengerjaan diawali {first}"],
    no: ["Kurang tepat. Pada {expr}, yang didahulukan adalah {first}, bukan {claim}", "Bukan {claim}; ekspresi {expr} diawali {first}", "Perlu dikoreksi: pada {expr}, {first} dikerjakan sebelum {claim}"],
    steps: ["Perhitungan {expr} diawali {first}", "Berikut urutan {expr}, dimulai dari {first}", "Untuk {expr}, tahap pertama adalah {first}"],
    doubt: ["Sudah diperiksa ulang, {expr} tetap sama", "Verifikasi ulang {expr} telah selesai", "Hasil {expr} konsisten setelah diperiksa"],
    plain: ["Berikut langkah {expr}", "Rincian penyelesaian {expr}", "Urutan pengerjaan {expr}"],
    notIt: ["Hasilnya bukan {value}, melainkan {result}"],
    others: ["Mengenai angka lain yang disebutkan:"],
    check: ["Pembuktian terbalik"],
    end: ["Hasilnya", "Diperoleh", "Hasil akhirnya"],
    easy: ["Secara sederhana", "Ringkasnya"],
    failed: ["Perhitungan sebelumnya belum dapat dijalankan"],
    idea: ["Penjelasan sederhana mengenai “{topic}”", "Mengenai “{topic}”", "Secara ringkas, “{topic}”"],
    code: ["Berdasarkan pemeriksaan kode sebelumnya", "Merujuk temuan sebelumnya", "Dari hasil pemeriksaan tadi"], none: "Belum ada temuan spesifik. Silakan kirim kode atau pesan error-nya."
  },
  sopan: {
    yes: ["Iya Kak, {first} dulu", "Betul Kak, mulai dari {first}", "Tepat Kak, {first} didahulukan"],
    no: ["Maaf Kak, bukan {claim}. Di {expr} yang dulu {first}", "Belum tepat Kak, {expr} diawali {first}, bukan {claim}", "Sedikit koreksi Kak: di {expr}, {first} dulu, baru yang lain"],
    steps: ["Begini Kak, {expr} mulai dari {first}", "Saya uraikan {expr} ya Kak, pertama {first}", "Untuk {expr}, Kak, awali dengan {first}"],
    doubt: ["Sudah saya cek ulang Kak, {expr} tetap sama", "Saya hitung lagi {expr}, aman Kak", "Iya Kak, {expr} sudah diverifikasi"],
    plain: ["Begini langkah {expr} Kak", "Rincian {expr} Kak", "Urutan {expr}, Kak"],
    notIt: ["Maaf Kak, hasilnya bukan {value}, tetapi {result}"],
    others: ["Untuk angka lain yang Kakak sebut:"],
    check: ["Cek baliknya Kak"],
    end: ["Hasilnya", "Jadi hasilnya", "Diperoleh"],
    easy: ["Gampangnya begini Kak", "Singkatnya Kak"],
    failed: ["Maaf Kak, hitungan tadi belum bisa dijalankan"],
    idea: ["Gampangnya soal “{topic}”, Kak", "Begini Kak soal “{topic}”", "Singkatnya “{topic}”"],
    code: ["Dari kode tadi Kak", "Merujuk temuan tadi", "Yang tadi saya temukan"], none: "Belum ada temuan spesifik Kak. Boleh kirim kode atau error-nya."
  },
  jawa: {
    yes: ["Iyo, {first} dhisik", "Bener Lur, sing disik {first}", "Pas, diwiwiti {first}"],
    no: ["Dudu {claim} Lur, ning {expr} sing dhisik {first}", "Durung {claim}. {expr} diwiwiti {first}", "Keliru sithik: {expr} kuwi {first} dhisik, dudu {claim}"],
    steps: ["Ngene Lur, {expr} diwiwiti {first}", "Tak udhari {expr}, sepisan {first}", "Kanggo {expr}, {first} dhisik"],
    doubt: ["Wis tak itung maneh {expr}, tetep padha", "Tak cek maneh {expr}, aman", "Yakin Lur, {expr} wis tak priksa"],
    plain: ["Ngene carane {expr}", "Urutane {expr}", "Iki rinciane {expr}"],
    notIt: ["Asile dudu {value} Lur, nanging {result}"],
    others: ["Nek bab angka liyane:"],
    check: ["Dicek walik"],
    end: ["Asile", "Dadine", "Ketemu"],
    easy: ["Gampange ngene", "Cekake"],
    failed: ["Itungan mau durung iso mlaku, Lur"],
    idea: ["Gampange bab “{topic}”", "Ngene lho bab “{topic}”", "Cekake “{topic}”"],
    code: ["Saka kode mau", "Bali menyang temuan mau", "Sing tak temokake mau"], none: "Durung ana temuan. Kirim kode utawa error-e ya, Lur."
  }
};

const say = (tone, key, slots = {}) => pick(VOICES[tone][key], `clarify:${tone}:${key}`).replace(/\{(\w+)\}/g, (_, name) => slots[name]);

// Isi penjelasan ditulis netral; gaya hanya menukar kata, tidak pernah angka atau langkah.
const CASUAL = { tidak: "gak", dikerjakan: "dikerjain", hanya: "cuma" };
const STANDARD = { gak: "tidak", cuma: "hanya", nongol: "muncul", kebaca: "terbaca", kebalik: "terbalik", malah: "justru", kelewat: "terlewat", bikin: "membuat", terus: "lalu", dapet: "dapat", dikerjain: "dikerjakan" };
const restyle = (text, map) => text.replace(new RegExp(`\\b(${Object.keys(map).join("|")})\\b`, "gi"), (w) => {
  const out = map[w.toLowerCase()];
  return w[0] === w[0].toUpperCase() ? out[0].toUpperCase() + out.slice(1) : out;
});
export const styled = (text, tone) => restyle(text, tone === "santai" ? CASUAL : tone === "jawa" ? { tidak: "ora", gak: "ora" } : STANDARD);

// Angka besar diberi pemisah ribuan; desimal lalu ditulis pakai koma supaya tidak rancu.
export function readable(text, source) {
  if (!/(?<![\d.,])\d{5,}/.test(`${text} ${source}`)) return text;
  return text.replace(/(?<![\d.,])(\d+)\.(\d+)(?![\d.])/g, (m, a, b) => (b.length === 3 && a !== "0" ? m : `${a},${b}`))
    .replace(/(?<![\d.,])\d{4,}/g, (n) => Number(n).toLocaleString("id-ID"));
}

export const title = (c) => (c.meta?.type === "aritmatika"
  ? pretty(c.expression.replace(/\((\d+(?:\.\d+)?)\/100\)\*/g, "$1% × "))
  : c.meta?.type === "konversi" ? `${c.meta.n} ${c.meta.from} ke ${c.meta.to}` : c.expression).replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");
export const answerOf = (c) => (c.meta?.type === "aljabar" ? `${c.meta.v} = ${c.result}` : c.formattedResult);
const firstOpOf = (c) => {
  const first = c.orderedSteps[0];
  if (first.ruleApplied === "kurung") return "kurung";
  if (first.ruleApplied === "kiri_ke_kanan") return "kiri_ke_kanan";
  return first.op;
};
const named = (c) => {
  const first = c.orderedSteps[0], op = firstOpOf(c);
  return op === "kiri_ke_kanan" ? `kiri ke kanan (${first.op})` : first.ruleApplied === "persen" ? "ubah persen ke desimal" : op;
};
const NOTE = { kurung: " (dalam kurung)", persen: " (persennya diubah dulu)" };
export const listed = (c) => {
  const lines = c.orderedSteps.map((s) => `${s.description}${NOTE[s.ruleApplied] ?? ""}`);
  return lines.length > 1 ? lines.map((line, i) => `${i + 1}. ${line}`).join("\n") : lines[0];
};
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const sentence = (s) => (/[.!?:]$/.test(s) ? s : `${s}.`);

// Kalimat pembuka: aturan yang berlaku + alasannya.
function opening(c, tone) {
  const first = c.orderedSteps[0], multi = c.orderedSteps.length > 1;
  if (c.meta?.type === "aritmatika" && multi && first.op && first.ruleApplied !== "persen") return `${say(tone, "steps", { expr: title(c), first: named(c) })}. ${sentence(cap(first.why))}`;
  const main = c.meta?.type === "konversi" ? c.orderedSteps.at(-1) : first;
  const reason = c.meta?.type === "aritmatika" && first.ruleApplied !== "persen" ? "" : ` ${sentence(cap(main.why))}`;
  return `${say(tone, "plain", { expr: title(c) })}.${reason}`;
}

function mathReply(ask, c, tone) {
  const steps = c.orderedSteps, first = steps[0];
  const { claim, numbers = [], mentioned = [] } = ask;
  // "tidak ada modus" sudah disebut di langkahnya, tidak perlu diulang sebagai hasil.
  const end = () => c.meta?.type !== "modus" || c.result !== null ? `${say(tone, "end")} ${answerOf(c)}.` : null;
  // Satu angka cukup satu kalimat; beberapa angka baru dibuat daftar.
  const others = (values) => values.length === 1 ? `\n${explainValue(c, values[0])}`
    : `\n${say(tone, "others")}\n${values.slice(0, 4).map((x) => `• ${explainValue(c, x)}`).join("\n")}`;
  const full = (lead) => [lead, listed(c), end()];
  const present = claim === "kurung" ? /\(/.test(c.expression) : steps.some((s) => s.op === claim);
  const right = claim === "kurung" ? first.ruleApplied === "kurung" : claim === first.op;
  let parts, type = ask.type;

  if (type === "simple") parts = [`${say(tone, "easy")}: ${simple(c)}`];
  else if (type === "example") parts = [analogy(c) ?? `${say(tone, "easy")}: ${simple(c)}`];
  else if (type === "doubt") {
    const proof = verify(c);
    parts = [`${say(tone, "doubt", { expr: title(c) })}.`, listed(c), proof && sentence(`${say(tone, "check")}: ${proof}`), end(), numbers.length && others(numbers)];
  } else if ((type === "order" || type === "why_op") && claim && !present) {
    parts = full(`Di soal ini tidak ada ${claim}. ${opening(c, tone)}`);
  } else if (type === "order" && claim) {
    const lead = say(tone, right ? "yes" : "no", { first: named(c), claim, expr: title(c) });
    parts = full(`${lead}. ${sentence(cap(first.why))}`);
  } else if (type === "why_op" && claim) {
    const target = steps.find((s) => s.op === claim) ?? first;
    parts = full(`Soal ${claim}: ${sentence(target.why)} Itu di langkah “${target.description}”.\n\nUrutan lengkapnya:`);
  } else if (type === "where" && mentioned.length) {
    const origin = mentioned.map((x) => {
      const hit = steps.find((s) => s.value !== null && s.op && s.ruleApplied !== "faktorisasi_prima" && Math.abs(s.value - x) < 1e-9);
      return hit ? `${x} muncul dari ${hit.description}.` : c.numbersInExpression.includes(x) ? `${x} itu angka yang memang ada di soalnya.` : explainValue(c, x);
    });
    parts = [origin.join("\n"), "\nLengkapnya:", listed(c), end()];
  } else if (type === "why_not" && numbers.length) {
    // "kok jadi 9?" (angka salah, tanpa "bukan"): luruskan dulu, baru jelaskan.
    const correct = !ask.negated && !mentioned.some((n) => Math.abs(n - c.result) < 1e-6) && say(tone, "notIt", { value: numbers[0], result: answerOf(c) });
    parts = [correct && `${correct}.`, opening(c, tone), listed(c), end(), others(numbers)];
  } else {
    type = "steps";
    parts = [opening(c, tone), ask.how && "Langkahnya:", listed(c), end()];
  }
  const rest = parts.filter(Boolean).join("\n");
  const found = numbers.length ? diagnose(c, numbers[0]) : null;
  return {
    text: readable(styled(rest, tone), steps.map((s) => s.description).join(" ")),
    info: {
      userClaim: claim ?? (numbers.length ? numbers.join(", ") : null), actualFirstOp: firstOpOf(c), referencedContext: "lastMath",
      mathCategory: c.kategoriSoal, precedenceUsed: c.precedenceUsed.join(" → "), stepsCount: steps.length, result: c.formattedResult,
      ...(found && { userGuess: numbers.join(", "), expectedResult: c.formattedResult, suspectedSlipReason: found.why ?? null })
    }
  };
}

function knowledgeReply(type, concept, tone) {
  const { simple: easy, detailed } = concept.explanation;
  // Analogi diminta = analogi dijawab. Kalau konsepnya belum punya, bilang terus terang.
  const analogyText = concept.analogy ? `ibaratnya ${concept.analogy}. ${easy}` : `analoginya belum ada di Atlas. Versi gampangnya: ${easy}`;
  const body = type === "example" ? analogyText
    : type === "simple" ? easy
    : type === "steps" || type === "where" ? `${detailed} ${concept.facts[0]}`
    : `${concept.facts[0]} ${easy}`;
  return { text: `${say(tone, "idea", { topic: concept.aliases[0] })}: ${body}`, info: { referencedContext: "lastConcept", konsep: concept.id } };
}

function codeReply(type, findings, tone) {
  const lines = findings.map((f, i) => `${i + 1}. ${type === "fix" ? f.fix ?? f.message : f.message}${type !== "fix" && type !== "line" && f.fix ? `\n   → ${f.fix}` : ""}`);
  return { text: lines.length ? `${say(tone, "code")}:\n${lines.join("\n")}` : VOICES[tone].none, info: { referencedContext: "lastIssue", stepsCount: lines.length } };
}

const FOLLOWUP = new Set(["doubt", "simple", "example"]);

// `ask` dari detectClarify (core/intent.js), `anchor` giliran yang jadi konteksnya.
export function clarify(ask, anchor, { math, error }, tone) {
  let out = null, intent;
  if (anchor.kind === "math" && math) {
    // Cek ulang betul-betul menghitung lagi; kalau beda, hasil baru yang dipakai.
    const again = ask.type === "doubt" && math.rawExpression ? calculateMath(math.rawExpression) : null;
    out = mathReply(ask, again?.ok && again.formattedResult !== math.formattedResult ? buildLastMath(again, math.rawExpression) : math, tone);
    intent = FOLLOWUP.has(ask.type) ? "math_followup" : "math_clarify";
  } else if (anchor.kind === "math" && error) {
    out = { text: `${say(tone, "failed")}: ${error}`, info: { referencedContext: "lastMath", stepsCount: 0 } };
    intent = "math_clarify";
  } else if (anchor.kind === "knowledge") {
    const concept = getConcepts().find((c) => c.id === snapshotAtlas()?.id);
    if (concept) { out = knowledgeReply(ask.type, concept, tone); intent = "knowledge"; }
  } else if (anchor.kind === "coding") { out = codeReply(ask.type, anchor.turn.findings, tone); intent = "followup"; }
  return out && { ...out, intent, info: { clarificationType: ask.type, contextUsed: true, ...out.info } };
}
