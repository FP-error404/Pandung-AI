// Obrolan santai: kategori, balasan per mode, dan topik ringan terakhir.
import { pick } from "../core/personality.js";
import { lexiconHit } from "./statement.js";

// [jenis, pola, badung, sopan, jawa]
const T = [
  ["agree", /\b(bener juga|betul juga|setuju|iya juga)\b/, "Nah kan, panda jarang salah 😎 Lanjut apa lagi?|Sepakat kita. Ada cerita lain?", "Senang kita sependapat. Ada lagi?|Baik, mau lanjut membahas apa?", "Lha rak tenan. Arep ngobrol apa maneh?|Cocok, Lur. Terus?"],
  ["praise", /\b(pinter|pintar|keren|hebat|makasih panda)\b/, "Pinter sih enggak, cuma rajin baca if-else 😂|Waduh dipuji, bambunya nambah nih.", "Terima kasih. Saya hanya mengikuti aturan yang ada.|Terima kasih atas apresiasinya.", "Ora pinter, mung sregep maca if-else 😂|Matur nuwun, dadi isin aku."],
  ["tease", /\b(cupu|dasar panda|bot bego)\b/, "Cupu gini masih lu ajak ngobrol 😂|Panda lokal, wajar. Mau tes apa?", "Masih banyak kekurangan saya. Apa yang bisa diperbaiki?|Terima kasih masukannya.", "Cupu ya ben, sing penting setia 😂|Ngapunten, jenenge wae panda."],
  ["riddle", /\btebak/, "Tebak: punya leher tapi nggak punya kepala, apa?|Tebak: makin diisi makin ringan, apa?", "Teka-teki: punya leher tetapi tidak berkepala, apakah itu?|Teka-teki: makin diisi makin ringan?", "Bedhekan: duwe gulu ora duwe sirah, apa?|Bedhekan: diisi malah entheng, apa?"],
  ["fun", /\b(fakta unik|yang seru|tau gak|tahu (gak|tidak))\b/, "Gurita punya tiga jantung, bre. Satu aja gue udah baper.|Madu yang disimpan rapat bisa awet bertahun-tahun.", "Gurita memiliki tiga jantung.|Madu yang tertutup rapat dapat bertahan bertahun-tahun.", "Gurita kuwi jantunge telu, Lur.|Madu sing ditutup rapet isa awet pirang-pirang taun."],
  ["self", /\b(lu|lo|kamu|kowe)\b.*\b(ngapain|suka|masak|makan|tidur)\b|\bmenurut (lu|lo|kamu)\b/, "Gue panda digital, nggak bisa masak atau makan beneran. Kalau lu gimana?|Lagi nungguin chat lu aja. Lu sendiri?", "Saya program, jadi tidak mengalaminya. Bagaimana dengan Anda?|Saya sedang menunggu pesan Anda. Anda sendiri?", "Aku panda digital, ora isa. Lha kowe piye?|Mung ngenteni chatmu. Kowe dhewe?"],
  ["sleep", /\b(ngantuk|mau tidur|baru bangun|rebahan)\b/, "Rebahan itu olahraga niat, bre. Tidurnya cukup nggak?|Kalau ngantuk, gas tidur. Besok ngobrol lagi.", "Semoga istirahatnya cukup. Tidur jam berapa semalam?|Silakan beristirahat.", "Ndang turu nek ngantuk, Lur.|Wingi turune cukup ora?"],
  ["eat", /\b(makan|maem|laper|lapar|kenyang|minum|ngopi|kopi)\b/, "Lahap bre! Jangan lupa minum, jangan cuma micin doang 😂|Klasik! Sambelnya ada gak tuh?", "Selamat menikmati. Menunya apa?|Jangan lupa minum air. Lauknya apa?", "Sing lahap, Lur. Lawuhe apa?|Aja lali ngombe. Sambele ana ora?"],
  ["tired", /\b(capek|cape|pusing|stress|stres|bosen|gabut|males|sedih|bad mood)\b/, "Istirahat dulu bre, rebahan 10 menit juga ngitung healing.|Berat ya. Mau cerita dikit?", "Semoga lekas membaik. Silakan bercerita bila berkenan.|Istirahatlah sejenak. Apa yang paling berat?", "Leren sik, Lur. Arep crita?|Sabar ya. Apa sing paling abot?"],
  ["activity", /\b(di jalan|baru pulang|di rumah|lagi kerja|lagi sekolah|lagi nyantai)\b/, "Sip, nikmatin aja. Hari ini lancar?|Oke bre. Ada kejadian seru?", "Baik. Apakah harinya lancar?|Semoga lancar. Ada cerita hari ini?", "Sip. Dina iki lancar ora?|Ana crita apa dina iki?"],
  ["react", /^(oh+( gitu)?|ooh+|hah|masa|beneran|gak percaya|nggak percaya|lah kok gitu|yaelah|aduh|anjir|mantap|oke|sip)\b/, "Hehe iya. Mau gue lanjutin atau ganti topik?|Gitu deh, bre. Menurut lu gimana?", "Demikian. Ingin dilanjutkan?|Baik. Bagaimana menurut Anda?", "Ya ngono kuwi. Lanjut ora?|Lha menurutmu piye?"],
  ["lanjut", /^(terus|trus|lalu|kok gitu|kenapa|kok bisa|maksudnya)$/, "Soal {w} tadi ya? Lu dulu deh, bagian mana yang bikin penasaran?|Nyambung soal {w}: ceritain dikit lagi dong.", "Mengenai {w} tadi, bagian mana yang ingin dibahas?|Soal {w}, boleh diceritakan lebih lanjut?", "Bab {w} mau ya? Bagian endi?|Terusna sithik soal {w}, Lur."],
  ["sambung", null, "Oh, {w} ya. Terus gimana?|Menarik, {w}. Ceritain lagi dong.", "Oh, tentang {w}. Lalu bagaimana?|Menarik. Bisa diceritakan soal {w}?", "Oh, {w} ta. Terus piye?|Crita maneh soal {w}."]
];
const ASK_BACK = { ikan: "Ikan apa tuh? Gurame atau tongkol?", kopi: "Kopi item atau kopi susu?", digoreng: "Digoreng garing ya? Pakai sambel apa?", mie: "Mie kuah apa goreng?", ayam: "Ayamnya digoreng apa dibakar?" };
const RIDDLES = { "leher": "botol", "diisi": "balon (diisi gas helium)" };
const FILLER = new Set("aku gua gue saya lu lo kamu lagi nih sih dong deh aja banget sama dan yang ini itu juga bre oh ya".split(" "));
let topic = null, riddle = null;
export const resetCasual = () => { topic = riddle = null; };
export const seedTopic = (word) => { if (word) topic = word; };
export const keywordOf = (text) => (String(text).toLowerCase().match(/[a-z]{3,}/g) ?? []).filter((w) => !FILLER.has(w)).at(-1) ?? null;

export function detectCasual(input, previous) {
  const text = String(input).toLowerCase().replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();
  const count = text.split(" ").length;
  const chatting = ["casual", "smalltalk", "chatty", "fallback"].includes(previous);
  if (!text || count > 12) return null;
  if (riddle && previous === "casual" && count <= 4) return "answer";
  const hit = T.find(([kind, re]) => re?.test(text) && (kind !== "lanjut" || (chatting && topic)));
  // Pertanyaan pengetahuan jangan ditelan obrolan.
  if (/^(kenapa|mengapa|apa itu|bagaimana)\b/.test(text) && !["lanjut", "self", "fun"].includes(hit?.[0])) return null;
  if (hit) return hit[0];
  return previous === "casual" && count <= 6 ? "sambung" : null;
}

export function casualReply(kind, input, mode) {
  if (kind === "answer") { const a = riddle; riddle = null; return `Jawabannya: ${a}. Mau satu lagi? Bilang "tebak-tebakan".`; }
  const word = keywordOf(input);
  if (kind !== "lanjut" && word) topic = word;
  const ask = (kind === "eat" || kind === "sambung") && mode === "badung" && Object.keys(ASK_BACK).find((k) => word?.startsWith(k));
  if (ask) return ASK_BACK[ask];
  const row = T.find((r) => r[0] === kind);
  const list = row[mode === "sopan" ? 3 : mode === "jawa" ? 4 : 2].split("|");
  let out = pick(kind === "self" && /masak|makan/i.test(input) ? list.slice(0, 1) : kind === "self" && /ngapain/i.test(input) ? list.filter((x) => !/masak|makan/i.test(x)) : list, `casual:${mode}:${kind}`).replace("{w}", topic ?? "itu");
  if (kind === "riddle") riddle = RIDDLES[Object.keys(RIDDLES).find((k) => new RegExp(k === "leher" ? "leher|gulu" : "diisi").test(out))];
  return mode === "gaul" ? out.replace(/\bbre\b/g, "bestie").replace(/\blu\b/g, "lo") : out;
}

const OPEN = {
  badung: ["Hmm, soal {w} ya. Ceritain dikit lagi dong, bre.|Oke, {w}. Terus gimana tuh?", "Belum ada di Atlas Pandung bre (baru {n} konsep). Tapi pertanyaan “{q}” gue catet buat obrolan ini."],
  gaul: ["Hmm, {w} ya. Cerita lagi dong.|Oke, soal {w}. Terus?", "Belum ada di Atlas Pandung, bestie (baru {n} konsep). Pertanyaan “{q}” aku catat buat obrolan ini."],
  sopan: ["Mengenai {w}, boleh diceritakan lebih lanjut?|Baik, tentang {w}. Lalu bagaimana?", "Maaf, “{q}” belum ada di basis pengetahuan lokal saya."],
  jawa: ["Oh, bab {w}. Crita sithik maneh, Lur.|{w} ta? Terus piye?", "Dereng wonten ing Atlas Pandung, cak: “{q}”. Nanging tak catet ya."]
};
// Hanya kata yang dikenal sebagai benda/topik yang diulang; kata sembarang ("hanya", "maksud") tidak dibeo.
const UNSURE = {
  badung: "Gue belum nangkep maksudnya, bre. Ceritain dikit lagi dong.|Hmm, yang ini belum nyantol di gue. Jelasin pakai kalimat lain dong, bre.",
  gaul: "Aku belum nangkep, bestie. Cerita lagi dong.|Hmm, maksudnya gimana tuh?",
  sopan: "Maaf, saya belum menangkap maksudnya. Boleh dijelaskan lagi?|Mohon diperjelas sedikit, ya.",
  jawa: "Aku durung mudheng, Lur. Crita maneh sithik.|Maksude piye, Lur?"
};
export const mirrorReply = (word, mode) => word && lexiconHit(word)
  ? pick(OPEN[mode][0].split("|"), `mirror:${mode}`).replace("{w}", word)
  : pick(UNSURE[mode].split("|"), `unsure:${mode}`);
export const unknownReply = (q, n, mode) => OPEN[mode][1].replace("{q}", q.slice(0, 120)).replace("{n}", n);
