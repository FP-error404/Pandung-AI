// Menentukan maksud pesan sebelum memilih skill.
import { isMathRequest, asksSteps } from "../skills/math.js";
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

const PRANK = /\b(prank|ngeprank|jailin|usil|tipuan lucu|fake error)\b/i;
const CODE_ACTION = /\b(cek|periksa|priksa|debug|debugging|review|perbaiki|benerin|analisis)\b/i;
const CODE_TOPIC = /\b(kode|code|coding|javascript|typescript|python|html|css|fungsi|function|syntax)\b|\b[\w-]+\.(js|html|css|py|kt)\b|\b\w+\(\)/i;
const PROBLEM = /\b(error|bug|salah|rusak|crash|ngadat)\b/i;
const RECALL = /\b(inget|ingat|kelingan|eling)\b.*\b(tadi|mau|sebelumnya|masalah)\b|\b(masalah|soal|topik|sing) (yang )?(tadi|mau)\b/i;
const THANKS = /^(ok(e|ay)?[,\s]*)?(makasih|terima ?kasih|thanks|thank you|suwun|matur nuwun|bye|dadah|pamit|sampai jumpa)\b/i;
const GREETING = /^(halo|hai|hi|hello|p|pagi|siang|sore|malam|selamat (pagi|siang|sore|malam)|assalamualaikum|salam|sugeng \w+)([\s,]+(pandung|bre|lur|kak))?[\s!.?]*$/i;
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

// Mengembalikan [intent, nama aturan yang cocok] untuk "Bongkar Otak".
const CONTEXT = /^(?:(?:kita|sekarang)\s+)?(?:lagi\s+)?(?:bahas|ngomongin|ngobrolin) apa\b[\s\w]{0,12}\??$/i;
const EXPLAIN = /^(?:(?:terus|trus|lalu|coba|tolong)\s+)?(?:(?:jelasin|jelaskan)\s+(?:hasil(?:nya)?|hitungan(?:nya)?|cara(?:nya)?(?:\s+(?:ngerjain|ngitung|hitung|kerjain)(?:nya)?)?)|(?:gimana\s+)?(?:cara|langkah)\s*(?:ngerjain|ngitung|hitung|kerjain)(?:nya)?)(?:\s+(?:tadi|itu|dong|ya|bre|bro|sih))*[\s?.!]*$/i;
const GENERAL_EXPLAIN = /^(?:(?:tolong|coba)\s+)?(?:jelasin|jelaskan)\s+(?!lebih\b).{3,}/i;
const DEV = /\b(godot|unity|gdscript|roblox|bantu(?:in)? debug|debugging|(?:bikin|buat)(?:in)? game)\b|\bplayer(?:nya)? (?:gak|ga|nggak|tidak) (?:bisa )?(?:bergerak|gerak|jalan)|\b(kode|script|program|game|aplikasi|web|tombol)(?:nya|ku| gue| saya)?\b.*\b(?:(?:gak|ga|nggak|tidak) (?:mau |bisa )?(?:jalan|muncul|respon|bergerak)|error|bug)\b/i;
const WORKSHOP = /\b(bikin(in)?|buat(in)?|contoh|buka)\b.*\b(workshop|editor|playground|tombol neon|counter|kartu)\b/i;
const LEARN = /\b((mau|pengen|ingin) belajar|belajar .*dari nol|ajarin|ajari|kuis|latihan|buka academy)\b/i;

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
  if (payload && (CODE_ACTION.test(text) || !PRANK.test(text))) return ["coding", "hasCodePayload"];
  if (PRANK.test(text) || isPrankNgerjain(text)) return ["prank", "PRANK"];
  if (ROAST.test(text)) return ["roasting", "ROAST"];
  if (!payload && isMathHelp(text)) return ["math_help_request", "MATH_HELP"];
  if (LEARN.test(text)) return ["learn", "LEARN"];
  if (!payload && detectOpinion(text)) return ["opinion_followup", detectOpinion(text).rule];
  if (!payload && DEV.test(text)) return ["codeask", "DEV_NATURAL"];
  if (!payload && findAtlas(text, previousIntent)) return ["knowledge", "ATLAS"];
  if (!payload && GENERAL_EXPLAIN.test(text)) return ["unknown", "penjelasan umum"];
  const casual = payload ? null : detectCasual(text, previousIntent);
  if (casual === "lanjut" || casual === "answer") return ["casual", `casual:${casual}`];
  if (focus.intent && isFollowUp(text)) return ["followup", "FOLLOW_WORDS + fokus"];
  if (THANKS.test(text)) return ["thanks", "THANKS"];
  if (IDENTITY.test(text)) return ["identity", "IDENTITY"];
  if (detectBanter(text, pack, previousIntent)) return ["banter", "detectBanter"];
  if (CODE_TOPIC.test(text) && (CODE_ACTION.test(text) || PROBLEM.test(text) || ASK.test(text))) return ["codeask", "CODE_TOPIC"];
  if (PROBLEM.test(text)) return ["problem", "PROBLEM"];
  if (casual && casual !== "sambung" && (!smalltalk || casual === "agree")) return ["casual", `casual:${casual}`];
  // Smalltalk bermakna tetap menang; tawa satu kata sengaja masuk lapisan chatty.
  if (smalltalk && chatty !== "laugh") return ["smalltalk", `smalltalk:${smalltalk}`];
  if (chatty) return ["chatty", `chatty:${chatty}`];
  if (GREETING.test(text)) return ["greeting", "GREETING"];
  if (casual) return ["casual", `casual:${casual}`];
  if (!payload && /^(kenapa|mengapa|kok|apa itu|apakah|bagaimana|gimana)\b.{4,}/i.test(text)) return ["unknown", "pertanyaan di luar Atlas"];
  return ["fallback", "tidak ada aturan yang cocok"];
}
