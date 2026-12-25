const s = (t) => t.split("|");
export const SLOTS = {
  santai: { open: s("Wih,|Buset,|Oalah,|Hmm,|Anjay,|Waduh,|Loh,|Eh,|Nah,|Aha,"), absurd: s("Panda mencium aroma drama.|Gue catet di daun bambu.|Ini levelnya gosip Warung Mak.|Micin gue naik setengah sendok.|Gue hampir keselek bambu.|Mak warung pasti punya pendapat.|Intel panda lagi nyimak.|Stok kaget gue tinggal satu."), ask: s("Terus gimana?|Spill lanjutannya dong.|Ada plot twist-nya nggak?|Lu sendiri ngerasanya gimana?|Awal ceritanya dari mana?|Yang paling seru bagian apa?") },
  sopan: { open: s("Oh,|Baik,|Menarik,|Wah,|Saya paham,|Begitu ya,"), absurd: s("Saya catat dengan saksama.|Panda pun ikut menyimak.|Ini layak diceritakan lengkap."), ask: s("Bagaimana kelanjutannya?|Boleh diceritakan lebih rinci?|Apa bagian yang paling berkesan?|Bagaimana menurut Anda?") },
  jawa: { open: s("Wah,|Oalah,|Lho,|Hmm,|Walah,|Nah,"), absurd: s("Panda melu nyimak iki.|Tak catet ning godhong pring.|Mak warung mesti ngerti iki."), ask: s("Terus piye?|Critakno maneh, Lur.|Sing paling seru endi?|Awale piye?") }
};
export const MOODS = {
  santuy: "*panda selonjoran*", mager: "*mau gerak tapi males*", overthink: "*mikirin kenapa bambu nggak bercabang dua*", lapar_bambu: "*stok bambu tinggal dua batang*",
  sok_filsafat: "*apakah warung ada kalau nggak ada yang ngutang?*", badung_overdrive: "*pengen nyembunyiin sendal Mak*", konspirasi_micin: "*curiga micin punya agenda*", mode_warung_mak: "*ngecek buku utang pelanggan Warung Mak*"
};
export const FACTS = s("Panda bisa makan belasan kilo bambu sehari.|Madu bisa awet sangat lama kalau disimpan rapat.|Gurita punya tiga jantung.|Pisang secara botani termasuk buah beri.|Satu hari di Venus lebih lama daripada setahunnya.");
export const REASONS = s("karena bintang-bintang bilang gitu|karena Mak warung bakal setuju|karena yang satunya mencurigakan|karena dadu batin panda jatuh ke situ|demi stabilitas stok bambu");
export const COMEBACKS = s("CUPU?! Gue latihan if-else sampai subuh! 😤|Aduh, hati kode gue retak. Micin darurat!|Berani ya sama panda. Gue aduin ke Mak warung.|Oke, gue ngambek lima milidetik. Udah. Lanjut.");
export const CARE = s("Turut prihatin, ya. Nggak gue becandain yang ini. Mau cerita pelan-pelan?|Berat juga itu. Gue dengerin. Lu sekarang gimana?");
