// Satu pintu localStorage: validasi bentuk data, cadangkan yang rusak, ingat yang gagal disimpan.
const unsaved = new Map();
const listeners = new Set();
let recovered = false;
const notify = (status) => listeners.forEach((fn) => fn(status));
export function onStorage(fn) { listeners.add(fn); if (recovered) fn("recovered"); }
export const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
export const isStr = (v) => typeof v === "string";
export const list = (v) => (Array.isArray(v) ? v : []);
export const num = (v) => (Number.isFinite(v) ? v : 0);

export function write(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    unsaved.delete(key);
    notify(unsaved.size ? "failed" : "saved");
    return true;
  } catch {
    unsaved.set(key, structuredClone(data));
    notify("failed");
    return false;
  }
}

// repair mengembalikan data yang sudah rapi, atau null kalau tidak bisa diselamatkan.
export function read(key, repair) {
  if (unsaved.has(key)) return structuredClone(unsaved.get(key));
  let raw = null;
  try { raw = localStorage.getItem(key); } catch { return null; }
  if (raw === null) return null;
  let data, fixed = null;
  try { data = JSON.parse(raw); fixed = repair(data); } catch { /* rusak */ }
  if (fixed !== null && JSON.stringify(fixed) === JSON.stringify(data)) return fixed;
  recovered = true;
  try {
    localStorage.setItem(`${key}.rusak`, raw);
    if (fixed === null) localStorage.removeItem(key); else write(key, fixed);
  } catch { /* data asli dibiarkan */ }
  notify("recovered");
  return fixed;
}

// true hanya kalau data DAN cadangannya terbukti sudah tidak ada. Tiap kunci dicoba sendiri-sendiri.
export function remove(key) {
  unsaved.delete(key);
  let ok = true;
  for (const target of [key, `${key}.rusak`]) {
    try {
      localStorage.removeItem(target);
      if (localStorage.getItem(target) !== null) ok = false;
    } catch { ok = false; }
  }
  return ok;
}

export const reportRemoval = (ok) => notify(ok ? "removed" : "wipeFailed");
