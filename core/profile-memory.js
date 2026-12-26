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

// ---- Catatan terstruktur: subjek + atribut + nilai, supaya pertanyaannya tidak harus persis. ----
const OWNER = "(?:gue|gua|gw|aku|saya)";
const VERBS = [
  ["belajar", /\b(?:belajar|belajarin|mempelajari|dipelajari|pelajari|pelajarin)\b/],
  ["tinggal", /\b(?:tinggal|domisili|berdomisili)\b/],
  ["kerja", /\b(?:kerja|bekerja)\b/],
  ["kuliah", /\bkuliah\b/],
  ["sekolah", /\bsekolah\b/],
  ["suka", /\b(?:suka|sukai|disukai|demen)\b/]
];
const CANON = { hobby: "hobi", kesukaan: "favorit", suka: "favorit", favorite: "favorit", proyek: "project", kerjaan: "kerja", pekerjaan: "kerja" };
const tokensOf = (text) => String(text ?? "").split(/\s+/).filter((w) => w && !["yang", "itu"].includes(w)).map((w) => CANON[w] ?? w);
const tidy = (text) => String(text).toLowerCase().replace(/[^a-z0-9\s-]+/g, " ")
  .replace(/\b(nama|hobi|project|proyek|motor|mobil|kucing|anjing|rumah|makanan|minuman)ku\b/g, "$1 gue").replace(/\s+/g, " ").trim();

export function parseFact(raw) {
  const text = tidy(raw).replace(/^(?:(?:kalau|bahwa|ya|dong) )+/, "");
  const slot = (subject, attr) => ({ subject: tokensOf(subject).join(" "), attr });
  let m;
  if ((m = text.match(new RegExp(`^warna (.+?) ${OWNER} (?:(?:itu|adalah|yaitu) )?(.+)$`)))) return { ...slot(m[1], "warna"), answer: m[2] };
  if ((m = text.match(new RegExp(`^(.+?) ${OWNER} (?:itu )?(?:warnanya|warna|berwarna) (?:(?:itu|adalah) )?(.+)$`)))) return { ...slot(m[1], "warna"), answer: m[2] };
  if ((m = text.match(new RegExp(`^nama (.+?) ${OWNER} (?:(?:itu|adalah) )?(.+)$`)))) return { ...slot(m[1], "nama"), answer: m[2] };
  if ((m = text.match(new RegExp(`^(.+?) ${OWNER} (?:itu )?(?:namanya|bernama) (.+)$`)))) return { ...slot(m[1], "nama"), answer: m[2] };
  if ((m = text.match(new RegExp(`^${OWNER} (?:(?:lagi|sedang|lg|masih|tengah) )*(.+)$`)))) {
    const verb = VERBS.find(([, re]) => m[1].search(re) === 0);
    if (verb) return { subject: "", attr: verb[0], answer: m[1].replace(verb[1], "").replace(/^\s*(?:(?:di|ke|jurusan|sama) )?/, "").trim() };
  }
  if ((m = text.match(new RegExp(`^(.+?) ${OWNER} (?:(?:itu|adalah|yaitu) )?(.+)$`)))) return { ...slot(m[1], null), answer: m[2] };
  return null;
}

const ASK_NOISE = /\b(?:(?:lu|lo|kamu|anda) (?:masih )?(?:tau|tahu|inget|ingat)(?: (?:gak|ga|nggak|kan))?|masih (?:inget|ingat|tau)(?: (?:gak|ga|nggak))?|sih|dong|bre|bro|ya|tadi|coba|hayo|deh|kan|eh|itu|yang|lagi|sedang|lg|masih)\b/g;
const ASK_WORD = /\b(?:apa(?:an|kah)?|siapa|di ?mana|mana|kapan|berapa)\b/g;
// Kata yang menandakan minta saran, bukan menanyakan catatan.
const ADVICE = /\b(cocok|buat|untuk|bagus|enak|enaknya|harus|mau|bakal|bisa|kenapa|gimana|cara|menurut)\b/;

export function parseAsk(input) {
  const text = tidy(input).replace(ASK_NOISE, " ").replace(/\s+/g, " ").trim();
  const owner = new RegExp(`\\b${OWNER}\\b`);
  // Ada "lu/kamu" = pertanyaannya ke Pandung, bukan soal catatan pengguna.
  if (!owner.test(text) || /\b(lu|lo|kamu|anda|kowe)\b/.test(text) || !text.match(ASK_WORD) || text.split(" ").length > 9) return null;
  const rest = text.replace(ASK_WORD, " ").replace(new RegExp(`\\b${OWNER}\\b`, "g"), " ").replace(/\s+/g, " ").trim();
  const found = (attr, subject) => ({ attr, subject: tokensOf(subject), strict: !ADVICE.test(subject) && tokensOf(subject).length <= 3 });
  if (/\bwarna(?:nya)?\b/.test(rest)) return found("warna", rest.replace(/\bwarna(?:nya)?\b/g, " "));
  if (/\bnama(?:nya)?\b/.test(rest)) return found("nama", rest.replace(/\bnama(?:nya)?\b/g, " "));
  const verb = VERBS.find(([, re]) => re.test(rest));
  if (verb) {
    const extra = rest.replace(verb[1], " ").replace(/\bdi\b/g, " ").trim();
    return extra ? null : found(verb[0], "");
  }
  // Bentuk umum: "<hal> gue apa?" atau "apa <hal> gue?".
  const ask = "(?:apa(?:an)?|siapa|di ?mana|mana|kapan|berapa)";
  const shape = new RegExp(`^(?:${ask} )?[a-z0-9 -]+? ${OWNER}(?: ${ask})?$`);
  return rest && shape.test(text) && new RegExp(`\\b${ask}\\b`).test(text) ? found(null, rest) : null;
}

const near = (a, b) => a === b || (a.length >= 5 && b.length >= 5 && Math.abs(a.length - b.length) <= 1 && (a.startsWith(b) || b.startsWith(a)));
const slotOf = (f) => {
  if (f.key === "project") return { subject: "project", attr: "nama" };
  if (f.key === "nama") return { subject: "", attr: "nama" };
  return f.attr !== undefined ? { subject: f.subject ?? "", attr: f.attr } : parseFact(f.value);
};

export function recallFacts(ask, facts) {
  const hits = [];
  for (const fact of facts) {
    const slot = slotOf(fact);
    if (!slot) continue;
    const subject = tokensOf(slot.subject);
    const covered = (list) => ask.subject.every((w) => list.some((s) => near(w, s)));
    const ok = ask.attr === "warna" || ask.attr === "nama" ? slot.attr === ask.attr && covered(subject) && (ask.attr === "warna" || ask.subject.length > 0)
      : ask.attr ? slot.attr === ask.attr
      : ask.subject.length > 0 && covered([...subject, ...(slot.attr ? [CANON[slot.attr] ?? slot.attr, slot.attr] : [])]);
    if (ok) hits.push({ fact, exact: subject.length === ask.subject.length });
  }
  const exact = hits.filter((h) => h.exact);
  return (exact.length ? exact : hits).map((h) => h.fact);
}

function askedSlot(text) {
  const ask = parseAsk(text);
  if (!ask) return null;
  const hits = recallFacts(ask, loadProfile().facts);
  if (hits.length) return { type: "note", values: hits.map((f) => f.key === "catatan" ? f.value : `${f.key}: ${f.value}`) };
  // Belum pernah disimpan: jujur saja, tapi hanya untuk pertanyaan yang jelas soal data pribadi.
  return ask.attr && ask.strict ? { type: "missing" } : null;
}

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
  const isCommand = /^(?:ingat|inget|ingetin|catat|simpan|lupakan|lupain|hapus)\b/i.test(text);
  if (!isCommand) {
    const slot = askedSlot(plain);
    if (slot?.type === "note") return slot;
    const note = askedNote(plain);
    if (note) return note;
    if (slot) return slot;
  }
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
  if (command.type === "missing") return words.empty;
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
  const slot = key === "catatan" ? parseFact(raw) : null;
  // Warna, nama, tempat tinggal, serta "favorit/impian" hanya punya satu nilai: yang baru menggantikan.
  const single = slot && (["warna", "nama", "tinggal"].includes(slot.attr) || /\b(favorit|impian)\b/.test(slot.subject));
  const replaced = (f) => {
    if (key !== "catatan") return f.key === key;
    if (f.value === value) return true;
    const old = single && f.key === "catatan" ? slotOf(f) : null;
    return Boolean(old) && old.attr === slot.attr && old.subject === slot.subject;
  };
  const facts = profile.facts.filter((f) => !replaced(f));
  facts.push({ key, value, createdAt: Date.now(), ...slot });
  const ok = saveProfile({ ...profile, facts: facts.slice(-MAX_FACTS) });
  return `${ok ? words.saved : words.sessionOnly}\n• ${value}`;
}
