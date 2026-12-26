// Menentukan maksud pesan sebelum memilih skill.
import { isMathRequest, asksSteps, UNIT_PATTERN } from "../skills/math.js";
import { normalizeText } from "./normalize.js";
import { isMathContinuation } from "./context.js";
import { hasCodePayload } from "../skills/coding.js";
import { detectBanter } from "../skills/banter.js";
import { detectSmalltalk } from "../skills/smalltalk.js";
import { detectChatty } from "../skills/chatty.js";
import { findMission, isVagueMission, pendingMission } from "./mission.js";
import { detectItem } from "./context.js";
import { detectTool } from "../tools/pocket.js";
import { detectCasual } from "../skills/casual.js";
import { findAtlas, findTopic } from "../skills/knowledge.js";
import { detectOpinion } from "../skills/opinion.js";
import { isPrankNgerjain, isMathHelp } from "../skills/guard.js";
import { detectVault } from "./profile-memory.js";
import { detectRealtime } from "../skills/realtime.js";
import { detectScore } from "../skills/nilai.js";
import { isGreeting, detectExplanation } from "../skills/greeting.js";

const PRANK = /\b(prank|ngeprank|jailin|usil|tipuan lucu|fake error)\b/i;
const CODE_ACTION = /\b(cek|periksa|priksa|debug|debugging|review|perbaiki|benerin|analisis)\b/i;
const CODE_TOPIC = /\b(kode|code|coding|javascript|typescript|python|html|css|fungsi|function|syntax)\b|\b[\w-]+\.(js|html|css|py|kt)\b|\b\w+\(\)/i;
const PROBLEM = /\b(error|bug|salah|rusak|crash|ngadat)\b/i;
const RECALL = /\b(inget|ingat|kelingan|eling)\b.*\b(tadi|mau|sebelumnya|masalah)\b|\b(masalah|soal|topik|sing) (yang )?(tadi|mau)\b/i;
const THANKS = /^(ok(e|ay)?[,\s]*)?(makasih|terima ?kasih|thanks|thank you|suwun|matur nuwun|bye|dadah|pamit|sampai jumpa)\b/i;
const IDENTITY = /\b(siapa (kamu|lu|anda)|(kamu|lu|anda|kowe) (itu |ini )?siapa|nama(mu| kamu| lu)|bot apa|tentang pandung)\b/i;
const ROAST = /\b(roast|roasting|hina|ejek|ledek|cengin)\s*(aku|gue|gua|gw|saya|lu|lo|kamu|kowe|dong)\b/i;
const ASK = /\b(tanya|nanya|takon|bantu|bantuin)\b/i;
const FOLLOW_WORDS = new Set("terus trus lalu lanjut lanjutin kok bisa kenapa gimana bagaimana contoh contohnya jelasin jelaskan detail lebih yang tadi maksud maksudnya jadi habis itu cara benerin benerinnya perbaiki perbaikinya pakai pakainya kerjanya dong sih deh nih bre lur ya piye banjur njuk".split(" "));

export function isFollowUp(text) {
  const words = text.toLowerCase().match(/[a-z]+/g) || [];
  return words.length > 0 && words.length <= 7 && words.every((w) => FOLLOW_WORDS.has(w));
}

// Hanya string yang jelas bagian dari kode (setelah = ( [ { + return). Komentar dan kalimat biasa tetap dicek krisis.
const CODE_STRING = /(?<=(?:[=(\[{+]|\breturn)\s*)(["'`])(?:\\.|(?!\1)[^\\\n])*\1/g;

// Pesan yang isinya cuma minta analogi: tanpa topik yang dikenali, tanya balik daripada menebak.
const ANALOGY_ONLY_WORDS = new Set("kasih kasi beri berikan pakai pake ada bisa dong ya yah sih deh bre bro gak ga nggak analogi analoginya perumpamaan umpama ibarat ibaratnya perbandingan contoh yang gampang gampangnya sederhana simpel simple mudah dibayangin bayangin untuk buat anak sd smp kecil bocah awam jelaskan jelasin dengan aja coba tolong dikasih kasihin dipahami paham mau minta lebih".split(" "));
const ANALOGY_CUE = /\b(analogi(?:nya)?|perumpamaan|ibarat(?:nya)?|perbandingan)\b/i;
export function isAnalogyOnly(text) {
  const words = String(text).toLowerCase().match(/[a-z]+/g) ?? [];
  return words.length > 0 && words.length <= 9 && ANALOGY_CUE.test(text) && words.every((w) => ANALOGY_ONLY_WORDS.has(w));
}

// Mengembalikan [intent, nama aturan yang cocok] untuk "Bongkar Otak".
const CONTEXT = /^(?:(?:kita|sekarang)\s+)?(?:lagi\s+)?(?:bahas|ngomongin|ngobrolin) apa\b[\s\w]{0,12}\??$/i;
export const EXPLAIN = /^(?:(?:terus|trus|lalu|coba|tolong)\s+)?(?:(?:jelasin|jelaskan)\s+(?:hasil(?:nya)?|hitungan(?:nya)?|cara(?:nya)?(?:\s+(?:ngerjain|ngitung|hitung|kerjain)(?:nya)?)?)|(?:gimana\s+)?(?:cara|langkah)\s*(?:ngerjain|ngitung|hitung|kerjain)(?:nya)?)(?:\s+(?:tadi|itu|dong|ya|bre|bro|sih))*[\s?.!]*$/i;
const GENERAL_EXPLAIN = /^(?:(?:tolong|coba)\s+)?(?:jelasin|jelaskan)\s+(?!lebih\b).{3,}/i;
const DEV = /\b(godot|unity|gdscript|roblox|bantu(?:in)? debug|debugging|(?:bikin|buat)(?:in)? game)\b|\bplayer(?:nya)? (?:gak|ga|nggak|tidak) (?:bisa )?(?:bergerak|gerak|jalan)|\b(kode|script|program|game|aplikasi|web|tombol)(?:nya|ku| gue| saya)?\b.*\b(?:(?:gak|ga|nggak|tidak) (?:mau |bisa )?(?:jalan|muncul|respon|bergerak)|error|bug)\b/i;
const WORKSHOP = /\b(bikin(in)?|buat(in)?|contoh|buka)\b.*\b(workshop|editor|playground|tombol neon|counter|kartu)\b/i;
const LEARN = /\b((mau|pengen|ingin) belajar|belajar .*dari nol|ajarin|ajari|kuis|latihan|buka academy)\b/i;

const FACT_QUESTION = /^(?:(?:tolong|coba)\s+)?(?:apa(?:kah)?(?!\s+(?:kabar|aja|saja|lagi|ya|sih|dong|iya)\b)|siapa(?:kah)?|kapan(?:kah)?|di ?mana(?:kah)?|berapa(?:kah)?|sebutkan|sebutin|ceritakan tentang)\s+\S+(?:\s+\S+)+/i;
const PERSONAL = /\b(lu|lo|kamu|anda|kowe|gue|gua|gw|aku|saya|pandung|tebak|seru|unik|namaku|namamu|punyaku|punyamu|projectku|proyekku)\b/i;

export function resolveIntent(text, pack, focus, previousIntent) {
  const payload = hasCodePayload(text);
  const cleanText = payload ? text.replace(CODE_STRING, "\"\"") : text;
  const smalltalk = detectSmalltalk(cleanText);
  const chatty = payload ? null : detectChatty(text);
  if (smalltalk === "heavy") return ["smalltalk", "CRISIS"];
  if (/^(export|ekspor|import|impor) otak[\s!.]*$/i.test(text)) return ["brain", "perintah otak"];
  if (!payload && detectTool(text)) return ["tool", "detectTool"];
  if (!payload && detectItem(text)) return ["item", "Context Resolver + daftar"];
  if (!payload && (findMission(text) || isVagueMission(text))) return ["mission", "MISSIONS"];
  if (CONTEXT.test(text)) return ["context", "CONTEXT"];
  if (/^(batal(in)?|jalankan|gas) misi\b/i.test(text) || (/^(gas|jalankan)[\s!.]*$/i.test(text) && pendingMission())) return ["missionctl", "konfirmasi misi"];
  if (!payload && WORKSHOP.test(text) && !PRANK.test(text)) return ["workshop", "WORKSHOP"];
  // Math diperiksa sebelum coding/prank/knowledge/banter/smalltalk. Hanya soal yang benar-benar
  // bisa dikenali solver yang lolos, sehingga angka biasa di kalimat tidak otomatis jadi math.
  if (!payload && asksSteps(text) && isMathRequest(text)) return ["math", "soal baru + langkah"];
  if (!payload && isMathRequest(text)) return ["math", "isMathRequest"];
  if (EXPLAIN.test(text)) return ["explain", "EXPLAIN"];
  if (!payload && findTopic(text)) return ["knowledge", "FACTS"];
  if (!payload && detectVault(text)) return ["vault", "perintah Memory Vault"];
  if (RECALL.test(text)) return ["recall", "RECALL"];
  if (!payload && !PRANK.test(text) && detectRealtime(text)) return ["realtime", "REALTIME"];
  if (!payload && detectScore(text)) return ["score", "NILAI_PRIBADI"];
  if (payload && (CODE_ACTION.test(text) || !PRANK.test(text))) return ["coding", "hasCodePayload"];
  if (PRANK.test(text) || isPrankNgerjain(text)) return ["prank", "PRANK"];
  if (ROAST.test(text)) return ["roasting", "ROAST"];
  if (!payload && isMathHelp(text)) return ["math_help_request", "MATH_HELP"];
  if (LEARN.test(text)) return ["learn", "LEARN"];
  if (!payload && detectOpinion(text)) return ["opinion_followup", detectOpinion(text).rule];
  if (!payload && DEV.test(text)) return ["codeask", "DEV_NATURAL"];
  if (!payload && findAtlas(text, previousIntent)) return ["knowledge", "ATLAS"];
  if (!payload && isAnalogyOnly(text)) return ["analogy_topic", "ANALOGI_TANPA_TOPIK"];
  if (!payload && GENERAL_EXPLAIN.test(text)) return ["unknown", "penjelasan umum"];
  const casual = payload ? null : detectCasual(text, previousIntent);
  if (casual === "lanjut" || casual === "answer") return ["casual", `casual:${casual}`];
  if (focus.intent && isFollowUp(text)) return ["followup", "FOLLOW_WORDS + fokus"];
  if (THANKS.test(text)) return ["thanks", "THANKS"];
  if (IDENTITY.test(text)) return ["identity", "IDENTITY"];
  if (detectBanter(text, pack, previousIntent)) return ["banter", "detectBanter"];
  if (CODE_TOPIC.test(text) && (CODE_ACTION.test(text) || PROBLEM.test(text) || ASK.test(text))) return ["codeask", "CODE_TOPIC"];
  if (PROBLEM.test(text)) return ["problem", "PROBLEM"];
  // Pertanyaan fakta di luar Atlas dijawab "belum tahu", bukan dipancing jadi obrolan.
  if (!payload && !chatty && !smalltalk && (!casual || casual === "sambung") && FACT_QUESTION.test(text) && !PERSONAL.test(text)) return ["unknown", "pertanyaan fakta"];
  if (casual && casual !== "sambung" && (!smalltalk || casual === "agree")) return ["casual", `casual:${casual}`];
  // Smalltalk bermakna tetap menang; tawa satu kata sengaja masuk lapisan chatty.
  if (smalltalk && chatty !== "laugh") return ["smalltalk", `smalltalk:${smalltalk}`];
  if (chatty) return ["chatty", `chatty:${chatty}`];
  if (isGreeting(text)) return ["greeting", "GREETING"];
  if (!payload && detectExplanation(text)) return ["explained", "PENJELASAN"];
  if (casual) return ["casual", `casual:${casual}`];
  if (!payload && /^(kenapa|mengapa|kok|apa itu|apakah|bagaimana|gimana)\b.{4,}/i.test(text)) return ["unknown", "pertanyaan di luar Atlas"];
  return ["fallback", "tidak ada aturan yang cocok"];
}

// ---- Router klarifikasi ----
// Berbasis kosakata, bukan daftar kalimat: semua kata harus "kata bertanya soal jawaban tadi",
// angka, atau kata yang memang ada di soalnya. Satu kata asing = topik lain, jangan dibajak.
const words = (list) => new Set(list.trim().split(/\s+/));
const FILLER = words("dong ya yah yaa sih deh bre bro bos boss lur nih tuh bang kak kakak pandung panda gan cuy coy min om nah eh oh ah ih hah wah waduh mohon lah lho loh kah tolong please plis hehe wkwk anjir woi woy oy btw");
export const GENERIC = words(`
  kenapa kok mengapa gimana bagaimana cara langkah step by jelas jelasin jelaskan penjelasan urai rinci rincian dari mana darimana asal muncul dapat dapet
  bukan dulu duluan dahulu pertama kedua terakhir urut urutan prioritas didahulukan yakin bener benar betul beneran salah cek periksa verifikasi pastikan hitung ulang ulangi lagi masa serius percaya ragu
  perumpamaan umpama umpamanya ilustrasi permisalan misalnya maksud paham ngerti mengerti mudeng bingung gampang gampangnya simpel sederhana mudah singkat ribet intinya analogi contoh ibarat ibaratnya gitu begitu gini begini segitu segini
  bisa jadi hasil jawab jawaban angka nomor itu ini tadi yang yg apa aja saja gak ga nggak enggak tidak kan harus mesti atau dan kalau berarti lebih masih udah sudah belum banget
  aku gue gua saya lu lo kamu anda kowe mau pengen minta kasih bantu coba pun juga terus lalu habis setelah sebelum karena soalnya soal hitungan perhitungan itungan rumus pakai pake dipakai digunakan proses
  seperti kayak oke ok sip tapi ngitung itung kerja kerjain ngerjain dikerjain dikerjakan nyari cari ketemu boleh perlu butuh sama dengan di ke buat untuk pas waktu mulai awal akhir per tiap setiap semua
  satu dua tiga sampai pernah tau tahu mungkin kayaknya harusnya mestinya bukannya emang memang mana benerin pasti
  tambah kurang kali bagi pangkat eksponen akar kuadrat kurung faktorial persen desimal pecahan jumlah total selisih sisa nilai
  pelan perlahan sedikit bentar dulu jelaskan paham sekali kok demikian bukti buktiin buktikan beda punya gambaran versi bocil aneh menurut menurutku perjelas
`);
// Kata yang hanya berarti "jelaskan hitungannya"; di obrolan sains artinya minta detail Atlas.
const DETAIL = "detail lengkap rinci panjang";
export const CATEGORY_WORDS = {
  aljabar: "ruas pindah variabel persamaan kiri kanan tanda negatif positif seimbang dihilangkan", kpk_fpb: "faktor prima faktorisasi kelipatan persekutuan terbesar terkecil habis",
  statistik: "data tengah urut diurutkan frekuensi muncul banyak terbesar terkecil", geometri: "panjang lebar tinggi alas sisi jari diameter phi ubin setengah",
  konversi: "satuan ubah konversi patokan", persen: "diskon potongan harga bayar hemat modal jual beli untung rugi rupiah uang", soal_cerita: "harga satuan jarak kecepatan waktu orang anak teman buah barang",
  deret: "deret pola beda rasio suku lanjutan berikutnya", coding: "kode error baris fix perbaiki betulin kutip script", aritmatika: "kiri kanan", knowledge: ""
};
const SUFFIX = /(?:nya|kan|lah|kah|in|mu|ku|an|i)$/;
const PREFIX = /^(?:di|nge|ng|meng|men|me|pen|per|ter|se)(?=[a-z]{3})/;
export function known(word, vocab) {
  const forms = [word];
  for (let i = 0; i < forms.length && i < 12; i++) {
    for (const next of [forms[i].replace(SUFFIX, ""), forms[i].replace(PREFIX, "")]) if (next.length > 1 && !forms.includes(next)) forms.push(next);
  }
  return forms.some((f) => vocab.has(f));
}

// Singkatan chat dan bahasa Jawa sehari-hari, khusus untuk membaca pertanyaan lanjutan.
const DIALECT = Object.fromEntries(`ko:kok gt:gitu gtu:gitu sgitu:segitu hsl:hasil hslnya:hasilnya jwb:jawaban jwbn:jawaban jwbnnya:jawabannya crnya:caranya
  piye:gimana kepiye:gimana iso:bisa ngono:gitu ngunu:gitu ngene:gini carane:cara opo:apa ora:gak kuwi:itu iku:itu iki:ini soko:dari saka:dari endi:mana
  ngopo:kenapa lapo:kenapa asile:hasil jawabane:jawaban dadi:jadi durung:belum dhisik:dulu disik:dulu tenan:beneran mosok:masa jelasno:jelasin jelaske:jelasin itungane:hitungan rumuse:rumus mksd:maksud mksdnya:maksudnya`
  .split(/\s+/).map((pair) => pair.split(":")));
// "dijelasin" dan "ngitung" tetap dikenali sebagai "jelasin" dan "itung".
const forms = (word) => [word, word.replace(/^(?:di|nge|ng)(?=[a-z]{3})/, "")];

export function tokenize(input) {
  const text = normalizeText(String(input ?? "").toLowerCase()).toLowerCase()
    .replace(/×/g, "*").replace(/÷/g, "/").replace(/\brp\.?\s*(?=\d)/g, "")
    .replace(/(?<![\d.,])[1-9]\d{0,2}(?:\.\d{3})+(?!\.?\d)/g, (n) => n.replaceAll(".", ""))
    .replace(/(\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta)\b/g, (_, n, u) => String(Math.round(Number(n.replace(",", ".")) * (u[0] === "j" ? 1e6 : 1e3))))
    .replace(/(?<=\d),(?=\d+(?![\d,]))/g, ".")
    .replace(/(?<=\d)\s*x\s*(?=\d)/g, "*")
    .replace(/([a-z])\1{2,}/g, "$1").replace(/(?<=[a-z])-(?=[a-z])/g, " ");
  return (text.match(/\d+(?:\.\d+)?|[a-z]+|[+\-*/^=√%()]/g) ?? []).map((t) => (Object.hasOwn(DIALECT, t) ? DIALECT[t] : t)).filter((t) => !FILLER.has(t));
}

const CLAIMS = [["kurung", /^(?:dalam)?kurung/], ["pangkat", /^(?:di)?(?:pangkat|kuadrat)|^eksponen|^\^$/], ["akar", /^(?:di)?akar|^√$/], ["kali", /^(?:per|di)?kali(?:kan|an|in)?$|^\*$/],
  ["bagi", /^(?:di)?bagi(?:kan|in)?$|^pembagian$|^\/$/], ["tambah", /^(?:pen|di)?tambah(?:kan|an|in)?$|^\+$/], ["kurang", /^(?:di)?kurang(?:i|an|in)?$|^pengurangan$|^-$/]];
const claimOf = (tokens) => {
  for (let i = 0; i < tokens.length; i++) {
    // "kurang paham" dan "salah kali" bukan klaim operasi.
    if (/^kurang$/.test(tokens[i]) && /^(paham|ngerti|jelas|yakin)/.test(tokens[i + 1] ?? "")) continue;
    if (tokens[i] === "kali" && /^(salah|kayaknya|mungkin)$/.test(tokens[i - 1] ?? "")) continue;
    const hit = CLAIMS.find(([, re]) => re.test(tokens[i]));
    if (hit) return hit[0];
  }
  return null;
};
const SOLVER_WORD = new RegExp(`\\b(kpk|fpb|faktorisasi|rata|mean|median|modus|luas|keliling|volume|diskon|deret|akar|faktorial|${UNIT_PATTERN})\\b`, "i");

// context: { kind: "math"|"knowledge"|"coding", category, source, numbers, result }. null = bukan klarifikasi.
export function detectClarify(input, context) {
  if (hasCodePayload(input) || isMathContinuation(input)) return null;
  const tokens = tokenize(input);
  const said = tokens.filter((t) => /^[a-z]/.test(t));
  const joined = tokens.join(" ");
  if (!tokens.length || tokens.length > 40 || /\bbukan (?:yang )?(?:itu|gitu|begitu)\b|^(?:batal|cancel)\b|\bmaksud (?:gue|gua|aku|saya)\b|\b(?:bener|betul) juga\b/.test(joined)) return null;
  const vocab = new Set([...GENERIC, ...(CATEGORY_WORDS[context.category ?? context.kind] ?? "").split(" "), ...(context.kind === "math" ? DETAIL.split(" ") : []), ...tokenize(context.source ?? "").filter((t) => /^[a-z]/.test(t))]);
  // "pakai perbandingan yang gampang dibayangin": kata pelengkap permintaan analogi bukan topik baru.
  if (ANALOGY_CUE.test(joined) || /\b(contoh|ilustrasi)\b/.test(joined)) for (const w of ANALOGY_ONLY_WORDS) vocab.add(w);
  if (!said.every((w) => known(w, vocab))) return null;

  // Soal baru (angkanya belum ada di konteks) tidak boleh dianggap pertanyaan lanjutan.
  const numbers = tokens.flatMap((t, i) => {
    if (!/^\d/.test(t)) return [];
    const negative = tokens[i - 1] === "-" && !/^(\d|\))/.test(tokens[i - 2] ?? "");
    return [negative ? -Number(t) : Number(t)];
  });
  const fresh = (n) => context.numbers && !context.numbers.some((k) => Math.abs(k - n) < 1e-6);
  const pairs = [...joined.matchAll(/(\d+(?:\.\d+)?) [+\-*/^] (?=(\d+(?:\.\d+)?))/g)];
  if (context.kind === "math" && pairs.some((m) => fresh(Number(m[1])) || fresh(Number(m[2])))) return null;

  const has = (re) => said.some((w) => forms(w).some((f) => re.test(f)));
  const why = has(/^(kenapa|kok|mengapa)/);
  const not = has(/^bukan/);
  const assert = not || has(/^(berarti|harus|mesti|kan|menurut)/);
  const doubting = has(/^(yakin|beneran|cek|periksa|verifikasi|pastikan|serius|ragu|ulang|percaya|pasti|bukti)/) || (has(/^beda/) && has(/^(hasil|jawab|hitung|punya)/)) || /^(?:emang )?(?:masa|bener|benar|betul)\b|\bmasa (?:sih|iya|gitu)?$|^masa$/.test(joined)
    || (has(/^salah/) && (/[?]/.test(input) || has(/^(gak|ga|nggak|tidak|hasil|jawab|kayaknya|hitung)/) || /\bsalah (?:nih|kali|deh|kan)\b/i.test(input)))
    || (has(/^(bener|benar|betul)/) && (/[?]/.test(input) || has(/^(gak|ga|nggak|emang)/)));
  const example = has(/^(analogi|contoh|ibarat|gambaran|perumpamaan|perbandingan|umpama|ilustrasi|permisalan|misal)/);
  const plain = has(/^(paham|ngerti|mengerti|mudeng|bingung|gampang|simpel|sederhana|mudah|singkat|ribet|intinya|bocil)/) || has(/^maksud/);
  const order = has(/^(dulu|duluan|dahulu|pertama|urut|prioritas|didahulukan)/);
  const where = /\bdari mana\b|\bdarimana\b/.test(joined) || has(/^(asal|muncul)/);
  const how = has(/^(cara|langkah|step|jelas|perjelas|penjelasan|urai|rinci|rumus|gimana|bagaimana)/);
  if (!(why || assert || doubting || example || plain || where || how || order)) return null;
  // "lu gimana?" bertanya soal Pandung, bukan soal hitungan.
  if (has(/^(lu|lo|kamu|anda|kowe)$/) && !numbers.length && !doubting && !why && !has(/^(cara|langkah|jelas|hasil|jawab|hitung)/) && !plain) return null;
  const unknown = numbers.filter(fresh);
  if (context.kind === "math" && unknown.length && isMathRequest(input)
    && (!(why || assert || doubting) || (unknown.length > 1 && SOLVER_WORD.test(joined)))) return null;

  if (context.kind === "coding") {
    const type = has(/^baris/) ? "line" : has(/^(benerin|fix|perbaiki|betulin)/) || (how && has(/^cara/)) ? "fix" : "meaning";
    return order && !why ? null : { type, claim: null, numbers: [] };
  }

  const claim = claimOf(tokens);
  // Angka di dalam klaim ("3 + 4 dulu?") adalah operand, bukan jawaban tandingan.
  const operands = new Set(claim && order ? pairs.flatMap((m) => [Number(m[1]), Number(m[2])]) : []);
  const values = numbers.filter((n) => !operands.has(n));
  const wrong = values.filter((n) => context.result === null || context.result === undefined || Math.abs(n - context.result) > 1e-6);
  // "udah dulu ya" bukan pertanyaan urutan.
  const asksOrder = order && (claim || why || assert || has(/^(mana|apa|yang|urut|prioritas)/));
  let type = null;
  if (example) type = "example";
  else if (plain) type = "simple";
  else if (doubting && !why) type = "doubt";
  else if (claim && (asksOrder || (assert && !not))) type = "order";
  else if (claim && (why || not)) type = "why_op";
  else if (where) type = "where";
  else if (wrong.length) type = why || assert || how ? "why_not" : null;
  else if (asksOrder) type = "order";
  else if (why || how) type = "steps";
  else if (assert && values.length) type = "doubt";
  if (context.kind === "knowledge") return ["order", "why_op", "why_not"].includes(type) ? (why || how ? { type: "steps", claim: null, numbers: [] } : null) : type && { type, claim: null, numbers: [] };
  return type && { type, claim, numbers: [...new Set(wrong)], mentioned: values, negated: not, how: has(/^(cara|langkah|step)/) };
}
