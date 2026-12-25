// Obrolan ringan. Urutan kategori menentukan prioritas.
const PATTERNS = [
  ["kabar", /\b(apa kabar|piye kabar\w*|gimana kabar\w*)\b/i],
  ["story", /\b(cerita lucu|jokes?|tebak[- ]?tebakan|lawakan)\b/i],
  ["capek", /\b(capek|cape|lelah|kesel awak|sayah)\b/i],
  ["gabut", /\b(gabut|bosen|bosan|nganggur)\b/i],
  ["ngopi", /\b(ngopi|ngeteh)\b/i],
  ["happy", /\b(seneng|senang|happy|bahagia|bungah)\b/i],
  ["laugh", /\b(wkwk\w*|haha\w*|kocak|ngakak|lucu)\b/i]
];
const QUESTION = /^\s*(gimana|bagaimana|kenapa|berapa|apakah|piye carane)\b/i;
// Sinyal berat: jangan dibalas bercanda.
const CRISIS = /\b(bunuh diri|pengen mati|pingin mati|mau mati|ingin mati|capek hidup|cape hidup|lelah hidup|nyakitin diri|self[- ]?harm)\b/i;
// Kiasan dibuang dulu, sisanya tetap diperiksa.
const FIGURATIVE = /\b((pengen|pingin|mau|bisa) )?(mati (ketawa|ngakak|gaya|kutu)|ketawa sampai mati)\b/gi;

export function detectSmalltalk(input) {
  const text = String(input ?? "");
  if (CRISIS.test(text.replace(FIGURATIVE, " "))) return "heavy";
  const found = PATTERNS.find(([, pattern]) => pattern.test(text));
  if (!found) return null;
  if (found[0] !== "kabar" && (QUESTION.test(text) || text.trim().split(/\s+/).length > 12)) return null;
  return found[0];
}

const HELP = "Kalau lagi nggak aman sekarang, hubungi 119 ekstensi 8 (healing119.id) atau pergi ke IGD terdekat, dan minta orang terdekat menemani.";
const JOKE = "Kenapa programmer suka mode gelap? Soalnya lampu terang mengundang bug.";

export const SMALLTALK = {
  badung: {
    heavy: [`Gue serius, bre: gue peduli lu selamat. ${HELP} Gue cuma bot, jadi tolong ngobrol sama orang beneran, ya.`],
    kabar: ["Aman, bre. Bambu masih ada. Lu sendiri gimana?"],
    story: [`Nih: ${JOKE}`],
    capek: ["Waduh, hari lu berat? Rebahan bentar juga sah, bre. Capek gara-gara apa?"],
    gabut: ["Gabut level berapa, bre? Mau tebak-tebakan atau roasting?"],
    ngopi: ["Asik. Kopi item apa susu, bre?"],
    happy: ["Nah, gitu dong! Kabar bagusnya apa?"],
    laugh: ["Wkwk, seneng lu ketawa. Apaan yang kocak?"]
  },
  sopan: {
    heavy: [`Saya turut prihatin, dan keselamatan Anda penting. ${HELP} Saya hanya chatbot, jadi mohon hubungi orang yang bisa mendampingi Anda.`],
    kabar: ["Baik, terima kasih. Bagaimana kabar Anda hari ini?"],
    story: [`Ini satu: ${JOKE}`],
    capek: ["Sepertinya hari Anda berat. Tidak apa-apa beristirahat dulu. Mau bercerita?"],
    gabut: ["Sedang senggang, ya? Mau mengobrol santai atau membahas sesuatu?"],
    ngopi: ["Wah, nikmat. Kopi hitam atau pakai susu?"],
    happy: ["Senang mendengarnya. Ada kabar baik apa?"],
    laugh: ["Hehe, syukurlah bisa membuat Anda tertawa. Apa yang lucu?"]
  },
  jawa: {
    heavy: [`Aku melu prihatin, lur, lan slametmu kuwi penting. ${HELP} Aku mung bot, dadi tulung omong karo wong sing iso ngancani.`],
    kabar: ["Apik, lur. Kowe piye?"],
    story: [`Iki: ${JOKE}`],
    capek: ["Walah, dina iki abot ya? Ngaso sik ora apa-apa. Kesel merga apa?"],
    gabut: ["Gabut ta? Arep guyon opo crita-crita?"],
    ngopi: ["Mantep. Kopi ireng apa kopi susu?"],
    happy: ["Lha ngono! Ana kabar apik apa?"],
    laugh: ["Wkwk, apa sing lucu? Critakna."]
  },
  gaul: {
    heavy: [`Bro, ini gue serius: lu penting. ${HELP} Gue cuma bot, jadi please cerita ke orang beneran juga.`],
    kabar: ["Chill, bro. Lu gimana hari ini?"],
    story: [`Nih satu: ${JOKE}`],
    capek: ["Hari lu berat ya? Istirahat dulu gapapa. Mau spill?"],
    gabut: ["Gabut nih ye. Mau ngobrol random atau bahas sesuatu?"],
    ngopi: ["Asik, ngopi. Item apa susu?"],
    happy: ["Widih, ikut seneng. Ada kabar apa?"],
    laugh: ["Wkwk, apaan tuh? Spill dong."]
  }
};

// Variasi tambahan supaya tidak ada kategori dengan satu jawaban saja. Jawaban krisis sengaja tetap.
const EXTRA = {
  badung: { kabar: "Sehat, bre. Lagi ngunyah bambu. Lu gimana?", story: "Kenapa panda nggak pernah debat? Soalnya maunya hitam-putih doang.", capek: "Berat ya, bre. Tarik napas dulu. Mau cerita?", gabut: "Gabut? Kasih gue soal atau minta cerita lucu, bre.", ngopi: "Mantap, ngopi. Panda mah tetap tim bambu.", happy: "Asik! Ceritain dong, bre.", laugh: "Ngakak juga lu. Gara-gara apa?" },
  sopan: { kabar: "Saya baik. Semoga Anda juga, ya.", story: "Mengapa jam rajin sekali? Karena selalu mengejar waktu.", capek: "Silakan beristirahat sejenak. Apa yang membuat lelah?", gabut: "Mau saya temani dengan cerita ringan atau soal hitungan?", ngopi: "Selamat menikmati minumannya. Sambil mengobrol apa?", happy: "Ikut senang. Boleh diceritakan?", laugh: "Senang melihat Anda terhibur." },
  jawa: { kabar: "Sehat, lur. Kowe dhewe piye?", story: "Napa pitik nyabrang dalan? Ben tekan sisih kana, lur.", capek: "Leren sik, lur. Ana apa dina iki?", gabut: "Arep tak critani opo tak wenehi soal?", ngopi: "Wah, seger. Ngopine karo apa?", happy: "Melu seneng, lur. Critakna.", laugh: "Ngguyu terus, apik kuwi." },
  gaul: { kabar: "Aman jaya, bro. Lu sendiri?", story: "Kenapa WiFi galak? Soalnya gampang putus.", capek: "Capek ya, bro. Jeda dulu, terus spill.", gabut: "Gabut? Minta jokes atau kasih gue hitungan.", ngopi: "Ngopi time. Mantap, bro.", happy: "Gokil, ikut hepi. Spill!", laugh: "Ngakak juga. Apaan sih?" }
};
for (const [mode, lines] of Object.entries(EXTRA)) for (const [kind, line] of Object.entries(lines)) SMALLTALK[mode][kind].push(line);
