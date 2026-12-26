// Sapaan yang dipanjang-panjangkan ("yuhuuuu", "haloooo") dan penjelasan bahwa sesuatu itu cuma sapaan/bercanda.
const squash = (text) => String(text).toLowerCase().replace(/(.)\1+/g, "$1");
const HELLO = new Set(["halo", "helo", "hai", "hay", "hei", "hey", "hi", "hoi", "yo", "yow", "yuhu", "yuhuw", "punten", "permisi", "spada", "kulonuwun", "p", "pagi", "siang", "sore", "malam", "salam"].map(squash));
const ADDRESS = new Set(["pandung", "panda", "bre", "bro", "lur", "kak", "min", "gan", "guys", "gaes", "semua", "semuanya", "dong", "nih", "ya"].map(squash));
const FORMAL = /^(selamat (pagi|siang|sore|malam)|assalamualaikum|sugeng \w+)([\s,]+(pandung|bre|lur|kak))?[\s!.?]*$/i;

export function isGreeting(input) {
  const text = String(input).trim();
  if (FORMAL.test(text)) return true;
  const words = squash(text).match(/[a-z]+/g) ?? [];
  if (!words.length || words.length > 4 || /[0-9=+*\/(){}]/.test(text)) return false;
  return HELLO.has(words[0]) && words.slice(1).every((w) => HELLO.has(w) || ADDRESS.has(w));
}

const ASKING = /\?|\b(apa|apaan|kenapa|mengapa|gimana|bagaimana|berapa|siapa|kapan)\b/i;
const EXPLAINING = /^(?:(?:eh|bre|bro|kak|oh|jadi|nah)[\s,]+)*(?:itu|tadi|yang tadi|maksud(?:ku|nya| (?:gue|gua|gw|aku|saya))?|sebenarnya|sebenernya|(?:gue|gua|gw|aku|saya) (?:tadi )?(?:cuma|hanya)|cuma|hanya|kata itu)\b/i;
const HEDGE = /\b(cuma|hanya|doang|saja|aja|maksud\w*|artinya|pengganti|sekadar|sekedar)\b/i;
const HELLO_TALK = /\b(sapaan|nyapa|menyapa|sapa|pengganti (?:halo|hai))\b/i;
const JOKING = /\b(bercanda|becanda|canda|iseng|ngetes|tes aja|nyoba|coba-coba)\b/i;

// null = bukan penjelasan. Pertanyaan dan pesan panjang tidak disentuh.
export function detectExplanation(input) {
  const text = String(input).trim();
  if (text.length > 100 || ASKING.test(text) || !EXPLAINING.test(text) || !HEDGE.test(text)) return null;
  if (/\d|[=+*\/(){}]|\b(mati|meninggal|sakit|sedih|capek|stres|bohong|salah|bukan)\b/i.test(text)) return null;
  return HELLO_TALK.test(text) ? "sapaan" : JOKING.test(text) ? "canda" : "umum";
}

const REPLY = {
  santai: { sapaan: "Ooh, itu sapaan toh. Halo juga, bre! 👋 Mau ngobrolin apa?", canda: "Oh, cuma iseng toh. Santai, gue ladenin. Mau lanjut apa?", umum: "Oh, gitu maksudnya. Oke, gue nangkep. Mau lanjut apa?" },
  sopan: { sapaan: "Oh, itu sapaan rupanya. Halo juga! Ada yang ingin dibicarakan?", canda: "Baik, hanya bercanda rupanya. Ada yang ingin dibahas?", umum: "Baik, saya paham maksudnya. Ada yang ingin dilanjutkan?" },
  jawa: { sapaan: "Oalah, kuwi sapaan ta. Halo uga, Lur! Arep ngobrol apa?", canda: "Oalah, mung guyon ta. Arep terus apa?", umum: "Oalah, ngono maksude. Oke, terus arep apa?" }
};
export function explanationReply(kind, mode) {
  const text = REPLY[mode === "sopan" || mode === "jawa" ? mode : "santai"][kind];
  return mode === "gaul" ? text.replace(/\bbre\b/g, "bestie") : text;
}
