import { PRONOUNS, SLANG } from "../data/lexicon-id.js";
import { hasCodePayload } from "../skills/coding.js";
// Hanya kata murni yang diganti; angka, operator, nama file, dan kode tidak disentuh.
export function normalizeText(input) {
  if (hasCodePayload(input)) return input;
  const dict = (w) => Object.hasOwn(SLANG, w) ? SLANG[w] : Object.hasOwn(PRONOUNS, w) ? PRONOUNS[w] : w;
  return input.toLowerCase().replace(/([?!.,])\1+/g, "$1")
    .replace(/(?<![\w.\/])[a-z]+(?![\w(\/]|\.\w)/g, dict)
    .replace(/\blagi apa\b(?=\W*$)/, "lagi ngapain")
    .replace(/^(?:gimana )?(?:cara )?(?=(?:kpk|fpb)\b)/, "")
    .replace(/\b(kpk|fpb) (\d+) (\d+)\b/, "$1 $2 dan $3");
}
