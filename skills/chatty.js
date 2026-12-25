// Deteksi obrolan satu-dua kata tanpa mengganggu pertanyaan, kode, atau hitungan.
const CALLOUT = /^(?:(?:oy|woi|woy|p|tok|bre|bang|bos)[\s,!.?]*){1,3}$/i;
const LAUGH = /^(?:(?:wkwk(?:wk)*|ha(?:ha)+|he(?:he)+|hmm+)[\s,!.?]*)+$/i;
const CLEAR_QUESTION = /\b(apa|siapa|kenapa|mengapa|gimana|bagaimana|berapa|kapan|dimana|di mana|apakah|adakah|bolehkah|bisakah|tolong|bantu|jelaskan|jelasin|hitung|cari|buat|bikin)\b/i;
const MATH_OR_NUMBER = /[\d+\-*/=^√!%×÷]/;
const VOWELS = /[aeiou]/i;
const REPEATED_CHUNK = /^(?:tiktik)+$/i;
const KEYBOARD_MASH = /(qwer|asdf|zxcv|poiuy|lkjh|mnbv)/i;

function isGibberishWord(word) {
  return !VOWELS.test(word) || REPEATED_CHUNK.test(word) || KEYBOARD_MASH.test(word);
}

export function detectChatty(input) {
  const text = String(input ?? "").trim();
  if (!text || text.length > 24 || MATH_OR_NUMBER.test(text)) return null;

  if (CALLOUT.test(text)) return "callout";
  if (LAUGH.test(text)) return "laugh";

  // Jangan menebak pesan acak sebagai gibberish bila bentuknya pertanyaan/perintah yang jelas.
  if (CLEAR_QUESTION.test(text)) return null;
  const words = text.toLowerCase().replace(/^[\s.,!?;:]+|[\s.,!?;:]+$/g, "").split(/\s+/);
  if (words.length < 1 || words.length > 2 || words.some((word) => !/^[a-z]{3,14}$/.test(word))) return null;
  return words.every(isGibberishWord) ? "gibberish" : null;
}

export const CHATTY_REPLIES = {
  badung: {
    callout: ["Apa lu? 😂", "Apa lu, bre? 😂", "Apa lu? Manggil panda ya? 😂"],
    laugh: ["Wkwk, kenapa lu? 😂", "Hehe, ada yang lucu nih?", "Ngakak sendiri, bre?"],
    gibberish: ["Apa sih lu gak jelas banget 😂", "Bahasa planet mana itu, bre? 😂", "Panda loading... ketik yang bener dong 😂"]
  },
  gaul: {
    callout: ["Apa lu? 😂", "Apa lu, bro? 😂", "Apa lu? Manggil gue ya? 😂"],
    laugh: ["Wkwk, apaan nih? Spill 😂", "Hehe, ada plot twist apa?", "Lu ketawa sendiri, kenapa tuh? 😂"],
    gibberish: ["Apa sih lu gak jelas banget 😂", "Keyboard lu kesurupan apa gimana? 😂", "Coba ketik ulang, gue belum nyambung 😂"]
  },
  sopan: {
    callout: ["Iya, ada apa bre?", "Ya, saya di sini. Ada yang bisa dibantu?", "Iya, silakan. Ada apa?"],
    laugh: ["Hehe, ada yang ingin diceritakan?", "Wah, sepertinya ada yang lucu.", "Hmm, sedang memikirkan sesuatu?"],
    gibberish: ["Maaf, saya belum menangkap maksudnya. Bisa tulis ulang?", "Sepertinya pesannya acak. Apa yang ingin Anda sampaikan?"]
  },
  jawa: {
    callout: ["Nggih, ana apa cak?", "Heh, ana apa, lur?", "Iyo, aku rungokke. Ana apa cak?"],
    laugh: ["Hehe, ana apa, lur?", "Lho, kok ngguyu? Ana crita apa?", "Wkwk, lucu tenan ta?"],
    gibberish: ["Opo sih, lur? Tulis sing luwih cetha 😂", "Aku durung mudheng, coba tulis maneh.", "Iki basa planet endi, cak? 😂"]
  }
};
