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
