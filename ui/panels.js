// Dashboard bertab: tiap skill punya wadah sendiri, jadi tidak saling menimpa.
import { onStorage } from "../core/store.js";
import { buildDoc, buildStaticDoc, buildWorkerDoc, EXAMPLES, loadDraft, saveDraft, isBuiltIn, RISKY_LOOP, LOG_LIMIT, TEXT_LIMIT } from "../workshop/sandbox.js";
import { SUBJECTS, nextQuestion, getQuestion, submit, report, randomMath, checkMath, LEVELS } from "../academy/academy.js";
import { loadPocket, savePocket, tickTimer } from "../tools/pocket.js";
import { loadMissions, decideMission, checklistProgress, missionStatus, exportMissions } from "../core/mission.js";

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const button = (text, onclick) => el("button", { type: "button", className: "copy-button", textContent: text, onclick });
const bar = (...children) => el("div", { className: "lab-bar" }, ...children);

const views = new Map();
const tabs = el("div", { className: "lab-bar" });
const body = el("div", { className: "panel-body" });
const dialog = el("dialog", { className: "panel" }, el("div", { className: "panel-head" }, tabs, button("Tutup", () => dialog.close())), body);
const timerBar = el("div", { className: "timer-bar", hidden: true });
const saveNote = el("p", { className: "panel-note", role: "status" });
const pageNote = el("p", { className: "panel-note", role: "alert", hidden: true });
const STATUS = { removed: "✓ Data sudah dihapus dari perangkat", wipeFailed: "⚠️ Penghapusan gagal. Sebagian data mungkin masih tersimpan.", saved: "✓ Tersimpan di perangkat", failed: "⚠️ Gagal menyimpan. Perubahan cuma ada selama sesi ini.", recovered: "⚠️ Ada data tersimpan yang rusak, sudah dirapikan. Sebagian mungkin hilang dari tampilan." };
let logTarget = null;
let frame = null;
let onLog = null;
// Kode yang sudah diizinkan jalan tanpa batas waktu selama sesi ini.
const approved = new Set();

addEventListener("message", (event) => {
  if (!frame || event.source !== frame.contentWindow || !event.data?.pandung) return;
  const text = String(event.data.text).slice(0, TEXT_LIMIT);
  // Dua baris cadangan untuk peringatan batas dan info "Worker dihentikan".
  if (logTarget.childElementCount < LOG_LIMIT + 2) logTarget.append(el("div", { textContent: `${event.data.pandung}: ${text}` }));
  onLog?.(event.data.pandung, text);
});
function clearViews() {
  views.clear(); tabs.replaceChildren(); body.replaceChildren(); frame = null; onLog = null;
}
dialog.addEventListener("close", clearViews);

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  el("a", { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function workshop(root, example) {
  if (EXAMPLES[example]) saveDraft(EXAMPLES[example]);
  const draft = loadDraft();
  const inputs = ["html", "css", "js"].map((key) => {
    const area = el("textarea", { value: draft[key], rows: 5, maxLength: 20000, spellcheck: false, className: "code-input", oninput: () => { draft[key] = area.value; saveDraft(draft); } });
    return el("label", {}, key.toUpperCase(), area);
  });
  const host = el("div");
  const notice = el("p", { className: "panel-note" });
  logTarget = el("div", { className: "trace-box" });
  const gate = el("div", { className: "run-gate", hidden: true });
  const reset = () => { host.replaceChildren(); frame = null; onLog = null; logTarget.replaceChildren(); notice.textContent = ""; gate.hidden = true; gate.replaceChildren(); };

  // Default: HTML/CSS tanpa skrip, JS di Worker yang dimatikan paksa.
  const runSafe = () => {
    reset();
    const nodes = [];
    if (draft.html.trim()) {
      const preview = el("iframe", { className: "prank-frame", title: "Pratinjau tanpa skrip" });
      preview.setAttribute("sandbox", "");
      preview.referrerPolicy = "no-referrer";
      preview.srcdoc = buildStaticDoc(draft);
      nodes.push(preview);
    }
    notice.textContent = "Mode aman: skrip di halaman dimatikan, JS jalan terpisah maksimal 3 detik.";
    if (draft.js.trim()) {
      frame = el("iframe", { title: "Worker JS", hidden: true });
      frame.setAttribute("sandbox", "allow-scripts");
      frame.srcdoc = buildWorkerDoc(draft.js);
      nodes.push(frame);
      onLog = (kind, text) => {
        if (kind === "error" && /\b(document|window|alert|prompt|confirm|localStorage) is not defined/.test(text)) {
          notice.textContent = "JS ini butuh halaman (DOM), jadi nggak bisa jalan di mode aman. Kalau lu percaya kodenya, pakai “Run interaktif”.";
        }
      };
    }
    host.replaceChildren(...nodes);
  };

  const execute = () => {
    reset();
    frame = el("iframe", { className: "prank-frame", title: "Hasil kode" });
    frame.setAttribute("sandbox", "allow-scripts");
    frame.referrerPolicy = "no-referrer";
    frame.srcdoc = buildDoc(draft);
    host.replaceChildren(frame);
  };
  // Tanpa batas waktu: minta izin lewat tombol terpisah, jadi klik dobel di tombol Run tidak meloloskan apa pun.
  const runFull = () => {
    reset();
    const code = JSON.stringify([draft.html, draft.css, draft.js]);
    const risky = RISKY_LOOP.test(draft.js + draft.html);
    if (!risky && (isBuiltIn(draft) || approved.has(code))) return execute();
    const agree = el("input", { type: "checkbox" });
    const yes = button("Ya, jalankan tanpa batas waktu", () => {
      if (JSON.stringify([draft.html, draft.css, draft.js]) !== code) return runFull();
      approved.add(code);
      execute();
    });
    if (risky) {
      yes.disabled = true;
      agree.onchange = () => { yes.disabled = !agree.checked; };
    }
    gate.replaceChildren(
      el("p", { textContent: risky
        ? "🛑 BAHAYA: kode ini kelihatan punya loop tanpa henti. Tab bisa beku total, Stop nggak akan bisa menolong, dan lu mungkin harus nutup tab."
        : "⚠️ Mode ini nggak punya batas waktu. Kalau kodenya macet, tab ikut beku. Jalankan hanya kode yang lu paham." }),
      ...(risky ? [el("label", {}, agree, " Gue paham tab bisa macet")] : []),
      bar(yes, button("Batal", reset)));
    gate.hidden = false;
  };

  const primary = button("▶ Run aman (stop 3 dtk)", runSafe);
  primary.classList.add("primary");
  root.replaceChildren(...inputs, bar(
    primary, button("⚡ Run interaktif", runFull), button("■ Stop", reset),
    button("Salin", () => navigator.clipboard?.writeText(buildDoc(draft, false))),
    button("Download HTML", () => download("pandung-workshop.html", buildDoc(draft, false), "text/html")),
    ...Object.keys(EXAMPLES).map((key) => button(`Contoh ${key}`, () => workshop(root, key)))
  ), gate, notice, host,
  el("p", { className: "panel-note", textContent: "Jangan jalankan kode asing. “Run interaktif” tidak punya batas waktu, dan boros memori tetap berisiko di mode mana pun. File hasil Salin/Download tidak membawa batasan jaringan seperti di preview." }),
  logTarget);
}

// Soal aktif disimpan di luar DOM supaya bertahan saat pindah tab atau dialog ditutup.
let quiz = null;
function academy(root, subject = quiz?.subject, previous) {
  const menu = bar(...Object.entries(SUBJECTS).map(([key, name]) => button(name, () => academy(root, key))));
  const stats = el("pre", { className: "trace-box", textContent: report() });
  if (!Object.hasOwn(SUBJECTS, subject ?? "")) { root.replaceChildren(menu, stats); return; }
  if (quiz?.subject !== subject || previous !== undefined) quiz = { subject, id: nextQuestion(subject, previous).id, result: null };
  const current = quiz;
  const q = getQuestion(current.id);
  const feedback = el("p");
  const choices = q.options.map((option, i) => button(option, () => { current.result = submit(q.id, i); academy(root); }));
  if (current.result) {
    choices.forEach((c) => { c.disabled = true; });
    feedback.append(current.result.ok ? "Benar! 🎉" : `Belum tepat. Jawabannya: ${current.result.correctAnswer}`, " ",
      button("Soal berikutnya", () => academy(root, subject, q.id)));
  }
  root.replaceChildren(menu, el("p", { textContent: `📘 ${q.lesson}` }), el("p", { textContent: `Tingkat ${q.difficulty}: ${q.question}` }), bar(...choices), feedback, ...(subject === "matematika" ? drillView(root) : []), stats);
}

let drill = null;
function drillView(root) {
  const levels = bar(...LEVELS.map((level) => button(level, () => { drill = { ...randomMath(level), verdict: "" }; academy(root); })));
  const head = [el("h3", { textContent: "Soal acak" }), levels];
  if (!drill) return head;
  const input = el("input", { className: "code-input", placeholder: "Jawabanmu", inputMode: "decimal" });
  const check = button("Cek", () => {
    drill.verdict = `${checkMath(drill, input.value) ? "Benar! 🎉" : `Belum tepat. Jawabannya: ${drill.answer}`}\n${drill.solution}`;
    academy(root);
  });
  return [...head, el("p", { textContent: `${drill.level}: ${drill.question}` }), ...(drill.verdict ? [el("pre", { className: "trace-box", textContent: drill.verdict })] : [input, check])];
}

function pocket(root) {
  const data = loadPocket();
  const update = () => { savePocket(data); pocket(root); };
  const input = el("input", { className: "code-input", placeholder: "Tulis tugas atau catatan", maxLength: 500 });
  const add = (kind) => {
    const value = input.value.trim();
    if (!value) return;
    if (kind === "tasks") data.tasks.push({ title: value, done: false }); else data.notes.push(value);
    update();
  };
  const tasks = data.tasks.map((task, i) => el("div", { className: "row" },
    el("label", {}, el("input", { type: "checkbox", checked: task.done, onchange: () => { task.done = !task.done; update(); } }), ` ${task.title}`),
    button("Hapus", () => { data.tasks.splice(i, 1); update(); })));
  const notes = data.notes.map((note, i) => el("div", { className: "row" }, el("span", { textContent: note }), button("Hapus", () => { data.notes.splice(i, 1); update(); })));
  root.replaceChildren(input, bar(button("+ Tugas", () => add("tasks")), button("+ Catatan", () => add("notes")),
    button("Timer 25 menit", () => { data.timer = { end: Date.now() + 1500000, label: "25 menit" }; update(); }), button("Export JSON", exportData)),
    el("h3", { textContent: "Tugas" }), ...tasks, el("h3", { textContent: "Catatan" }), ...notes);
}

function mission(root) {
  const list = loadMissions().reverse();
  const cards = list.map((m, index) => {
    const card = el("section", { className: "mission-card" }, el("h3", { textContent: `🐼 ${m.name}` }),
      el("p", { className: "panel-note", textContent: { waiting: "Menunggu konfirmasi", prepared: "Disiapkan, belum dikerjakan", in_progress: "Sedang dikerjakan", completed: "Selesai: semua tugas tersisa dicentang", cleared: "Checklist dihapus", cancelled: "Dibatalkan" }[missionStatus(m)] + (["waiting", "cancelled"].includes(m.status) ? "" : ` · checklist ${checklistProgress(m.id)}`) }),
      ...m.steps.map((s) => el("p", { textContent: `${s.status === "completed" ? "✅" : s.status === "session" ? "⚠️" : "⬜"} ${s.label}${s.result ? ` — ${s.result}` : ""}` })));
    if (m.status === "waiting") card.append(bar(
      button("Jalankan", () => { decideMission(true); refresh(); }),
      button("Batal", () => { decideMission(false); refresh(); })));
    if (!["waiting", "cancelled"].includes(m.status) && index === 0) card.append(bar(
      button("Buka Workshop", () => open("workshop")),
      button("Buka Academy", () => open("academy", m.steps.find((s) => s.subject)?.subject)),
      button("Buka Checklist", () => open("pocket"))));
    return card;
  });
  const empty = el("p", { textContent: "Belum ada misi. Coba tulis: bantu gue bikin website portofolio." });
  root.replaceChildren(...(cards.length ? [...cards, button("Export riwayat", () => download("pandung-misi.json", JSON.stringify(exportMissions(list), null, 2), "application/json"))] : [empty]));
}

// Workshop yang sedang terbuka harus dimuat ulang setelah misi mengganti kodenya.
function refresh() {
  for (const [type, view] of views) if (type !== "academy") PANELS[type][1](view);
}

function exportData() {
  const { notes, tasks } = loadPocket();
  download("pandung-data.json", JSON.stringify({ notes, tasks }, null, 2), "application/json");
}

const PANELS = { mission: ["🎯 Misi", mission], workshop: ["🛠️ Workshop", workshop], pocket: ["🎒 Pocket OS", pocket], academy: ["🎓 Academy", academy] };

function show(type) {
  for (const [key, view] of views) view.hidden = key !== type;
  for (const tab of tabs.children) tab.setAttribute("aria-pressed", String(tab.dataset.type === type));
}

function open(type, arg) {
  let view = views.get(type);
  if (!view) {
    view = el("div");
    views.set(type, view);
    body.append(view);
    const tab = button(PANELS[type][0], () => { if (type !== "workshop") PANELS[type][1](view); show(type); });
    tab.dataset.type = type;
    tabs.append(tab);
    PANELS[type][1](view, arg);
  } else if (arg || type !== "workshop") {
    PANELS[type][1](view, arg);
  }
  show(type);
  if (!dialog.open) dialog.showModal();
}

export function runActions(actions) {
  const panels = [];
  for (const action of actions) {
    if (action.type === "wipe") { quiz = null; clearViews(); if (dialog.open) dialog.close(); panels.length = 0; }
    else if (action.type === "export") exportData();
    else panels.push(action);
  }
  panels.forEach((action) => open(action.type, action.example ?? action.subject));
  if (panels.length) show(panels[0].type);
}

export function initPanels(anchor) {
  anchor.before(el("nav", { className: "tool-nav" }, ...Object.entries(PANELS).map(([type, [name]]) => button(name, () => open(type)))), timerBar);
  anchor.before(pageNote);
  body.before(saveNote);
  document.body.append(dialog);
  onStorage((status) => {
    saveNote.textContent = STATUS[status];
    pageNote.textContent = STATUS[status];
    pageNote.hidden = status === "saved";
  });
  setInterval(() => {
    const tick = tickTimer();
    timerBar.hidden = !tick;
    if (!tick) return;
    if (tick.ring) navigator.vibrate?.([200, 100, 200]);
    const label = tick.left > 0 ? `⏱️ ${Math.floor(tick.left / 60)}:${String(tick.left % 60).padStart(2, "0")}` : `⏰ Waktu ${tick.label} habis!`;
    timerBar.replaceChildren(label, button(tick.left > 0 ? "Batal" : "Oke", () => { savePocket({ ...loadPocket(), timer: null }); timerBar.hidden = true; }));
  }, 1000);
}
