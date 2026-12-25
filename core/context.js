// Context Resolver: kalimat yang bergantung pada obrolan sebelumnya diubah jadi perintah utuh.
import { recall } from "./entities.js";
import { UNITS, UNIT_PATTERN } from "../skills/math.js";
import { FACTS } from "../skills/knowledge.js";
import { hasCodePayload } from "../skills/coding.js";

// Angka hasil hitungan hanya boleh disambung kalau masih baru.
const NUMBER_AGE = 3;
const CONTINUE_MATH = /^(?:(?:kalau|kalo|terus|trus|lalu|nah|sekarang|habis itu|abis itu|hasil(?:nya)?(?: tadi)?|itu|yang tadi|angka tadi)[\s,]+)*(?:di)?(kali|tambah|kurang|bagi|x|\*|\+|-|\/|×|÷)(?:kan|in|i)?(?:[\s,]+(?:sama|dengan|lagi))?\s*(-?\d+(?:[.,]\d+)?)(?:[\s,]+(?:lagi|dong|deh|bre|ya|berapa|jadi berapa))*\s*[?.!]*$/i;
const OPERATORS = { kali: "*", x: "*", "×": "*", tambah: "+", kurang: "-", bagi: "/", "÷": "/" };
const ANOTHER = /^(?:kalau|kalo|terus|trus|lalu|nah)[\s,]+(?:yang\s+)?([a-z]+)(?:\s+(?:gimana|apa|apaan|itu apa))?\s*\??$/i;
const SUBJECT_WORDS = new Set(["javascript", "web", "html", "css", "python", "logika", "matematika", "keamanan"]);

const LEAD = "^(?:(?:kalau|kalo|terus|trus|lalu|nah|sekarang|hasil(?:nya)?|itu)[\\s,]+)*";
const TIMES = new RegExp(`${LEAD}(?:(?:di)?jadi(?:in|kan)?\\s+)?(\\d+(?:[.,]\\d+)?)\\s*(?:x|kali)\\s*lipat(?:nya|kan)?(?:\\s+(?:berapa|gimana|dong))?[\\s?!.]*$`, "i");
const IN_UNIT = new RegExp(`${LEAD}(?:dalam|ke|jadi(?:in)?)\\s+(${UNIT_PATTERN})(?:\\s+(?:berapa|gimana|dong))?[\\s?!.]*$`, "i");

export const isMathContinuation = (text) => [CONTINUE_MATH, TIMES, IN_UNIT].some((rule) => rule.test(text.trim()));

export function resolveContext(input, previousIntent) {
  const math = input.match(CONTINUE_MATH);
  const number = recall("angka", NUMBER_AGE);
  // Desimal ditulis pakai koma supaya "1.125" tidak terbaca seribu lebih.
  const shown = String(number).replace(".", ",");
  if (math && number !== null) {
    const operator = OPERATORS[math[1].toLowerCase()] ?? math[1];
    return `${shown} ${operator} ${math[2]}`;
  }
  const times = input.trim().match(TIMES);
  if (times && number !== null) return `${shown} * ${times[1]}`;
  const unit = input.trim().match(IN_UNIT)?.[1].toLowerCase();
  const from = recall("satuan", NUMBER_AGE);
  if (unit && number !== null && Object.hasOwn(UNITS, from ?? "")) return `${shown} ${from} ke ${unit}`;
  const word = input.match(ANOTHER)?.[1].toLowerCase();
  if (word && previousIntent === "knowledge" && Object.hasOwn(FACTS, word)) return `apa itu ${word}`;
  if (word && previousIntent === "learn" && SUBJECT_WORDS.has(word)) return `mau belajar ${word}`;
  // "fungsi tadi" / "file itu" diganti nama yang terakhir disebut, kecuali di kode atau teks yang akan disimpan.
  if (STORES_TEXT.test(input) || hasCodePayload(input)) return input;
  return input.replace(/\b(file|fungsi|function) (?:yang )?(itu|tadi)\b/gi, (match, kind) => recall(kind.toLowerCase() === "file" ? "file" : "fungsi") ?? match);
}

const STORES_TEXT = /^\s*(?:(?:bro|bre|woi|pandung|tolong)[,\s]+)*(?:catat|simpan|ingat|inget|ingetin|tambah|bikin|buat)/i;
const ORDINALS = { pertama: 1, kedua: 2, ketiga: 3, keempat: 4, kelima: 5, terakhir: -1 };
const ITEM = /^(centang|tandai|selesaikan|selesaiin|coret|hapus|buang)\s+(?:(tugas|catatan)\s+)?(?:(?:yang|yg)\s+)?((?:nomor|no\.?|#)\s*\d{1,3}|pertama|kedua|ketiga|keempat|kelima|terakhir)(?:\s+(tugas|catatan))?(?:\s+(?:itu|tadi|dong|deh|aja|bre|ya|selesai|udah selesai))*[\s.!]*$/i;

// "centang nomor 2", "hapus yang terakhir": merujuk ke daftar yang terakhir ditampilkan.
export function detectItem(input) {
  const m = input.trim().match(ITEM);
  if (!m) return null;
  const op = /^(hapus|buang)$/i.test(m[1]) ? "remove" : "check";
  const named = (m[2] ?? m[4])?.toLowerCase();
  const kind = named ? (named === "tugas" ? "tasks" : "notes") : recall("daftar")?.kind ?? (op === "check" ? "tasks" : null);
  if (!kind) return null;
  return { op, kind, position: ORDINALS[m[3].toLowerCase()] ?? Number(m[3].match(/\d+/)[0]) };
}

// Context Ledger: topik aktif selama obrolan, kedaluwarsa setelah TTL giliran.
const TTL = 4;
export const ledger = { ref: null, used: [], activeTopic: null, activeIntent: null, lastUnknownTopic: null, turnsLeft: 0 };
export function resetLedger() {
  Object.assign(ledger, { ref: null, used: [], activeTopic: null, activeIntent: null, lastUnknownTopic: null, turnsLeft: 0 });
}
export function ageLedger() {
  if (ledger.turnsLeft > 0 && --ledger.turnsLeft === 0) resetLedger();
}
export function setTopic(ref, intent, unknown = false) {
  if (ref.topic !== ledger.activeTopic) ledger.used = [];
  Object.assign(ledger, { ref, activeTopic: ref.topic, activeIntent: intent, lastUnknownTopic: unknown ? ref.topic : null, turnsLeft: TTL });
}
