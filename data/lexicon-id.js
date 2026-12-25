const map = (s) => Object.fromEntries(s.split("|").map((p) => p.split(":")));
export const PRONOUNS = map("gw:gue|gua:gue|ane:gue|aing:gue|gweh:gue|w:gue|ogut:gue|akutu:aku|lo:lu|elu:lu|elo:lu|loe:lu|lau:lu|ente:lu|antum:lu|u:lu|kmu:kamu|km:kamu|sampeyan:kowe|njenengan:kowe");
export const SLANG = map("gmn:gimana|gimna:gimana|gmna:gimana|bgmn:bagaimana|knp:kenapa|knpa:kenapa|napa:kenapa|np:kenapa|bgt:banget|bngt:banget|bingit:banget|bet:banget|bg:bang|gpp:gak apa apa|gapapa:gak apa apa|dgn:dengan|dg:dengan|yg:yang|jgn:jangan|jngn:jangan|udh:udah|sdh:sudah|dah:udah|blm:belum|blom:belum|bs:bisa|bsa:bisa|gbs:gak bisa|gabisa:gak bisa|sm:sama|ama:sama|td:tadi|tdi:tadi|skrg:sekarang|skrng:sekarang|bsk:besok|bsok:besok|kmrn:kemarin|kmren:kemarin|mksh:makasih|mkasih:makasih|thx:thanks|tq:thanks|otw:di jalan|brb:sebentar|lg:lagi|lgi:lagi|aj:aja|ae:aja|doang:saja|ga:gak|gk:gak|g:gak|kagak:gak|kaga:gak|ngga:nggak|ngk:nggak|enggak:gak|tdk:tidak|gtw:gak tau|gatau:gak tau|taw:tau|krn:karena|karna:karena|soalny:soalnya|klo:kalau|klw:kalau|kl:kalau|tp:tapi|tpi:tapi|jd:jadi|jdi:jadi|trs:terus|trz:terus|dr:dari|dri:dari|utk:untuk|buwat:buat|pd:pada|dlm:dalam|lbh:lebih|sll:selalu|bbrp:beberapa|byk:banyak|bnyk:banyak|dikit:sedikit|sdikit:sedikit|emg:emang|mmg:memang|bnr:bener|bner:bener|slh:salah|org:orang|ortu:orang tua|nyokap:ibu|bokap:ayah|sodara:saudara|tmn:teman|temen:teman|bestie:teman|doi:dia|dy:dia|ni:nih|tu:tuh|gitu:gitu|gt:gitu|gtu:gitu|gni:gini|bgini:begini|mnrt:menurut|mnurut:menurut|menurt:menurut|prcya:percaya|sbnrnya:sebenarnya|sbenernya:sebenarnya|kyk:kayak|kek:kayak|kaya:kayak|mo:mau|mw:mau|pgn:pengen|pengin:pengen|pngn:pengen|cpt:cepat|lmyn:lumayan|bkn:bukan|bukn:bukan|hrs:harus|mesti:harus|msh:masih|msih:masih|prnh:pernah|skl:sekolah|skul:sekolah|krj:kerja|mkn:makan|maem:makan|mam:makan|mnm:minum|tdr:tidur|bobo:tidur|bobok:tidur|mndi:mandi|plg:pulang|pulkam:pulang kampung|jln:jalan|bljr:belajar|bc:baca|maen:main|mulu:melulu|mager:males gerak|gabut:gak ada kerjaan|gaje:gak jelas|gje:gak jelas|baper:kebawa perasaan|julid:nyinyir|santuy:santai|selow:santai|woles:santai|kuy:ayo|skuy:ayo|cuss:ayo|bokek:gak punya uang|cuan:untung|tajir:kaya raya|kepo:penasaran|gercep:cepat|gasken:gas|mantul:mantap|mantab:mantap|sabi:bisa|ygy:ya|cape:capek|cpk:capek|puyeng:pusing|mumet:pusing|sumpek:suntuk|bete:kesal|sebel:kesal|bt:kesal|hepi:senang|happy:senang|seneng:senang|bosen:bosan|males:malas|mls:malas|sedih:sedih|sdh2:sudah|hp:hp|hape:hp|lepi:laptop|leptop:laptop|apk:aplikasi|app:aplikasi|wifinya:wifi|lemot:lambat|eror:error|erorr:error|ngoding:coding|mabar:main bareng|nobar:nonton bareng|bukber:buka bersama|cemilan:camilan|indomi:mie|mi:mie|ngemil:nyemil");
export const CATEGORIES = {
  makanan: "nasi mie ayam ikan bakso sate soto gorengan seblak martabak pizza burger roti telur tahu tempe jajan camilan makan nyemil",
  minuman: "kopi teh susu boba jus es minum ngopi",
  kendaraan: "motor mobil sepeda helm bensin",
  hiburan: "manhwa manga anime film drakor game wuwa musik lagu novel komik nonton baca main",
  teknologi: "hp laptop pc kode coding error bug wifi aplikasi internet keyboard",
  emosi: "capek pusing sedih senang bosan stress malas kesal suntuk cemas",
  aktivitas: "tidur bangun kerja sekolah kuliah jalan pulang mandi belajar olahraga rebahan nongkrong beli masak"
};
// [santai, sopan, jawa]
export const ASKS = {
  motor: ["Motor apa? Baru atau second? Jangan lupa helm 😂", "Motor apa yang dibeli? Baru atau bekas?", "Motor apa iki? Anyar opo seken?"],
  manhwa: ["Manhwa apa tuh? Genre action atau romance? Spill dikit 😂", "Manhwa apa yang sedang dibaca? Genrenya apa?", "Manhwa opo kuwi? Action opo romance?"],
  makanan: ["Wih, {w}! Pedes nggak? Enaknya di mana?", "{w} terdengar enak. Bagaimana rasanya?", "Wah, {w}. Enak ora?"],
  minuman: ["{w} enak tuh. Manis atau tawar?", "{w} yang seperti apa kesukaan Anda?", "{w}, ya. Legi opo pait?"],
  kendaraan: ["Soal {w} nih. Buat harian atau jalan-jauh?", "{w} itu dipakai untuk apa?", "{w} kuwi dienggo opo?"],
  hiburan: ["{w} yang mana nih? Seru di bagian apanya?", "Judul apa? Bagian mana yang menarik?", "Judule opo? Serune ning ngendi?"],
  teknologi: ["{w}-nya kenapa? Ada pesan error-nya?", "Ada kendala apa dengan {w}?", "{w}-ne ngopo? Ana pesen error?"],
  emosi: ["Waduh, lagi {w} ya. Wajar kok, rehat bentar. Mau cerita gara-gara apa?", "Saya paham, sedang merasa {w}. Apa penyebabnya?", "Lagi {w} ya, Lur. Leren sik. Ana opo?"],
  aktivitas: ["Oh, {w}. Lancar nggak? Ceritain dikit.", "Bagaimana {w}-nya, lancar?", "{w}, ya. Lancar ora?"]
};
export const TONE = {
  badung: ["Nah, lanjut nih.|Sisi lainnya, bre.|Gue tambahin ya.|Masih ada nih.|Gini lho.", "Udah segitu dulu bre.|Stok gue abis, bre.|Itu aja yang gue pegang.|Mentok sampai situ, bre.|Ganti topik yuk."],
  gaul: ["Oke, lanjut ya.|Sisi lainnya nih.|Aku tambahin ya.|Masih ada kok.|Jadi gini.", "Udah segitu dulu ya.|Bahanku udah habis.|Itu aja yang aku punya.|Sampai situ dulu.|Ganti topik yuk."],
  sopan: ["Selanjutnya,|Dari sisi lain,|Sebagai tambahan,|Perlu diketahui,|Lebih lanjut,", "Sekian yang dapat saya sampaikan.|Bahan saya cukup sampai di sini.|Demikian penjelasannya.|Itu saja informasi yang saya miliki.|Silakan beralih ke topik lain."],
  jawa: ["Terus, ngene.|Saka sisi liyane,|Tak tambahi ya.|Isih ana maneh.|Ngene lho, Lur.", "Semene dhisik ya, Lur.|Bahanku wis entek.|Mung kuwi sing tak ngerteni.|Tekan kene dhisik.|Ganti bahasan yuk."]
};
