// Mission Control: rencana dibuat dulu, dijalankan setelah disetujui.
import { read, write, remove, isObj, isStr } from "./store.js";
import { loadPocket, savePocket } from "../tools/pocket.js";
import { saveDraft, TEMPLATES } from "../workshop/sandbox.js";
import { SUBJECTS } from "../academy/academy.js";

const KEY = "pandung.missions.v1";
export const MISSIONS = {
  portfolio: { name: "Website Portofolio", trigger: /\b(portofolio|portfolio)\b/i, subject: "web",
    tasks: ["Isi profil dan karya", "Tambahkan kontak", "Tes tampilan HP", "Deploy ke GitHub Pages"] },
  landing: { name: "Landing Page", trigger: /\blanding ?page\b/i, subject: "web",
    tasks: ["Tulis judul dan penawaran", "Cek tombol ajakan", "Tes tampilan HP", "Deploy"] },
  game: { name: "Game Tebak Angka", trigger: /\b(game )?tebak angka\b/i, subject: "javascript",
    tasks: ["Coba mainkan", "Ubah rentang angka", "Tambah hitungan percobaan", "Tes input kosong"] }
};

export function findMission(text) {
  if (!/\b(bikin|buat|bantu|misi)\w*\b/i.test(text) || /\bprank\b/i.test(text)) return null;
  return Object.keys(MISSIONS).find((key) => MISSIONS[key].trigger.test(text)) ?? null;
}

// "done" dan kawan-kawan ikut diterima supaya riwayat versi lama tidak dianggap rusak.
// Permintaan bikin website tanpa jenis: sengaja ketat (harus seluruh kalimat) supaya tidak menyambar obrolan biasa.
const VAGUE = /^(?:(?:bro|bre|woi|pandung|tolong)[,\s]+)*(?:(?:gue|gua|aku|saya)\s+)?(?:(?:mau|pengen|ingin)\s+)?(?:bantu(?:in)?\s+(?:(?:gue|gua|aku|saya)\s+)?)?(?:bikin(?:in)?|buat(?:in)?)\s+(?:(?:sebuah|satu)\s+)?(?:website|web|situs|project|proyek)(?:\s+(?:dong|deh|bre|ya|gue|gua|baru))*[\s!.?]*$/i;
export const isVagueMission = (text) => VAGUE.test(text.trim());

const STATUSES = new Set(["waiting", "prepared", "cancelled", "done", "in_progress", "completed", "cleared"]);
const STEPS = new Set(["workshop", "academy", "pocket"]);
const repairStep = ({ subject, ...s }) => ({ ...s, label: isStr(s.label) ? s.label : "", status: isStr(s.status) ? s.status : "pending",
  result: isStr(s.result) ? s.result : "", ...(Object.hasOwn(SUBJECTS, subject ?? "") ? { subject } : {}) });
const sameOrder = (step, fixed) => (JSON.stringify(Object.entries(step).sort()) === JSON.stringify(Object.entries(fixed).sort()) ? step : fixed);
const repair = (data) => Array.isArray(data)
  ? data.filter((m) => isObj(m) && Number.isFinite(m.id) && Object.hasOwn(MISSIONS, m.key) && STATUSES.has(m.status) && Array.isArray(m.steps))
    .map((m) => ({ ...m, name: isStr(m.name) ? m.name : MISSIONS[m.key].name,
      steps: m.steps.filter((s) => isObj(s) && STEPS.has(s.type)).map((s) => sameOrder(s, repairStep(s))) }))
  : null;
export const loadMissions = () => read(KEY, repair) ?? [];
const save = (all) => write(KEY, all.slice(-10));
export const resetMissions = () => remove(KEY);
export const pendingMission = () => loadMissions().findLast((m) => m.status === "waiting") ?? null;

export function createMission(key) {
  const { name, subject } = MISSIONS[key];
  const list = loadMissions().map((m) => (m.status === "waiting" ? { ...m, status: "cancelled" } : m));
  const step = (type, label) => ({ type, label, status: "pending", result: "" });
  const mission = { id: Date.now(), key, name, status: "waiting", steps: [
    step("workshop", "Muat kerangka ke Workshop (mengganti kode yang ada sekarang)"),
    step("academy", `Siapkan materi ${SUBJECTS[subject]} di Academy`),
    step("pocket", "Buat checklist di Pocket OS")
  ] };
  const saved = save([...list, mission]);
  return { ...mission, saved };
}

export function decideMission(approve) {
  const list = loadMissions();
  const mission = list.findLast((m) => m.status === "waiting");
  if (!mission) return null;
  if (!approve) {
    mission.status = "cancelled";
  } else {
    const { subject, tasks } = MISSIONS[mission.key];
    // Langkah yang sudah tersimpan tidak diulang, jadi "Jalankan" aman dicoba lagi.
    for (const step of mission.steps.filter((s) => s.status !== "completed")) {
      let saved = true, result;
      if (step.type === "workshop") {
        saved = saveDraft(TEMPLATES[mission.key]);
        result = "Kerangka dimuat. Buka tab Workshop, pencet Run interaktif.";
      } else if (step.type === "academy") {
        step.subject = subject;
        result = "Materi siap. Belajarnya tetap lu yang jalanin.";
      } else {
        const data = loadPocket();
        if (!data.tasks.some((t) => t.mission === mission.id)) data.tasks.push(...tasks.map((title) => ({ title, done: false, mission: mission.id })));
        saved = savePocket(data);
        result = `${tasks.length} tugas masuk checklist.`;
      }
      step.status = saved ? "completed" : "session";
      step.result = saved ? result : "Belum tersimpan permanen, hanya ada selama halaman terbuka.";
    }
    // Tetap "waiting" selama ada yang gagal disimpan, supaya bisa dicoba lagi.
    mission.status = mission.steps.every((s) => s.status === "completed") ? "prepared" : "waiting";
  }
  const saved = save(list);
  return { ...mission, saved: saved && !mission.steps.some((s) => s.status === "session") };
}

// "Selesai" hanya kalau semua tugas checklist dicentang pengguna. Status lain (termasuk "done" lama) dihitung dari checklist.
// Tugas yang dihapus pengguna tidak ikut dihitung.
export function missionStatus(mission) {
  if (mission.status === "waiting" || mission.status === "cancelled") return mission.status;
  const tasks = loadPocket().tasks.filter((t) => t.mission === mission.id);
  if (!tasks.length) return "cleared";
  const done = tasks.filter((t) => t.done).length;
  if (done === tasks.length) return "completed";
  return done ? "in_progress" : "prepared";
}

export const exportMissions = (list) => list.map((m) => ({ ...m, status: missionStatus(m) }));

export function checklistProgress(id) {
  const tasks = loadPocket().tasks.filter((t) => t.mission === id);
  const key = loadMissions().find((m) => m.id === id)?.key;
  const removed = (MISSIONS[key]?.tasks.length ?? 0) - tasks.length;
  return `${tasks.filter((t) => t.done).length}/${tasks.length}${removed > 0 ? ` (${removed} dihapus)` : ""}`;
}
