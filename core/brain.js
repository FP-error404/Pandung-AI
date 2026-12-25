// Persistent Brain: IndexedDB, cadangan localStorage. Semua tulisan antre supaya urutannya pasti.
import { read, write, remove, isObj, isStr, list, num } from "./store.js";
import { loadProfile, saveProfile, SECRET } from "./profile-memory.js";

const DB = "pandung-brain", KEY = "pandung.brain.v1", MAX = 30;
const MODES = ["badung", "gaul", "sopan", "jawa"];
const blank = () => ({ version: 1, savedAt: 0, turns: [], topic: null, ledger: null, tone: null, facts: [], mode: null });
const normalize = (d) => isObj(d) && d.version === 1 && Array.isArray(d.turns) ? {
  version: 1, savedAt: num(d.savedAt),
  turns: d.turns.filter((t) => isObj(t) && isStr(t.u) && isStr(t.b) && !SECRET.test(`${t.u} ${t.b}`)).slice(-MAX),
  topic: isStr(d.topic) ? d.topic : null,
  facts: list(d.facts).filter((f) => isObj(f) && isStr(f.key) && isStr(f.value) && !SECRET.test(f.value)).slice(-20),
  ledger: isObj(d.ledger) && isObj(d.ledger.ref) && isStr(d.ledger.ref.topic) && Array.isArray(d.ledger.used) && !SECRET.test(d.ledger.ref.topic) ? d.ledger : null,
  tone: isObj(d.tone) && isStr(d.tone.tone) ? d.tone : null,
  mode: MODES.includes(d.mode) ? d.mode : null
} : null;

let enabled = false, state = blank(), queue = Promise.resolve(true), generation = 0, listener = () => {};
let backend = "localStorage";

async function idb(op, value) {
  const request = indexedDB.open(DB, 1);
  request.onupgradeneeded = () => request.result.createObjectStore("kv");
  const db = await new Promise((res, rej) => { request.onsuccess = () => res(request.result); request.onerror = () => rej(request.error); });
  try {
    const tx = db.transaction("kv", op === "get" ? "readonly" : "readwrite");
    const result = op === "get" ? tx.objectStore("kv").get("brain") : tx.objectStore("kv").put(value, "brain");
    await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = tx.onabort = () => rej(tx.error); });
    return result.result;
  } finally { db.close(); }
}

const snapshot = () => {
  const profile = loadProfile();
  return { ...state, savedAt: Date.now(), facts: profile.facts, mode: profile.preferences.language };
};
const report = (ok) => { listener({ ok, backend, count: state.turns.length }); return ok; };
const enqueue = (job) => (queue = queue.then(job).catch(() => false).then(report));
export const brainSettled = () => queue;

export function initBrain(onChange = () => {}) {
  enabled = true;
  listener = onChange;
  const started = generation;
  return enqueue(async () => {
    let stored = null;
    try { stored = normalize(await idb("get")); backend = "IndexedDB"; } catch { backend = "localStorage"; }
    const newest = [stored, read(KEY, normalize)].filter(Boolean).sort((a, b) => b.savedAt - a.savedAt)[0];
    if (!newest || started !== generation) return true;
    state = { ...newest, turns: [...newest.turns, ...state.turns].slice(-MAX), topic: state.topic ?? newest.topic, ledger: state.ledger ?? newest.ledger, tone: state.tone ?? newest.tone };
    const profile = loadProfile();
    if (!profile.facts.length && (newest.facts.length || newest.mode)) {
      saveProfile({ ...profile, facts: newest.facts, preferences: { language: profile.preferences.language ?? newest.mode } });
    }
    return true;
  });
}

export function saveBrain() {
  if (!enabled) return;
  const started = generation;
  enqueue(async () => {
    if (started !== generation) return true;
    const data = snapshot();
    try { await idb("put", data); backend = "IndexedDB"; return remove(KEY); }
    catch { backend = "localStorage"; return write(KEY, data); }
  });
}

export function saveLedger(data) {
  if (!enabled || SECRET.test(data?.ref.topic ?? "")) return;
  state.ledger = data;
  saveBrain();
}
export const loadLedger = () => state.ledger && Date.now() - state.ledger.at < 864e5 ? state.ledger : null;

export function saveTone(data) {
  if (!enabled) return;
  state.tone = data;
  saveBrain();
}
export const loadTone = () => state.tone;

export const recentTurns = (n) => state.turns.filter((t) => Date.now() - t.t < 864e5).slice(-n);

export function recordTurn(input, reply, topic, intent) {
  if (!enabled || SECRET.test(`${input} ${reply}`)) return;
  state.turns = [...state.turns, { u: input.slice(0, 120), b: reply.replace(/\s+/g, " ").slice(0, 120), i: intent, t: Date.now() }].slice(-MAX);
  state.topic = topic ?? state.topic;
  saveBrain();
}

export function forgetTurns(terms) {
  const needles = terms.map((t) => t.toLowerCase()).filter((t) => t.length >= 3);
  const hit = (text) => needles.some((n) => String(text ?? "").toLowerCase().includes(n));
  const before = state.turns.length;
  state.turns = state.turns.filter((t) => !hit(`${t.u} ${t.b}`));
  if (hit(state.topic)) state.topic = null;
  if (hit(state.ledger?.ref.topic)) state.ledger = null;
  saveBrain();
  return before - state.turns.length;
}

export const describeBrain = () => enabled
  ? `\n\n🧠 Otak: ${state.turns.length}/${MAX} giliran tersimpan, topik terakhir: ${state.topic ?? "-"}, mode: ${loadProfile().preferences.language ?? "-"}.` : "";

export const exportBrain = () => ({ app: "pandung-brain", ...snapshot() });

// Impor MENGGANTI isi otak. false kalau file bukan otak Pandung.
export function importBrain(data) {
  const clean = data?.app === "pandung-brain" ? normalize(data) : null;
  if (!clean || !saveProfile({ ...loadProfile(), facts: clean.facts, preferences: { language: clean.mode } })) return false;
  state = clean;
  saveBrain();
  return true;
}

export function wipeBrain() {
  generation += 1;
  state = blank();
  const ok = remove(KEY);
  if (enabled) enqueue(async () => {
    let clean = ok;
    if (globalThis.indexedDB) clean = await new Promise((res) => {
      const request = indexedDB.deleteDatabase(DB);
      request.onsuccess = () => res(ok);
      request.onerror = request.onblocked = () => res(false);
    });
    if (globalThis.caches) {
      const url = new URL("../knowledge/manifest.json", import.meta.url).href;
      for (const name of await caches.keys()) if (name.startsWith("pandung-")) await (await caches.open(name)).delete(url);
      await fetch(url).catch(() => {}); // online: simpan lagi salinan publik yang baru
    }
    return clean;
  });
  return ok;
}
