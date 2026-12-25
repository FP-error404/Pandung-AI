// Pengetahuan lokal yang ditulis manual.
export const FACTS = {
  javascript: "JavaScript adalah bahasa pemrograman yang membuat halaman web interaktif. Jalan di browser, juga di server lewat Node.js.",
  html: "HTML adalah bahasa markup untuk menyusun struktur halaman web: judul, paragraf, tombol, form.",
  css: "CSS mengatur tampilan halaman web: warna, ukuran, tata letak, animasi.",
  python: "Python adalah bahasa pemrograman bersintaks ringkas, sering dipakai untuk otomasi, data, dan web.",
  variabel: "Variabel adalah nama untuk menyimpan nilai, contoh: let umur = 20;",
  function: "Function adalah blok kode bernama yang bisa dipanggil berulang, contoh: function sapa() {}",
  array: "Array adalah daftar berurutan, contoh: [\"a\", \"b\"]. Indeksnya mulai dari 0.",
  loop: "Loop mengulang kode selama syaratnya terpenuhi, contoh: for dan while.",
  api: "API adalah antarmuka supaya satu program bisa memakai fitur program lain.",
  llm: "LLM adalah model bahasa besar yang dilatih dari banyak teks. Pandung bukan LLM.",
  pwa: "PWA adalah web yang bisa di-install dan bisa jalan offline."
};

const ASKS = [
  /\b(?:apa itu|apa sih|apaan itu|(?:jelasin|jelaskan|pengertian)(?:\s+(?:apa\s+(?:itu|sih)|itu|soal|tentang))?)\s+([a-z]+)/,
  /\b([a-z]+)\s+(?:itu\s+apa|apaan)\b/
];

export function findTopic(input) {
  const text = String(input).toLowerCase();
  return ASKS.map((pattern) => text.match(pattern)?.[1]).find((topic) => topic && Object.hasOwn(FACTS, topic)) ?? null;
}
