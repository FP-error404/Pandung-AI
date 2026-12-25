// Mini Myth/Fact Bank: [id, topik, pola, fakta]
export const MYTHS = [
  ["flat_earth", "bumi", /\bbumi\b.*\b(datar|bulat|geoid)\b|\b(flat earth|bumi datar)\b/, "secara sains bumi itu bulat (tepatnya geoid, agak gepeng di kutub). Bumi datar itu mitos/teori konspirasi"],
  ["brain_10", "otak 10%", /\botak\b.*(10|sepuluh) ?(%|persen)|(10|sepuluh) ?(%|persen).*\botak\b/, "itu mitos. Hampir semua bagian otak punya fungsi dan terpakai, walau nggak serentak"],
  ["mpemba", "air panas membeku", /\bair panas\b.*\b(beku|membeku)/, "tergantung kondisi. Efek Mpemba pernah teramati, tapi nggak konsisten dan penyebabnya masih diperdebatkan"],
  ["shaving", "cukur rambut", /\b(cukur\w*|dicukur)\b.*\b(rambut|tumbuh|tebal|lebat|kumis)\b|\b(rambut|kumis)\b.*\bcukur/, "mitos. Cukur nggak mengubah kecepatan tumbuh; ujungnya jadi tumpul sehingga terasa lebih kasar"],
  ["lightning_twice", "petir", /\bpetir\b.*(dua kali|2 ?x|2 kali|tempat (yang )?sama)/, "mitos. Petir bisa menyambar tempat yang sama berkali-kali, apalagi gedung tinggi"],
  ["goldfish", "ingatan ikan mas", /\bikan (mas|koki)\b.*\b(ingat|memori|lupa)/, "mitos kalau cuma 3 detik. Ikan mas bisa mengingat sampai berbulan-bulan"],
  ["knuckle", "bunyiin jari", /\b(jari|sendi)\b.*\b(artritis|rematik|radang sendi)/, "belum ada bukti kuat bahwa bunyiin jari bikin artritis"],
  ["great_wall", "Tembok Besar", /\btembok (besar )?(cina|china)\b.*\b(angkasa|luar angkasa|bulan|orbit)/, "mitos. Sangat sulit dilihat mata telanjang dari orbit, apalagi dari bulan"],
  ["vaccine_autism", "vaksin", /\bvaksin\b.*\bautis/, "mitos. Penelitian besar nggak menemukan bahwa vaksin menyebabkan autisme"],
  ["cold_rain", "hujan dan pilek", /\bhujan\b.*\b(pilek|flu|masuk angin)\b/, "pilek dan flu disebabkan virus. Kedinginan mungkin berpengaruh, tapi hujan sendiri bukan penyebabnya"],
  ["sugar_hyper", "gula dan anak", /\bgula\b.*\b(hiperaktif|hyper)/, "studi terkontrol nggak menemukan bahwa gula bikin anak hiperaktif"],
  ["bat_blind", "kelelawar", /\b(kelelawar|kalong)\b.*\bbuta\b/, "mitos. Kelelawar bisa melihat; sebagian juga pakai ekolokasi"]
];

const a = (penyebab, contoh, akibat, analogi) => ({ penyebab, contoh, akibat, analogi });
export const ANGLES = {
  flat_earth: a("Gravitasi menarik massa ke segala arah menuju pusat, jadi planet cenderung bulat.", "Kapal yang menjauh hilang dari bawah dulu, dan bayangan bumi saat gerhana bulan melengkung.", "Karena bulat dan berputar, ada siang-malam serta zona waktu.", "Kayak semut di bola raksasa: dekat kaki terasa rata."),
  brain_10: a("Mitosnya laku karena janji ada potensi tersembunyi.", "Pemindaian otak menunjukkan aktivitas tersebar, bahkan saat tidur.", "Orang bisa tertipu produk 'pengaktif otak'.", "Kayak dapur: nggak semua alat dipakai serentak, tapi semuanya berguna."),
  mpemba: a("Penguapan, konveksi, dan gas terlarut diduga berpengaruh.", "Hasil percobaan bisa beda cuma karena wadahnya beda.", "Jangan dijadikan aturan pasti di dapur.", "Kayak lomba lari yang pemenangnya tergantung lintasan."),
  shaving: a("Folikel di bawah kulit yang menentukan pertumbuhan, bukan pisau cukur.", "Bulu yang baru tumbuh tampak lebih gelap karena belum kena matahari.", "Nggak perlu takut cukur bikin makin lebat.", "Kayak motong rumput: akarnya nggak berubah."),
  lightning_twice: a("Petir mencari jalur termudah, sering lewat titik tinggi.", "Gedung tinggi bisa disambar berkali-kali dalam setahun.", "Tempat yang pernah disambar tetap harus diwaspadai.", "Kayak air yang berulang lewat selokan yang sama."),
  goldfish: a("Angka 3 detik populer tanpa dasar penelitian.", "Ikan bisa dilatih datang saat mendengar tanda makan.", "Ikan tetap butuh lingkungan yang layak.", "Kayak kucing yang hafal suara wadah makan."),
  knuckle: a("Bunyinya berasal dari gelembung gas di cairan sendi.", "Studi membandingkan yang suka dan tidak suka membunyikan jari.", "Kalau sakit atau bengkak, periksakan ke dokter.", "Kayak bunyi tutup botol: tekanannya berubah."),
  great_wall: a("Temboknya panjang tapi sempit dan warnanya mirip sekitarnya.", "Banyak astronaut mengaku sulit melihatnya langsung.", "Panjang belum tentu gampang terlihat.", "Kayak rambut di lantai dilihat dari atap."),
  vaccine_autism: a("Berawal dari studi 1998 yang kemudian ditarik.", "Studi pada ratusan ribu anak nggak menemukan hubungan.", "Menolak vaksin bikin penyakit mudah mewabah lagi.", "Dua hal terjadi berdekatan belum tentu sebab-akibat."),
  cold_rain: a("Penularannya lewat virus dari orang atau permukaan.", "Kehujanan tanpa paparan virus nggak bikin flu.", "Cuci tangan lebih berguna daripada takut gerimis.", "Hujan itu cuacanya, virus itu tamunya."),
  sugar_hyper: a("Harapan orang tua memengaruhi cara menilai perilaku anak.", "Orang tua yang mengira anaknya dikasih gula cenderung menilainya lebih aktif.", "Gula berlebih tetap buruk untuk gigi.", "Kayak pesta: ramainya dari suasana, bukan kuenya."),
  bat_blind: a("Aktif malam bikin orang mengira matanya nggak dipakai.", "Kelelawar buah banyak mengandalkan penglihatan.", "Jangan sembarangan pegang kelelawar liar.", "Ekolokasi itu kayak sonar tambahan.")
};
