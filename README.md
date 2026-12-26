# Pandung AI — Panda Badung

**Pandung AI** adalah chatbot rule-based modular bertema panda. Project ini dibuat dengan HTML, CSS, dan JavaScript murni, menggunakan ES Modules, tanpa framework, dependensi eksternal, LLM, atau API.

Seluruh pemrosesan pesan dilakukan di browser. Karena menggunakan aturan dan pola yang sudah ditulis di source code, Pandung AI bukan chatbot generatif: jawaban yang bisa diberikan dibatasi oleh intent, kamus, dan skill yang tersedia.

## Fitur

- UI gelap dengan tema `#0f0f10`, bubble pengguna merah `#e63946`, dan tombol kirim hijau `#4ade80`.
- Empat mode bahasa: **Badung**, **Sopan**, **Jawa**, dan **Gaul**. Setiap mode memiliki kamus banter, fallback, sapaan, dan gaya respons sendiri.
- Badge **Micin Lv.X** naik satu level setiap tiga pesan pengguna, maksimal level 10.
- Intent resolver (`core/intent.js`) menentukan maksud pesan sebelum memilih skill.
- **Cortex** (`core/dialog.js`, `core/context.js`, `core/entities.js`): tugas beberapa giliran, sambungan konteks, dan pelacakan hal yang baru disebut. Semuanya aturan, bukan LLM.
- Memori delapan giliran (`core/memory.js`) untuk follow-up dan "masih inget masalah tadi?".
- Voice composer (`core/voice.js`): satu karakter, empat gaya; penutup hanya saat pamit atau berterima kasih.
- Small talk (gabut, ngopi, capek, kabar, bercanda). Pesan bernada krisis dijawab serius dengan nomor bantuan.
- **Memory Vault**: `ingat ...`, `apa yang lu ingat tentang gue?`, `lupakan ...`, `hapus semua ingatan`. Tersimpan di localStorage perangkat ini (termasuk pilihan bahasa), tidak disinkronkan, bukan penyimpanan terenkripsi.
- **Multi-Skill**: maksimal 3 tugas per pesan, dipisah `sekalian`, `lalu`, `terus`, `habis itu`, `dan juga`.
- **Pandung Lab**: preview prank di iframe `sandbox="allow-scripts"`.
- **Bongkar Otak**: tombol "Kok bisa?" menampilkan aturan dan skill yang dijalankan.
- **Workshop** (`workshop/`): editor HTML/CSS/JS, Run, console, salin, download. Iframe sandbox + CSP. Default **Run aman** (skrip halaman mati, JS di Worker 3 detik); **Run interaktif** tanpa batas waktu dan minta izin.
- **Pocket OS** (`tools/`): catatan, checklist, timer (hanya saat aplikasi terbuka), ekspor JSON, `hapus semua data`.
- **Academy** (`academy/`): 6 mapel, 18 soal, XP, tingkat adaptif. UI panel di `ui/`.
- **PWA**: `manifest.webmanifest` + `service-worker.js`. Butuh HTTPS atau localhost; buka sekali saat online sebelum offline.
- **Mission Control**: template portofolio, landing page, game tebak angka. Rencana dikonfirmasi dulu; riwayat 10 misi bisa diekspor.
- Banter hanya aktif jika ada sinyal bercanda. Uji cepat: `node tests/uji.mjs`.
- Skill matematika menggunakan parser rekursif aman untuk `+`, `-`, `*`, `/`, tanda kurung, dan kata `kali`, `tambah`, `kurang`, serta `bagi`. Skill ini tidak menggunakan `eval`.
- Pemeriksa kode heuristik untuk typo JavaScript/Python yang umum, kurung tidak seimbang, kutip yang belum ditutup, indikasi titik dua Python yang hilang, dan penggunaan `var`.
- Lima contoh prank HTML/JavaScript yang hanya mengubah tampilan halaman lokal. Tidak ada pengiriman data, akses file, atau tindakan destruktif.
- Getaran singkat melalui `navigator.vibrate()` ketika bot membalas pada mode Badung, Jawa, atau Gaul, jika browser/perangkat mendukungnya.
- Respons ditambahkan ke DOM menggunakan `textContent` agar pesan pengguna dan contoh kode tidak dieksekusi sebagai HTML.

## Struktur folder

```text
pandung-ai/
├── index.html, style.css, README.md, package.json
├── manifest.webmanifest, service-worker.js
├── core/      engine, intent, planner, dialog, context, entities, memory, profile-memory, mission, voice, store
├── langs/     id_badung, id_sopan, jawa, id_gaul
├── skills/    math, coding, errors, prank, banter, smalltalk, knowledge
├── tools/     pocket
├── workshop/  sandbox
├── academy/   academy
├── ui/        panels
├── icons/
└── tests/     uji.mjs, browser.mjs, data-v612.json
```

## Menjalankan secara lokal

ES Modules umumnya perlu dibuka melalui HTTP lokal, bukan `file://`.

Dengan Python:

```bash
cd pandung-ai
python -m http.server 8000
```

Kemudian buka:

```text
http://localhost:8000
```

Alternatifnya, gunakan ekstensi server lokal pada editor yang Anda pakai. Project tidak membutuhkan `npm install`, proses build, atau konfigurasi bundler.

## Tes

```bash
node tests/uji.mjs       # logika, tanpa dependensi
node tests/benchmark.mjs # 65 soal audit + regresi internal
node tests/browser.mjs   # UI di Chromium, opsional
```

Tes browser butuh Playwright: `npm i -D playwright && npx playwright install chromium`.

## Deploy ke GitHub Pages

1. Buat repository GitHub bernama `pandung-ai`.
2. Unggah seluruh isi folder `pandung-ai/` ke root repository. Pastikan `index.html` berada langsung di root.
3. Buka **Settings → Pages** pada repository.
4. Pada bagian **Build and deployment**, pilih **Deploy from a branch**.
5. Pilih branch utama (misalnya `main`) dan folder `/ (root)`, lalu simpan.
6. Tunggu workflow Pages selesai, kemudian buka URL Pages yang ditampilkan GitHub.

Semua import memakai path relatif (`./core/engine.js`, `../langs/...`, dan `../skills/...`), sehingga dapat berjalan pada root domain maupun URL project GitHub Pages. Nama file dan folder harus dipertahankan dengan kapitalisasi yang sama.

## Catatan teknis

- `core/engine.js` menyimpan state percakapan di memori halaman. Memory Vault tetap tersimpan, tetapi memuat ulang halaman akan mengatur ulang penghitung pesan, level micin, topik, dan riwayat anti-repeat.
- Level micin dihitung berdasarkan jumlah pesan pengguna yang diproses: `floor(totalMsg / 3)`, dibatasi maksimum 10.
- Pemeriksaan kode bersifat heuristik, bukan compiler atau linter lengkap. Hasilnya perlu diverifikasi dengan menjalankan tes proyek sebenarnya.
- Fitur getar bergantung pada dukungan browser, perangkat, izin, dan kebijakan interaksi pengguna.
- Contoh prank sebaiknya digunakan untuk hiburan ringan dan dengan persetujuan orang yang menggunakannya.

## Roadmap: hybrid Ollama

Versi saat ini sengaja **100% lokal di browser** dan tidak mengirim request ke server. Roadmap opsional adalah mode hybrid dengan Ollama untuk jawaban yang membutuhkan generasi teks lebih luas.

Rencana integrasi yang disarankan:

1. Pertahankan router dan skill rule-based sebagai jalur utama serta fallback offline.
2. Tambahkan backend perantara milik sendiri untuk berkomunikasi dengan instance Ollama.
3. Sediakan toggle yang jelas antara mode Rule-Based dan mode Hybrid.
4. Tetapkan batas waktu, penanganan kegagalan, dan batas panjang input/output.
5. Jangan menaruh kredensial atau akses jaringan internal di frontend publik GitHub Pages.

GitHub Pages hanya meng-host file statis; Ollama perlu berjalan di mesin/server terpisah. Roadmap ini belum diimplementasikan dalam project ini.

## v6.1 Stabilization

- "coding dan roast" diproses sebagai dua tugas.
- Soal Academy aktif bertahan saat pindah tab/tutup panel (hilang kalau halaman di-reload).
- Status misi: disiapkan, sedang dikerjakan, selesai (mengikuti checklist).
- Deteksi loop diperluas, tapi tetap tebakan pola, bukan jaminan aman.

## v6.1.1

- "error ... dan roast gue" jadi dua tugas.
- Game tebak angka menolak input kosong dan di luar 1-10 (misi/kerangka lama tidak ikut berubah).
- Status misi dihitung dari tugas yang tersisa; ekspor memakai status yang sama dengan layar.
- String di dalam kode tidak memicu deteksi krisis; komentar dan kalimat biasa tetap memicu.
- Deteksi krisis hanya pencocokan kata, bukan sistem pemantauan keselamatan.

## v6.1.2

- Data tersimpan divalidasi; yang rusak dicadangkan di kunci `*.rusak` (belum ada tombol pulihkan).
- Indikator tersimpan / gagal simpan.
- Tombol "JS saja": Worker yang dimatikan setelah 3 detik, tanpa DOM. Run biasa tetap bisa macet, dan boros memori tetap berisiko.

## v6.1.3

- Hapus semua data hanya melapor berhasil kalau semua penghapusan terbukti berhasil; kalau tidak, disebutkan bagian mana yang mungkin masih tersimpan.
- Workshop: **Run aman** jadi default. **Run interaktif** minta izin lewat tombol terpisah; kode berisiko wajib centang persetujuan. Contoh bawaan langsung jalan.
- Batas pesan Worker ditegakkan di sisi penerima (tidak bisa dilewati `postMessage`): lewat batas, Worker dimatikan.
- Isi data Academy, Mission, Pocket, dan preferensi divalidasi. Mapel tak dikenal tidak lagi bikin Academy crash.

## v6.2.0 — Cortex

| Bagian | Contoh |
| --- | --- |
| State Machine | `pasang timer` → ditanya durasi → `25 menit`. Sama untuk `catat ide`, `bikin daftar tugas`, `bantu gue bikin website` (pilih jenis → `ya`), dan `gue ada error` (tempel pesannya). |
| Context Resolver | `hitung 25 x 4` → `terus dibagi 5`; `apa itu html` → `kalau css?`; `mau belajar python` → `kalau logika?`; `cek error di fungsi tadi`. |
| Entity Tracking | `kita lagi bahas apa?` merangkum topik, file, fungsi, angka, proyek, dan daftar terakhir. |
| Tugas lewat chat | `lihat tugas`, `centang yang pertama`, `hapus tugas nomor 2`, `hapus yang terakhir`. |

Aturan mainnya:

- Pertanyaan Pandung hanya berlaku untuk pesan berikutnya (diulang sekali kalau jawabannya tidak pas). `batal` membatalkan.
- Pesan bernada krisis selalu diutamakan dan tidak pernah disimpan sebagai jawaban.
- Angka hasil hitungan cuma bisa disambung dalam 3 pesan berikutnya.
- Semua konteks hanya hidup selama halaman terbuka dan ikut terhapus saat data dihapus.
- Tombol "Kok bisa?" menampilkan hasil tafsiran dan perubahan state.

Keterbatasan: tetap pencocokan pola. Kalimat di luar pola masuk fallback, dan penjelasan error hanya untuk daftar error umum di `skills/errors.js`.

## v6.3.0 — Math Engine

- `skills/math.js`: aritmetika, pangkat, akar, persen, faktorial, konversi satuan, persamaan linear, KPK/FPB, faktorisasi prima, statistik, geometri, deret, dan soal cerita template. Tanpa `eval`, tanpa API.
- Lanjutan obrolan: "terus dibagi 5", "2x lipat", "dalam km?", "cara ngerjainnya?".
- Academy (Matematika): soal acak mudah/sedang/sulit beserta pembahasan.
- Angka: `150.000` = seratus lima puluh ribu; desimal boleh pakai koma atau titik.
- Perbaikan: Mission Control melaporkan gagal simpan dan bisa dicoba lagi; nama tugas/catatan kembar tidak salah sasaran.

## v6.3.1 — Personality Engine

- Parser: `x`/`×` di antara angka = kali, perkalian implisit `2(3+4)`, "cara ngerjain <soal baru>" menghitung soal baru.
- `core/personality.js`: anti-ulang 5 terakhir, gaya jawaban hitungan, sadar pertanyaan berulang, auto-sass (badung/gaul, ada jeda).
- Setelah sinyal krisis, candaan dimatikan sampai obrolan direset.

## v6.3.2 — Math Wrapper + Chatty Layer

- `skills/math.js`: sapaan/interjeksi di awal dan akhir pesan dibersihkan sebelum parsing tanpa mengubah variabel aljabar atau tanda faktorial/deret.
- `core/intent.js`: soal matematika yang terdeteksi solver diprioritaskan sebelum coding, prank, knowledge, banter, dan smalltalk.
- `skills/chatty.js`: callout, tawa singkat, dan gibberish punya balasan ringkas per mode bahasa dengan anti-repeat. Input berangka/operator dan pertanyaan yang jelas tidak diambil alih oleh deteksi gibberish.
- Service worker memakai cache `pandung-v6.3.2` dan memasukkan `skills/chatty.js` ke precache offline.


## v6.4.0 — Knowledge Atlas

```
knowledge/manifest.json    daftar pack (id, name, version, file, category)
knowledge/packs/*.json     isi konsep
core/knowledge.js          loader + cache
skills/knowledge.js        pencarian + penyusun jawaban
```

**Format konsep:** `{ id, topic, subject, concept, aliases[], facts[], explanation: { simple, detailed }, related[], confidence }`

**Menambah pack:** buat file di `knowledge/packs/`, daftarkan di `manifest.json`, tambahkan ke `FILES` di `service-worker.js`, naikkan versi cache, lalu jalankan `node tests/uji.mjs`. Tulis alias sebagai pertanyaan lengkap; `id` harus unik.

**Offline & lazy load:** pack dibaca ke memori saat pengguna mulai mengetik, dan file-nya di-precache service worker (Cache API). Belum pakai localStorage/IndexedDB.

**Batasan:** isi fakta berbahasa Indonesia di semua mode (yang berubah hanya pembuka/penutup). Pencarian memakai token berbobot IDF, alias, dan Levenshtein; belum BM25 penuh.

## v6.4.1 — Random Chat & fallback baru

- `skills/casual.js`: obrolan santai per mode, sambungan "terus?/kenapa?", dan tebak-tebakan.
- Pertanyaan di luar Atlas dijawab jujur; pertanyaan bernada "tidak" diberi klarifikasi.
- Follow-up: contoh, analogi, lebih gampang, akibat, lanjut (lewat `related`). Field baru konsep: `analogy`.
- Atlas 20 konsep; satu pack rusak tidak mematikan pack lain.
- Batasan: obrolan berbasis pola, bukan pemahaman bahasa. Pertanyaan yang dicatat hanya ada di riwayat sesi.

## v6.7.8 — Cold-Test Stabilization & NLU Hardening

- "skor/nilai" pribadi atau sekolah tidak lagi dianggap hasil pertandingan; ditanggapi oleh `skills/nilai.js`.
- Persamaan linear diselesaikan secara simbolik dengan pecahan eksak; perintah "cari x:", "tentukan x pada", dan sejenisnya terbaca.
- Geometri menerima urutan bebas ("persegi sisi 12 cm, luasnya berapa?"); perbandingan harga lebih luwes. Perbandingan berbalik nilai ditolak jujur.
- Atlas: sinonim dan slang, kata konteks per konsep (`context`), dan jawaban per sudut pertanyaan (`angles`).
- Ingatan disimpan sebagai subjek, atribut, dan nilai, jadi bisa ditanya dengan kalimat lain.
- Permintaan analogi tanpa topik yang dikenali ditanya balik, tidak menebak.
- Sapaan dipanjang-panjangkan ("yuhuuuu") dan penjelasan ("itu cuma sapaan") dikenali (`skills/greeting.js`); kata sembarang tidak lagi dibeo.
- `node tests/benchmark.mjs`: 65 soal audit (`tests/fixtures/benchmark-65.json`) sebagai `full_pass` / `honest_abstain` / `fail`, plus 39 kasus internal yang dihitung terpisah.
- Batasan: 65 soal itu sudah dilihat saat perbaikan, jadi skornya bukan ukuran pemahaman kalimat baru. Semua masih berbasis pola.

## v6.7.7 — Bahasa Lebih Luwes & Jawaban Jujur

- Atlas mengenali variasi kalimat (penyebab, apa yang bikin, sinonim guntur/halilintar, akhiran -nya).
- Permintaan analogi selalu dijawab dengan analogi, tidak lagi acak dengan fakta.
- Soal dengan kalimat perintah ("selesaikan", "pecahkan", "berapa x?") terbaca; satuan geometri ditampilkan.
- Ingatan bisa ditanya dengan bahasa sehari-hari ("apa nama project gue?").
- `skills/realtime.js`: harga, skor, cuaca, jabatan, dan berita dijawab jujur "tidak tersedia offline"; jam/tanggal dari perangkat.
- "lanjut" setelah hitungan menyebut hitungan terakhirnya.
- `node tests/benchmark.mjs`: 39 kasus tetap, ikut jalan di CI.
- Batasan: tetap berbasis pola. Kalimat di luar pola masih bisa meleset.

## v6.7.6 — Misconception Correction & Doubt Resolver

- Tebakan setelah hitungan ("kirain 25", "berarti 4?", "kok bukan 6?") tidak lagi diiyakan: hasil benar ditegaskan, kemungkinan sumber salahnya dijelaskan, lalu langkah yang benar (`core/misconception.js`).
- `core/slips.js` menganalisis pohon ekspresi: hasil antara, bagian yang kelewat, dan "5(…)" yang kebaca ditambah. Kategori lain memakai langkah dan variasi salah hitung dari `core/reasons.js`.
- Kalimat di luar pola yang masih soal jawaban tadi ditawari konfirmasi dulu.
- "🧠 Kok bisa?" menampilkan `userGuess`, `expectedResult`, `suspectedSlipReason`, `clarificationType`.
- Batasan: dugaan sumber salah hanya kemungkinan; kalau tidak ada jalur yang cocok, Pandung bilang tidak tahu. Angka yang ditulis dengan kata belum dikenali.

## v6.7.5 — Klarifikasi Generik & Perlindungan Konteks

- Pertanyaan lanjutan dikenali dari kosakatanya (bukan daftar kalimat): kenapa, kok bukan X, X dulu?, dari mana X, yakin?, gampangnya, analogi.
- `core/trace.js` menyusun langkah dari data solver (aritmatika, aljabar, KPK/FPB, statistik, geometri, konversi, persen, cerita, deret); `core/reasons.js` menjelaskan angka lain, cek balik, dan analogi.
- Konteks bertahan melewati sampai 5 giliran obrolan ringan atau jawaban di luar Atlas; ganti topik (prank, opini, belajar, kode) memutusnya.
- "🧠 Kok bisa?" menampilkan kategori soal, urutan aturan, jumlah langkah, hasil, dan klaim pengguna.
- Perbaikan: "jaraknya/kecepatannya" di soal cerita, dan tampilan hasil aljabar serta persen.

## v6.7.4 — Klarifikasi & Follow-up

- `core/clarify.js`: lanjutan hitungan, sains, dan kode dijawab dari konteks terakhir, bukan template topik.
- Berlaku selama 3 giliran topik (diperluas di v6.7.5); "🧠 Kok bisa?" menampilkan jenis klarifikasi dan operator pertama.

## v6.7.3 — Hapus Data

- Balasan dan status halaman baru muncul setelah localStorage, IndexedDB, dan cache selesai; backend yang gagal disebut.
- "hapus semua ingatan" tidak lagi membuat ulang database.
- Tes browser menunggu keadaan nyata, bukan jeda tetap.

## v6.7.2 — Pemulihan Konteks

- Setelah reload atau impor otak, lanjutan sains, hitungan, dan temuan debug bisa disambung (berlaku 24 jam; pertanyaan tertunda 10 menit).
- Hapus data menunggu hasil IndexedDB sebelum menyatakan selesai.

## v6.7.1 — Fix Routing Ambigu

- “ngerjain” dibedakan antara prank dan minta bantuan soal.
- Sindiran ke Pandung, banter bambu, dan koreksi (“bukan itu”) punya aturan sendiri (`skills/guard.js`).
- Bumbu absurd dikurangi dan dimatikan saat pertanyaan, koreksi, atau instruksi.

## v6.7.0 — Stabilization & Memory Rehydration

- Explain umum dipisah dari penjelasan hitungan; query Atlas majemuk dan relasi konsep diperbaiki.
- Sampai 8 giliran (maks 24 jam) dipulihkan setelah reload.
- Label gaya jadi “Kecocokan gaya”; aturan debug natural (Godot/Unity/game).

## v6.6.0 — Auto-Tone Mirroring
- Dropdown mode dihapus; gaya dipilih otomatis (`core/tone.js`, `core/auto.js`, `data/tone-rules.js`, `data/tone-packs.js`).
- Override: \"pakai bahasa formal\", \"santai aja\", \"mode jawa\" (3 giliran).
- Migrasi: pilihan mode lama di penyimpanan diabaikan.

## v6.5.0 — Chaos Overdrive
- Composer, echo entitas, topic graph, interjection, mood/chaos (`skills/echo.js`, `data/topic-graph.js`, `data/chaos-bank.js`).
- Chaos tidak menyentuh math, Atlas, coding, atau krisis.

## v6.4.4 — Lexicon Engine
- Kamus slang/kategori (`data/lexicon-id.js`), normalisasi hanya saat kalimat asli tidak kebaca.
- Sudut jawaban bergiliran, ledger tersimpan 24 jam di Persistent Brain.

## v6.4.3 — Context Carry-Over & Opinion Engine

- Context Ledger (`core/context.js`): topik aktif disimpan selama obrolan, berlaku 4 giliran, diganti/dihapus saat topik berubah.
- Opinion Engine (`skills/opinion.js`) + Myth Bank 12 entri (`data/myth-bank.js`).
- Prioritas: math/coding/prank/misi/academy > opini/lanjutan > Atlas > casual/smalltalk > chatty > fallback.

## v6.4.2 — Persistent Brain

- `core/brain.js`: 30 ringkasan giliran, topik terakhir, ingatan, dan mode di IndexedDB; cadangan localStorage.
- Perintah: `ingat …`, `apa yang lu ingat tentang gue?`, `lupakan …`, `export otak`, `import otak` (mengganti isi), `hapus semua data`.
- Tidak direkam: pesan berisi pola rahasia, pesan krisis, dan perintah data. Filter pola tidak menjamin semua rahasia tertangkap.
- File export tidak terenkripsi.
- Hapus semua data juga menghapus metadata manifest di Cache API; kalau offline, Atlas baru pulih setelah online.
