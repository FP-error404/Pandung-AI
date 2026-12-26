// Misconception Correction & Doubt Resolver: tebakan "kirain 25" diluruskan dari lastMath,
// bukan diiyakan. Deteksinya pola + kosakata; angka dan langkah selalu dari trace hitungan.
import { pick } from "./personality.js";
import { tokenize, known, GENERIC, CATEGORY_WORDS } from "./intent.js";
import { isMathContinuation } from "./context.js";
import { hasCodePayload } from "../skills/coding.js";
import { UNITS, isMathRequest } from "../skills/math.js";
import { pretty } from "./trace.js";
import { diagnose, same } from "./reasons.js";
import { implicitAsSum, skipped, intermediate } from "./slips.js";
import { styled, readable, title, answerOf, listed } from "./clarify.js";

export const OFFER = "math_clarify_offer";

const WORDS = `kirain kira kukira kupikir pikir kiro tak ku harus harusnya seharusnya mestinya mustinya bukannya maksud maksudnya
  jawabanku hasilku punyaku itunganku hitunganku dapet dapat dapetnya jawab jawaban hasil berarti jadi bukan salah kalau kalo kan x y n nya
  rupiah persen totalnya bayarnya untung rugi`.split(/\s+/);
const SOLVER = /\b(kpk|fpb|faktorisasi|rata|mean|median|modus|luas|keliling|volume|diskon|deret)\b/;
const WORD_OP = /(\d+(?:\.\d+)?) (?:di)?(?:kali|bagi|tambah|kurang|kurangi|pangkat) (?=(\d+(?:\.\d+)?))/g;
const SIGNAL = /\b(kirain|kukira|kupikir|(?:gue|gua|aku|saya|tak|ku) (?:kira|pikir|kiro)|berarti|jadi|maksud(?:nya)?|harus(?:nya)?|seharusnya|mestinya|mustinya|bukannya|salah|kalau|dapet(?:nya)?|dapat|jawab(?:an|anku|annya)?|hasil(?:ku|nya)?|punyaku)\b/;
// Pertanyaan "kenapa/cara/yakin" tetap milik Clarification Engine.
const OTHER = /\b(kenapa|mengapa|yakin|beneran|serius|cek|periksa|menurut(?:ku)?|cara(?:nya)?|langkah(?:nya)?|dari mana|darimana|dulu|duluan)\b|\bbukan (?:itu|gitu|begitu)\b/;

const isNumber = (t) => /^\d/.test(t ?? "");

// null = bukan tebakan. Selain itu { type: "doubt_resolve", wrong: [], rejected: [], right }.
export function detectGuess(input, math) {
  if (!math || (math.result === null && math.meta?.type !== "modus")) return null;
  if (hasCodePayload(input) || isMathContinuation(input)) return null;
  const tokens = tokenize(input);
  const joined = tokens.join(" ");
  if (!tokens.length || tokens.length > 16 || OTHER.test(joined)) return null;
  const bare = tokens.every((t) => isNumber(t) || t === "-" || t === "=") || /^(?:(?:kok )?bukan )?(?:- )?\d+(?:\.\d+)?(?: (?:kan|bukan))?$/.test(joined) || /^kok bukan (?:- )?\d+(?:\.\d+)?\b/.test(joined);
  if (!bare && !SIGNAL.test(joined)) return null;
  const source = tokenize(`${math.rawExpression} ${math.expression}`);
  const vocab = new Set([...GENERIC, ...WORDS, ...Object.keys(UNITS), ...(CATEGORY_WORDS[math.kategoriSoal] ?? "").split(" "), ...source.filter((t) => /^[a-z]/.test(t))]);
  if (!tokens.filter((t) => /^[a-z]/.test(t)).every((w) => known(w, vocab))) return null;

  const asked = math.numbersInExpression;
  const inSource = (n) => asked.some((k) => Math.abs(k - Math.abs(n)) < 1e-9);
  const operands = new Set();
  for (let i = 1; i < tokens.length - 1; i++) {
    if (!/^[+\-*/^]$/.test(tokens[i]) || !isNumber(tokens[i - 1]) || !isNumber(tokens[i + 1])) continue;
    // Operasi dengan angka yang tidak ada di soal = soal baru.
    if (!inSource(Number(tokens[i - 1])) || !inSource(Number(tokens[i + 1]))) return null;
    operands.add(i - 1).add(i + 1);
  }
  // "5 kali 6" atau "kpk 9 dan 15" dengan angka baru = soal baru, bukan tebakan.
  if ([...joined.matchAll(WORD_OP)].some((m) => !inSource(Number(m[1])) || !inSource(Number(m[2])))) return null;
  const all = tokens.filter(isNumber).map(Number);
  if (SOLVER.test(joined) && all.length > 1 && isMathRequest(input) && !SIGNAL.test(joined)) return null;
  const equals = tokens.lastIndexOf("=");
  const found = tokens.flatMap((t, i) => {
    if (!isNumber(t) || operands.has(i) || (equals >= 0 && i < equals)) return [];
    const negative = tokens[i - 1] === "-" && !/^(\d|\))/.test(tokens[i - 2] ?? "");
    return [{ value: negative ? -Number(t) : Number(t), at: i }];
  });
  // "kpk 12 dan 18 jadi 72?": angka soal yang diulang bukan tebakan.
  const fresh = found.filter((f) => !inSource(f.value));
  if (SOLVER.test(joined) && fresh.length) found.splice(0, found.length, ...fresh);
  if (!found.length) return null;
  const kok = tokens.includes("kok");
  if (kok && !(/\bkok bukan\b/.test(joined) && found.length === 1)) return null;
  // "jadi 8 bukan 4?" menolak 4; "kok bukan 4?" atau "bukan 4?" justru menebak 4.
  const negated = ({ at }, i) => tokens[at - 1] === "bukan" && (i > 0 || /\b(berarti|jadi)\b/.test(joined));
  const correct = (x) => same(math.result, x) || (math.meta?.type === "modus" && String(math.formattedResult).split(", ").map(Number).includes(x));
  const values = found.map((f, i) => ({ value: f.value, no: negated(f, i) }));
  return {
    type: "doubt_resolve",
    wrong: [...new Set(values.filter((v) => !v.no && !correct(v.value)).map((v) => v.value))],
    rejected: values.filter((v) => v.no && !correct(v.value)).map((v) => v.value),
    right: values.some((v) => correct(v.value))
  };
}

const VOICES = {
  santai: {
    wrong: ["Belum pas, bre. Hasil yang benar tetap {result}, bukan {guess}", "Eits, bukan {guess}. Itungannya tetap {result}", "Nggak, bre, bukan {guess}. Yang benar {result}"],
    right: ["Yoi, benar: {result}", "Betul bre, hasilnya {result}", "Pas, memang {result}"],
    rejected: ["Iya, bukan {guess}. Yang benar {result}", "Betul, {guess} bukan jawabannya. Hasilnya {result}"],
    slip: ["Kemungkinan salahnya di sini", "Biasanya angka itu nongol dari sini", "Tebakan gue, kepelesetnya di sini"],
    also: ["Bisa juga", "Atau"],
    unknown: ["Gue nggak nemu jalur hitung yang menghasilkan {guess}. Kirim coretan lu, biar gue tunjuk beloknya", "Dari soal ini {guess} nggak ketemu jalurnya. Tulis cara lu ngitung, nanti gue cek"],
    proof: ["Yang benar begini", "Urutan yang benar", "Nih jalur benarnya"],
    end: ["Jadi tetap", "Makanya hasilnya"],
    offer: ["Maksud lu soal hitungan tadi ({label})?", "Ini masih soal {label} tadi, bre?", "Lu lagi nanya yang {label} itu?"],
    yes: ["Oke, gue bongkar", "Sip, nih rinciannya"],
    no: ["Oke, bukan soal itu. Lanjut aja, bre.", "Sip, gue salah tangkap. Mau bahas apa?"]
  },
  formal: {
    wrong: ["Kurang tepat. Hasil yang benar tetap {result}, bukan {guess}", "Bukan {guess}; hasil perhitungannya tetap {result}"],
    right: ["Benar, hasilnya {result}", "Tepat, yaitu {result}"],
    rejected: ["Benar, bukan {guess}. Hasilnya {result}"],
    slip: ["Kemungkinan letak kekeliruannya", "Angka tersebut dapat muncul karena hal berikut"],
    also: ["Kemungkinan lain", "Alternatifnya"],
    unknown: ["Saya tidak menemukan cara hitung yang menghasilkan {guess}. Silakan tuliskan langkah Anda agar dapat diperiksa"],
    proof: ["Berikut perhitungan yang benar", "Urutan yang tepat"],
    end: ["Jadi hasilnya tetap", "Hasil akhirnya"],
    offer: ["Apakah yang Anda maksud perhitungan sebelumnya ({label})?"],
    yes: ["Baik, berikut rinciannya"],
    no: ["Baik, bukan mengenai itu. Silakan lanjutkan."]
  },
  sopan: {
    wrong: ["Belum tepat, Kak. Hasil yang benar tetap {result}, bukan {guess}", "Maaf Kak, bukan {guess}. Hasilnya tetap {result}"],
    right: ["Iya Kak, benar: {result}", "Betul Kak, hasilnya {result}"],
    rejected: ["Iya Kak, bukan {guess}. Yang benar {result}"],
    slip: ["Kemungkinan kelirunya di sini, Kak", "Angka itu bisa muncul dari sini, Kak"],
    also: ["Bisa juga", "Atau"],
    unknown: ["Saya belum menemukan cara hitung yang menghasilkan {guess}, Kak. Boleh kirim langkah Kakak supaya saya cek"],
    proof: ["Yang benar begini, Kak", "Urutan yang tepat, Kak"],
    end: ["Jadi hasilnya tetap", "Hasilnya tetap"],
    offer: ["Maksud Kakak hitungan tadi ({label})?"],
    yes: ["Baik Kak, ini rinciannya"],
    no: ["Baik Kak, bukan yang itu. Silakan lanjut."]
  },
  jawa: {
    wrong: ["Durung pas, Lur. Asile tetep {result}, dudu {guess}", "Dudu {guess}, Lur. Sing bener tetep {result}"],
    right: ["Iyo, bener: {result}", "Pas, Lur, asile {result}"],
    rejected: ["Iyo, dudu {guess}. Sing bener {result}"],
    slip: ["Mungkin kelirune neng kene", "Angka kuwi iso metu soko kene"],
    also: ["Iso ugo", "Utawa"],
    unknown: ["Aku ora nemu carane iso dadi {guess}. Kirimen coretanmu, tak cek"],
    proof: ["Sing bener ngene", "Urutan sing bener"],
    end: ["Dadi tetep", "Asile tetep"],
    offer: ["Maksudmu itungan mau ({label}), Lur?"],
    yes: ["Oke, tak udhari"],
    no: ["Oke, dudu kuwi. Lanjut wae, Lur."]
  }
};
const say = (tone, key, slots = {}) => pick(VOICES[tone][key], `doubt:${tone}:${key}`).replace(/\{(\w+)\}/g, (_, name) => slots[name]);

const tidy = (s) => String(s).replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const expected = (c) => (c.meta?.type === "modus" && c.result === null ? c.formattedResult : answerOf(c));
const label = (c) => (c.meta?.type === "aljabar" ? `${tidy(c.expression)}, ${answerOf(c)}` : `${tidy(title(c))} = ${c.formattedResult}`);

// Maksimal dua dugaan, masing-masing disertai jalur hitungnya kalau ada.
function suspects(c, x) {
  const first = diagnose(c, x);
  const line = (d) => (d.path ? `${d.why}: ${d.path}` : d.why);
  if (first.kind === "intermediate") {
    const tree = c.meta.type === "aritmatika" && intermediate(c.expression, x);
    if (tree) return [`${x} itu baru hasil antara ${tree.from}, belum ${tree.rest.join(", lalu ")}`];
    return [`${x} itu baru hasil antara (${first.step.description})${first.next ? `, belum lanjut ke: ${first.next.description}` : ""}`];
  }
  if (first.kind === "none") return [];
  if (first.kind === "theory" || first.kind === "given") return [first.text.replace(/\.$/, "")];
  const list = [line(first)];
  if (c.meta.type === "aritmatika") {
    const extra = [implicitAsSum(c.expression, c.rawExpression, x), skipped(c.expression, x)].filter((d) => d && line(d) !== list[0]);
    if (extra.length && first.kind !== "skipped") list.push(line(extra[0]));
  }
  return list;
}

function reply(c, tone, parts, info) {
  const text = readable(styled(parts.filter(Boolean).join("\n"), tone), c.orderedSteps.map((s) => s.description).join(" "));
  return {
    text,
    info: { clarificationType: "doubt_resolve", contextUsed: true, referencedContext: "lastMath", mathCategory: c.kategoriSoal, stepsCount: c.orderedSteps.length, result: c.formattedResult, ...info }
  };
}

export function resolveDoubt(ask, c, tone) {
  if (ask.type === "offer_yes") {
    return { intent: "math_clarify", ...reply(c, tone, [`${say(tone, "yes")}: ${label(c)}`, listed(c)], { clarificationType: "offer_yes" }) };
  }
  if (ask.type === "offer_no") return { intent: "math_clarify", text: say(tone, "no"), info: { clarificationType: "offer_no", referencedContext: "lastMath" } };

  const result = expected(c), { wrong, rejected } = ask;
  const info = { userGuess: (wrong.length ? wrong : rejected.length ? rejected : [c.result]).join(", "), expectedResult: c.formattedResult, suspectedSlipReason: null };
  if (!wrong.length) {
    const lead = rejected.length ? say(tone, "rejected", { guess: rejected.join(" atau "), result }) : say(tone, "right", { result });
    return { intent: "math_misconception", ...reply(c, tone, [`${lead}.`, listed(c)], info) };
  }
  const guess = wrong[0], found = suspects(c, guess);
  info.suspectedSlipReason = found.length ? found.join(" | ") : null;
  const parts = [
    `${say(tone, "wrong", { guess: wrong.slice(0, 3).join(" atau "), result })}.`,
    found.length ? `${say(tone, "slip")}: ${found[0].replace(/^(Angka|Itu|Arah|Harusnya|Loncat)\b/, (w) => w.toLowerCase())}.` : `${say(tone, "unknown", { guess })}.`,
    found[1] && `${say(tone, "also")}: ${found[1]}.`,
    ...wrong.slice(1, 3).map((x) => suspects(c, x)[0]).filter(Boolean).map((why) => `• ${cap(why)}.`),
    `\n${say(tone, "proof")}:`,
    listed(c),
    `${say(tone, "end")} ${result}.`
  ];
  return { intent: "math_misconception", ...reply(c, tone, parts, info) };
}

// Jawaban atas tawaran "maksud lu hitungan tadi?".
export function answerOffer(input) {
  const text = tokenize(input).join(" ");
  const raw = String(input).toLowerCase().trim();
  if (/^(iya|iy|ya|yoi|yes|yup|betul|bener|heeh|iyo|nggih|inggih)(\s+(bre|kak|lur|dong|itu|yang itu|bener))*[\s.!]*$/.test(raw)) return { type: "offer_yes" };
  if (/^(bukan|nggak|enggak|gak|ga|tidak|ora)(\s+(itu|bre|kak|lur|kok))*[\s.!]*$/.test(raw) && text.length < 30) return { type: "offer_no" };
  return null;
}

const HINT = /\b(kirain|kira|kukira|kupikir|berarti|jadi|maksud(?:nya)?|salah|harus(?:nya)?|seharusnya|mestinya|bukannya|hasil(?:nya)?|jawaban(?:nya)?|hitungan(?:nya)?|angka(?:nya)?)\b/;
const NOT_MATH = /\b(error|bug|crash|kode|program|aplikasi|udah|sudah|makasih|bye)\b/;

// Kalimat di luar pola yang masih berbau "soal jawaban tadi": tawarkan konfirmasi dulu.
export function offerContext(input, math, tone) {
  const tokens = tokenize(input);
  const joined = tokens.join(" ");
  if (!math || !HINT.test(joined) || NOT_MATH.test(joined) || tokens.length > 8 || hasCodePayload(input)) return null;
  const vocab = new Set([...GENERIC, ...WORDS]);
  // Dua kata asing atau lebih = kemungkinan besar topik lain.
  if (tokens.filter((t) => /^[a-z]/.test(t) && !known(t, vocab)).length > 1) return null;
  return {
    intent: OFFER,
    text: styled(say(tone, "offer", { label: pretty(label(math)) }), tone),
    info: { clarificationType: "offer_context", contextUsed: true, referencedContext: "lastMath", expectedResult: math.formattedResult }
  };
}
