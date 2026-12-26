// Pertanyaan yang jawabannya berubah terus: dijawab jujur "nggak tersedia offline", tidak dikarang.
// Jam dan tanggal pengecualian, karena bisa dibaca dari perangkat.
import { pick } from "../core/personality.js";

const NOW = /\b(hari ini|sekarang|skrg|skrng|saat ini|terkini|terbaru|semalam|kemarin|tadi malam|barusan|besok|minggu ini|bulan ini|tahun ini|saiki|dino iki)\b/;
const ASK = /\b(berapa|siapa|apa|apakah|gimana|bagaimana|kapan|cek|info)\b|\?$/;
// Permintaan bikin sesuatu, opini, atau pertanyaan sejarah bukan permintaan data terkini.
const SKIP = /\b(cara|bikin|buat|kode|code|coding|python|javascript|api|program|menurut|terbaik|pertama|dulu|diri|prank|kenapa|mengapa|jelaskan|jelasin|apa itu)\b|\bke ?\d/;

// "skor" bisa berarti hasil pertandingan atau nilai pribadi; dua sinyal ini memisahkannya.
export const SCHOOL = /\b(ujian|ulangan|rapor|raport|sekolah|kuliah|kampus|kuis|quiz|try ?out|utbk|snbt|toefl|ielts|ipk|tugas|semester|matematika|fisika|kimia|biologi)\b/;
const PERSONAL_SCORE = /\b(?:skor|nilai)(?:\s+[a-z]+){0,2}\s+(?:gue|gua|gw|aku|saya|ku)\b|\b(?:gue|gua|gw|aku|saya)\s+(?:dapet|dapat|dpt)\b|\b(?:skorku|nilaiku)\b|\b(?:bagus|jelek|lumayan|lulus)\b/;
const SPORT = /\b(bola|sepak ?bola|pertandingan|laga|liga|piala|gol|goal|timnas|klub|vs|versus|lawan|live|skor akhir|babak|motogp|badminton|bulu tangkis|basket|voli)\b/;
const matchScore = (t) => /\b(skor|klasemen)\b/.test(t) && !SCHOOL.test(t) && (SPORT.test(t) || !PERSONAL_SCORE.test(t));

const RULES = [
  ["harga", (t) => (/\b(harga|kurs|nilai tukar)\b/.test(t) && (NOW.test(t) || /\b(bitcoin|btc|ethereum|kripto|crypto|emas|saham|dollar|dolar|usd|bbm|bensin|pertalite|pertamax)\b/.test(t))) || /\b(bitcoin|btc|saham|dolar|usd)\b.*\b(berapa|sekarang|hari ini)\b/.test(t)],
  ["skor", (t) => matchScore(t) || /\b(hasil (?:pertandingan|laga|bola|balapan|pemilu)|jadwal (?:bola|pertandingan|liga|siaran))\b/.test(t) || (/\b(menang|juara)\b/.test(t) && /\b(siapa|apa)\b/.test(t) && NOW.test(t))],
  ["cuaca", (t) => (/\b(cuaca|prakiraan)\b/.test(t) && ASK.test(t)) || /\b(hari ini|besok|nanti|sore ini|malam ini)\b.*\bhujan\b.*(\?|\b(gak|ga|nggak|tidak)\b)/.test(t)],
  ["jabatan", (t) => /\bsiapa(?:kah)?\b.*\b(presiden|wakil presiden|wapres|perdana menteri|menteri|gubernur|wali ?kota|bupati|ceo|ketua (?:dpr|mpr|umum))\b/.test(t)],
  ["berita", (t) => /\bberita\b.*\b(terbaru|terkini|hari ini|sekarang|semalam|kemarin)\b|\bkabar (terbaru|terkini)\b/.test(t)]
];
const CLOCK = /^(?:(?:sekarang|hari ini|skrg)\s+)?(?:(?:jam|pukul) berapa|tanggal berapa|hari apa|tahun berapa)(?:\s+(?:sekarang|hari ini|ini|sih|dong|bre|ya))*$/;

export function detectRealtime(input) {
  const t = String(input).toLowerCase().replace(/[.,!]+/g, " ").replace(/\s+/g, " ").trim();
  if (CLOCK.test(t.replace(/\?/g, "").trim())) return "waktu";
  if (t.split(" ").length > 14 || SKIP.test(t) || !(ASK.test(t) || NOW.test(t))) return null;
  return RULES.find(([, test]) => test(t))?.[0] ?? null;
}

const NAME = { harga: "harga atau kurs terkini", skor: "hasil pertandingan", cuaca: "cuaca", jabatan: "siapa yang menjabat sekarang", berita: "berita terbaru" };
const SOURCE = { harga: "aplikasi bursa, bank, atau situs resminya", skor: "situs olahraga atau liga resminya", cuaca: "BMKG", jabatan: "situs resmi pemerintah atau lembaganya", berita: "portal berita yang lu percaya" };
const TEXT = {
  badung: ["Yang itu gue nggak tau, bre: {nama} itu data real-time, sedangkan gue jalan offline tanpa internet. Cek di {sumber}.", "Jujur aja, bre, gue nggak punya info {nama}. Pandung jalan offline, jadi cek {sumber} ya."],
  gaul: ["Gue nggak punya data {nama}, bro. Mode gue offline, cek {sumber} aja.", "Jujur, {nama} di luar jangkauan gue yang offline. Cek {sumber} ya."],
  sopan: ["Maaf, informasi {nama} tidak tersedia karena Pandung bekerja offline. Silakan cek {sumber}.", "Saya tidak memiliki data {nama} karena bekerja offline. Silakan periksa {sumber}."],
  jawa: ["Aku ora ngerti bab {nama}, Lur, amarga mlaku offline. Cek neng {sumber}.", "Data {nama} ora ana, Lur. Aku mlaku offline, delok {sumber} wae."]
};

export function realtimeReply(kind, mode, now = new Date()) {
  if (kind === "waktu") {
    const date = now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const time = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    return `Menurut jam perangkat ini: ${date}, pukul ${time}.`;
  }
  const tone = Object.hasOwn(TEXT, mode) ? mode : "badung";
  const sumber = tone === "badung" || tone === "gaul" ? SOURCE[kind] : SOURCE[kind].replace("yang lu percaya", "tepercaya");
  return pick(TEXT[tone], `realtime:${tone}`).replace("{nama}", NAME[kind]).replace("{sumber}", sumber);
}
