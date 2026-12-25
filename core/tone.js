import { RULES, ROAST, DISTRESS, OVERRIDES } from "../data/tone-rules.js";
const TONES = ["formal", "santai", "sopan", "jawa"];
const fresh = () => ({ tone: "santai", register: "ngoko", roastActive: false, overrideLeft: 0, pending: null, confidence: 0, at: 0 });
export let toneState = fresh();
export const resetTone = () => { toneState = fresh(); };
export function restoreTone(saved) {
  if (saved && TONES.includes(saved.tone) && Date.now() - saved.at < 864e5) toneState = { ...fresh(), ...saved };
}

export function profile(input) {
  const text = String(input).toLowerCase();
  const sum = (key) => RULES[key].reduce((n, [re, w]) => n + (text.match(re)?.length ?? 0) * w, 0);
  const ngoko = sum("jawa_ngoko"), krama = sum("jawa_krama");
  const raw = { formal: sum("formal"), santai: sum("santai") + (/\p{Extended_Pictographic}/u.test(text) ? 1 : 0), sopan: sum("sopan"), jawa: ngoko + krama };
  // Sapaan akrab tanpa pronoun baku = sopan, bukan formal.
  if (/\b(kak|bang|mas|mbak)\b/.test(text) && !/\b(saya|anda)\b/.test(text)) raw.formal = Math.max(0, raw.formal - 2);
  const total = TONES.reduce((n, t) => n + raw[t], 0);
  const normalized = Object.fromEntries(TONES.map((t) => [t, total ? Math.round(raw[t] / total * 100) : 0]));
  return { raw, normalized, total, register: krama > ngoko ? "krama" : ngoko ? "ngoko" : null, roast: ROAST.test(text), distress: DISTRESS.test(text), override: OVERRIDES.find(([, re]) => re.test(text))?.[0] ?? null };
}

export function updateTone(p) {
  const s = toneState, prev = s.tone, rules = [];
  const best = TONES.reduce((a, b) => (p.raw[b] > p.raw[a] ? b : a), s.tone);
  if (p.override) { Object.assign(s, { tone: p.override, overrideLeft: 3, pending: null }); rules.push("OVERRIDE"); }
  else if (s.overrideLeft > 0) { s.overrideLeft -= 1; rules.push("OVERRIDE_LOCK"); }
  else if (best !== s.tone && p.raw[best] > p.raw[s.tone]) {
    // Ganti hanya kalau unggul jauh atau dua giliran berturut-turut.
    if (p.raw[best] - p.raw[s.tone] >= 3 || s.pending === best) { s.tone = best; s.pending = null; rules.push("SWITCH"); }
    else { s.pending = best; rules.push("PENDING"); }
  } else { s.pending = null; rules.push("KEEP"); }
  if (p.register) s.register = p.register;
  s.roastActive = p.roast;
  s.confidence = p.override ? 100 : Math.round(p.raw[s.tone] / (p.total + 1) * 100);
  s.at = Date.now();
  return { prevTone: prev, matchedRules: rules };
}
export function calm() { Object.assign(toneState, { tone: "sopan", roastActive: false, pending: null }); }
