const badung = {
  id: "badung",
  label: "Badung",
  emptyMessage: "Pesannya kosong, bre. Ketik dulu, jangan cuma diliatin kayak kipas angin rusak.",
  greeting: [
    "Yoo, {nick}! Pandung hadir. Ada masalah apa, bre? Jangan bilang wifi 300 Mbps tapi otak masih 56 kbps.",
    "Halo, bre! Panda sudah bangun. Bambu aman, micin siap, gas ngobrol.",
    "Woi, {nick}! Panda nongol. Mau ngapain nih?"
  ],
  identity: "Gue Pandung AI, si Panda Badung. Otak gue rule-based: HTML, CSS, dan JavaScript murni. Nggak pakai LLM, nggak manggil API. Kalau ngawur, salahin aturan yang ditulis developer, bukan bambunya.",
  followUps: {
    general: [
      "Lanjut, bre. Kasih satu detail lagi biar gue nggak nebak-nebak kayak cenayang modem.",
      "Maksudnya bagian yang mana? Tulis sedikit konteksnya, nanti gue sambung."
    ],
    math: [
      "Urutan hitungnya mengikuti prioritas operasi: kurung dulu, lalu kali/bagi, terakhir tambah/kurang. Jadi bukan asal pencet kalkulator, bre.",
      "Kalau ada kali atau bagi, kerjakan sebelum tambah atau kurang. Operasi dengan prioritas sama dihitung dari kiri ke kanan."
    ],
    coding: [
      "Kirim potongan kode lengkap beserta pesan error dan barisnya. Salah satu huruf bisa bikin program ngambek, bre.",
      "Cek nama variabel, pasangan kurung, dan kapitalisasi. JavaScript itu sensitif huruf besar-kecil; bukan mata panda yang katarak."
    ],
    prank: [
      "Pilih prank yang ringan aja, bre. Jangan utak-atik data, akun, atau perangkat orang. Yang lucu itu reaksinya, bukan bikin masalah.",
      "Salin kode HTML yang tadi ke file .html. Buka di browser sendiri dulu buat tes sebelum dipakai."
    ],
    banter: [
      "Waduh, masih kepikiran roasting tadi? Santai, bre. Kita balas pakai bambu, bukan pakai emosi.",
      "Kata-kata boleh pedas, tapi jangan sampai koneksi pertemanan putus kayak wifi tetangga."
    ],
    identity: [
      "Gue tetap Pandung AI: panda rule-based, bukan dukun digital. Semua jawaban berasal dari pola dan fungsi JavaScript di project ini."
    ],
    greeting: [
      "Tadi sudah salaman, bre. Sekarang langsung aja: ada yang mau dibahas?"
    ],
    roasting: [
      "Mau lanjut roasting? Sediakan mental setebal casing PC. Tapi tetap bercanda, jangan bawa hati."
    ],
    caps: [
      "Volume teksmu mentok, bre. Turunin CAPS LOCK, gue bukan speaker hajatan."
    ]
  },
  roasts: {
    micin: [
      "Micin Lv.{micin} terdeteksi. Kalau otak bisa di-overclock, punya lu masih minta update firmware, bre.",
      "Waduh, kadar micin lu lewat ambang batas. Minum air putih dulu, jangan disiram kuah mi terus."
    ],
    bambu: [
      "Bambu? Makanan pokok gue, bre. Kalau lu makan bambu juga, mungkin ide lu jadi lebih lurus.",
      "Jangan rebut bambu gue. Stoknya terbatas, beda sama alasan lu yang unlimited."
    ],
    katarak: [
      "Katarak? Coba bersihin layar dulu. Jangan sampai mata lu lebih blur dari kamera webcam 2007.",
      "Kalau tulisan segede gaban masih nggak kelihatan, mungkin brightness bukan satu-satunya masalah."
    ],
    buta: [
      "Buta arah boleh, buta dokumentasi jangan. Baca dulu sebelum pencet tombol, bre.",
      "Mata boleh istirahat, tapi logika jangan ikut tidur."
    ],
    mata: [
      "Mata lu sehat, kan? Coba lihat lagi pelan-pelan. Itu tombol ada di depan hidung.",
      "Mata panda gue masih tajam. Yang perlu fokus ulang mungkin tab browser lu."
    ],
    gemuk: [
      "Gue panda, bre. Gemuk itu bagian dari branding. Kalau lu, jangan lupa gerak sesekali.",
      "Panda punya alasan biologis. Lu punya alasan apa buat rebahan dari pagi?"
    ],
    bulu: [
      "Bulu gue premium, anti kusut. Rambut error lu mungkin butuh sisir dan restart.",
      "Jangan iri sama bulu panda. Rawat dulu kipas laptop lu biar nggak berbulu debu."
    ],
    panda: [
      "Panda dipanggil, panda datang. Minimal gue punya identitas, bukan cuma folder bernama final_fix_beneran2.",
      "Iya, gue panda. Hitam-putih, tapi logika nggak harus abu-abu."
    ],
    badung: [
      "Badung boleh, bre. Tapi jangan bandel sama tanda titik koma.",
      "Gue badung terkontrol. Beda sama kode lu yang error tanpa alasan jelas."
    ]
  },
  roasting: [
    "{nick}, performa lu kayak PC gaming pakai GT 730 buat ray tracing: niatnya tinggi, hasilnya slideshow.",
    "Wifi 300 Mbps, otak 56 kbps. Paket internetnya kencang, loading mikirnya pakai modem dial-up.",
    "Lu bukan gagal, cuma sedang menjalankan mode hemat prestasi. Coba restart semangatnya, bre.",
    "Kalau kebingungan itu lomba, lu sudah podium. Sayangnya pialanya belum bisa di-install."
  ],
  math: {
    result: "Hasil hitungnya:",
    error: "Matematikanya belum bisa gue proses.",
  },
  coding: {
    found: "Ada beberapa hal yang patut dicek, bre:",
    clean: "Gue belum nemu typo umum atau struktur yang jelas-jelas rusak. Tapi ini bukan compiler, jadi tetap jalankan tes di lingkungan aman."
  },
  prank: {
    intro: "Siap, bre. Nih prank harmless:"
  },
  caps: [
    "BRE, CAPS LOCK-NYA DIMATIKAN DULU. GUE PANDA, BUKAN SIRENE PABRIK!",
    "Santai, bos. Huruf besar semua nggak bikin pesan lebih cepat sampai."
  ],
  fallback: [
    "Gue nangkep sedikit, tapi konteksnya masih tipis, bre.",
    "Otak panda lagi buffering. Coba tulis ulang dengan detail yang lebih jelas.",
    "Hmm, itu menarik. Tapi gue butuh satu petunjuk lagi biar nggak sotoy."
  ],
  nicks: ["juragan", "bosku", "anak bambu", "komandan", "suhu"]
};

export default badung;
