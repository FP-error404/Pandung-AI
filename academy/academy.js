const KEY = "pandung.learner.v1";
import { calculateMath } from "../skills/math.js";
import { read, write, remove, isObj, isStr, list } from "../core/store.js";
export const SUBJECTS = { javascript: "JavaScript", web: "HTML & CSS", python: "Python", logika: "Logika", matematika: "Matematika", keamanan: "Keamanan Web" };
// [mapel, tingkat, materi, soal, pilihan, indeks benar]
const BANK = [
  ["javascript",1,"let membuat variabel yang nilainya bisa diganti.",'let nama = "Pandung"; console.log(nama); Hasilnya?',["Pandung","nama","undefined"],0],
  ["javascript",2,"Operator + pada string menyambung teks.",'console.log("2" + 3)',["5","23","Error"],1],
  ["javascript",3,"const tidak bisa diberi nilai ulang.","const a = 1; a = 2;",["a jadi 2","Error","a tetap 1 tanpa error"],1],
  ["web",1,"HTML menyusun struktur halaman.","Tag untuk paragraf?",["<p>","<a>","<div>"],0],
  ["web",2,"CSS memilih elemen lewat selector.","Selector untuk class kartu?",["#kartu",".kartu","kartu"],1],
  ["web",3,"Flexbox mengatur item dalam satu sumbu.","Properti untuk menengahkan di sumbu utama flex?",["align-items","justify-content","text-align"],1],
  ["python",1,"print() menampilkan nilai.",'print("Halo")',["Halo",'"Halo"',"print"],0],
  ["python",2,"Indeks list mulai dari 0.","x = [4,5,6]; print(x[1])",["4","5","6"],1],
  ["python",3,"range(n) berhenti sebelum n.","list(range(3))",["[1,2,3]","[0,1,2]","[0,1,2,3]"],1],
  ["logika",1,"AND benar hanya jika keduanya benar.","true && false",["true","false","error"],1],
  ["logika",2,"OR benar jika salah satu benar.","!(false || true)",["true","false","null"],1],
  ["logika",3,"Ikuti pola selisihnya.","2, 6, 12, 20, ...",["28","30","32"],1],
  ["matematika",1,"Kali dikerjakan sebelum tambah.","2 + 3 × 4",["20","14","24"],1],
  ["matematika",2,"Persen berarti per seratus.","25% dari 80",["20","25","40"],0],
  ["matematika",3,"Pindahkan konstanta, lalu bagi.","3x + 5 = 20, x = ?",["5","3","8"],0],
  ["keamanan",1,"Password unik membatasi dampak kebocoran.","Praktik password yang baik?",["Satu untuk semua","Unik tiap akun","Tanggal lahir"],1],
  ["keamanan",2,"textContent tidak menafsirkan HTML.","Cara aman menampilkan input pengguna?",["innerHTML","textContent","eval"],1],
  ["keamanan",3,"Query berparameter memisahkan data dari perintah.","Pencegahan SQL injection?",["Sambung string","Query berparameter","Sembunyikan form"],1]
];

const empty = () => ({ xp: 0, correct: 0, subjects: {}, achievements: [] });
// Nomor soal harus bilangan bulat milik mapelnya; hitungan harus bilangan bulat tidak negatif.
const count = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : 0);
const belongs = (id, subject) => Number.isInteger(id) && BANK[id]?.[0] === subject;
const repairSubject = (s, name) => ({ ...s,
  done: [...new Set(list(s.done).filter((i) => belongs(i, name)))],
  missed: Object.fromEntries(Object.entries(isObj(s.missed) ? s.missed : {}).filter(([k, v]) => /^\d+$/.test(k) && belongs(Number(k), name) && count(v) > 0)),
  correct: count(s.correct), mistakes: count(s.mistakes), streak: count(s.streak), difficulty: [1, 2, 3].includes(s.difficulty) ? s.difficulty : 1 });
const repair = (d) => isObj(d) ? { ...d, xp: count(d.xp), correct: count(d.correct),
  subjects: Object.fromEntries(Object.entries(isObj(d.subjects) ? d.subjects : {}).filter(([k, s]) => Object.hasOwn(SUBJECTS, k) && isObj(s)).map(([k, s]) => [k, repairSubject(s, k)])),
  achievements: list(d.achievements).filter(isStr) } : null;
export const loadLearner = () => read(KEY, repair) ?? empty();
const save = (data) => write(KEY, data);
export const resetLearner = () => remove(KEY);
const subjectOf = (data, name) => data.subjects[name] ??= { done: [], missed: {}, correct: 0, mistakes: 0, streak: 0, difficulty: 1 };
export const levelOf = (xp) => 1 + Math.floor(xp / 50);

const toQuestion = ([subject, difficulty, lesson, question, options, answer], id) => ({ id, subject, difficulty, lesson, question, options, answer });
export const getQuestion = (id) => toQuestion(BANK[id], id);

// Prioritas: soal yang sering salah, lalu yang belum selesai, di tingkat saat ini.
export function nextQuestion(subject, previous = -1) {
  if (!Object.hasOwn(SUBJECTS, subject)) return null;
  const s = subjectOf(loadLearner(), subject);
  const pool = BANK.map(toQuestion)
    .filter((q) => q.subject === subject && q.difficulty <= s.difficulty && q.id !== previous);
  const score = (q) => (s.missed[q.id] ?? 0) * 10 + (s.done.includes(q.id) ? 0 : 5) + (q.difficulty === s.difficulty ? 1 : 0);
  return pool.sort((a, b) => score(b) - score(a))[0] ?? nextQuestion(subject);
}

export function submit(id, choice) {
  const [subject, , , , options, answer] = BANK[id];
  const data = loadLearner();
  const s = subjectOf(data, subject);
  const ok = choice === answer;
  if (ok) {
    s.correct += 1; s.streak += 1; data.correct += 1;
    delete s.missed[id];
    if (!s.done.includes(id)) { s.done.push(id); data.xp += 10 * BANK[id][1]; }
    if (s.streak >= 1 && s.done.some((d) => BANK[d][1] === s.difficulty) && s.difficulty < 3) { s.difficulty += 1; s.streak = 0; }
  } else {
    s.mistakes += 1; s.streak = 0;
    s.missed[id] = (s.missed[id] ?? 0) + 1;
    s.difficulty = Math.max(1, s.difficulty - 1);
  }
  for (const [name, met] of [["Jawaban benar pertama", data.correct >= 1], ["5 jawaban benar", data.correct >= 5], ["Level 3", levelOf(data.xp) >= 3]]) {
    if (met && !data.achievements.includes(name)) data.achievements.push(name);
  }
  save(data);
  return { ok, correctAnswer: options[answer] };
}

export function report() {
  const data = loadLearner();
  const rows = Object.entries(data.subjects).map(([k, s]) => `${SUBJECTS[k]}: tingkat ${s.difficulty}, benar ${s.correct}, salah ${s.mistakes}`);
  return [`Level ${levelOf(data.xp)} · ${data.xp} XP`, ...rows, data.achievements.length ? `🏅 ${data.achievements.join(", ")}` : ""].filter(Boolean).join("\n");
}

// Soal acak: jawaban dan pembahasan dihitung oleh Math Engine, tidak disimpan ke progres.
export const LEVELS = ["mudah", "sedang", "sulit"];
export function randomMath(level = "mudah", random = Math.random) {
  const int = (min, max) => min + Math.floor(random() * (max - min + 1));
  const a = int(2, 12), b = int(2, 12), c = int(2, 20);
  const question = level === "sulit" ? `${a}x + ${c} = ${a * b + c}`
    : level === "sedang" ? (random() < 0.5 ? `${a} * ${b} - ${c}` : `${int(1, 9) * 10}% dari ${int(2, 30) * 10}`)
      : `${a + c} ${random() < 0.5 ? "+" : "-"} ${b}`;
  const { result, steps } = calculateMath(question);
  return { level, question, answer: result, solution: steps.join("\n") };
}
export const checkMath = (quiz, input) => String(input).trim() !== "" && Math.abs(Number(String(input).trim().replace(",", ".")) - quiz.answer) < 1e-9;
