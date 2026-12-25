// Pocket OS: perintah yang benar-benar mengubah data lokal.
import { read, write, remove, isObj, isStr, list } from "../core/store.js";
import { SECRET } from "../core/profile-memory.js";

const KEY = "pandung.pocket.v1";
const empty = () => ({ notes: [], tasks: [], timer: null });
const repairTask = (t) => {
  const fixed = { ...t, done: t.done === true };
  if ("mission" in fixed && !Number.isFinite(fixed.mission)) delete fixed.mission;
  return fixed;
};
const repairTimer = (t) => {
  if (!isObj(t) || !Number.isFinite(t.end)) return null;
  const fixed = { ...t, label: isStr(t.label) ? t.label : "" };
  if ("notified" in fixed) fixed.notified = fixed.notified === true;
  return fixed;
};
const repair = (d) => isObj(d) ? { ...d, notes: list(d.notes).filter(isStr), tasks: list(d.tasks).filter((t) => isObj(t) && isStr(t.title)).map(repairTask),
  timer: repairTimer(d.timer) } : null;
export const loadPocket = () => read(KEY, repair) ?? empty();
export const savePocket = (data) => write(KEY, data);
export const resetPocket = () => remove(KEY);

// ring hanya true sekali per timer.
export function tickTimer(now = Date.now()) {
  const data = loadPocket();
  if (!data.timer) return null;
  const left = Math.max(0, Math.ceil((data.timer.end - now) / 1000));
  const ring = left === 0 && !data.timer.notified;
  if (ring) { data.timer.notified = true; savePocket(data); }
  return { left, ring, label: data.timer.label };
}

export function detectTool(input) {
  const text = input.trim().replace(/^((woi|bro|bre|lur|pandung|tolong)[,\s]+)+/i, "");
  let m;
  if (/^hapus semua data\b/i.test(text)) return { tool: "wipe" };
  if ((m = text.match(/\b(?:timer|fokus|ingatkan|ingetin|pomodoro)\b.*?\b(\d{1,3})\s*(menit|detik|jam)\b/i))) {
    const seconds = Number(m[1]) * { detik: 1, menit: 60, jam: 3600 }[m[2].toLowerCase()];
    return seconds > 0 && seconds <= 86400 ? { tool: "timer", seconds, label: `${m[1]} ${m[2]}` } : null;
  }
  if (/^(export|ekspor|unduh|download|simpan)\b.*\b(catatan|data|tugas)\b.*(file|txt|json)|^(export|ekspor) (catatan|data|tugas)/i.test(text)) return { tool: "export" };
  if ((m = text.match(/^(?:catat|simpan) (?:ide|catatan)(?: gue| saya| aku)?\s*[:,]?\s*(.*)/i))) return { tool: "note", value: m[1] };
  if ((m = text.match(/^(?:tambah(?:in)?|bikin(?:in)?|buat(?:in)?) (?:daftar |list )?(?:tugas|checklist|todo)\s*[:,]?\s*(.*)/i))) return { tool: "tasks", value: m[1] };
  if (/^(?:(?:pasang|set|setel|bikin(?:in)?|buat(?:in)?|mulai|nyalain)\s+)?(?:timer|pomodoro)(?:\s+(?:dong|deh|bre|ya))*[\s!.?]*$/i.test(text)) return { tool: "timer" };
  if ((m = text.match(/^(?:lihat|tampilkan) (?:daftar )?(catatan|tugas|checklist)\b/i))) return { tool: "list", kind: m[1].toLowerCase() === "catatan" ? "notes" : "tasks" };
  if (/^(lihat|buka|tampilkan) (catatan|tugas|checklist|pocket)\b/i.test(text)) return { tool: "open" };
  return null;
}

const NAMES = { tasks: "tugas", notes: "catatan" };
const newId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
// Identitas baris: ID untuk tugas; catatan (string) pakai urutan kemunculan teks yang sama.
function rowsOf(data, kind) {
  if (kind === "tasks") return data.tasks.map((t) => ({ title: t.title, key: (t.id ??= newId()) }));
  const seen = new Map();
  return data.notes.map((title) => { const key = seen.get(title) ?? 0; seen.set(title, key + 1); return { title, key }; });
}
const listOf = (kind, rows) => ({ kind, rows, titles: rows.map((r) => r.title) });
const numbered = (data, kind, rows) => rows.map((row, i) =>
  `${i + 1}. ${kind === "tasks" ? (data.tasks.find((t) => t.id === row.key)?.done ? "✅ " : "⬜ ") : ""}${row.title}`).join("\n");
const NOT_SAVED = "(Penyimpanan browser nggak aktif, data hilang kalau halaman ditutup.)";
// Kata pengisi seperti "dong" bukan isi catatan atau tugas.
const FILLER_ONLY = /^(?:(?:dong|deh|ya|bre|bro|lur|dulu|nih)[\s!.?]*)*$/i;

// `list` di hasil = daftar bernomor yang baru ditampilkan, untuk rujukan "nomor 2". `ask` = butuh jawaban lanjutan.
export function runTool(command) {
  const data = loadPocket();
  const open = { type: "pocket" };
  const raw = (command.value ?? "").trim().slice(0, 500);
  const value = FILLER_ONLY.test(raw) ? "" : raw;
  if (SECRET.test(value)) return { text: "Password atau nomor penting nggak gue simpan." };
  const done = (text, extra = { action: open }) => ({ text: savePocket(data) ? text : `${text}\n${NOT_SAVED}`, ...extra });

  switch (command.tool) {
    case "timer":
      if (!command.seconds) return { ask: "timer" };
      data.timer = { end: Date.now() + command.seconds * 1000, label: command.label };
      return done(`Timer ${command.label} jalan. Pas habis muncul tulisan (plus getar kalau HP mendukung), selama Pandung masih kebuka.`, {});
    case "note":
      if (!value) return { ask: "note" };
      data.notes.push(value);
      return done(`Dicatat: ${value}`, { action: open, list: listOf("notes", rowsOf(data, "notes").slice(-1)) });
    case "tasks": {
      const items = value.split(/[,;\n]/).map((t) => t.trim()).filter(Boolean);
      if (!items.length) return { ask: "tasks" };
      data.tasks.push(...items.map((title) => ({ title, done: false, id: newId() })));
      const rows = rowsOf(data, "tasks").slice(-items.length);
      return done(`${items.length} tugas masuk checklist.\n${numbered(data, "tasks", rows)}`, { action: open, list: listOf("tasks", rows) });
    }
    case "list": {
      const shown = rowsOf(data, command.kind);
      if (!shown.length) return { text: `Belum ada ${NAMES[command.kind]}.` };
      if (command.kind === "tasks") savePocket(data); // simpan ID data lama
      return { text: `Daftar ${NAMES[command.kind]}:\n${numbered(data, command.kind, shown)}`, list: listOf(command.kind, shown) };
    }
    case "export": return { text: "Gue siapin file JSON catatan dan tugas.", action: { type: "export" } };
    default: return { text: "Nih Pocket OS lu.", action: open };
  }
}

// Centang atau hapus satu butir. `shown` adalah daftar yang terakhir dilihat pengguna.
export function runItem({ op, kind, position }, shown) {
  const data = loadPocket();
  const current = rowsOf(data, kind);
  const list = shown?.kind === kind ? [...shown.rows] : [...current];
  const index = position === -1 ? list.length - 1 : position - 1;
  const row = list[index];
  if (!row) return { text: list.length ? `Nomor itu nggak ada. Daftar ${NAMES[kind]} cuma sampai ${list.length}.` : `Belum ada ${NAMES[kind]}.` };
  if (op === "check" && kind === "notes") return { text: "Catatan nggak bisa dicentang, cuma bisa dihapus." };
  const at = current.findIndex((r) => r.title === row.title && r.key === row.key);
  if (at < 0) return { text: `“${row.title}” udah nggak ada di ${NAMES[kind]}.` };
  if (op === "check" && data.tasks[at].done) return { text: `“${row.title}” emang udah dicentang.` };
  if (op === "check") data.tasks[at].done = true;
  else {
    data[kind].splice(at, 1);
    list.splice(index, 1);
    // Catatan kembar di belakangnya bergeser satu urutan.
    if (kind === "notes") list.forEach((r, i) => { if (r.title === row.title && r.key > row.key) list[i] = { ...r, key: r.key - 1 }; });
  }
  const rest = list.length ? `\n${numbered(data, kind, list)}` : "";
  const text = `${op === "check" ? "Dicentang" : "Dihapus"}: ${row.title}${rest}`;
  return { text: savePocket(data) ? text : `${text}\n${NOT_SAVED}`, list: listOf(kind, list) };
}
