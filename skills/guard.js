// Aturan ambigu: minta bantuan hitungan, sindiran ke Pandung, dan koreksi.
const PRANK_TARGET = /\b(temen|teman|orang|dia|doi|adik|adek|kakak|kagetin|iseng|jail)\b/i;
const ACADEMIC = /\b(soal|matematika|mtk|pr|tugas|aljabar|kpk|fpb|hitung\w*|ngitung)\b/i;
const HELP = /\b(bantu\w*|tolong|ngerjain|kerjain|ajarin)\b/i;
export const isPrankNgerjain = (t) => /\bngerjain\b/i.test(t) && !ACADEMIC.test(t) && PRANK_TARGET.test(t);
export const isMathHelp = (t) => ACADEMIC.test(t) && HELP.test(t) && !/\d|\b(kode|coding|program)\b/i.test(t);

const CORRECTION = /^(?:(?:oy|oi|woi|eh|ih|bre|ya|pandung|nggak|gak)[\s,]+)*(?:(?:maksud (?:gue|gua|aku) )?bukan (?:yang )?(?:itu|gitu|begitu)|salah|batal|batalin|cancel)(?:[\s,]+(?:bre|woi|dong|oy|ah|deh|maksud (?:gue|gua|aku)))*[\s!.?]*$/i;
const SELF = /\b(?:pandung|panda|lu|lo|kamu|kowe)(?: (?:kok|itu|emang|jadi|makin|sih|lu|lo|kamu))* (?:aneh|ngaco|cupu|gaje|lemot|ngelantur|(?:gak|nggak) jelas)\b|\bdasar panda\b|\bbot jelek\b/i;
export function guardRule(t) {
  if (CORRECTION.test(t)) return "KOREKSI";
  if (/\b(makan|ngunyah|ngemil|nyemil)\b.*\bbambu\b/i.test(t) && /\b(lu|lo|kamu|kowe|pandung|panda|mulu|melulu)\b/i.test(t)) return "BAMBU";
  return SELF.test(t) ? "SELF" : null;
}

const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
const REPLY = {
  SELF: { santai: ["Aneh? Gua kan panda badung, kalau normal malah curiga 😂", "Ngaco dikit itu fitur, bre. Tapi kalau gue salah tangkep, bilang aja.", "Waduh kena ulti. Oke, gue coba waras. Lu maunya apa?"], sopan: ["Maaf kalau jawaban saya terasa aneh. Bagian mana yang perlu saya perbaiki?"], jawa: ["Aneh ta? Jenenge wae panda, Lur. Endi sing salah?"] },
  BAMBU: { santai: ["Namanya juga panda, bre. Lu aja makan nasi tiap hari gue diemin 😂", "Bambu itu nasi padangnya gue. Jangan julid.", "Mulu? Ini baru batang ke-47, masih pemanasan."], sopan: ["Bambu memang makanan utama panda. Terima kasih sudah memperhatikan."], jawa: ["Lha panda kok, Lur. Pring kuwi segone aku."] }
};
export const guardReply = (rule, mode) => pickOne(REPLY[rule][mode === "sopan" || mode === "jawa" ? mode : "santai"]);
export function correctionReply(previous, mode) {
  const santai = !["sopan", "jawa"].includes(mode);
  const about = previous === "prank" ? (santai ? "Oke, bukan prank ya, gue salah tangkep." : "Baik, bukan prank.") : santai ? "Oke, sori salah tangkep." : "Baik, mohon maaf saya keliru.";
  return `${about} ${santai ? "Yang lu maksud yang mana? Tulis ulang intinya, soal matematika juga tinggal paste." : "Bagian mana yang dimaksud?"}`;
}
export const MATH_HELP = {
  badung: "Gas, bre. Paste soal atau angkanya di sini, nanti gue bantu hitung.",
  gaul: "Boleh. Kirim soal atau angkanya ya, kita kerjain bareng.",
  sopan: "Tentu. Silakan kirimkan soal atau angkanya agar dapat saya bantu.",
  jawa: "Gas, Lur. Kirim soale utawa angkane, tak bantu ngetung."
};
