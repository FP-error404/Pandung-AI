import { pick } from "../core/personality.js";
import { calculateMath, isMathRequest } from "../skills/math.js";
import { detectChatty } from "../skills/chatty.js";
import { randomMath, checkMath, LEVELS } from "../academy/academy.js";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { loadPocket, savePocket, tickTimer } from "../tools/pocket.js";
import { wipeAll, getSavedMode } from "../core/engine.js";
import { memory } from "../core/memory.js";
import { pendingMission, loadMissions, missionStatus, exportMissions, checklistProgress } from "../core/mission.js";
import { loadDraft, RISKY_LOOP, TEMPLATES, buildWorkerDoc } from "../workshop/sandbox.js";
import { nextQuestion, submit, report, loadLearner } from "../academy/academy.js";
import { getLangPack, proses, resetConversationState } from "../core/engine.js";

const cases = [
  ["Bambu buat rakit kandang itu kuat nggak?", "fallback"],
  ["Kalau mata kuliah coding, mulai dari mana?", "fallback"],
  ["Prank fake error JavaScript dong", "prank"],
  ["Prank JavaScript buat teman dong", "prank"],
  ["Gue lagi cari cara atasi error di laptop", "problem"],
  ["Cek kode ini: consoel.log('halo')", "coding"],
  ["Berapa hasil 12 / 3 + 4?", "math"],
  ["mata lu katarak", "banter"],
  ["roast aku dong", "roasting"],
  ["Halo Pandung!", "greeting"],
  ["makasih bre", "thanks"],
  ["Bambu buat rakit kandang itu kuat", "fallback"],
  ["Roast lu dong", "roasting"],
  ["roast lo dong", "roasting"],
  ["Bro, gue mau tanya soal coding dong", "codeask"],
  ["Wkwk lucu juga", "smalltalk"],
  ["Gue lagi ngopi aja", "smalltalk"],
  ["Woy, apa kabar?", "smalltalk"],
  ["Hari ini capek banget", "smalltalk"],
  ["Ada cerita lucu nggak?", "smalltalk"],
  ["gue capek hidup", "smalltalk"],
  ["Gue gabut nih", "smalltalk"],
  ["Prank JavaScript dong", "prank"]
];
const store = new Map();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
  getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k)
} });
let fail = 0;
const check = (ok, label) => { if (!ok) fail++; console.log(ok ? "OK  " : "GAGAL", label); };

for (const mode of ["badung", "sopan", "jawa", "gaul"]) {
  for (const [text, want] of cases) {
    resetConversationState();
    const got = proses(text, mode).intent;
    check(got === want, `${mode}: ${text} -> ${got}`);
  }
}
resetConversationState();
check(proses('const pesan = "consoel.log";').findings.length === 0, "typo dalam string diabaikan");
check(proses("Cek kode ini: consoel.log('halo')").findings.length === 1, "typo asli ketemu");
check(proses("terus cara benerinnya?").text.includes("console.log"), "follow-up nyambung");
check(proses("Woi, lu masih inget masalah yang tadi?").text.includes("consoel"), "ingat masalah");
resetConversationState();
proses("Kenapa fungsi analyzeCode() salah deteksi?");
check(proses("terus cara benerinnya?").text.includes("analyzeCode()"), "fokus fungsi diingat");
for (const between of ["Gue lagi ngopi aja, bro", "hmm ya gitu deh", "mata lu katarak"]) {
  resetConversationState();
  proses("Kenapa fungsi analyzeCode() salah deteksi?");
  proses(between);
  const next = proses("Terus cara benerinnya?");
  check(next.intent === "followup" && next.text.includes("analyzeCode()"), `fokus bertahan setelah: ${between}`);
}
const keys = (o) => JSON.stringify([Object.keys(o).sort(), Object.keys(o.followUps).sort(), Object.keys(o.roasts).sort()]);
check(keys(getLangPack("gaul")) === keys(getLangPack("badung")), "pack gaul lengkap");

const fresh = (text) => { resetConversationState(); return proses(text); };
for (const text of ["Gue pengen mati ketawa lihat bug ini.", "mati ngakak gue"]) check(fresh(text).trace[0].matchedRule !== "CRISIS", `kiasan: ${text}`);
for (const text of ["gue pengen mati", "mau mati aja, tadi sempat mati ketawa"]) check(fresh(text).trace[0].matchedRule === "CRISIS", `krisis: ${text}`);
for (const code of ["const re = /\\(/;", "def f():\n    # komentar dengan )\n    return 1", "print(a // 2)", "const a = 10 / 2; // )"]) {
  const found = fresh(code).findings;
  check(found?.length === 0, `kode valid: ${JSON.stringify(code)} ${JSON.stringify(found)}`);
}
check(fresh("const a = (1;").findings.length === 1, "kurung rusak tetap ketahuan");

fresh("Kenapa fungsi analyzeCode() salah deteksi?");
proses("Cek kode ini: const x = 1;");
check(!proses("Terus cara benerinnya?").text.includes("analyzeCode"), "entity lama tidak terbawa");
["ngopi dulu", "wkwk", "gabut", "halo", "makasih"].forEach((t) => proses(t));
check(proses("masih inget masalah yang tadi?").text.includes("const x"), "ingat setelah 5+ pesan");

const two = fresh("Bro, hitung 25 x 4, terus roast gue karena malas belajar.");
check(two.intent === "multi" && two.text.includes("= 100") && two.trace.length === 2, "dua skill");
const three = fresh("halo lalu hitung 2+2 lalu bikin prank dong");
check(three.trace.length === 3 && three.code?.preview, "tiga skill + preview");

fresh("Ingat ya, project gue namanya Chess Overlay.");
check(fresh("Woi, masih ingat project gue?").text.includes("Chess Overlay"), "vault bertahan setelah reset sesi");
check(fresh("apa yang lu ingat tentang gue?").text.includes("Chess Overlay"), "vault daftar");
fresh("lupakan project gue");
check(!fresh("masih ingat project gue?").text.includes("Chess"), "vault lupakan");
fresh("ingat password gue rahasia123");
check(![...store.values()].join().includes("rahasia123"), "rahasia tidak disimpan");
fresh("ingat nama gue Budi");
fresh("hapus semua ingatan");
check(store.size === 0, "vault hapus semua");
check(fresh("Bikinin prank fake error dong").code.label === "Fake Error Lucu", "prank sesuai permintaan");
check(fresh("Mau mati gaya kalau presentasi").intent === "fallback", "idiom mati gaya");
check(fresh("Apa itu JavaScript?").intent === "knowledge", "pengetahuan");
check(fresh("Gue mau belajar coding dari nol").actions[0].type === "academy", "belajar");
for (const [text, want] of [["Hitung 2+2 terus jelasin hasilnya", "math,explain"], ["Gue mau tanya coding sekalian roast gue", "codeask,roasting"], ["Cek kode ini: const x=1; terus roast gue", "coding,roasting"]]) {
  const got = fresh(text).trace.map((t) => t.intent).join();
  check(got === want, `${text} -> ${got}`);
}
check(fresh("Bro, bikinin contoh HTML tombol neon").actions[0].example === "neon", "workshop");
check(fresh("Bro, gue mau fokus belajar 25 menit").intent === "tool", "timer");
fresh("catat ide: game panda");
fresh("bikin daftar tugas: makan, ngoding");
const pocket = loadPocket();
check(pocket.notes[0] === "game panda" && pocket.tasks.length === 2 && pocket.timer, "pocket tersimpan");
const q = nextQuestion("javascript");
check(!submit(q.id, (q.answer + 1) % 3).ok && nextQuestion("javascript").id === q.id, "soal salah diulang");
check(submit(q.id, q.answer).ok && nextQuestion("javascript", q.id).difficulty === 2, "tingkat naik");
fresh("hapus semua data");
check(!loadPocket().notes.length && !report().includes("JavaScript"), "hapus semua data");
const sw = readFileSync(new URL("../service-worker.js", import.meta.url), "utf8");
check(JSON.parse(sw.match(/FILES = (\[.*\]);/)[1]).every((f) => existsSync(new URL(`../${f}`, import.meta.url))), "file cache ada");
check(sw.includes('const CACHE = "pandung-v6.7.8"'), "service worker cache v6.7.8");
const offline = JSON.parse(sw.match(/FILES = (\[.*\]);/)[1]);
const modules = ["core", "skills", "tools", "ui", "workshop", "academy", "langs"].flatMap((d) => readdirSync(new URL(`../${d}/`, import.meta.url)).map((f) => `${d}/${f}`));
check(modules.every((f) => offline.includes(f)), "semua modul masuk cache offline");
const intents = (text) => fresh(text).trace.map((t) => t.intent).join();
for (const [text, want] of [["Hitung 2+2 dan roast gue", "math,roasting"], ["mau belajar HTML dan CSS", "learn"], ["catat ide: roti dan kopi", "tool"],
  ["Jelasin apa itu JavaScript", "knowledge"], ["JavaScript itu apa?", "knowledge"], ["apa sih JavaScript?", "knowledge"]]) {
  check(intents(text) === want, `${text} -> ${intents(text)}`);
}
check(fresh("Buka workshop terus buka academy").actions.map((a) => a.type).join() === "workshop,academy", "dua action");

fresh("Kenapa fungsi analyzeCode() salah deteksi?");
proses("catat ide: rahasia kecil");
proses("Hapus semua data");
check(memory.focus.intent === null && !memory.problem && !memory.turns.length && store.size === 0, "hapus semua data bersih total");
check(proses("Terus cara benerinnya?").intent !== "followup", "tidak ada follow-up setelah dihapus");

fresh("timer 1 detik");
const later = Date.now() + 5000;
check(tickTimer(later).ring === true && tickTimer(later + 1000).ring === false, "getar sekali");

wipeAll();
const plan = fresh("Bro, bantu gue bikin website portofolio, ajarin HTML sambil jalan, terus bikinin checklist sampai siap deploy.");
check(plan.intent === "mission" && pendingMission() && !loadPocket().tasks.length, "misi menunggu konfirmasi");
proses("gas");
check(!pendingMission() && loadPocket().tasks.length === 4 && loadDraft().html.includes("Karya"), "misi dijalankan");
proses("gas misi");
check(loadPocket().tasks.length === 4, "misi tidak dobel");
fresh("buat landing page"); proses("batal misi");
check(loadMissions().at(-1).status === "cancelled" && loadPocket().tasks.length === 4, "misi batal");
check(RISKY_LOOP.test("while (true) {}") && !RISKY_LOOP.test("for (let i = 0; i < 3; i++) {}"), "deteksi loop");
// v6.1
for (const [text, want] of [["Cek kode dan roast gue", "codeask,roasting"], ["Gue mau tanya coding dan roast gue", "codeask,roasting"],
  ["gue mau tanya soal html dan css", "codeask"], ["cek error di kode html dan javascript gue", "codeask"]]) {
  check(intents(text) === want, `${text} -> ${intents(text)}`);
}
for (const code of ["while (1 === 1) {}", "while(!!1){}", "while (2 > 1) {}", "for(;true;){}"]) check(RISKY_LOOP.test(code), `loop ${code}`);
check(!RISKY_LOOP.test("while (i < 3) i++;"), "loop normal tidak diperingatkan");
wipeAll(); fresh("buat website portofolio"); proses("gas");
const status = () => missionStatus(loadMissions().at(-1));
check(status() === "prepared", "misi prepared");
const data = loadPocket(); data.tasks[0].done = true; savePocket(data);
check(status() === "in_progress", "misi in_progress");
data.tasks.forEach((t) => { t.done = true; }); savePocket(data);
check(status() === "completed", "misi completed");
// v6.1.1
for (const [text, want] of [["Gue lagi error di laptop dan roast gue", "problem,roasting"], ["gue ada error dan bug", "problem"],
  ['const status = "gue pengen mati";', "coding"], ['const x = 1; // gue pengen mati', "smalltalk"],
  ['gue pengen mati. cek kode ini: const s = "halo";', "smalltalk"], ["gue pengen mati", "smalltalk"]]) {
  check(intents(text) === want, `${text} -> ${intents(text)}`);
}
const play = (value) => {
  const nodes = { "#n": { value }, "#b": {}, "#o": {} };
  new Function("document", TEMPLATES.game.js)({ querySelector: (s) => nodes[s] });
  nodes["#b"].onclick();
  return nodes["#o"].textContent;
};
check(play("") === "Isi angka dulu" && play("99").includes("1-10") && play("2.5").includes("1-10") && /Benar|Ke/.test(play("5")), "validasi game");
wipeAll(); fresh("buat website portofolio"); proses("gas");
const d2 = loadPocket(); d2.tasks.pop(); d2.tasks.forEach((t) => { t.done = true; }); savePocket(d2);
const last = loadMissions().at(-1);
check(missionStatus(last) === "completed" && checklistProgress(last.id) === "3/3 (1 dihapus)", "tugas dihapus");
check(exportMissions([last])[0].status === "completed", "status ekspor");
check(missionStatus({ ...last, status: "done" }) === "completed", "data lama done");
savePocket({ ...d2, tasks: [] });
check(missionStatus(last) === "cleared", "checklist dihapus");
// v6.1.2
wipeAll();
for (const bad of ["{}", "[null]", "rusak{", '{"tasks":[null],"subjects":{"x":1}}']) {
  for (const key of ["missions", "pocket", "learner", "profile", "workshop"]) store.set(`pandung.${key}.v1`, bad);
  let ok = true;
  try { loadMissions(); loadPocket().notes.push("a"); report(); nextQuestion("web"); loadDraft().js.trim(); proses("catat ide: tes"); } catch { ok = false; }
  check(ok, `data rusak ${bad}`);
}
wipeAll();
check(![...store.keys()].some((k) => k.endsWith(".rusak")), "cadangan ikut terhapus");
savePocket({ notes: ["lama"], tasks: [], timer: null });
const realSet = localStorage.setItem;
localStorage.setItem = () => { throw new Error("penuh"); };
check(savePocket({ notes: ["baru"], tasks: [], timer: null }) === false && loadPocket().notes[0] === "baru", "gagal simpan tetap terbaca");
localStorage.setItem = realSet;
wipeAll();

// Jalankan skrip pengendali Worker dengan Worker tiruan.
const host = (ms = 3000) => {
  const said = [];
  const worker = { terminated: false, terminate() { this.terminated = true; } };
  const timers = [];
  const script = buildWorkerDoc("1", ms).match(/<script>([\s\S]*)<\/script>/)[1];
  new Function("parent", "Worker", "URL", "Blob", "setTimeout", "clearTimeout", script)(
    { postMessage: (m) => said.push(m) }, function () { return worker; }, { createObjectURL: () => "blob:x" }, class {},
    (fn, delay) => { timers.push({ fn, delay }); return 1; }, () => {});
  return { said, worker, timers };
};
let h = host();
h.timers[0].fn();
check(h.timers[0].delay === 3000 && h.worker.terminated && h.said.at(-1).text.includes("batas 3 detik"), "worker dimatikan setelah 3 detik");
h = host();
for (let i = 0; i < 5000; i++) h.worker.onmessage({ data: { pandung: "log", text: "x".repeat(10000) } });
check(h.worker.terminated && h.said.length === 102 && h.said.every((m) => m.text.length <= 500), "banjir postMessage dibatasi di penerima");
h = host();
h.worker.onmessage({ data: { pandung: "palsu", text: { a: 1 } } });
check(h.said[0].pandung === "log" && h.said[0].text === "[bukan teks]", "pesan worker dinormalkan");

// v6.1.3: penghapusan yang gagal tidak boleh dilaporkan berhasil
const realRemove = localStorage.removeItem;
const keys613 = { profile: "Memory Vault", pocket: "catatan", learner: "progres belajar", workshop: "kode Workshop", missions: "riwayat misi" };
for (const [mode, broken] of [["melempar error", () => { throw new Error("x"); }], ["diam-diam tidak menghapus", () => {}]]) {
  localStorage.removeItem = realRemove;
  wipeAll();
  fresh("ingat nama gue Budi");
  localStorage.removeItem = broken;
  const res = fresh("hapus semua data");
  check(res.text.includes("BELUM") && res.text.includes("Memory Vault") && !res.text.includes("sudah dihapus"), `removeItem ${mode}: jujur`);
  check(fresh("apa yang lu ingat tentang gue?").text.includes("Budi"), `removeItem ${mode}: data memang masih ada`);
  check(!fresh("hapus semua ingatan").text.includes("udah gue hapus"), `removeItem ${mode}: vault juga jujur`);
}
for (const [key, label] of Object.entries(keys613)) {
  localStorage.removeItem = realRemove;
  wipeAll();
  localStorage.removeItem = (k) => { if (k.startsWith(`pandung.${key}.`)) throw new Error("x"); realRemove(k); };
  for (const k of Object.keys(keys613)) store.set(`pandung.${k}.v1`, "{}");
  const out = wipeAll();
  check(!out.ok && out.failed.length === 1 && out.failed[0].includes(label) && [...store.keys()].join() === `pandung.${key}.v1`, `gagal sebagian: ${key}`);
}
localStorage.removeItem = realRemove;
check(wipeAll().ok && store.size === 0, "penghapusan normal berhasil");

// v6.1.3: validasi isi data
store.set("pandung.learner.v1", JSON.stringify({ xp: -5, correct: 1.5, subjects: { web: { done: ["length", 3, 3, 0, 999], missed: { 3: "abc", 4: -1, 5: 2, 0: 9, foo: 1 }, streak: -2 } }, achievements: [] }));
const learner = loadLearner();
check(learner.xp === 0 && learner.correct === 0 && learner.subjects.web.done.join() === "3" && JSON.stringify(learner.subjects.web.missed) === '{"5":2}' && learner.subjects.web.streak === 0, "isi Academy divalidasi");
check(nextQuestion("kimia") === null && nextQuestion("__proto__") === null, "mapel tak dikenal tidak crash");
store.set("pandung.missions.v1", JSON.stringify([{ id: "x", key: "game", status: "waiting", steps: [] }, { id: 1, key: "game", status: "ngawur", steps: [] },
  { id: 2, key: "game", status: "prepared", name: 5, steps: [{ type: "academy", label: null, subject: "kimia" }, { type: "hack" }] }]));
const repaired = loadMissions();
check(repaired.length === 1 && repaired[0].name === "Game Tebak Angka" && repaired[0].steps.length === 1 && !("subject" in repaired[0].steps[0]) && repaired[0].steps[0].label === "", "isi Mission divalidasi");
store.set("pandung.pocket.v1", JSON.stringify({ notes: [], tasks: [{ title: "a", done: "false", mission: "x" }], timer: { end: 1, label: {} } }));
check(loadPocket().tasks[0].done === false && !("mission" in loadPocket().tasks[0]) && loadPocket().timer.label === "", "isi Pocket divalidasi");
store.set("pandung.profile.v1", JSON.stringify({ version: 1, preferences: { language: "klingon" }, facts: [] }));
check(getSavedMode() === null, "mode bahasa ngawur diabaikan");

// Data asli buatan v6.1.2 harus terbaca utuh tanpa dianggap rusak.
wipeAll();
const fixture = JSON.parse(readFileSync(new URL("./data-v612.json", import.meta.url), "utf8"));
for (const [k, v] of Object.entries(fixture)) store.set(k, v);
loadPocket(); loadLearner(); loadMissions(); loadDraft(); getSavedMode();
check(Object.keys(fixture).length === 5 && ![...store.keys()].some((k) => k.endsWith(".rusak")) && Object.entries(fixture).every(([k, v]) => store.get(k) === v), "data v6.1.2 kompatibel");
wipeAll();
// v6.2 Cortex
const chat = (...texts) => texts.map((t) => proses(t)).at(-1);
const clean = () => { wipeAll(); };
const tasksNow = () => loadPocket().tasks;

// v6.3.2: Math wrapper + Chatty/Gibberish routing.
clean(); const mathReply = chat("3+3 berapa oy?");
check(mathReply.intent === "math" && mathReply.text.includes("= 6"), "wrapper math: 3+3 berapa oy? -> 6");
for (const [text, want] of [["oy", "callout"], ["woi", "callout"], ["woy", "callout"], ["p", "callout"], ["tok", "callout"], ["bre", "callout"], ["bang", "callout"], ["bos", "callout"],
  ["wkwk", "laugh"], ["wkwkwk", "laugh"], ["haha", "laugh"], ["hehe", "laugh"], ["hmm", "laugh"],
  ["tiktik", "gibberish"], ["asdf", "gibberish"], ["kjshdkj", "gibberish"]]) {
  check(detectChatty(text) === want, `chatty detect: ${text} -> ${want}`);
}
for (const mode of ["badung", "sopan", "jawa", "gaul"]) {
  for (const text of ["oy", "tiktik", "wkwk"]) {
    resetConversationState();
    const reply = proses(text, mode);
    check(reply.intent === "chatty" && !reply.text.includes("butuh petunjuk lagi"), `${mode}: ${text} -> chatty`);
  }
}
clean();
const firstCallout = chat("oy").text;
const secondCallout = chat("oy").text;
check(firstCallout !== secondCallout, "chatty anti-repeat");
for (const text of ["3+3", "berapa 2+2?", "apa itu tiktik?", "punya 3 buku", "mama", "instruksi"]) {
  check(detectChatty(text) === null, `chatty guard: ${text}`);
}
check(!isMathRequest("gue punya 3 buku") && !isMathRequest("nomor 5 aja"), "kalimat angka biasa bukan math");
check(calculateMath("tolong coba hitung 2x + 5 = 15 ya, bre").formattedResult === "5 (nilai x)", "wrapper math tetap menjaga aljabar");
check(calculateMath("3+3 berapa oy?").formattedResult === "6", "wrapper math ekspresi sederhana");


clean();
let r = chat("pasang timer");
check(r.text.includes("Timer berapa lama") && !loadPocket().timer, "timer: tanya durasi");
r = chat("25 menit");
check(loadPocket().timer?.label === "25 menit" && !r.actions.length, "timer: jawaban mengisi slot");
clean(); r = chat("pasang timer", "bentar aja ya");
check(r.text.includes("belum nangkep durasinya"), "timer: format salah ditanya ulang");
chat("10"); check(loadPocket().timer?.label === "10 menit", "timer: angka saja = menit");
clean(); chat("pasang timer", "bentar aja ya", "hmm gimana ya", "25 menit");
check(!loadPocket().timer, "timer: cuma diulang sekali, tidak nyangkut");

clean(); chat("catat ide", "game panda pakai bambu");
check(loadPocket().notes.join() === "game panda pakai bambu", "catatan: dua giliran");
for (const [label, reply] of [["krisis", "gue pengen mati"], ["perintah lain", "hitung 2+2"], ["batal", "nggak jadi deh"], ["rahasia", "password gue abc123"], ["pertanyaan", "lu bisa apa aja?"]]) {
  clean(); r = chat("catat ide", reply);
  check(!loadPocket().notes.length && ![...store.values()].join().includes("abc123"), `catatan tidak menyimpan: ${label}`);
}
clean(); r = chat("catat ide", "gue pengen mati");
check(r.trace[0].matchedRule === "CRISIS" && r.text.includes("119"), "krisis menang atas slot");
chat("beli kopi"); check(!loadPocket().notes.length, "slot hangus setelah krisis");

clean(); r = chat("bikin daftar tugas", "benerin bug login, latihan gitar, buat laporan");
check(tasksNow().length === 3 && r.text.includes("3. ⬜ buat laporan"), "tugas: teks bebas berisi kata kunci tetap masuk");
r = chat("centang yang pertama");
check(tasksNow()[0].done && r.text.includes("1. ✅ benerin bug login"), "centang yang pertama");
check(chat("centang nomor 1").text.includes("udah dicentang"), "centang dua kali");
check(chat("hapus yang terakhir").text.startsWith("Dihapus: buat laporan") && tasksNow().length === 2, "hapus yang terakhir");
check(chat("centang nomor 9").text.includes("cuma sampai 2"), "nomor di luar daftar");
clean(); chat("catat ide: satu", "catat ide: dua", "hapus yang terakhir");
check(loadPocket().notes.join() === "satu", "hapus catatan terakhir");
clean(); chat("bikin daftar tugas: a, b");
resetConversationState();
check(chat("hapus yang terakhir").intent === "fallback" && tasksNow().length === 2, "tanpa konteks, hapus tidak menebak");
chat("hapus tugas nomor 1"); check(tasksNow().map((t) => t.title).join() === "b", "hapus tugas eksplisit");
check(chat("lihat tugas").text.includes("1. ⬜ b"), "lihat tugas di chat");

clean(); r = chat("bantu gue bikin website");
check(r.text.includes("Game tebak angka") && !loadMissions().length, "misi: tanya jenis");
r = chat("1"); check(pendingMission()?.key === "portfolio", "misi: pilih nomor");
chat("ya"); check(!pendingMission() && tasksNow().length === 4, "misi: konfirmasi ya");
r = chat("lihat tugas", "centang yang pertama");
check(missionStatus(loadMissions().at(-1)) === "in_progress", "progres misi lewat chat");
clean(); chat("bantu gue bikin website", "yang landing page aja", "nggak jadi");
check(loadMissions().at(-1).status === "cancelled" && !tasksNow().length, "misi: batal di konfirmasi");
clean(); chat("buat landing page", "gue lagi ngopi", "ya");
check(pendingMission() && !tasksNow().length, "'ya' yang telat tidak menjalankan misi");
clean(); chat("buat landing page", "batal misi");
check(loadMissions().at(-1).status === "cancelled", "batal misi tetap jalan");

clean(); r = chat("gue ada error nih");
check(r.trace[0].state === "idle → menunggu:error", "state: menunggu error");
r = chat("TypeError: data.map is not a function");
check(r.intent === "problem" && r.text.includes("data.map") && r.trace[0].state === "menunggu:error → idle", "error dijelaskan");
check(chat("terus cara benerinnya?").text.includes("typeof data.map"), "lanjutan setelah error");
clean(); check(chat("ada error: userName is not defined").text.includes("userName"), "error langsung di kalimat pertama");
clean(); r = chat("Gue mau tanya coding", "x = = 1)");
check(r.intent === "coding", "kode yang diminta langsung dicek");

clean(); r = chat("hitung 25 x 4", "terus dibagi 5", "tambah 3");
check(r.text.includes("= 23") && r.trace[0].understood === "20 + 3", "hitungan bersambung");
check(chat("jelasin hasilnya").text.includes("23"), "jelasin hasil sambungan");
clean(); check(chat("2 - 10", "kali -2").text.includes("= 16"), "angka negatif");
clean(); r = chat("hitung 25 x 4 terus dibagi 5 lalu tambah 3");
check(r.trace.length === 3 && r.text.includes("= 23"), "rantai dalam satu pesan");
clean(); r = chat("2+2", "halo", "wkwk", "gabut", "dikali 3");
check(!r.trace[0].understood && !r.text.includes("= 12"), "angka basi tidak dipakai");
clean(); r = chat("2+2", "hapus semua data", "dikali 3");
check(!r.trace[0].understood && !r.text.includes("= 12"), "angka terhapus bersama data");

clean(); r = chat("apa itu html", "kalau css?");
check(r.intent === "knowledge" && r.text.startsWith("CSS"), "lanjutan topik");
clean(); r = chat("mau belajar python", "kalau logika?");
check(r.intent === "learn" && r.actions[0].subject === "logika", "lanjutan mapel");
clean(); r = chat("Kenapa fungsi analyzeCode() salah deteksi?", "cek error di fungsi tadi");
check(r.trace[0].understood === "cek error di analyzeCode()", "rujukan 'fungsi tadi'");
r = chat("kita lagi bahas apa?");
check(r.intent === "context" && r.text.includes("analyzeCode()"), "ringkasan konteks");
clean(); check(chat("lagi bahas apa").text.includes("Belum ada"), "konteks kosong");

for (const mode of ["badung", "sopan", "jawa", "gaul"]) {
  clean();
  const texts = ["pasang timer", "catat ide", "bikin daftar tugas", "bantu gue bikin website"].map((t) => { resetConversationState(); return proses(t, mode).text; });
  check(texts.every((t) => typeof t === "string" && t.length > 10), `pertanyaan tersedia: ${mode}`);
}
clean(); r = chat("halo lalu pasang timer");
check(r.trace.length === 2 && r.trace[1].state.endsWith("menunggu:timer"), "multi-tugas bisa bertanya");
for (const [ask, reply] of [["bikin daftar tugas", "oke"], ["bikin daftar tugas", "nggak"], ["catat ide", "wkwkwk"], ["catat ide", "hmm"]]) {
  clean(); chat(ask, reply);
  check(!tasksNow().length && !loadPocket().notes.length, `gumaman tidak disimpan: ${reply}`);
}
clean(); chat("catat ide", "hmm", "ide beneran");
check(loadPocket().notes.join() === "ide beneran", "setelah gumaman ditanya ulang");
clean(); r = chat("bantu gue bikin website", "bikinin prank game dong");
check(r.intent === "prank" && !loadMissions().length, "minta prank bukan memilih misi");
clean(); chat("bantu gue bikin website", "yang kedua aja");
check(pendingMission()?.key === "landing", "pilih misi pakai urutan");
clean(); r = chat("pasang timer terus catat ide");
check(r.text.includes("masih butuh jawaban") && !r.text.includes("Timer berapa lama"), "satu pertanyaan per pesan");
clean(); chat("cek app.js dong", "catat ide: rapihin file tadi");
check(loadPocket().notes.join() === "rapihin file tadi", "isi catatan tidak diubah resolver");
clean();
clean();
// v6.3 Math Engine
for (const [text, want] of [["2 + 3 * (4 - 1)", "11"], ["2^10", "1024"], ["akar 144", "12"], ["20% dari 150000", "30000"], ["5!", "120"], ["1.500 + 1", "1501"],
  ["5 km ke m", "5000 m"], ["2,5 kg ke gram", "2500 gram"], ["2 jam berapa menit", "120 menit"], ["1,5 liter ke ml", "1500 ml"],
  ["2x + 5 = 15", "5 (nilai x)"], ["3x + 5 = 20, x = ?", "5 (nilai x)"], ["2(x+1) = x + 7", "5 (nilai x)"], ["x + 5 = 2", "-3 (nilai x)"],
  ["kpk 12 dan 18", "36"], ["fpb 12 dan 18", "6"], ["faktorisasi prima 60", "2 × 2 × 3 × 5"],
  ["rata-rata 80, 90, 70", "80"], ["median 5 1 9 3", "4"], ["modus 2,3,3,4", "3"], ["min -4, 2, 8", "-4"], ["max 4, 2, 8", "8"],
  ["luas persegi 5", "25"], ["keliling persegi panjang 4 3", "14"], ["luas segitiga alas 10 tinggi 5", "25"], ["luas lingkaran jari-jari 7", "153.93804"],
  ["volume kubus 3", "27"], ["volume balok 2 3 4", "24"], ["volume tabung tinggi 10 jari-jari 7", "1539.3804"],
  ["2, 4, 6, 8, ...", "10"], ["deret 3, 9, 27", "81"],
  ["harga 150rb diskon 20%", "Rp120.000 (hemat Rp30.000)"], ["modal 50rb dijual 65rb", "Untung Rp15.000 (30%)"],
  ["kecepatan 60 km/jam selama 2 jam, jaraknya?", "120 km"], ["jarak 150 km kecepatan 50 km/jam, berapa lama?", "3 jam"],
  ["3 buku 15rb, 5 buku berapa", "Rp25.000"], ["100rb dibagi rata 4 orang", "25.000 per orang"]]) {
  clean(); r = chat(text);
  check(r.intent === "math" && calculateMath(text).formattedResult.startsWith(want), `math: ${text} -> ${calculateMath(text).formattedResult ?? calculateMath(text).error}`);
}
for (const [text, want] of [["10 / 0", "nol"], ["(2 + 3", "Kurung"], ["2 + 3)", "Kurung"], ["", "belum kebaca"], ["5 km ke kg", "nggak bisa"], ["harga bakso diskon 2", "lebih jelas"], ["2, 6, 12, 20, ...", "aritmetika"]]) {
  const got = calculateMath(text);
  check(!got.ok && got.error.includes(want), `error: "${text}" -> ${got.error}`);
}
for (const text of ["gue lagi ngopi 2 jam", "nomor 5 aja", "halo!"]) check(!isMathRequest(text), `bukan math: ${text}`);
clean(); check(chat("hitung 25 x 4", "terus dibagi 5").text.includes("= 20"), "lanjut: bagi");
check(chat("kalau 2x lipat").text.includes("= 40"), "lanjut: lipat");
clean(); check(chat("5 km ke m", "dalam cm?").text.includes("500000 cm"), "lanjut: satuan");
check(chat("cara ngerjainnya?").text.includes("Langkahnya"), "cara ngerjainnya");
clean(); check(chat("9 / 8", "kali 2").text.includes("= 2.25"), "desimal 1.125 tidak jadi ribuan");
for (const level of LEVELS) for (let k = 0; k < 40; k++) {
  const q = randomMath(level);
  if (!Number.isFinite(q.answer) || !q.solution || !checkMath(q, String(q.answer))) { check(false, `soal acak ${q.question}`); }
}
check(!checkMath(randomMath(), ""), "jawaban kosong salah");

// v6.3 temuan audit
clean(); chat("catat ide: sama", "catat ide: lain", "catat ide: sama", "lihat catatan", "hapus catatan pertama");
check(loadPocket().notes.join() === "lain,sama", "duplikat: catatan pertama yang terhapus");
clean(); r = chat("bikin daftar tugas: sama, lain, sama", "centang tugas ketiga");
check(tasksNow().map((t) => t.done).join() === "false,false,true", "duplikat: tugas ketiga yang dicentang");
clean();
const setAsli = localStorage.setItem;
localStorage.setItem = (k, v) => { if (k.startsWith("pandung.pocket")) throw new Error("penuh"); setAsli(k, v); };
r = chat("buat landing page", "ya");
check(r.text.includes("belum tersimpan") && loadMissions().at(-1).status === "waiting" && loadMissions().at(-1).steps.at(-1).status === "session", "misi: gagal simpan dilaporkan");
localStorage.setItem = setAsli;
r = chat("ya");
check(loadMissions().at(-1).status === "prepared" && tasksNow().length === 4 && JSON.parse(store.get("pandung.pocket.v1")).tasks.length === 4, "misi: coba lagi tanpa tugas dobel");
clean();

// v6.3.1 parser
for (const [text, want] of [["12 - 4 x 5 - 2 x 3 + 2 - 1 berapa", -13], ["12-4x5-2x3+2-1 = ?", -13], ["12 - 4 × 5 - 2 × 3 + 2 - 1", -13], ["2(3 + 4)", 14], ["(1+2)(3+4)", 21], ["4x5", 20], ["2 x (3 + 4)", 14], ["2x + 5 = 15", 5], ["2 x + 5 = 15", 5], ["(2+3)^2 - 4 * 5", 5]]) {
  check(calculateMath(text).result === want, `parser: ${text} -> ${calculateMath(text).result ?? calculateMath(text).error}`);
}
clean(); chat("2 + 2"); r = chat("cara ngerjain kpk 12 dan 18");
check(r.intent === "math" && r.text.includes("= 36") && r.text.includes("18 = 2 × 3 × 3"), "soal baru menang atas soal lama");
clean(); r = chat("fpb 12 dan 18 gimana caranya?");
check(r.text.includes("= 6") && r.text.includes("Langkahnya"), "cara di akhir kalimat");
clean(); r = chat("2 + 3", "cara ngerjainnya?");
check(r.intent === "explain" && r.text.includes("5"), "cara ngerjainnya -> soal lama");

// v6.3.1 personality
const bag = ["a", "b", "c", "d", "e", "f"];
clean(); const six = bag.map(() => pick(bag, "uji"));
check(new Set(six.slice(0, 5)).size === 5 && pick(bag, "uji") === six[0], "anti-ulang 5 terakhir");
for (const mode of ["badung", "sopan", "jawa", "gaul"]) {
  clean();
  const replies = Array.from({ length: 8 }, () => proses("127 * 3 + 4", mode).text);
  check(replies.every((t) => t.includes("127 * 3 + 4 = 385")), `${mode}: hasil tidak berubah oleh gaya`);
  check(replies.every((t, k) => !k || t !== replies[k - 1]), `${mode}: jawaban beruntun tidak kembar`);
}
clean(); r = chat("2 + 2", "2+2", "2 + 2");
check(r.text.includes("Tetap 4") || r.text.includes("tetap 4") || r.text.includes("juga tetap 4"), "sadar pertanyaan berulang");
for (const text of ["gue gabut nih", "asdf qwer", "apa itu html"]) {
  clean();
  const replies = Array.from({ length: 3 }, () => proses(text).text);
  check(new Set(replies).size === 3, `tidak kembar: ${text}`);
}
const acak = Math.random;
Math.random = () => 0;
const sassy = (t) => /segini doang|cuti|pemanasan|lengkap/.test(t);
clean(); check(sassy(proses("1+1", "badung").text), "auto-sass badung");
check(!sassy(proses("3+3", "badung").text), "auto-sass ada jeda");
clean(); check(!sassy(proses("1+1", "sopan").text), "sopan tanpa sass");
for (const text of ["cara 1+1", "ajarin 2+2", "belajar: 2+2", "kpk 2 dan 4"]) { clean(); check(!sassy(proses(text, "badung").text), `guard sass: ${text}`); }
clean(); chat("gue pengen mati"); r = chat("1+1", "1+1", "1+1");
check(!sassy(r.text) && !/ngetes|😂/i.test(r.text) && r.text.includes("= 2"), "tanpa candaan setelah krisis");
Math.random = acak;
clean();

// v6.4 Knowledge Atlas
const { loadKnowledge } = await import("../core/knowledge.js");
check(await loadKnowledge(async (p) => JSON.parse(readFileSync(new URL(`../knowledge/${p}`, import.meta.url)))), "pack termuat");
for (const mode of ["badung", "gaul", "sopan", "jawa"]) {
  for (const [q, id] of [["kenapa langit biru?", "sky_blue"], ["kok laut asin?", "sea_salty"], ["knpa langit biruu", "sky_blue"], ["kenapa air mendidih 100°C?", "water_boil"]]) {
    clean(); const a = proses(q, mode);
    check(a.trace[0].konsep === `science.${id}`, `atlas ${mode}: ${q}`);
    const b = proses("jelasin lengkapnya", mode);
    check(b.trace[0].konsep === `science.${id}` && b.trace[0].detail === "lengkap", `lanjutan ${mode}: ${q}`);
  }
}
for (const q of ["wkwk", "asdfgh", "air", "kenapa laut biru", "kenapa air mendidih 70 derajat", "kenapa air laut tidak asin", "kenapa ada hutan", "jelasin lengkapnya"]) {
  clean(); check(!proses(q, "badung").trace[0].konsep, `atlas menolak: ${q}`);
}
clean();

// v6.4.1 obrolan & fallback
const kaku = /buffering|konteksnya masih tipis|paling kebaca|tulis ulang/i;
for (const mode of ["badung", "gaul", "sopan", "jawa"]) {
  clean();
  for (const q of ["lagi makan nih", "makan nasi sama ikan", "ikannya digoreng", "enak banget", "lu masak sendiri?", "terus?", "aduh capek banget", "wkwk bener juga", "kamu pinter juga ya", "kenapa bumi datar?"]) {
    const a = proses(q, mode);
    check(a.intent !== "fallback" && !kaku.test(a.text), `natural ${mode}: ${q} -> ${a.intent}`);
  }
}
for (const [q, id] of [["kenapa air laut asin?", "sea_salty"], ["kenapa gula rasanya manis?", "sweet"], ["kenapa petir terjadi?", "lightning"], ["knp bulan bersinar", "moonlight"], ["kenapa pelangi terbentuk?", "rainbow"], ["kenapa es batu mengapung di air?", "ice_floats"], ["kenapa tubuh terasa lemas saat kurang tidur?", "sleep"], ["kenapa langit malam gelap?", "night_sky"]]) {
  clean(); check(proses(q, "badung").trace[0].konsep === `science.${id}`, `konsep: ${q}`);
}
for (const q of ["jelasin lebih gampang", "kasih contoh", "pakai analogi", "kenapa bisa begitu?", "apa akibatnya?", "lanjut"]) {
  clean(); proses("kenapa langit biru?", "badung"); check(proses(q, "badung").trace[0].konsep === "science.sky_blue", `follow-up: ${q}`);
}
for (const q of ["tiktik", "asdfgh"]) { clean(); check(proses(q, "badung").intent === "chatty", `gibberish: ${q}`); }
clean(); check(proses("kenapa laut tidak asin?", "badung").text.includes("kenapa air laut asin"), "negasi diklarifikasi");
clean();

// v6.4.2 Persistent Brain (Node tanpa IndexedDB = jalur cadangan localStorage)
const brain = await import("../core/brain.js");
clean(); store.clear(); await brain.initBrain();
const saved = () => JSON.parse(store.get("pandung.brain.v1") ?? "null");
for (let i = 0; i < 35; i++) proses(`cerita nomor ${i}`, "badung");
await brain.brainSettled();
check(saved().turns.length === 30, "30 giliran terakhir");
proses("ingat nama gue Budi"); proses("gue Budi lagi makan"); proses("ingat password gue rahasia123"); proses("password gue rahasia123");
await brain.brainSettled();
check(saved().facts[0].value === "Budi" && !JSON.stringify(saved()).includes("rahasia123"), "fakta tersimpan, rahasia tidak");
check(proses("apa yang lu ingat tentang gue?").text.includes("30/30"), "ringkasan otak");
check(proses("export otak").actions[0].type === "brain-export" && proses("import otak").actions[0].type === "brain-import", "perintah otak");
const dump = JSON.parse(JSON.stringify(brain.exportBrain()));
proses("lupakan nama gue"); await brain.brainSettled();
check(!JSON.stringify(saved()).includes("Budi"), "lupakan membersihkan fakta dan riwayat");
check(!brain.importBrain({ turns: [] }) && brain.importBrain(dump), "validasi impor");
check(proses("apa yang lu ingat tentang gue?").text.includes("Budi"), "impor mengembalikan ingatan");
proses("hapus semua data"); await brain.brainSettled();
check(store.size === 0, "otak terhapus total");
clean();

// v6.4.3 Context Carry-Over & Opinion
for (const mode of ["badung", "gaul", "sopan", "jawa"]) {
  clean(); proses("kenapa bumi datar?", mode);
  const a = proses("Menurut lu bumi datar atau bulat?", mode);
  check(a.intent === "opinion_followup" && a.text.includes("geoid"), `opini bumi ${mode}`);
}
for (const q of ["lu percaya gak bumi datar?", "mnurut lu bumi bulaat?"]) { clean(); check(proses(q).text.includes("geoid"), q); }
clean(); check(proses("lu lagi ngapain?").intent === "casual", "lagi ngapain tetap casual");
for (const q of ["terus?", "kok bisa?"]) { clean(); proses("kenapa gula rasanya manis?"); const a = proses(q); check(a.trace[0].konsep === "science.sweet" && a.trace[0].contextUsed, `gula: ${q}`); }
clean(); const m = proses("kamu tahu manhwa gak?"); check(m.intent === "opinion_followup" && m.text.includes("manhwa"), "manhwa");
clean(); proses("kenapa bumi datar?"); proses("2+2"); check(proses("lu percaya?").intent !== "opinion_followup", "ganti topik membersihkan konteks");
clean();

// v6.4.4
const say = (q, m = "badung") => proses(q, m);
clean(); check(say("knp gula manis bgt sih?").trace[0].konsep === "science.sweet", "slang atlas");
clean(); check(say("gmn cara kpk 12 18").text.includes("36"), "slang kpk");
for (const q of ["gw mager bgt nih", "lu lg apa?", "gua baru beli motor", "lagi baca manhwa", "baru nyemil bakso"]) { clean(); const r = say(q); check(r.intent === "casual", `${q} -> ${r.intent}: ${r.text}`); }
for (const mode of ["badung", "gaul", "sopan", "jawa"]) {
  clean(); say("kenapa bumi datar?", mode);
  const out = ["menurut lu?", "terus?", "contohnya?", "akibatnya?", "terus?"].map((q) => say(q, mode));
  check(new Set(out.map((r) => r.trace[0].sudut)).size === 5, `sudut maju ${mode}`);
  if (mode === "sopan" || mode === "jawa") check(!out.some((r) => /anjir|micin|bestie|\bbre\b/i.test(r.text)), `tanpa slang berat ${mode}`);
}
clean(); say("kenapa bumi datar?"); say("menurut lu?"); await brain.brainSettled();
const engine = await import("../core/engine.js");
resetConversationState(); engine.restoreContext();
check(say("terus?").trace[0].sudut === "penyebab", "ledger pulih setelah reload");
say("hapus semua data"); await brain.brainSettled(); resetConversationState(); engine.restoreContext();
check(say("terus?").intent !== "opinion_followup", "hapus membersihkan ledger");
clean();

// v6.5.0
clean(); check(say("Motor second biar irit duit").trace[0].entitas === "motor second irit", "entitas motor");
clean(); check(/kulkas bekas/i.test(say("gua baru beli kulkas bekas").text), "echo kulkas");
clean(); say("lagi baca manhwa");
const chain = ["action dong", "terus?", "kok gitu?", "emang?", "terus apa?"].map((q) => say(q));
check(new Set(chain.map((r) => r.trace[0].node)).size === 5, `graph maju: ${chain.map((r) => r.trace[0].node)}`);
clean(); say("kenapa bumi datar?"); check(say("kirain bumi mitos wkwk").text.includes("nyata"), "klarifikasi bumi");
for (const q of ["wkwk", "oh gitu", "masa?"]) { clean(); say("kenapa bumi datar?"); const r = say(q); check(/bumi/i.test(r.text), `interjeksi ${q}: ${r.text}`); }
for (const q of ["lempar dadu", "pilih kopi atau teh", "fakta unik", "panda cupu"]) { clean(); check(say(q).intent === (q === "panda cupu" ? "self_banter" : "casual"), q); }
clean(); check(say("2+2 berapa?").text.includes("4"), "math aman");
clean(); say("panda cupu"); say("panda cupu"); check(say("panda cupu").text.includes("3x"), "spam 3x");

// v6.6.0 Auto-Tone
const { prosesAuto, restoreAutoTone } = await import("../core/auto.js");
const tone = await import("../core/tone.js");
const auto = (q) => prosesAuto(q);
for (const [q, want, has] of JSON.parse(readFileSync(new URL("fixtures/tone-snapshots.json", import.meta.url)))) {
  clean(); tone.resetTone(); const r = auto(q);
  check(r.tone.tone === want && r.text.includes(has), `tone ${want}: ${r.tone.tone} | ${r.text}`);
  if (want === "formal") check(!/\p{Extended_Pictographic}|\bbre\b/u.test(r.text), "formal tanpa emoji/slang");
  if (q.startsWith("panda")) check(r.tone.roastActive, "roast ON");
  if (q === "gue pengen mati") check(!r.tone.roastActive && r.trace[0].matchedRule === "CRISIS" && !r.text.includes("*"), "krisis tenang");
}
clean(); tone.resetTone(); auto("Mohon jelaskan apa itu html"); check(auto("oke sih").tone.tone === "formal", "tidak flip-flop");
await brain.brainSettled(); tone.resetTone(); restoreAutoTone(); check(tone.toneState.tone === "formal", "tone pulih");
tone.resetTone(); clean();

// v6.7.0
clean(); say("2+2"); check(say("jelaskan cara ngerjainnya").intent === "explain" && say("cara ngitungnya").intent === "explain", "explain math");
for (const q of ["Jelaskan cara kerja neural network dengan analogi", "jelaskan cara kerja mesin"]) { clean(); say("2+2"); const r = say(q); check(r.intent === "unknown", `explain umum: ${r.intent}`); }
for (const q of ["Kenapa langit biru? Jelaskan lebih lengkap.", "kenapa langit biru dong, jelasin yang lebih detail ya bro"]) { clean(); const r = say(q); check(r.trace[0].konsep === "science.sky_blue" && r.trace[0].detail === "lengkap", `compound: ${q}`); }
const pack = JSON.parse(readFileSync(new URL("../knowledge/packs/science-core.json", import.meta.url)));
const ids = new Set(pack.concepts.map((c) => c.id));
check(pack.concepts.every((c) => (c.related ?? []).every((r) => ids.has(r))), "related valid");
for (const q of ["bikin game di godot", "player tidak bergerak", "bisa bantu debug?", "game gue gak jalan"]) { clean(); const r = say(q); check(r.intent === "codeask", `dev: ${q} -> ${r.intent}`); }
for (const q of ["kpk 12 18", "lagi baca manhwa"]) say(q);
await brain.brainSettled(); resetConversationState(); engine.restoreContext();
check(memory.turns.length > 1 && memory.turns.length <= 8, "memori dipulihkan");
check(say("terus?").trace[0].node === "hiburan.0", "follow-up setelah reload");
check(readFileSync(new URL("../index.html", import.meta.url), "utf8").includes("Kecocokan gaya:"), "label gaya");
check(!readFileSync(new URL("../README.md", import.meta.url), "utf8").split("\n").some((l) => /^## v6.*\\n/.test(l)), "README rapi");
clean();

// v6.7.1
for (const [q, want] of [["Baik dong ,btw bantuin gua ngerjain soal matematika dong", "math_help_request"], ["ngerjain temen gua dong", "prank"], ["Pandung kok lu aneh banget", "self_banter"], ["Makan bambu Mulu lu", "self_banter"], ["ngunyah bambu melulu", "self_banter"], ["lagi makan nasi sama ikan", "casual"]]) {
  clean(); const r = say(q); check(r.intent === want && !/Pandung\?|Lahap bre/.test(r.text), `${q} -> ${r.intent}: ${r.text}`);
  clean(); check(auto(q).intent === want, `auto: ${q}`);
}
clean(); say("ngerjain temen gua dong"); const fix = say("Oy bukan itu"); check(fix.intent === "correction" && fix.text.includes("bukan prank") && !/drama|bambu/.test(fix.text), `koreksi: ${fix.text}`);
tone.resetTone(); clean();

// v6.7.2 pemulihan konteks
const kosong = async () => { brain.wipeBrain(); resetConversationState(); await brain.brainSettled(); };
const muatUlang = async () => { await brain.brainSettled(); resetConversationState(); engine.restoreContext(); };
await kosong(); say("Kenapa langit biru?"); await muatUlang();
let rr = say("Jelasin lebih gampang.");
check(rr.intent === "knowledge" && rr.trace[0].konsep === "science.sky_blue", `sains setelah reload: ${rr.intent}`);
await kosong(); say("Hitung 25 x 4"); await muatUlang();
rr = say("Terus dibagi 5?"); check(rr.intent === "math" && /\b20\b/.test(rr.text), `hitungan setelah reload: ${rr.text}`);
await kosong(); say("2+2"); await muatUlang(); check(say("cara ngitungnya").text.includes("4"), "langkah hitung setelah reload");
await kosong(); rr = say("cek kode ini\nfunction a() { return 1;"); const temuan = rr.trace[0].intent === "coding" && memory.problem.findings[0]?.message;
await muatUlang(); check(Boolean(temuan) && say("masih inget masalah tadi?").text.includes(temuan), "temuan debug setelah reload");
await kosong(); say("Hitung 25 x 4"); await brain.brainSettled(); const berkas = JSON.parse(JSON.stringify(brain.exportBrain()));
await kosong(); check(engine.importOtak(berkas) && say("Terus dibagi 5?").text.includes("20"), "impor langsung dipakai");
await kosong(); say("gue Budi lagi makan"); say("lupakan budi"); say("2+2"); await brain.brainSettled();
check(!/budi/i.test(JSON.stringify(brain.exportBrain().context)), "lupakan tidak tersimpan ulang");
await kosong(); say("password gue rahasia123"); await brain.brainSettled(); check(!JSON.stringify(brain.exportBrain()).includes("rahasia123"), "rahasia tidak masuk konteks");
globalThis.indexedDB = { deleteDatabase() { const q = {}; queueMicrotask(() => q.onblocked()); return q; } };
rr = say("hapus semua data"); check(rr.text.includes("menghapus"), "tidak klaim sukses duluan");
let akhir = await rr.actions[0].done;
check(!akhir.ok && akhir.failed.includes("IndexedDB") && akhir.text.includes("BELUM"), "gagal hapus database dilaporkan");
globalThis.indexedDB = { deleteDatabase() { const q = {}; queueMicrotask(() => q.onsuccess()); return q; } };
akhir = await say("hapus semua data").actions[0].done; check(akhir.ok && akhir.text.includes("sudah dihapus"), "sukses setelah database selesai");
delete globalThis.indexedDB; await kosong();

// v6.7.4 klarifikasi dinamis
const tanya = async (soal, lanjut) => { await kosong(); say(soal); return say(lanjut); };
for (const [soal, lanjut, ...wajib] of [
  ["5x5+2-1 berapa bre?", "Bukannya perkalian dulu ya?", "5 × 5 = 25", "= 26"],
  ["5x5+2-1 berapa bre?", "Kenapa bisa 26?", "5 × 5 = 25", "27 - 1 = 26"],
  ["5x5+2-1", "Yakin gak salah?", "26"], ["5x5+2-1", "cek lagi", "26"],
  ["12 / 3 + 4 berapa?", "bukannya bagi dulu ya?", "12 ÷ 3 = 4", "4 + 4 = 8"],
  ["2 + 3 x (4 - 1) berapa?", "kan kurung dulu?", "4 - 1 = 3", "3 × 3 = 9", "2 + 9 = 11"],
  ["10 - 2 + 3 berapa?", "bukannya kurang dulu?", "kiri ke kanan", "10 - 2 = 8", "8 + 3 = 11"],
  ["2^3 + 1 berapa?", "pangkat dulu kan?", "2 ^ 3 = 8", "8 + 1 = 9"],
  ["12 - 4 x 5 - 2 x 3 + 2 - 1", "step by step", "4 × 5 = 20", "-13"],
  ["akar 16 + 2", "caranya?", "√16 = 4"], ["20% dari 50 + 5", "dari mana angka 10?", "0.2 × 50 = 10"],
  ["2x + 4 = 10", "langkahnya?", "x = 6 ÷ 2 = 3"]
]) { const out = await tanya(soal, lanjut); check(out.trace[0].clarificationType && wajib.every((w) => out.text.includes(w)), `klarifikasi ${soal} / ${lanjut}: ${out.text}`); }
let salah = await tanya("5x5+2-1", "bukannya tambah dulu?");
check(salah.trace[0].userClaim === "tambah" && salah.trace[0].actualFirstOp === "kali" && salah.text.includes("5 × 5 = 25"), `klaim salah: ${salah.text}`);
for (const [a, b, c] of [[7, 8, 3], [13, 4, 9], [21, 6, 17]]) {
  const out = await tanya(`${c} + ${a} x ${b}`, "bukannya perkalian dulu?");
  check(out.text.includes(`${a} × ${b} = ${a * b}`) && out.text.includes(String(c + a * b)), `angka acak: ${out.text}`);
}
for (const [soal, lanjut, id] of [["kenapa langit biru?", "gak paham bre, gampangnya?", "science.sky_blue"], ["kenapa gula manis?", "contohnya?", "science.sweet"]]) {
  const out = await tanya(soal, lanjut); check(out.trace[0].konsep === id && out.trace[0].clarificationType, `konsep ${id}: ${out.text}`);
}
let kode = await tanya("cek kode ini\nfunction a() { return 1;", "cara benerinnya?");
check(kode.trace[0].referencedContext === "lastIssue" && kode.text.includes("1."), `kode: ${kode.text}`);
await kosong(); check(!say("yakin?").trace[0].clarificationType, "tanpa konteks tidak dibajak");
await kosong(); say("2+2"); await muatUlang(); check(say("kok bisa?").text.includes("2 + 2 = 4"), "klarifikasi setelah reload");
await kosong();

// v6.7.5 klarifikasi generik & perlindungan konteks
const KLARIFIKASI = new Set(["math_clarify", "math_followup"]);
const cek = async (soal, lanjut, ...wajib) => {
  const out = await tanya(soal, lanjut);
  check(KLARIFIKASI.has(out.intent) && wajib.every((w) => out.text.includes(w)) && !/undefined|NaN|\[object/.test(out.text), `v675 ${soal} / ${lanjut}: ${out.intent} ${out.text}`);
  return out;
};
await cek("Berapa hasil 12 / 3 + 4?", "Kenapa bisa begitu?", "12 ÷ 3 = 4", "4 + 4 = 8");
let v = await cek("Berapa hasil 12 / 3 + 4?", "Jawaban kenapa bisa begitu? Kenapa jadi 8 bukan 3 bukan 4 atau 5?", "12 ÷ 3 = 4", "4 + 4 = 8", "3 itu angka", "4 memang muncul", "5 ");
check(v.trace[0].userClaim === "3, 4, 5" && v.trace[0].mathCategory === "aritmatika" && v.trace[0].stepsCount === 2 && v.trace[0].result === "8" && v.trace[0].precedenceUsed && v.trace[0].contextUsed, `v675 panel: ${JSON.stringify(v.trace[0])}`);
await cek("5x5+2-1?", "kok bisa gitu?", "5 × 5 = 25", "25 + 2 = 27", "27 - 1 = 26");
await cek("2 + 3 x (4 - 1)?", "bukannya kurung dulu?", "4 - 1 = 3", "3 × 3 = 9", "2 + 9 = 11");
await cek("2 + 3 x (4 - 1)?", "kenapa bukan 15?", "2 + 9 = 11", "lurus dari kiri");
await cek("10 - 2 + 3?", "berarti kurang dulu?", "10 - 2 = 8", "8 + 3 = 11", "kiri ke kanan");
await cek("2^3 + 1?", "pangkat dulu kan?", "2 ^ 3 = 8", "8 + 1 = 9");
await cek("akar 144 + 5?", "kenapa bisa begitu?", "√144 = 12", "12 + 5 = 17");
await cek("20% dari 150.000?", "gimana caranya?", "30.000", "Langkahnya");
await cek("2x + 5 = 15", "gimana caranya?", "2x = 15 - 5 = 10", "x = 10 ÷ 2 = 5");
await cek("kpk 12 dan 18", "kok bisa 36?", "12 = 2² × 3", "18 = 2 × 3²", "pangkat terbesar", "36");
await cek("fpb 24 dan 36", "kenapa bukan 72?", "pangkat terkecil", "72 itu KPK");
await cek("rata-rata 10, 20, 30, 40", "kenapa 25?", "10 + 20 + 30 + 40 = 100", "100 ÷ 4 = 25");
await cek("median 9, 1, 5, 7", "gimana caranya?", "1, 5, 7, 9", "(5 + 7) ÷ 2 = 6");
await cek("modus 2, 3, 3, 5", "kok bisa 3?", "3 (2×)");
await cek("luas persegi panjang 10x5", "kenapa 50?", "panjang × lebar", "10 × 5 = 50");
await cek("luas segitiga 8 dan 5", "kenapa bukan 40?", "½", "lupa dikali ½");
await cek("90 menit ke jam", "gimana caranya?", "1 jam = 60 menit", "90 ÷ 60 = 1.5");
await cek("3 buku 15rb, 5 buku berapa?", "gimana caranya?", "15.000 ÷ 3 = 5.000", "5 × 5.000 = 25.000");
await cek("harga 150rb diskon 20%", "kenapa bukan 30rb?", "150.000 - 30.000 = 120.000", "30.000 memang muncul");
await cek("60 km/jam selama 2 jam, jaraknya?", "rumusnya dari mana?", "kecepatan × waktu");
await cek("2, 4, 6, 8, ...", "kok 10?", "4 - 2 = 2", "8 + 2 = 10");
for (const q of ["kok bisa gitu sih bre", "knp bisa segitu", "maksudnya?", "jelasin dong caranya", "lho kok gitu?", "step by step dong", "langkahnya mana?", "yang mana dulu?", "yakin?", "beneran?", "cek lagi dong", "salah gak nih?", "gampangnya gimana?", "singkat aja", "gak paham", "analogi dong"]) {
  for (const [soal, hasil] of [["12 / 3 + 4", "8"], ["2x + 7 = 19", "6"], ["kpk 8 dan 14", "56"], ["keliling persegi 9", "36"]]) await cek(soal, q, hasil);
}
// Singkatan, imbuhan, dan bahasa Jawa.
for (const q of ["ko bisa gt", "knpa hslnya gtu", "bisa dijelasin ga?", "itu rumusnya apa?", "coba buktiin", "ah masa", "jelaskan mengapa demikian", "mohon dijelaskan langkahnya", "kok iso ngono?", "piye carane?", "mksdnya gmn", "kasih gambaran dong", "versi bocilnya dong", "kok aneh hasilnya", "menurutku jawabannya 50", "bisa diperjelas?"]) await cek("45 - 5 x 6", q, "15");
for (const q of ["piye kabare?", "iki sopo?", "beda html sama css apa?", "rumus cinta apa?", "buktiin lu pinter", "gimana cara masak nasi?"]) {
  await kosong(); say("9 + 6 x 3"); v = say(q); check(!v.trace.some((t) => t.clarificationType), `v675 tidak dibajak: ${q} -> ${v.text}`);
}
await kosong(); check(!say("(100 - 40) / 3 + 2^2").text.includes("Kali/bagi dihitung dulu"), "v675 catatan urutan tidak menyesatkan");
// Gaya bahasa membungkus, angka dan langkahnya tetap.
for (const mode of ["badung", "gaul", "sopan", "jawa"]) {
  await kosong(); say("12 / 3 + 4", mode); const out = say("kenapa bisa begitu?", mode);
  check(out.text.includes("12 ÷ 3 = 4") && out.text.includes("4 + 4 = 8"), `v675 gaya ${mode}: ${out.text}`);
  if (mode === "sopan") check(!/\b(bre|gue|lu|gak|dikerjain)\b/i.test(out.text), `v675 sopan tanpa slang: ${out.text}`);
}
await kosong(); auto("kpk 12 dan 18"); v = auto("kok bisa kpk 12 dan 18 jadi 36?"); check(v.intent === "math_clarify" && v.text.includes("2²"), `v675 auto kpk: ${v.intent} ${v.text}`);
tone.resetTone();
// Konteks tidak hilang karena obrolan ringan atau pertanyaan di luar Atlas.
for (const sela of ["kenapa kucing mendengkur?", "wkwk", "makasih bre", "gue lagi ngopi aja", "asdfgh qwerty"]) {
  await kosong(); say("12 / 3 + 4"); say(sela); v = say("kok bukan 3 atau 4?");
  check(v.intent === "math_clarify" && v.text.includes("12 ÷ 3 = 4"), `v675 konteks setelah "${sela}": ${v.intent} ${v.text}`);
}
await kosong(); say("12 / 3 + 4"); say("kenapa bisa begitu?"); v = say("kok bukan 3 atau 4?"); check(v.intent === "math_clarify", "v675 klarifikasi beruntun");
for (let i = 0; i < 6; i++) say("yakin?");
check(say("terus dikali 2").text.includes("= 16"), "v675 angka tetap segar setelah klarifikasi");
await kosong(); say("12 / 3 + 4"); await muatUlang(); v = say("kenapa bisa begitu?"); check(v.intent === "math_clarify" && v.text.includes("4 + 4 = 8"), `v675 reload: ${v.text}`);
for (const [soal, wajib] of [["kpk 12 dan 18", "2²"], ["2x + 5 = 15", "x = 10 ÷ 2 = 5"], ["harga 150rb diskon 20%", "120.000"]]) { await kosong(); say(soal); await muatUlang(); v = say("gimana caranya?"); check(v.text.includes(wajib), `v675 reload ${soal}: ${v.text}`); }
await kosong(); say("kenapa langit biru?"); say("gue lagi ngopi aja"); v = say("kok bisa gitu?"); check(v.trace[0].konsep === "science.sky_blue", `v675 konsep terlindungi: ${v.text}`);
await kosong(); say("10 / 0"); v = say("kenapa bisa begitu?"); check(v.text.includes("nol"), `v675 gagal hitung dijelaskan: ${v.text}`);
// Topik lain tidak boleh dibajak.
for (const q of ["kenapa langit biru?", "gimana cara bikin website?", "lu gimana?", "udah dulu ya", "bukan itu", "cek kode ini: const x = 1;", "roast aku dong", "12 + 30", "terus dibagi 2", "gimana cara kpk 9 dan 15?", "median 3, 8, 100 gimana caranya?", "menurut lu bumi datar?"]) {
  await kosong(); say("12 / 3 + 4"); v = say(q); check(!v.trace.some((t) => t.clarificationType), `v675 tidak dibajak: ${q} -> ${v.text}`);
}
await kosong(); say("2+2"); say("prank dong"); check(!say("kenapa bisa begitu?").trace[0].clarificationType, "v675 ganti topik memutus konteks");
await kosong(); say("2+2"); say("gue pengen mati"); check(!say("kenapa?").trace[0].clarificationType, "v675 setelah krisis tidak membahas soal");
await kosong();

// v6.7.6 koreksi salah paham & keraguan
const SALAH = "math_misconception";
const ragu = async (soal, lanjut, hasil, ...wajib) => {
  const out = await tanya(soal, lanjut), t = out.trace[0];
  check(out.intent === SALAH && t.clarificationType === "doubt_resolve" && t.expectedResult !== undefined && out.text.includes(hasil) && wajib.every((w) => out.text.includes(w)) && !/Hehe iya|undefined|NaN|\[object/.test(out.text), `v676 ${soal} / ${lanjut}: ${out.intent} ${out.text}`);
  return out;
};
const HP = "5 (5 x 2 ) + (15 - 5) berapa?";
for (const q of ["Oh kirain hasilnya 25", "Oh kirain 25"]) {
  v = await ragu(HP, q, "60", "5 × 5 = 25", "5 + (5 × 2) + (15 - 5) = 25", "4. 50 + 10 = 60");
  check(v.trace[0].userGuess === "25" && v.trace[0].expectedResult === "60" && v.trace[0].suspectedSlipReason?.includes("kelewat"), `v676 panel: ${JSON.stringify(v.trace[0])}`);
}
await kosong(); auto(HP); auto("Kenapa hasilnya jadi 60?"); v = auto("Oh kirain hasilnya 25");
check(v.intent === SALAH && v.text.includes("60") && !v.text.includes("Hehe iya"), `v676 skenario HP auto: ${v.text}`);
tone.resetTone();
// Semua pola keraguan.
for (const q of ["kirain 4", "oh kirain 4", "gue kira 4", "kukira hasilnya 4", "berarti 4?", "jadi 4?", "salah gak kalau 4?", "maksud gua 4", "kok bukan 4?", "bukannya 4?", "bukan 4?", "harusnya 4", "hasilnya 4 kan?", "4?", "kalau 4 salah gak?", "tak kira 4"]) {
  await ragu("12 / 3 + 4?", q, "8", "12 ÷ 3", "belum ditambah 4");
}
// Lintas kategori.
for (const [soal, lanjut, hasil, ...wajib] of [
  ["2x + 5 = 15", "berarti 10?", "x = 5", "hasil antara"],
  ["2x + 5 = 15", "maksud gua 7,5", "x = 5", "lupa dipindahkan"],
  ["kpk 12 dan 18", "jadi 6?", "36", "FPB"],
  ["kpk 12 dan 18", "jadi kpk 12 dan 18 itu 72?", "36", "bukan yang paling kecil"],
  ["fpb 24 dan 36", "salah gak kalau 72?", "12", "KPK"],
  ["rata-rata 10, 20, 30, 40", "kirain 100", "25", "100 ÷ 4 = 25"],
  ["median 9, 1, 5, 7", "kok bukan 3?", "6", "belum diurutkan"],
  ["modus 2, 3, 3, 5", "jadi 5?", "3", "3 (2×)"],
  ["luas persegi panjang 10x5", "bukannya 30?", "50", "keliling"],
  ["luas segitiga 8 dan 5", "kirain 40", "20", "lupa dikali ½"],
  ["90 menit ke jam", "harusnya 5400", "1.5", "kebalik"],
  ["3 buku 15rb, 5 buku berapa?", "oh kirain 5rb", "25.000", "hasil antara"],
  ["harga 150rb diskon 20%", "berarti bayarnya 30rb?", "120.000", "Potongan"],
  ["60 km/jam selama 2 jam, jaraknya?", "kirain 30 km", "120", "dibagi"],
  ["2, 4, 6, 8, ...", "jadi 12?", "10", "dua suku"],
  ["2 + 3 x 4", "kirain 20", "14", "kiri"],
  ["(2 + 3) x 4", "kirain 14", "20", "kurung"],
  ["20 - 8 - 2", "jadi 14?", "10"],
  ["akar 16 + 2", "kirain 4", "6", "belum ditambah 2"],
  ["20% dari 50 + 5", "kirain 10", "15", "belum ditambah 5"]
]) await ragu(soal, lanjut, hasil, ...wajib);
// Angka acak: penjelasan dibangun dari AST, bukan dari satu soal.
for (const [a, b, c, d] of [[7, 3, 20, 4], [9, 4, 31, 6], [11, 6, 50, 8]]) {
  await ragu(`${a} (${a} x ${b}) + (${c} - ${d})`, `kirain ${a * a}`, String(a * a * b + c - d), `${a} × ${a} = ${a * a}`, "kelewat");
  await ragu(`${a * b} / ${b} + ${c}`, `kirain ${a}`, String(a + c), `belum ditambah ${c}`);
}
v = await ragu("12 / 3 + 4", "kirain 999", "8", "nggak");
check(v.trace[0].suspectedSlipReason === null, `v676 tidak mengarang alasan: ${v.trace[0].suspectedSlipReason}`);
for (const q of ["jadi 8?", "berarti 8 ya?", "kirain 8", "jadi 8 bukan 4?", "berarti bukan 4?"]) {
  v = await ragu("12 / 3 + 4", q, "8"); check(v.trace[0].suspectedSlipReason === null && !/bukan 8|tetap 8, bukan/i.test(v.text), `v676 konfirmasi ${q}: ${v.text}`);
}
await kosong(); say("12 / 3 + 4"); v = say("kirain 4"); const lagi = say("kirain 4"); check(v.text !== lagi.text, "v676 anti-ulang");
check(say("terus dikali 2").text.includes("= 16"), "v676 angka tetap segar");
await kosong(); say("2x + 5 = 15"); say("wkwk"); v = say("kirain 10"); check(v.intent === SALAH, `v676 setelah obrolan ringan: ${v.intent}`);
await kosong(); say("12 / 3 + 4"); await muatUlang(); v = say("kirain 4"); check(v.intent === SALAH && v.text.includes("belum ditambah 4"), `v676 reload: ${v.text}`);
for (const mode of ["badung", "gaul", "sopan", "jawa"]) {
  await kosong(); say("12 / 3 + 4", mode); v = say("kirain 4", mode);
  check(v.intent === SALAH && v.text.includes("8") && v.text.includes("belum ditambah 4"), `v676 gaya ${mode}: ${v.text}`);
  if (mode === "sopan") check(!/\b(bre|gue|lu|gak|nongol|kelewat)\b/i.test(v.text), `v676 sopan tanpa slang: ${v.text}`);
}
// Di luar pola: konfirmasi dulu.
for (const q of ["kirain lebih gede", "berarti salah dong", "kirain gampang"]) {
  await kosong(); say("12 / 3 + 4"); v = say(q);
  check(v.intent === "math_clarify_offer" && v.text.includes("12 ÷ 3 + 4 = 8"), `v676 tawaran ${q}: ${v.intent} ${v.text}`);
  v = say("iya"); check(v.intent === "math_clarify" && v.text.includes("4 + 4 = 8"), `v676 tawaran dijawab iya: ${v.text}`);
}
await kosong(); say("12 / 3 + 4"); say("kirain lebih gede"); v = say("bukan"); check(v.intent === "math_clarify" && !v.text.includes("4 + 4"), `v676 tawaran ditolak: ${v.text}`);
await kosong(); say("12 / 3 + 4"); say("kirain lebih gede"); v = say("kirain 4"); check(v.intent === SALAH, `v676 tebakan setelah tawaran: ${v.intent}`);
for (const q of ["kirain hari ini libur", "jadi gimana kabarnya?", "maksud gua 5 orang berangkat besok", "jadi 3 kali lipat", "hasil 5 kali 6", "kpk 9 dan 15", "5 x 7", "wkwk", "makasih bre", "lu gimana?", "udah dulu ya", "kenapa langit biru?"]) {
  await kosong(); say("12 / 3 + 4"); v = say(q); check(v.intent !== SALAH && v.intent !== "math_clarify_offer", `v676 tidak dibajak: ${q} -> ${v.intent} ${v.text}`);
}
await kosong(); check(say("kirain 25").intent !== SALAH, "v676 tanpa konteks");
await kosong(); say("2+2"); say("prank dong"); check(say("kirain 5").intent !== SALAH, "v676 ganti topik memutus konteks");
await kosong(); say("2+2"); say("gue pengen mati"); check(say("kirain 5").intent !== SALAH, "v676 setelah krisis tidak membahas soal");
await kosong();

// ---- v6.7.8: cold-test, NLU, dan bug sapaan dari tangkapan layar ----
const hitung = (q) => calculateMath(q).formattedResult ?? calculateMath(q).error;
for (const [q, want] of [
  ["Cari x: 2x - 11 = 3", "7 (nilai x)"], ["Tentukan x pada 9x = 81", "9 (nilai x)"], ["Tentukan x dari 7x + 5 = 40", "5 (nilai x)"],
  ["Carikan nilai x dari 5x + 10 = 0", "-2 (nilai x)"], ["Berapa nilai x pada persamaan 2x + 3 = 11?", "4 (nilai x)"], ["x berapa kalau 3x - 4 = 2x + 6", "10 (nilai x)"],
  ["nilai x jika 0,1x + 0,2 = 0,5", "3 (nilai x)"], ["3x = 10", "10/3 ≈ 3.333333333 (nilai x)"], ["-x + 3 = 5", "-2 (nilai x)"], ["x/4 + 1 = 3", "8 (nilai x)"],
  ["Persegi dengan sisi 12 cm, luasnya berapa?", "144 cm²"], ["Segitiga alas 8 cm tinggi 5 cm, hitung luasnya.", "20 cm²"], ["kubus dengan rusuk 4 cm, volumenya?", "64 cm³"],
  ["persegi panjang panjang 8 m lebar 3 m, berapa luasnya", "24 m²"], ["Gue beli 4 roti total 28 ribu, kalau 9 roti berapa?", "Rp63.000"], ["harga 3 buku 45rb, 7 buku?", "Rp105.000"],
  ["Harga 3 buku Rp45.000. Berapa harga 7 buku?", "Rp105.000"], ["6 buah apel seharga 18rb, 10 apel berapa duit?", "Rp30.000"], ["brp 16 dikali 7 bre?", "112"], ["oy bre, 23 dikali 4 berapa yak", "92"], ["144 : 12", "12"]
]) check(hitung(q) === want, `v678 math: ${q} -> ${hitung(q)}`);
for (const [q, part] of [["x + 3", "belum persamaan lengkap"], ["x^2 = 4", "linear"], ["x + 1 = x + 2", "tidak punya satu jawaban"], ["persegi luasnya 100 cm2, sisinya berapa?", "kebalikannya"], ["3 orang 6 jam, 6 orang berapa jam?", "berbalik nilai"]]) {
  const got = calculateMath(q); check(!got.ok && got.error.includes(part), `v678 math jujur: ${q} -> ${got.error ?? got.formattedResult}`);
}
check(!calculateMath("jam 10:30").ok, "v678 jam bukan pembagian");
for (const q of ["Harga Bitcoin hari ini berapa?", "skor pertandingan semalam", "skor Persib tadi malam berapa?", "skor liverpool vs chelsea berapa", "cuaca hari ini gimana?", "siapa presiden sekarang?", "ada berita terkini?"]) {
  clean(); check(say(q).intent === "realtime", `v678 realtime: ${q}`);
}
for (const q of ["Skor ujian matematika gue 90, apakah itu bagus?", "skor try out gue 620, lumayan gak?", "gue dapet skor 100 di kuis hari ini", "nilai rapor gue 85 bagus gak?", "skor game gue 3000 bagus gak"]) {
  clean(); const r = say(q); check(r.intent === "score", `v678 bukan realtime: ${q} -> ${r.intent}`);
}
for (const [q, id] of [["Kok kilat bisa nyamber pohon?", "lightning"], ["Apa penyebab suara geledek setelah kilat?", "lightning"], ["Penyebab dedaunan tampak hijau itu apa?", "leaf_green"], ["Kenapa bongkahan es bisa tetap di permukaan air?", "ice_floats"], ["Dari mana datangnya hujan?", "rain"], ["knpa langit sore warnanya jingga sih?", "sunset"], ["gmn daun bs ijo yak?", "leaf_green"], ["gw mo nanya, knp petir ada sih", "lightning"], ["kenapa benda selalu jatuh ke bawah", "gravity"]]) {
  clean(); check(say(q).trace[0].konsep === `science.${id}`, `v678 atlas: ${q}`);
}
for (const q of ["kenapa daun tidak hijau", "kenapa batu tenggelam", "dari mana datangnya cinta", "kenapa hujan asam terjadi", "kenapa gue jatuh cinta?", "kenapa pohon bisa tumbang?", "Kenapa kucing mendengkur?"]) {
  clean(); check(!say(q).trace[0].konsep, `v678 atlas tidak ngawur: ${q}`);
}
for (const [q, minta, isi] of [["Kenapa gula bisa terasa manis?", "Beri analogi sederhana.", "gembok"], ["Mengapa tumbuhan dapat membuat makanannya sendiri?", "Jelaskan dengan perumpamaan untuk anak SD.", "dapur"], ["Kenapa es bisa mengapung di air?", "Pakai perbandingan yang gampang dibayangin.", "gabus"], ["kenapa langit biru?", "pakai analogi dong", "bola kecil"]]) {
  clean(); say(q); const r = say(minta); check(r.text.includes(isi) && !r.text.includes("Rayleigh"), `v678 analogi: ${q} / ${minta} -> ${r.text}`);
}
clean(); say("kenapa langit biru?"); say("kenapa kucing mendengkur?"); v = say("kasih analogi dong");
check(v.intent === "analogy_topic" && !v.text.includes("bola kecil"), `v678 analogi tidak lompat ke topik lama: ${v.text}`);
for (const [simpan, tanya, isi] of [["Ingat gue sedang belajar Rust.", "Apa yang sedang gue pelajari?", "Rust"], ["Ingat: motor impian gue warna hijau.", "Motor impian gue warnanya apa?", "hijau"], ["catat: kucing gue namanya Mochi", "siapa nama kucing gue?", "Mochi"], ["ingat gue tinggal di Bandung", "gue tinggal di mana?", "Bandung"], ["ingat warna kamar gue abu-abu", "kamar gue warnanya apa?", "abu"]]) {
  await kosong(); say(simpan); const r = say(tanya); check(r.intent === "vault" && r.text.includes(isi), `v678 memori: ${simpan} / ${tanya} -> ${r.text}`);
}
await kosong(); say("ingat warna motor gue hitam"); check(!say("warna mobil gue apa?").text.includes("hitam"), "v678 memori: atribut benda lain tidak dipakai");
say("ingat warna motor gue merah"); v = say("warna motor gue apa?"); check(v.text.includes("merah") && !v.text.includes("hitam"), `v678 memori: nilai baru menggantikan: ${v.text}`);
for (const mode of ["badung", "sopan", "jawa", "gaul"]) {
  for (const q of ["Yuhuuuu", "halooo", "haiiii bre", "yoo", "punten", "permisi"]) { clean(); check(proses(q, mode).intent === "greeting", `v678 sapaan ${mode}: ${q}`); }
  clean(); proses("Yuhuuuu", mode); v = proses("Itu hanya kata sapaan saja pengganti halo", mode);
  check(v.intent === "explained" && /sapaan/i.test(v.text) && !/Hanya\?/.test(v.text), `v678 penjelasan ${mode}: ${v.text}`);
}
for (const q of ["itu cuma bercanda", "sebenarnya gue cuma iseng doang", "kata itu artinya halo", "halo gue mau tanya", "pagi ini dingin banget"]) {
  clean(); v = say(q); check(!/\b(Hanya|Cuma|Sebenarnya|Kata|Maksud|Halo|Pagi)\?/.test(v.text), `v678 tidak membeo kata sembarang: ${q} -> ${v.text}`);
}
clean(); check(say("hai gue capek hidup").trace[0].matchedRule === "CRISIS", "v678 sapaan tidak menutupi krisis");
await kosong();

console.log(`${fail} gagal`);
process.exit(fail ? 1 : 0);
