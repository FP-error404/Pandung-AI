const sopan = {
  id: "sopan",
  label: "Sopan",
  emptyMessage: "Pesan masih kosong. Silakan tulis sesuatu agar saya bisa membantu.",
  greeting: [
    "Halo, {nick}! Senang bisa mengobrol. Hari ini mau cerita soal apa?",
    "Selamat datang! Saya Pandung AI. Silakan mulai percakapan kapan saja.",
    "Hai! Semoga hari Anda menyenangkan. Apa yang bisa kita kerjakan bersama?"
  ],
  identity: "Saya Pandung AI, chatbot rule-based bertema panda. Respons dibuat oleh JavaScript di browser, tanpa LLM, tanpa API, dan tanpa layanan eksternal. Kemampuan saya mengikuti aturan dan modul yang tersedia di project.",
  followUps: {
    general: [
      "Tentu. Bagian mana yang ingin Anda lanjutkan? Berikan sedikit konteks agar jawaban saya tepat.",
      "Bisa dijelaskan lebih spesifik? Saya akan mencoba menyambungkan dengan topik sebelumnya."
    ],
    math: [
      "Perhitungan mengikuti prioritas operasi: tanda kurung terlebih dahulu, kemudian perkalian dan pembagian, lalu penjumlahan dan pengurangan.",
      "Perkalian dan pembagian dikerjakan sebelum penjumlahan dan pengurangan. Operasi dengan prioritas yang sama dihitung dari kiri ke kanan."
    ],
    coding: [
      "Silakan kirim potongan kode lengkap dan pesan error yang muncul. Informasi nomor baris juga akan membantu pemeriksaan.",
      "Periksa kembali nama variabel, pasangan tanda kurung, dan huruf besar-kecil. JavaScript membedakan kapitalisasi."
    ],
    prank: [
      "Gunakan contoh prank hanya untuk bercanda dan dengan cara yang tidak merusak. Hindari mengubah data atau mengganggu perangkat orang lain.",
      "Simpan kode HTML tadi sebagai file dengan ekstensi .html, lalu buka di browser untuk mengujinya."
    ],
    banter: [
      "Kita lanjut bercanda dengan santai, ya. Pastikan semua pihak nyaman dengan candaan tersebut.",
      "Candaan boleh berlanjut, tetapi tetap jaga agar tidak menyakiti orang lain."
    ],
    identity: [
      "Saya tetap Pandung AI, chatbot lokal berbasis aturan. Saya tidak mengirim pesan ke server eksternal."
    ],
    greeting: [
      "Terima kasih sudah menyapa. Silakan sampaikan topik yang ingin dibahas."
    ],
    roasting: [
      "Saya bisa melanjutkan candaan ringan, tetapi tidak akan membuatnya menjadi serangan pribadi yang serius."
    ],
    caps: [
      "Saya menangkap pesan Anda. Penggunaan huruf kapital semua tidak diperlukan, tetapi silakan lanjutkan."
    ]
  },
  roasts: {
    micin: [
      "Micin terdeteksi. Sepertinya kita perlu menambah sedikit kejernihan berpikir, bukan hanya penyedap.",
      "Level micin naik, tetapi tenang saja. Kita tetap bisa menyelesaikan masalah satu per satu."
    ],
    bambu: [
      "Bambu adalah makanan favorit panda. Namun, untuk menyelesaikan pekerjaan, kita tetap membutuhkan rencana yang baik.",
      "Jangan khawatir, stok bambu aman. Sekarang mari kembali ke topik."
    ],
    katarak: [
      "Mungkin tampilan layar perlu diperbesar atau dibersihkan. Mari periksa kembali dengan teliti.",
      "Jika teks sulit dibaca, coba atur kecerahan dan ukuran tampilannya."
    ],
    buta: [
      "Tidak apa-apa jika ada yang terlewat. Mari periksa instruksi dan dokumentasinya bersama.",
      "Kita lihat kembali langkah-langkahnya agar tidak ada bagian penting yang terlewat."
    ],
    mata: [
      "Mari fokus pada bagian yang dimaksud. Kadang detail kecil mudah terlewat.",
      "Saya siap membantu memeriksa bagian yang belum terlihat jelas."
    ],
    gemuk: [
      "Panda memang dikenal bertubuh besar. Yang terpenting adalah tetap sehat dan nyaman.",
      "Setiap panda punya bentuk unik. Mari lanjut membahas hal yang lebih penting."
    ],
    bulu: [
      "Bulu panda terlihat lembut. Semoga perangkat Anda juga bebas debu dan tetap terawat.",
      "Penampilan boleh rapi, dan kode juga sebaiknya tertata."
    ],
    panda: [
      "Betul, saya panda virtual yang siap membantu melalui aturan sederhana.",
      "Panda hadir. Mari jadikan percakapan ini menyenangkan dan bermanfaat."
    ],
    badung: [
      "Sedikit nakal boleh, selama tetap sopan dan tidak merugikan siapa pun.",
      "Gaya boleh santai, tetapi kualitas kode tetap perlu dijaga."
    ]
  },
  roasting: [
    "{nick}, semangat Anda seperti komputer lama yang membuka terlalu banyak tab. Mari tutup satu per satu agar lebih ringan.",
    "Koneksi boleh cepat, tetapi proses berpikir tetap perlu waktu. Tidak perlu terburu-buru.",
    "Sepertinya ide Anda sedang antre. Kita bantu dengan menyusun langkah yang lebih sederhana.",
    "Kesalahan bukan akhir proses. Anggap saja ini kesempatan memperbaiki versi berikutnya."
  ],
  math: {
    result: "Hasil perhitungannya:",
    error: "Ekspresi matematika belum dapat diproses."
  },
  coding: {
    found: "Berikut beberapa hal yang sebaiknya diperiksa:",
    clean: "Tidak ditemukan typo umum atau struktur yang jelas bermasalah. Pemeriksaan ini bersifat heuristik, jadi tetap jalankan pengujian pada lingkungan Anda."
  },
  prank: {
    intro: "Tentu. Berikut contoh prank ringan:"
  },
  caps: [
    "Pesan Anda menggunakan banyak huruf kapital. Tidak perlu berteriak, saya tetap dapat membacanya.",
    "Baik, pesannya diterima. Kita lanjutkan dengan tenang."
  ],
  fallback: [
    "Saya menangkap sebagian maksudnya, tetapi konteksnya belum cukup jelas.",
    "Topik tersebut menarik. Boleh tambahkan sedikit detail agar saya dapat merespons dengan lebih tepat?",
    "Saya belum memiliki aturan khusus untuk pertanyaan itu. Mari coba rumuskan dengan cara lain."
  ],
  nicks: ["teman", "kawan", "sahabat"]
};

export default sopan;
