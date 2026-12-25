// Conversation State Machine: idle, atau menunggu satu jawaban dari pengguna.
// Jawaban hanya ditunggu untuk pesan berikutnya (satu kali diulang kalau formatnya salah), jadi tidak bisa nyangkut.
import { MISSIONS, pendingMission } from "./mission.js";
import { hasCodePayload } from "../skills/coding.js";
import { explainError, looksLikeError } from "../skills/errors.js";

let pending = null;

export const dialogState = () => (pending ? `menunggu:${pending.kind}` : "idle");
export const resetDialog = () => { pending = null; };
export const expect = (kind, tries = 0) => { pending = { kind, tries }; };

const FILLER = "(?:\\s+(?:aja|deh|dong|bre|ya|bro|lur))*[\\s!.]*$";
const CANCEL = new RegExp(`^(?:batal(?:in|kan)?|cancel|(?:nggak|gak|ga|enggak|ora)\\s+(?:jadi|usah)|udah(?:an)?\\s+aja|skip|jangan)${FILLER}`, "i");
const YES = new RegExp(`^(?:ya|iya|yoi|y|ok(?:e|ay)?|sip|siap|lanjut(?:kan|in)?|gas(?:keun)?|jalankan|boleh)(?:\\s+gas)?${FILLER}`, "i");
const NO = new RegExp(`^(?:nggak|gak|enggak|ga|jangan|ora|tidak)(?:\\s+dulu)?${FILLER}`, "i");
const DURATION = new RegExp(`^(?:(?:sekitar|selama|kira-kira)\\s+)?(\\d{1,3})\\s*(menit|detik|jam)?${FILLER}`, "i");

// Untuk isian teks bebas: pesan yang jelas-jelas perintah lain tidak boleh ikut tersimpan.
const ALWAYS_COMMAND = new Set(["tool", "item", "context", "vault", "recall", "math", "knowledge", "explain", "missionctl", "greeting", "thanks", "identity", "coding"]);
const MAYBE_COMMAND = new Set(["prank", "workshop", "learn", "roasting", "mission", "followup"]);
const REQUEST = /^(?:bikinin|buatin|buka|roast|ajarin|kasih|bantu|bantuin|terus|lanjut)\b|\bdong[\s!?.]*$/i;

// Gumaman seperti "oke" atau "wkwk" bukan isi catatan.
const NOISE = new RegExp(`^(?:(?:wk)+w*|(?:ha|he)+h*|hm+|mm+|eh|anu|bentar|sebentar)${FILLER}`, "i");
const ORDINAL = new RegExp(`^(?:(?:yang|yg|nomor|no\\.?)\\s*)?(1|2|3|pertama|kedua|ketiga)${FILLER}`, "i");
const NOT_A_CHOICE = new Set(["prank", "tool", "knowledge", "learn", "workshop", "vault", "math", "coding", "roasting"]);

const missionKey = (text, intent) => {
  if (NOT_A_CHOICE.has(intent) || text.split(/\s+/).length > 6) return null;
  const ordinal = text.match(ORDINAL)?.[1].toLowerCase();
  const byNumber = { 1: "portfolio", 2: "landing", 3: "game", pertama: "portfolio", kedua: "landing", ketiga: "game" }[ordinal];
  return byNumber ?? Object.keys(MISSIONS).find((key) => MISSIONS[key].trigger.test(text)) ?? (/\bgame\b/i.test(text) ? "game" : null);
};

const SLOTS = {
  timer(text) {
    const m = text.match(DURATION);
    if (!m) return null;
    const unit = (m[2] ?? "menit").toLowerCase();
    const seconds = Number(m[1]) * { detik: 1, menit: 60, jam: 3600 }[unit];
    return seconds > 0 && seconds <= 86400 ? { seconds, label: `${m[1]} ${unit}` } : null;
  },
  note: (text, intent) => freeText(text, intent),
  tasks: (text, intent) => freeText(text, intent),
  mission: (text, intent) => missionKey(text, intent),
  error: (text, intent) => (intent !== "coding" && (explainError(text) || looksLikeError(text)) ? text : null),
  code: (text) => (!hasCodePayload(text) && /[(){}[\];=<>]/.test(text) ? text : null),
  confirm(text) {
    if (!pendingMission()) return null;
    if (YES.test(text)) return { approve: true };
    return NO.test(text) ? { approve: false } : null;
  }
};

function freeText(text, intent) {
  if (YES.test(text) || NOISE.test(text)) return null;
  // Pertanyaan balik juga bukan isi catatan.
  if (ALWAYS_COMMAND.has(intent) || /\?\s*$/.test(text) || (MAYBE_COMMAND.has(intent) && REQUEST.test(text))) return null;
  return text.replace(/^(?:isinya|isi|ide|catatan(?:nya)?|tugas(?:nya)?)\s*:\s*/i, "");
}

// Mengembalikan null kalau pesan ini bukan jawaban; pertanyaan yang tertunda otomatis hangus.
export function takeAnswer(input, classify) {
  if (!pending) return null;
  const { kind, tries } = pending;
  pending = null;
  const [intent, rule] = classify(input);
  if (rule === "CRISIS") return null;
  const textSlot = kind === "note" || kind === "tasks";
  // "nggak" saja saat ditanya isi catatan berarti tidak jadi.
  if (CANCEL.test(input) || (textSlot && NO.test(input))) return { kind, action: "cancel" };
  const value = SLOTS[kind](input, intent);
  if (value !== null) return { kind, action: "fill", value };
  // Format salah atau cuma gumaman: tanya sekali lagi.
  const mumbled = textSlot && (YES.test(input) || NOISE.test(input));
  if (tries === 0 && (mumbled || ((kind === "timer" || kind === "mission") && intent === "fallback"))) return { kind, action: "retry" };
  return null;
}

// Pertanyaan tertunda hanya dipulihkan kalau masih baru. Konfirmasi misi sengaja tidak: harus ditanya ulang.
export const snapshotDialog = () => (pending && pending.kind !== "confirm" ? { ...pending } : null);
export const restoreDialog = (saved, at) => { if (saved && Date.now() - at < 6e5) pending = { ...saved }; };
