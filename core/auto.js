// Auto-Tone: memilih gaya, lalu memakai engine lama. Angka dan fakta tidak diubah.
import { proses } from "./engine.js";
import { profile, updateTone, toneState, resetTone, restoreTone, calm } from "./tone.js";
import { ledger } from "./context.js";
import { saveTone, loadTone } from "./brain.js";
import { PACKS } from "../data/tone-packs.js";
import { calculateMath } from "../skills/math.js";
import { detectSmalltalk } from "../skills/smalltalk.js";

export const restoreAutoTone = () => restoreTone(loadTone());
const WORDS = { gue: "saya", gua: "saya", aku: "saya", lu: "Anda", lo: "Anda", nggak: "tidak", gak: "tidak", udah: "sudah", aja: "saja", bre: "", bestie: "" };
const formalize = (t) => t.replace(/\p{Extended_Pictographic}\uFE0F?/gu, "").split("\n").filter((l) => !l.startsWith("*")).join("\n")
  .replace(/\b(gue|gua|aku|lu|lo|nggak|gak|udah|aja|bre|bestie)\b/gi, (w) => WORDS[w.toLowerCase()]).replace(/[ \t]+([,.!?])/g, "$1").replace(/,([.!?])/g, "$1").replace(/[ \t]{2,}/g, " ").trim();

export function prosesAuto(input) {
  const p = profile(input);
  const crisis = detectSmalltalk(String(input)) === "heavy" || p.distress;
  const info = updateTone(p);
  if (crisis) { calm(); info.matchedRules.push("CRISIS_CALM"); }
  const key = () => (toneState.tone === "jawa" && toneState.register === "krama" ? "krama" : toneState.tone);
  const pack = PACKS[key()];
  // "kok KPK 12 dan 18 bisa 36?" itu pertanyaan soal jawaban tadi, bukan soal baru.
  const math = !crisis && !/\b(kenapa|kok|knp|mengapa|yakin|bukan|kirain|kukira|berarti|salah|maksud|harusnya)/i.test(input) && String(input).match(/\b(kpk|fpb)\b[^\d+\-*/]*(\d+)(?:\s*,\s*|[^\d+\-*/,.]+)(\d+)[^\d]*$/i);
  const calc = math && calculateMath(`${math[1]} ${math[2]} dan ${math[3]}`);
  const res = proses(calc?.ok ? `${math[1]} ${math[2]} dan ${math[3]}` : input, pack.mode);
  if (calc?.ok) {
    res.text = pack.math(math[1].toUpperCase(), math[2], math[3], calc.formattedResult);
    if (/\b(cara|langkah)/i.test(input)) res.text += `\n${calc.steps.join("\n")}`;
    if (pack.close) res.text += `\n${pack.close}`;
    if (toneState.roastActive && toneState.tone === "santai") res.text = `Cupu katanya? Nih buktinya 😎\n${res.text}`;
  } else if (p.override && !res.clarified && String(input).trim().split(/\s+/).length <= 5) res.text = pack.ack;
  else if (!crisis && !res.code && !res.clarified && !["math", "coding", "codeask", "problem", "math_help_request", "vault", "tool", "item", "brain", "realtime"].includes(res.intent)) {
    if (key() === "krama" || key() === "formal") {
      if (res.intent === "greeting") res.text = pack.greet;
      else if (["fallback", "unknown"].includes(res.intent)) res.text = pack.unknown;
      else if (key() === "formal") res.text = `${formalize(res.text)}${["knowledge", "opinion_followup"].includes(res.intent) ? `\n${pack.close}` : ""}`;
      else if (res.intent === "knowledge") res.text = `Nggih, punika katrangipun:\n${res.text}\n${pack.close}`;
      else res.text = pack.other;
    } else if (key() === "sopan") res.text = formalize(res.text).replace(/\bAnda\b/g, "Kak");
  }
  if (res.intent === "math_help_request" && key() === "krama") res.text = "Nggih. Mangga soalipun dipun kirim, kula biyantu ngetang.";
  if (res.actions?.some((a) => a.type === "wipe" || a.type === "brain-wipe")) resetTone();
  else saveTone({ ...toneState });
  const trace = { tone: toneState.tone, ...info, register: toneState.tone === "jawa" ? toneState.register : "-", roastActive: toneState.roastActive, overrideTurnsRemaining: toneState.overrideLeft, "Kecocokan gaya": `${toneState.confidence}%`, rawScores: p.raw, normalizedScores: p.normalized, activeTopic: ledger.activeTopic ?? "-" };
  res.trace = res.trace.map((t) => ({ ...t, auto: trace }));
  return { ...res, tone: { ...toneState } };
}
