import { CATEGORIES, ASKS } from "../data/lexicon-id.js";
import { pick } from "../core/personality.js";
export function lexiconHit(text) {
  const words = String(text).toLowerCase().match(/[a-z]+/g) ?? [];
  const found = words.flatMap((w) => Object.entries(CATEGORIES).filter(([, list]) => list.split(" ").includes(w)).map(([kategori]) => ({ word: w, kategori })));
  // Benda lebih informatif daripada kata kerja.
  return found.find((f) => ASKS[f.word]) ?? found.find((f) => f.kategori !== "aktivitas" && !/^(makan|nyemil|jajan|minum|baca|main|nonton)$/.test(f.word)) ?? found[0] ?? null;
}
export const isStatement = (t) => !/\?|\b(kenapa|apa|siapa|gimana|berapa|ngapain)\b/.test(t) && /\b(baru|lagi|abis|habis|udah|mau|pengen|males|banget|nih)\b/.test(t) && Boolean(lexiconHit(t));
export function statementReply(text, mode) {
  const { word, kategori } = lexiconHit(text);
  const i = mode === "sopan" ? 1 : mode === "jawa" ? 2 : 0;
  const line = (ASKS[word] ?? ASKS[kategori])[i].replaceAll("{w}", word);
  const ack = i ? "" : pick(["Oke.", "Wah.", "Siap.", "Noted.", "Asik."], `ack:${mode}`) + " ";
  return { text: ack + line[0].toUpperCase() + line.slice(1), extras: { atlas: { kategori: `${word} → ${kategori}` } } };
}
