const CUE = /\b(roast|roasting|cengin|ejek|ledek|guyon|becandain|wkwk\w*|haha\w*)\b/i;
const YOU = "(lu|lo|kamu|kowe|pandung|mu)";
const SERIOUS = /\?|\b(gimana|bagaimana|kenapa|berapa|apakah|mulai|cara)\b/i;
const esc = (v) => String(v).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Banter hanya jika ada sinyal bercanda, ditujukan ke Pandung, atau sedang lanjut bercanda.
const CONTINUE = /\b(lagi|lanjut|bales|balas)\b/i;

export function detectBanter(userText, langPack, previousIntent = null) {
  const text = String(userText ?? "");
  const short = text.trim().split(/\s+/).length <= 6;

  for (const [key, replies] of Object.entries(langPack?.roasts ?? {})) {
    if (!Array.isArray(replies) || !replies.length) continue;
    const k = esc(key);
    if (!new RegExp(`\\b${k}(mu)?\\b`, "i").test(text)) continue;

    const toBot = new RegExp(`\\b${YOU}\\s+${k}\\b|\\b${k}\\s*${YOU}\\b`, "i").test(text);
    const playful = CUE.test(text) ||
      (short && !SERIOUS.test(text) && (toBot || (previousIntent === "banter" && CONTINUE.test(text))));
    if (playful) return { key, replies };
  }
  return null;
}
