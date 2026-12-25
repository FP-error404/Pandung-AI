// Penjelasan pesan error yang umum. Urutan penting: yang spesifik di atas.
const ERRORS = [
  [/name '([\w.]+)' is not defined/i, (n) => [`Python NameError: \`${n}\` dipakai sebelum dibuat, atau salah ketik.`, `Cek ejaan \`${n}\`, dan pastikan dibuat atau di-import sebelum baris itu.`]],
  [/([\w$.]+) is not defined/i, (n) => [`ReferenceError: \`${n}\` belum dikenal di titik itu.`, `Cek ejaan \`${n}\`, dan pastikan dideklarasikan (let/const) atau di-import sebelum dipakai.`]],
  [/([\w$.]+) is not a function/i, (n) => [`TypeError: \`${n}\` dipanggil seperti fungsi, padahal isinya bukan fungsi.`, `Cetak dulu dengan console.log(typeof ${n}), lalu cek nama method dan apa yang sebenarnya disimpan di situ.`]],
  [/cannot (?:read|set) propert(?:y|ies).*(undefined|null)/i, (v) => [`TypeError: ada nilai ${v} yang diakses propertinya.`, "Cek variabel di sebelah kiri titik. Kalau elemen DOM, pastikan selector benar dan skrip jalan setelah elemennya ada."]],
  [/assignment to constant variable/i, () => ["TypeError: variabel `const` diberi nilai ulang.", "Pakai `let` kalau nilainya memang harus berubah."]],
  [/identifier '([\w$]+)' has already been declared/i, (n) => [`SyntaxError: \`${n}\` dideklarasikan dua kali.`, `Hapus salah satu deklarasi \`${n}\`, atau ganti namanya.`]],
  [/unexpected end of (?:json )?input/i, () => ["Data atau kode berakhir sebelum lengkap.", "Cek kurung atau kutip yang belum ditutup; kalau dari fetch/JSON.parse, cek apakah responsnya kosong."]],
  [/unexpected token/i, () => ["SyntaxError: ada karakter yang tidak diharapkan di posisi itu.", "Lihat baris yang disebut dan satu baris di atasnya: biasanya koma, kurung, atau kutip yang kurang atau kelebihan."]],
  [/indentationerror|expected an indented block|unindent does not match/i, () => ["Python IndentationError: indentasinya tidak konsisten.", "Samakan indentasi (4 spasi), jangan campur tab dan spasi."]],
  [/no module named '?([\w.]+)/i, (n) => [`Python tidak menemukan modul \`${n}\`.`, `Pastikan \`${n}\` sudah terpasang di environment yang dipakai, dan namanya benar.`]],
  [/maximum call stack|recursionerror|too much recursion/i, () => ["Rekursi tidak berhenti (atau terlalu dalam).", "Tambahkan atau perbaiki kondisi berhenti di fungsi rekursifnya."]],
  [/failed to fetch|cors/i, () => ["Permintaan jaringan gagal atau diblokir aturan CORS.", "Cek URL, koneksi, dan header CORS dari server. Lihat tab Network di DevTools."]],
  [/syntaxerror/i, () => ["SyntaxError: struktur kodenya tidak bisa dibaca.", "Tempel potongan kodenya supaya bisa dicek kurung dan kutipnya."]]
];

export function explainError(input) {
  for (const [pattern, describe] of ERRORS) {
    const m = String(input).match(pattern);
    if (m) {
      const [message, fix] = describe(m[1]);
      return { severity: "error", message, fix };
    }
  }
  return null;
}

export const looksLikeError = (input) => /error|exception|traceback|undefined|\bnull\b|cannot|can't|is not|failed|warning|line \d+|baris \d+/i.test(input);
