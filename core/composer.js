import { SLOTS } from "../data/chaos-bank.js";
const recent = [];
const any = (list) => list[Math.floor(Math.random() * list.length)];
// Ingat 8 kombinasi terakhir supaya pola tidak balik persis.
export function compose(mode, quiet, core) {
  const slot = SLOTS[mode === "sopan" || mode === "jawa" ? mode : "santai"];
  let parts, key;
  do {
    parts = [any(slot.open), core, !quiet && Math.random() < 0.25 ? any(slot.absurd) : "", any(slot.ask)];
    key = [parts[0], parts[2], parts[3]].join();
  } while (recent.includes(key));
  recent.push(key);
  if (recent.length > 8) recent.shift();
  if (core.includes("?")) parts.pop();
  return parts.filter(Boolean).join(" ");
}
export { any };
