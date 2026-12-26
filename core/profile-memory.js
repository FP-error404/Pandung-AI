// Memory Vault: hanya menyimpan yang diminta pengguna, di localStorage perangkat ini.
import { read, write, remove, isObj, isStr } from "./store.js";
const KEY = "pandung.profile.v1";
const MAX_FACTS = 20;
export const SECRET = /\b(password|kata sandi|sandi|pin|otp|token|api[- ]?key|nomor (kartu|rekening|ktp)|nik)\b|\d{10,}/i;
const empty = () => ({ version: 1, preferences: { language: null }, facts: [] });
const repair = (d) => isObj(d) && d.version === 1 && Array.isArray(d.facts)
  ? { ...d, preferences: isObj(d.preferences) && [null, "badung", "sopan", "jawa", "gaul"].includes(d.preferences.language) ? d.preferences : { language: null }, facts: d.facts.filter((f) => isObj(f) && isStr(f.key) && isStr(f.value)) }
  : null;
export const loadProfile = () => read(KEY, repair) ?? empty();
export const saveProfile = (profile) => write(KEY, profile);
export const resetProfile = () => remove(KEY);

export const getName = () => loadProfile().facts.find((f) => f.key === "nama")?.value ?? null;

const clean = (text) => text.trim().replace(/^((woi|woy|bro|bre|lur|pandung|tolong)[,\s]+)+/i, "");

const ME = "(?:gue|gua|gw|aku|saya|ku)";
const TAIL = "(?:\\s+(?:itu|tadi|apa|siapa|sih|dong|bre|hayo|ya|coba|namanya))*";
const KEY_WORD = "(project|proyek|nama)(?:nya)?";
const QUESTIONS = [
  `^(?:apa|siapa)\\s+(?:sih\\s+)?(?:nama\\s+)?${KEY_WORD}\\s*${ME}${TAIL}$`,
  `^(?:nama\\s+)?${KEY_WORD}\\s*${ME}(?:\\s+(?:itu|tadi|sih))*\\s+(?:namanya\\s+)?(?:apa|siapa)${TAIL}$`,
  `^${ME}\\s+(?:namanya|nama)\\s+(?:siapa|apa)${TAIL}$`,
  `^(?:(?:lu|lo|kamu|anda)\\s+)?(?:(?:masih\\s+)?(?:tau|tahu)\\s+)(?:nama\\s+)?${KEY_WORD}\\s*${ME}(?:\\s+(?:gak|ga|nggak|tidak|kan|apa|siapa|sih))*$`,
  `^${ME}\\s+(?:lagi\\s+)?(?:ngerjain|bikin|garap)\\s+${KEY_WORD}\\s+apa${TAIL}$`
].map((p) => new RegExp(p, "i"));
// "warna favorit gue apa?" dijawab hanya kalau memang pernah disimpan.
const NOTE_ASK = [new RegExp(`^(?:apa\\s+(?:sih\\s+)?)?([a-z ]{3,40}?)\\s+${ME}(?:\\s+(?:itu|tadi|sih))*\\s+(?:apa|siapa|berapa|di ?mana|kapan)(?:\\s+(?:sih|dong|bre|ya))*$`, "i"), new RegExp(`^apa\\s+([a-z ]{3,40}?)\\s+${ME}(?:\\s+(?:sih|dong|bre|ya))*$`, "i")];

function askedNote(text) {
  const wanted = NOTE_ASK.map((re) => text.match(re)?.[1]).find(Boolean)?.toLowerCase().split(/\s+/).filter((w) => w.length > 2 && !["yang", "itu", "tadi"].includes(w));
  if (!wanted?.length) return null;
  const hit = loadProfile().facts.filter((f) => wanted.every((w) => ` ${f.value.toLowerCase()} `.includes(` ${w} `)));
  return hit.length ? { type: "note", values: hit.map((f) => f.value) } : null;
}

export function detectVault(input) {
  const text = clean(input);
  let m;
  if (/^(hapus|lupakan|lupain) semua (ingatan|memori)/i.test(text)) return { type: "wipe" };
  if (/\bapa (aja |saja )?(yang|sing) (lu|lo|kamu|anda|kowe) (inget|ingat|eling)/i.test(text)) return { type: "list" };
  const plain = text.replace(/[?!.\s]+$/, "");
  const asked = QUESTIONS.map((re) => plain.match(re)).find(Boolean);
  if (asked) return { type: "ask", key: /^pro[jy]/i.test(asked[1] ?? "nama") ? "project" : "nama" };
  const note = askedNote(plain);
  if (note) return note;
  if ((m = text.match(/^(?:lupakan|lupain|hapus ingatan)\s+(?:soal |tentang )?(.+)/i))) return { type: "forget", target: m[1] };
  if ((m = text.match(/\b(?:inget|ingat|eling)\b.*\b(project|proyek|nama)/i)) && /\?|\b(masih|apa|siapa)\b/i.test(text)) {
    return { type: "ask", key: m[1].toLowerCase() === "nama" ? "nama" : "project" };
  }
  m = text.match(/^(?:ingat|inget|ingetin|catat|simpan)(?:\s+(?:ya|dong))?(?:\s*[,:]\s*|\s+)(?:(?:kalau|bahwa)\s+)?(.+)/i);
  if (m && !/\?$/.test(text) && !/^(nggak|gak|ga|tadi|masalah)\b/i.test(m[1])) return { type: "save", fact: m[1] };
  return null;
}

export const forgetTarget = (target) => target.toLowerCase().replace(/\b(gue|gua|aku|saya|ku|dong|ya)\b|[.!]/g, "").trim().replace(/^proyek/, "project");

export function runVault(command, words) {
  const profile = loadProfile();
  const list = (facts) => facts.map((f) => `• ${f.key === "catatan" ? "" : `${f.key}: `}${f.value}`).join("\n");

  if (command.type === "wipe") {
    return resetProfile() ? words.wiped : words.wipeFail;
  }
  if (command.type === "list") return profile.facts.length ? `${words.list}\n${list(profile.facts)}` : words.empty;
  if (command.type === "note") return `${words.list}\n${command.values.map((v) => `• ${v}`).join("\n")}`;
  if (command.type === "ask") {
    const found = profile.facts.filter((f) => f.key === command.key);
    return found.length ? `${words.list}\n${list(found)}` : words.empty;
  }
  if (command.type === "forget") {
    const target = forgetTarget(command.target);
    const rest = profile.facts.filter((f) => target.length < 3 || !`${f.key} ${f.value}`.toLowerCase().includes(target));
    if (rest.length === profile.facts.length) return words.notFound;
    return saveProfile({ ...profile, facts: rest }) ? words.forgot : words.wipeFail;
  }

  const raw = command.fact.trim().replace(/[.!]+$/, "").slice(0, 200);
  if (SECRET.test(raw)) return words.secret;
  const project = raw.match(/^(?:project|proyek)\s+(?:gue|gua|aku|saya|ku)\s+(?:(?:namanya|bernama|itu)\s+)?(.+)/i);
  const name = raw.match(/^(?:nama\s+(?:gue|gua|aku|saya)|namaku)\s+(?:(?:itu|adalah)\s+)?(.+)/i);
  const key = project ? "project" : name ? "nama" : "catatan";
  const value = (project ?? name)?.[1] ?? raw;
  const facts = profile.facts.filter((f) => (key === "catatan" ? f.value !== value : f.key !== key));
  facts.push({ key, value, createdAt: Date.now() });
  const ok = saveProfile({ ...profile, facts: facts.slice(-MAX_FACTS) });
  return `${ok ? words.saved : words.sessionOnly}\n• ${value}`;
}
