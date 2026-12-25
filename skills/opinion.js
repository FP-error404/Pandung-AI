// Opini, mitos/fakta, dan lanjutan pendek. Deterministik, tanpa LLM.
import { TONE } from "../data/lexicon-id.js";
import { MYTHS, ANGLES } from "../data/myth-bank.js";
import { findAtlas } from "./knowledge.js";
import { getConcepts } from "../core/knowledge.js";
import { ledger } from "../core/context.js";
import { pick } from "../core/personality.js";

const clean = (t) => String(t).toLowerCase().replace(/([aiueo])\1+/g, "$1").replace(/\b(mnurut|menurt|mnrt|mnurt)/g, "menurut").replace(/\bprcaya\b/g, "percaya").replace(/[?!.,]+/g, " ").replace(/\s+/g, " ").trim();
const OPINION = /\b(menurut ?(lu|lo|kamu|anda|mu|pandung)|(lu|lo|kamu|anda) (setuju|percaya)|gimana soal|kalau soal|kalo soal|(emang )?bener (gak|ga|nggak|enggak)( sih)?)\b/;
const SHORT = /^(terus|trus|lalu|kok bisa|kenapa|contoh|contohnya|akibat|akibatnya|(lu|lo|kamu) percaya|masa|masa sih|masa iya)( (bre|sih|dong|gitu|emang))*$/;
const KNOW = /^(?:lu|lo|kamu|anda|kowe) (?:tau|tahu) (?!(?:gak|ga|nggak|kenapa|apa|siapa|cara|gimana|nama|gue|aku|saya)\b)(.+?)(?: (?:gak|ga|nggak|enggak|ora))?$/;
const NOISE = /\b(menurut ?(lu|lo|kamu|anda|mu|pandung)|lu|lo|kamu|anda|setuju|percaya|gimana|soal|kalau|kalo|emang|bener|gak|ga|nggak|enggak|sih|dong|bre|itu|ini|yang|terus|trus|tapi|nah|kenapa|mengapa|kok|apa|apakah|bisa|ya)\b/g;
const strip = (t) => t.replace(NOISE, " ").replace(/\s+/g, " ").trim();
const mythFor = (t) => MYTHS.find((m) => m[2].test(t));

// Topik dari sebuah kalimat: Myth Bank, lalu Atlas, lalu teks mentah.
export function topicOf(input) {
  const text = clean(input);
  const myth = mythFor(text);
  if (myth) return { topic: myth[1], myth: myth[0] };
  const hit = findAtlas(input);
  if (hit) return { topic: hit.concept.topic, concept: hit.concept.id };
  const rest = strip(text);
  return rest ? { topic: rest } : null;
}

export function detectOpinion(input) {
  const text = clean(input);
  if (SHORT.test(text)) return ledger.ref ? { ref: ledger.ref, rule: "FOLLOWUP_CONTEXT", short: text, used: true } : null;
  const known = text.match(KNOW);
  if (known) return { ref: topicOf(known[1]) ?? { topic: known[1] }, rule: "KNOW_PATTERN", know: true };
  if (/\b(kode|code|coding|error|bug|fungsi|gue|gua|aku|saya)\b/.test(text)) return null;
  const myth = mythFor(text);
  if (myth && (OPINION.test(text) || /\b(atau|bener|mitos|fakta|percaya|masa)\b/.test(text))) return { ref: { topic: myth[1], myth: myth[0] }, rule: "MYTH_BANK" };
  if (!OPINION.test(text)) return null;
  const own = strip(text);
  const ref = own ? topicOf(own) : ledger.ref;
  return ref ? { ref, rule: "OPINION_PATTERN", used: !own } : null;
}

const HONEST = {
  badung: ["Gue panda lokal bre, kagak punya opini pribadi 😂", "Otak gue cuma aturan, nggak punya pendapat sendiri, bre."],
  gaul: ["Aku bot lokal, nggak punya opini pribadi 😂", "Jujur ya, aku cuma rule-based, nggak punya perasaan soal ginian."],
  sopan: ["Saya bot lokal berbasis aturan dan tidak memiliki opini pribadi.", "Sebagai bot sederhana, saya tidak memiliki pendapat pribadi."],
  jawa: ["Aku mung bot lokal, Lur, ora duwe pendapat dhewe.", "Jujur wae, aku bot aturan, ora duwe opini."]
};

// Anti-repeat geser: tiga pilihan terakhir tidak dipakai lagi.
const recent = {};
function tone(mode, i) {
  const key = `${mode}:${i}`, seen = (recent[key] ??= []);
  const open = (TONE[mode] ?? TONE.badung)[i].split("|").filter((x) => !seen.includes(x));
  const out = open[Math.floor(Math.random() * open.length)];
  seen.push(out);
  if (seen.length > 3) seen.shift();
  return out;
}

function anglesOf(ref) {
  const myth = MYTHS.find((m) => m[0] === ref.myth);
  if (myth) return { fakta: `Soal ${ref.topic}: ${myth[3]}.`, ...ANGLES[myth[0]] };
  const c = getConcepts().find((x) => x.id === ref.concept);
  if (!c) return null;
  return { fakta: `${c.explanation.simple} ${c.facts[0]}`, penyebab: c.explanation.detailed, ...(c.analogy && { analogi: `Ibaratnya: ${c.analogy}.` }), ...(c.facts[1] && { tambahan: c.facts.slice(1).join(" ") }) };
}

export function opinionReply({ ref, rule, short, know, used }, mode) {
  const angles = anglesOf(ref);
  const seen = ledger.activeTopic === ref.topic ? [...ledger.used] : [];
  // Atlas yang baru dijawab sudah memakai sudut "fakta".
  if (ref.concept && short && !seen.length) seen.push("fakta");
  let body, sudut;
  if (angles) {
    const want = /contoh/.test(short) ? "contoh" : /akibat/.test(short) ? "akibat" : null;
    const left = Object.keys(angles).filter((k) => !seen.includes(k));
    sudut = left.includes(want) ? want : want === "contoh" && left.includes("analogi") ? "analogi" : left[0];
    body = sudut ? angles[sudut] : tone(mode, 1);
    if (sudut) seen.push(sudut);
    if (mode === "sopan") body = body.replace(/\bnggak\b/g, "tidak").replace(/\bKayak\b/g, "Seperti");
    if (sudut && short) body = `${tone(mode, 0)} ${body}`;
  } else body = know ? `Soal “${ref.topic}”, aku belum punya pack-nya, jadi nggak mau sok tahu. Bagian mana yang disuka?` : `Soal “${ref.topic}”, aku belum punya bahan faktanya. Menurutmu sendiri gimana?`;
  const honest = !know && (!short || /percaya/.test(short));
  const text = honest ? `${pick(HONEST[mode] ?? HONEST.badung, `opinion:${mode}`)}\n${body}` : body;
  return { text, entities: { topik: ref.topic }, extras: { topicRef: ref, usedAngles: seen, atlas: { aturanOpini: rule, activeTopic: ref.topic, contextUsed: Boolean(used), sudut: sudut ?? "habis", ...(ref.myth && { mythId: ref.myth }), ...(ref.concept && { konsep: ref.concept }) } } };
}
