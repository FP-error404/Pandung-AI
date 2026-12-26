// Nilai/skor pribadi ("skor ujian gue 90, bagus gak?"): tanggapan jujur berbasis rentang, bukan data pertandingan.
import { SCHOOL } from "./realtime.js";

const SUBJECT = /\b(skor|nilai(?!\s+(?:tukar|x\b|y\b|n\b|terbesar|terkecil|tertinggi|terendah))|ipk)/;
const JUDGE = /\b(bagus|jelek|lumayan|cukup|gimana|bagaimana|apakah|kecil|tinggi|rendah|lulus|dapet|dapat|dpt)\b|\?/;
const MINE = /\b(gue|gua|gw|aku|saya|ku|nilaiku|skorku)\b/;
const HONEST = "Gue nggak tau KKM atau rata-rata kelas lu, jadi ini patokan umum aja.";

export function detectScore(input) {
  const t = String(input).toLowerCase();
  if (t.length > 160 || /\b(hati|cinta)\b/.test(t) || !SUBJECT.test(t) || !JUDGE.test(t) || !(SCHOOL.test(t) || MINE.test(t))) return null;
  // Satu angka saja; daftar angka adalah soal hitungan atau bukan urusan ini.
  const numbers = t.match(/\d+(?:[.,]\d+)?/g);
  if (numbers?.length !== 1) return null;
  return { value: Number(numbers[0].replace(",", ".")), gpa: /\bipk\b/.test(t), bigScale: /\b(try ?out|utbk|snbt|toefl|game)\b/.test(t) };
}

function verdict({ value, gpa, bigScale }) {
  if (gpa && value <= 4) {
    return value >= 3.5 ? `IPK ${value} itu bagus banget (skala 4). Pertahanin.` : value >= 3 ? `IPK ${value} itu udah bagus (skala 4). Masih ada ruang buat naik.` : `IPK ${value} (skala 4) masih bisa didongkrak. Cek mata kuliah mana yang paling narik ke bawah.`;
  }
  if (bigScale || value > 100 || gpa) {
    return `${value} belum bisa gue nilai bagus atau nggaknya, karena skalanya beda-beda. Bandingin sama target, passing grade, atau skor lu sebelumnya.`;
  }
  if (value >= 85) return `${value} itu bagus banget, kalau skalanya 0–100. Mantap!`;
  if (value >= 75) return `${value} itu udah bagus, kalau skalanya 0–100. Tinggal poles dikit lagi.`;
  if (value >= 60) return `${value} itu cukup, kalau skalanya 0–100. Cek soal yang salah biar naik.`;
  return `${value} masih bisa dinaikin, kalau skalanya 0–100. Santai, satu nilai bukan penentu lu pinter atau nggak. Mulai dari materi yang paling bikin bingung.`;
}

export function scoreReply(found, mode) {
  const text = `${verdict(found)} ${HONEST}`;
  if (mode === "sopan") return text.replace(/\blu\b/g, "Anda").replace(/\bGue\b/g, "Saya").replace(/\bnggak\b/g, "tidak");
  if (mode === "gaul") return text.replace(/\blu\b/g, "lo");
  return text;
}
