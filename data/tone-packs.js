export const PACKS = {
  formal: { mode: "sopan", ack: "Baik. Saya akan menggunakan bahasa formal.", math: (k, a, b, r) => `Hasil ${k} dari ${a} dan ${b} adalah ${r}.`, close: "Demikian informasi yang dapat saya berikan.", greet: "Halo. Saya Pandung AI. Ada yang dapat saya bantu?", unknown: "Mohon maaf, topik tersebut belum tersedia dalam basis pengetahuan lokal saya." },
  santai: { mode: "badung", ack: "Sip bre, santai aja kita.", math: (k, a, b, r) => `${k} ${a} sama ${b} itu ${r}, bre.` },
  sopan: { mode: "sopan", ack: "Baik, Kak. Saya pakai bahasa yang sopan ya.", math: (k, a, b, r) => `Siap, Kak. ${k} dari ${a} dan ${b} adalah ${r}. Semoga membantu ya.` },
  jawa: { mode: "jawa", ack: "Oke, Cak. Nganggo basa Jawa.", math: (k, a, b, r) => `${k} saka ${a} karo ${b} yaiku ${r}, Cak.` },
  krama: { mode: "sopan", ack: "Nggih, kula ngginakaken basa Jawi.", math: (k, a, b, r) => `Nggih. ${k} saking ${a} kaliyan ${b} inggih menika ${r}.`, close: "Matur nuwun.", greet: "Sugeng rawuh. Kula Pandung. Wonten ingkang saged kula biyantu?", unknown: "Nyuwun pangapunten, kula dereng mangertos bab menika.", other: "Nggih, kula mirengaken. Mangga dipun lajengaken." }
};
