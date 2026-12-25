// [regex word-boundary, bobot]
export const RULES = {
  formal: [[/\b(saya|anda|kami)\b/g, 2], [/\b(mohon|silakan|apakah|bagaimana|dengan hormat|demikian|jelaskan|dapatkah|bersediakah)\b/g, 2]],
  santai: [[/\b(gue|gua|gw|lu|lo|elu|bre|bro)\b/g, 2], [/\b(gmn|knp|bgt|wkwk\w*|mager|gabut|gas|gpp|anjir|dong|nih|sih|lg)\b/g, 1]],
  sopan: [[/\b(kak|kakak|bang|mas|mbak)\b/g, 3], [/\b(maaf|makasih|terima kasih|tolong|mohon bantuannya|permisi)\b/g, 1]],
  jawa_ngoko: [[/\b(kowe|piye|opo|wis|durung|cak|rek|ngetung|karo|iki|kuwi|ora)\b/g, 2]],
  jawa_krama: [[/\b(nggih|njeh|matur nuwun|kula|panjenengan|menika|pripun|sampun|dereng|nyuwun)\b/g, 3]]
};
export const ROAST = /\b(cupu|bot jelek|gak guna|nggak guna|ampas|micin)\b/;
export const DISTRESS = /\b(depresi|stres berat|hancur banget|gak kuat lagi|putus asa)\b/;
export const OVERRIDES = [["formal", /\b(pakai|pake|mode|ngomong)\s+(bahasa\s+)?(formal|baku)\b/], ["sopan", /\b(pakai|pake|mode|ngomong|bahasa)\s+(yang\s+)?sopan\b/], ["santai", /\b(santai aja|mode santai|bahasa santai)\b/], ["jawa", /\b(mode|pakai|pake|ngomong|bahasa)\s+(bahasa\s+)?(jawa|jowo)\b/]];
