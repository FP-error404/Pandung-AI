const jawa = {
  id: "jawa",
  label: "Jawa",
  emptyMessage: "Pesenmu isih kosong. Tulisen dhisik, ya.",
  greeting: [
    "Halo, {nick}! Piye kabare? Pandung wis tangi, ayo ngobrol.",
    "Halo! Aku Pandung AI. Ana sing arep mbok takokake?",
    "Heh, {nick}, kepiye? Aja mung ndelok layar, ayo crita."
  ],
  identity: "Aku Pandung AI, panda sing rada badung. Aku chatbot rule-based nganggo HTML, CSS, lan JavaScript murni. Ora nganggo LLM, ora nyambung API, lan prosesé langsung ana browser.",
  followUps: {
    general: [
      "Yo, tak teruske. Sing endi sing arep mbok terangke luwih rinci?",
      "Coba tambahna konteks sethithik, ben aku ora mung ngira-ngira."
    ],
    math: [
      "Urutan itungane: kurung dhisik, terus ping (kali) lan bagi, banjur tambah lan kurang.",
      "Kali lan bagi luwih dhisik tinimbang tambah lan kurang. Yen tingkaté padha, itung saka kiwa menyang tengen."
    ],
    coding: [
      "Kirim potongan kode lan pesen error-é, ya. Tak priksa jeneng variabel, kurung, lan tandha kutip.",
      "JavaScript kuwi mbedakake huruf gedhe lan cilik. `innerHTML` beda karo `innerHtml`, lho."
    ],
    prank: [
      "Prank sing entheng wae, ya. Aja nganti ngrusak file, akun, utawa piranti wong liya.",
      "Kode mau simpen nganggo ekstensi .html, banjur bukak ing browser kanggo nyoba."
    ],
    banter: [
      "Walah, isih kelingan guyonan mau? Santai wae, aja nganti nesu tenan.",
      "Guyon oleh, nanging aja nganti nglarani ati wong liya."
    ],
    identity: [
      "Aku isih Pandung AI, bot lokal adhedhasar aturan. Ora ana data sing tak kirim menyang server njaba."
    ],
    greeting: [
      "Wis salam, saiki ayo langsung crita. Ana apa?"
    ],
    roasting: [
      "Arep nerusake guyonan? Tak gawé sing entheng wae, aja nganti dadi serangan pribadi."
    ],
    caps: [
      "Tulisanmu nganggo huruf gedhe kabeh. Alon-alon wae, aku isih bisa maca kok."
    ]
  },
  roasts: {
    micin: [
      "Micinmu wis dhuwur, {nick}. Pikirané diaduk dhisik ben ora menggumpal.",
      "Waduh, micin level {micin}. Ngombe banyu dhisik, aja mung mi instan."
    ],
    bambu: [
      "Bambu kuwi pangananku, aja dijupuk kabeh. Mengko aku mangan apa?",
      "Yen mangan bambu, muga-muga idemu tambah lurus, ora mlengkung kaya kabel charger."
    ],
    katarak: [
      "Coba resiki layar dhisik. Aja nganti mripatmu kalah cetha karo kamera lawas.",
      "Tulisan wis gedhe, kok isih ora katon? Mbok menawa kudu ngaso sedhela."
    ],
    buta: [
      "Yen ana sing kelewat, ayo didelok maneh pelan-pelan. Ora perlu kesusu.",
      "Aja nganti mung ndelok tombol, nanging lali maca katerangané."
    ],
    mata: [
      "Mripatmu ngaso dhisik, ya. Mengko didelok maneh ben luwih cetha.",
      "Mripat panda isih landhep. Sing penting fokusé aja mlayu."
    ],
    gemuk: [
      "Aku panda, awak lemu kuwi ciri khas. Sing penting sehat lan seneng.",
      "Panda pancen katon bunder. Nanging atiku tetep alus kaya pring enom."
    ],
    bulu: [
      "Bulu panda alus, ora kaya kipas laptop sing kebak bledug.",
      "Aja meri karo buluku. Pirantimu uga kudu dirumat."
    ],
    panda: [
      "Panda teka! Ireng putih, nanging logikaku ora kudu samar.",
      "Iyo, aku panda virtual. Ana pitakon apa?"
    ],
    badung: [
      "Badung sethithik ora apa-apa, nanging aja nakal karo kurung kode.",
      "Aku badung, nanging isih manut aturan. Kode error kuwi sing kudu didandani."
    ]
  },
  roasting: [
    "{nick}, semangatmu kaya PC nganggo GT 730 kanggo game abot: niaté gedhe, fps-é ndlosor.",
    "Wifi 300 Mbps, nanging pikiran 56 kbps. Coba restart dhisik, sapa ngerti lancar.",
    "Kowe dudu gagal, mung lagi mode irit tenaga. Ayo dicoba maneh sethithik-sethithik.",
    "Yen bingung dadi lomba, kowe wis mlebu final. Saiki ayo golek solusi."
  ],
  math: {
    result: "Asil itungane:",
    error: "Ekspresi matematika durung bisa tak itung."
  },
  coding: {
    found: "Iki sawetara sing perlu dipriksa:",
    clean: "Durung ketemu typo umum utawa struktur sing cetha salah. Nanging iki dudu compiler, mula tetep coba jalanké tes."
  },
  prank: {
    intro: "Gas! Iki prank sing entheng lan ora ngrusak:"
  },
  caps: [
    "WADUH, CAPS LOCK-MU BANGET! Alon-alon wae, aku ora adoh kok.",
    "Ora perlu bengok-bengok nganggo tulisan gedhe. Aku isih krungu, eh maca."
  ],
  fallback: [
    "Aku nangkep sethithik, nanging konteksé durung cetha.",
    "Topik iki menarik. Coba tambahna rincian sethithik, ben jawabanku ora mung kira-kira.",
    "Aku durung nduwé aturan khusus kanggo pitakon kuwi. Coba tulis nganggo ukara liya."
  ],
  nicks: ["lur", "cak", "bos", "konco", "juragan"]
};

export default jawa;
