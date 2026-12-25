// Personality Engine: anti-ulang, gaya jawaban, dan auto-sass. Hanya mengubah pembungkus, tidak pernah angka atau fakta.
const DEPTH = 5;
const used = new Map();
let outputs = [], lastKey = null, streak = 0, turn = 0, sassAt = -9, serious = false;

export function resetPersonality() {
  used.clear();
  outputs = []; lastKey = null; streak = 0; turn = 0; sassAt = -9; serious = false;
}
// Setelah sinyal krisis, tidak ada lagi candaan di obrolan ini.
export const isSerious = () => serious;
export const markSerious = () => { serious = true; };

// Hindari 5 pilihan terakhir; kalau pilihannya sedikit, ambil yang paling lama tidak dipakai.
export function pick(items, key) {
  if (!Array.isArray(items) || !items.length) return "";
  const history = used.get(key) ?? [];
  const fresh = items.filter((item) => !history.includes(item));
  const chosen = fresh.length ? fresh[Math.floor(Math.random() * fresh.length)]
    : [...items].sort((a, b) => history.lastIndexOf(a) - history.lastIndexOf(b))[0];
  used.set(key, [...history, chosen].slice(-DEPTH));
  return chosen;
}

// Dipanggil sekali per pesan: hitung berapa kali beruntun hal yang sama ditanyakan.
export function observe(key) {
  turn += 1;
  streak = key === lastKey ? streak + 1 : 1;
  lastKey = key;
}

const TEASE = {
  badung: ["Lagi ngetes panda ya? Tetap {r}, bre 😂", "Ditanya berapa kali juga tetap {r}, bre 🐼"],
  gaul: ["Ngetes gue nih? Masih {r}, bro 😂", "Plot twist nggak ada: tetap {r}."],
  sopan: ["Pertanyaannya sama, hasilnya tetap {r}.", "Sudah dicek lagi, hasilnya tetap {r}."],
  jawa: ["Ngetes aku ta? Tetep {r}, lur.", "Takon maneh ya tetep {r}, lur."]
};
const AGAIN = {
  badung: ["Sama kayak barusan, bre:", "Gue ulang ya:", "Masih soal yang itu:"],
  gaul: ["Sama kayak tadi, bro:", "Replay ya:", "Yang ini lagi:"],
  sopan: ["Sama seperti sebelumnya:", "Saya ulangi:", "Berikut sekali lagi:"],
  jawa: ["Padha karo mau, lur:", "Tak baleni ya:", "Isih sing kuwi:"]
};
const SASS = ["Soal segini doang nanya panda? 😂", "Waduh, kalkulator lu lagi cuti ya?", "Ini mah soal pemanasan, bre 🐼", "Jari masih lengkap kan? Wkwk."];
const LEARNING = /\b(\w*ajar\w*|cara\w*|langkah\w*|kpk|fpb|soal|jelas\w*|kenapa)\b/i;

// Gaya jawaban hitungan. `core` ("ekspresi = hasil") selalu ikut utuh di semua gaya.
export function styleMath({ core, expression, result }, { mode, label, input, followsMath }) {
  if (!serious && streak >= 3) return `${pick(TEASE[mode], "tease").replace("{r}", result)}\n${core}`;
  if (streak === 2) return `${pick(AGAIN[mode], "again")} ${core}`;
  const mixed = /[*/]/.test(expression) && /\d\s*[+-]/.test(expression) && !/[()^√!]/.test(expression);
  const note = mixed ? "Kali/bagi dihitung dulu, baru tambah/kurang." : "Mau langkahnya? Tanya \"cara ngerjainnya?\".";
  const styles = [core, `${label} ${core}`, `${core}\n💡 ${note}`, followsMath ? `Lanjut hitungan berikutnya: ${core}` : `Soalnya masuk: ${core}`];
  const styled = styles[Number(pick(["0", "1", "2", "3"], "math-style"))];

  const trivial = /^\s*\d\s*[+\-*]\s*\d\s*$/.test(expression) && result !== undefined;
  if (trivial && !serious && ["badung", "gaul"].includes(mode) && !LEARNING.test(input) && turn - sassAt >= 4 && Math.random() < 0.5) {
    sassAt = turn;
    return `${pick(SASS, "sass")}\n${styled}`;
  }
  return styled;
}

// Lapisan global: balasan yang persis sama dengan salah satu dari 5 terakhir diberi pembuka berbeda.
export function vary(text, mode, skip = false) {
  const repeated = !skip && !serious && outputs.includes(text);
  outputs = [...outputs, text].slice(-DEPTH);
  return repeated ? `${pick(AGAIN[mode], "again")}\n${text}` : text;
}
