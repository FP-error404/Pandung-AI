// Entity Tracking: hal konkret yang baru disebut, hanya disimpan di memori halaman.
const MAX_AGE = 6;
let turn = 0;
const found = new Map();

export const nextTurn = () => { turn += 1; };
export function track(type, value) {
  if (value !== null && value !== undefined && value !== "") found.set(type, { value, turn });
}
export function recall(type, maxAge = MAX_AGE) {
  const entry = found.get(type);
  return entry && turn - entry.turn <= maxAge ? entry.value : null;
}
export function trackText(text) {
  track("file", text.match(/\b[\w-]+(?:\.[\w-]+)*\.(?:js|html|css|py|kt)\b/i)?.[0]);
  track("fungsi", text.match(/\b[A-Za-z_$][\w$]*\(\)/)?.[0]);
}
export function resetEntities() {
  turn = 0;
  found.clear();
}

// "daftar" tidak ikut: isinya data Pocket OS yang sudah punya penyimpanan sendiri.
export const snapshotEntities = () => [...found].filter(([type]) => type !== "daftar").map(([type, e]) => [type, e.value, turn - e.turn]);
export function restoreEntities(items) {
  for (const [type, value, age] of items) found.set(type, { value, turn: turn - age });
}
export function forgetEntities(hit) {
  for (const [type, e] of found) if (hit(String(e.value))) found.delete(type);
}
