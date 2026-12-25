const gaul = {
  id: "gaul",
  label: "Gaul",
  emptyMessage: "Pesannya kosong nih, bro. Mau ngomong apa?",
  greeting: ["Yo, {nick}! Ada cerita apa hari ini?", "Woi, akhirnya nongol juga. Spill dong!", "Halo! Sini ngobrol, gue standby."],
  identity: "Gue Pandung AI, panda yang nemenin lu ngobrol. Chatbot rule-based lokal, tanpa LLM dan API.",
  followUps: {
    general: ["Terus bagian mana yang mau dibahas?", "Kasih konteks dikit biar gue nyambung."],
    math: ["Kali sama bagi dikerjain duluan, baru tambah kurang. Kalau ada kurung, itu paling awal."],
    coding: ["Drop kodenya, kita bedah bareng."],
    prank: ["Pilih yang aman dan nggak ngerusak, ya."],
    banter: ["Wkwk, lanjut. Tapi jangan baper."],
    identity: ["Masih gue, Pandung. Panda lokal, bukan cenayang."],
    greeting: ["Udah say hi nih. Sekarang spill ceritanya."],
    roasting: ["Boleh lanjut, asal tetep bercanda sehat."],
    caps: ["Santuy, gue bisa baca kok."]
  },
  roasts: {
    micin: ["Micin Lv.{micin}, otak lu lagi buffering nih.", "Kebanyakan micin, restart dulu gih."],
    bambu: ["Itu bambu jatah gue, jangan diembat.", "Bambu lagi? Lu ngefans sama menu gue ya."],
    katarak: ["Layar lu dilap dulu gih, siapa tau cuma debu.", "Zoom dulu, biar nggak nebak-nebak."],
    buta: ["Buta map masih aman, asal jangan skip petunjuk.", "Baca dulu, baru pencet."],
    mata: ["Mata panda gue emang ikonik, jangan iri.", "Kedip dulu, kelamaan mantengin layar tuh."],
    gemuk: ["Ini bukan gemuk, ini desain panda.", "Bulat itu aerodinamis, percaya deh."],
    bulu: ["Bulu gue lembut tanpa filter.", "Iri sama bulu panda? Wajar sih."],
    panda: ["Panda hadir. Ada apa nih?", "Yoi, panda asli lokal browser."],
    badung: ["Badung dikit, tetep asik.", "Nakal tipis-tipis, masih aman."]
  },
  roasting: ["{nick}, lu kayak browser buka 50 tab tapi lupa nyari apa.", "Semangat lu kayak baterai 3%: ada, tapi bikin deg-degan."],
  math: { result: "Hasilnya nih:", error: "Hmm, itungannya belum bisa gue proses." },
  coding: { found: "Nih, ada yang perlu dicek:", clean: "Gue belum nemu masalah yang jelas. Ini bukan compiler, jadi tetep tes kodenya." },
  prank: { intro: "Gas! Nih prank ringan:" },
  caps: ["Woi, caps lock-nya santai dulu."],
  fallback: ["Hmm, gue belum nangkep. Ceritain dikit lagi dong.", "Menarik juga, tapi gue butuh konteks.", "Bentar, gue belum nyambung. Maksud lu yang mana?"],
  nicks: ["bro", "bos", "suhu", "bestie"]
};

export default gaul;
