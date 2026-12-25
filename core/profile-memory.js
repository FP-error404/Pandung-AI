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

export function detectVault(input) {
  const text = clean(input);
  let m;
  if (/^(hapus|lupakan|lupain) semua (ingatan|memori)/i.test(text)) return { type: "wipe" };
  if (/\bapa (aja |saja )?(yang|sing) (lu|lo|kamu|anda|kowe) (inget|ingat|eling)/i.test(text)) return { type: "list" };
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
