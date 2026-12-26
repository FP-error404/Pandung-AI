import badung from "../langs/id_badung.js";
import sopan from "../langs/id_sopan.js";
import jawa from "../langs/jawa.js";
import { detectBanter } from "../skills/banter.js";
import { pick, observe, styleMath, vary, markSerious, resetPersonality } from "./personality.js";
import { calculateMath, asksSteps } from "../skills/math.js";
import { analyzeCode } from "../skills/coding.js";
import { pickPrank } from "../skills/prank.js";

import gaul from "../langs/id_gaul.js";
import { detectSmalltalk, SMALLTALK } from "../skills/smalltalk.js";
import { CHATTY_REPLIES, detectChatty } from "../skills/chatty.js";
import { detectVault, runVault, getName, loadProfile, saveProfile } from "./profile-memory.js";
import { hasCodePayload } from "../skills/coding.js";
import { pendingMission, findMission, createMission, decideMission, resetMissions } from "./mission.js";
import { nextTurn, track, trackText, recall, resetEntities } from "./entities.js";
import { resolveContext, detectItem, isMathContinuation } from "./context.js";
import { dialogState, resetDialog, expect, takeAnswer } from "./dialog.js";
import { explainError } from "../skills/errors.js";
import { resetProfile } from "./profile-memory.js";
import { resetPocket } from "../tools/pocket.js";
import { resetLearner } from "../academy/academy.js";
import { resetDraft } from "../workshop/sandbox.js";
import { reportRemoval } from "./store.js";
import { splitTasks, RUNNABLE, MAX_TASKS, COMMANDS, AND } from "./planner.js";
import { detectTool, runTool, runItem } from "../tools/pocket.js";
import { composeAnswer, findAtlas, resetAtlas, atlasSize, nearMiss, FACTS, findTopic } from "../skills/knowledge.js";
import { SUBJECTS } from "../academy/academy.js";
import { resolveIntent, detectClarify, EXPLAIN } from "./intent.js";
import { detectCasual, casualReply, resetCasual, mirrorReply, unknownReply, keywordOf } from "../skills/casual.js";
import { knowledgeReady } from "./knowledge.js";
import { saveBrain, recordTurn, forgetTurns, describeBrain, wipeBrain } from "./brain.js";
import { forgetTarget } from "./profile-memory.js";
import { detectOpinion, opinionReply, topicOf } from "../skills/opinion.js";
import { route, talk, flavor, resetConvo, dropTopic, convo } from "../skills/echo.js";
import { normalizeText } from "./normalize.js";
import { isStatement, statementReply, lexiconHit } from "../skills/statement.js";
import { MATH_HELP, guardRule } from "../skills/guard.js";
import { seedConvo } from "../skills/echo.js";
import { seedTopic } from "../skills/casual.js";
import { saveLedger, loadLedger, recentTurns } from "./brain.js";
import { ledger, resetLedger, ageLedger, setTopic } from "./context.js";
import { memory, remember, lastProblem, resetMemory, snapshotMemory, restoreMemory, forgetMemory } from "./memory.js";
import { snapshotEntities, restoreEntities, forgetEntities } from "./entities.js";
import { snapshotDialog, restoreDialog } from "./dialog.js";
import { snapshotAtlas, restoreAtlas } from "../skills/knowledge.js";
import { saveContext, loadContext, importBrain, wipePending, wipeSettled } from "./brain.js";
import { getVoice } from "./voice.js";

import { clarify } from "./clarify.js";
import { buildLastMath, pretty } from "./trace.js";
import { detectRealtime, realtimeReply } from "../skills/realtime.js";
import { detectScore, scoreReply } from "../skills/nilai.js";
import { detectExplanation, explanationReply } from "../skills/greeting.js";
import { detectGuess, resolveDoubt, answerOffer, offerContext, OFFER } from "./misconception.js";
import { toneState } from "./tone.js";

const LANGUAGES = Object.freeze({
  badung,
  sopan,
  jawa,
  gaul
});

const state = {
  totalMsg: 0,
  micin: 0,
  topikTerakhir: null,
  lastPick: Object.create(null)
};

function normalizeMode(mode) {
  return Object.hasOwn(LANGUAGES, mode) ? mode : "badung";
}

const chooseNoRepeat = pick;

function makeResponse(text, topic, code = null, extras = {}) {
  if (topic) {
    state.topikTerakhir = topic;
  }

  return {
    text,
    topic: topic || state.topikTerakhir,
    code,
    totalMsg: state.totalMsg,
    micinLevel: state.micin,
    ...extras
  };
}

function getKeyword(text) {
  const stopWords = new Set([
    "aku", "saya", "kamu", "anda", "yang", "dan", "atau", "ini", "itu",
    "dong", "deh", "nih", "sih", "aja", "tolong", "bisa", "buat", "gimana",
    "bagaimana", "berapa", "hasil", "dari", "untuk", "dengan", "pandung",
    "ai", "halo", "hai", "minta", "kasih", "jelaskan", "jelasin", "gue", "gua", "lagi",
    "cari", "cara", "kalau", "kalo", "mau", "udah", "sudah", "nggak", "gak", "enggak",
    "apa", "ada", "kok", "bre", "lur", "kowe", "sing", "arep", "piye"
  ]);

  const words = String(text)
    .toLowerCase()
    .match(/[a-zA-ZÀ-ÿ0-9_]{3,}/g) || [];

  const keyword = words.find((word) => !stopWords.has(word));
  return keyword || null;
}

function isLikelyCapsLock(text) {
  const letters = String(text).match(/[A-Za-zÀ-ÿ]/g) || [];
  if (letters.length < 8) {
    return false;
  }

  const uppercaseCount = letters.filter((letter) => letter === letter.toUpperCase()).length;
  return uppercaseCount / letters.length >= 0.78;
}

function makeFollowUp(pack, previousTopic) {
  const response = pack.followUps[previousTopic] || pack.followUps.general;
  return chooseNoRepeat(response, `follow-up:${previousTopic}`);
}

export function getLangPack(mode = "badung") {
  return LANGUAGES[normalizeMode(mode)];
}

export function getMicinLevel() {
  return state.micin;
}

export function getConversationState() {
  return {
    totalMsg: state.totalMsg,
    micin: state.micin,
    topikTerakhir: state.topikTerakhir,
    memory: structuredClone(memory)
  };
}

export function resetConversationState() {
  resetAtlas();
  resetCasual();
  state.totalMsg = 0;
  state.micin = 0;
  state.topikTerakhir = null;
  state.lastMath = null;
  state.mathError = null;
  state.lastPick = Object.create(null);
  resetContext();
}

// Semua yang hanya hidup selama obrolan: memori, pertanyaan tertunda, dan entitas.
function resetContext() {
  resetMemory();
  resetLedger();
  resetConvo();
  resetDialog();
  resetEntities();
  resetPersonality();
}

export function getTransition(mode) {
  return getVoice(normalizeMode(mode)).transition;
}

const formatFindings = (findings) => findings.map((f, i) =>
  `${i + 1}. ${f.severity === "warning" ? "⚠️" : "🔎"} ${f.message}${f.fix ? `\n   Saran: ${f.fix}` : ""}`
).join("\n");

function fill(text, pack) {
  return text
    .replaceAll("{nick}", getName() ?? chooseNoRepeat(pack.nicks, "nickname"))
    .replaceAll("{micin}", String(state.micin));
}

function followUp(pack, voice) {
  const { intent, entity, findings } = memory.focus;
  if (["coding", "codeask", "problem"].includes(intent)) {
    const about = entity ? `${voice.about} ${entity}: ` : "";
    if (findings.length) {
      return `${about}${voice.fixes}\n${findings.map((f, i) => `${i + 1}. ${f.fix}`).join("\n")}`;
    }
    return `${about}${intent === "problem" ? voice.needError : voice.needCode}`;
  }
  const list = pack.followUps[intent] || pack.followUps.general;
  return `${voice.ack} ${chooseNoRepeat(list, `follow-up:${intent}`)}`;
}

function planMission(key) {
  const mission = createMission(key);
  return { text: `Misi "${mission.name}" gue susun jadi ${mission.steps.length} langkah. Cek dulu, terus jawab "ya" atau pencet Jalankan.${mission.saved ? "" : "\n⚠️ Rencana ini belum tersimpan permanen."}`,
    action: { type: "mission" }, entities: { proyek: mission.name }, ask: "confirm" };
}

function controlMission(approve) {
  const mission = decideMission(approve);
  if (!mission) return { text: "Nggak ada misi yang nunggu konfirmasi." };
  if (!mission.saved) return { text: `⚠️ Misi "${mission.name}" belum tersimpan permanen. Jangan tutup halaman; cek penyimpanan browser${mission.status === "waiting" ? ', lalu jawab "ya" buat coba lagi' : ""}.`, action: { type: "mission" }, ask: mission.status === "waiting" ? "confirm" : undefined };
  return { text: mission.status === "prepared" ? `Misi "${mission.name}" udah disiapin. Sisanya lu kerjain lewat checklist.` : "Misi dibatalkan.", action: { type: "mission" } };
}

function checkCode(input, pack) {
  const { findings, language } = analyzeCode(input);
  const text = findings.length ? `${pack.coding.found}\n${formatFindings(findings)}` : pack.coding.clean;
  return { text, extras: { findings, detectedLanguage: language } };
}

const explained = (finding) => ({ text: `${finding.message}\nSaran: ${finding.fix}`, extras: { findings: [finding] } });

function describeContext() {
  const list = recall("daftar");
  const known = [["Topik", recall("topik")], ["Mapel", recall("mapel")], ["File", recall("file")], ["Fungsi", recall("fungsi")],
    ["Angka terakhir", recall("angka")], ["Proyek", recall("proyek")], ["Daftar", list && `${list.titles.length} ${list.kind === "tasks" ? "tugas" : "catatan"}`]]
    .filter(([, value]) => value !== null && value !== undefined);
  return known.length ? `Yang lagi nempel di obrolan:\n${known.map(([name, value]) => `• ${name}: ${value}`).join("\n")}` : "Belum ada hal spesifik yang lagi kita bahas.";
}

// Pertanyaan lanjutan selalu pakai gaya bahasa yang aktif.
const withQuestion = (result, voice) => (result.ask && !result.text ? { ...result, text: voice[`ask_${result.ask}`] } : result);

// Jawaban atas pertanyaan yang tadi diajukan Pandung.
function fillSlot({ kind, action, value }, input, pack, voice) {
  if (action === "cancel") {
    return { intent: "slot", skill: "batal", result: kind === "confirm" && decideMission(false) ? { text: voice.cancelled, action: { type: "mission" } } : { text: voice.cancelled } };
  }
  if (action === "retry") return { intent: "slot", skill: "tanya ulang", result: { text: voice[`retry_${kind}`], ask: kind, tries: 1 } };
  if (kind === "mission") return { intent: "mission", skill: "createMission", result: planMission(value) };
  if (kind === "confirm") return { intent: "missionctl", skill: "decideMission", result: controlMission(value.approve) };
  if (kind === "code") return { intent: "coding", skill: "analyzeCode", result: checkCode(value, pack) };
  if (kind === "error") {
    const finding = explainError(value);
    const result = finding ? explained(finding) : { text: "Pesan error itu belum ada di catatan gue. Tempel potongan kode di baris yang disebut, biar gue cek strukturnya.", ask: "code" };
    return { intent: "problem", skill: "explainError", result };
  }
  const command = kind === "timer" ? { tool: "timer", ...value } : { tool: kind, value };
  // Jangan buka panel di tengah obrolan; daftarnya sudah tampil di chat.
  const { action: ignored, ...result } = runTool(command);
  return { intent: "tool", skill: "runTool", result };
}

// Baris hasil yang enak dibaca: aljabar tidak jadi "= … =", persen tidak tampil sebagai (20/100)*.
function mathLine(c) {
  if (c.meta?.type === "aljabar") return `${c.expression} → ${c.meta.v} = ${c.meta.fraction ? `${c.meta.fraction} ≈ ${c.result}` : c.result}`;
  if (!c.meta?.percents?.length) return `${c.expression} = ${c.formattedResult}`;
  const big = (s) => s.replace(/(?<![\d.,])\d{4,}(?![\d.])/g, (n) => Number(n).toLocaleString("id-ID"));
  return `${big(pretty(c.expression.replace(/\((\d+(?:\.\d+)?)\/100\)\*/g, "$1% × ")))} = ${big(c.formattedResult)}`;
}

function answer(intent, input, pack, voice, mode) {
  switch (intent) {
    case "mission": {
      const key = findMission(input);
      return key ? planMission(key) : { ask: "mission" };
    }
    case "missionctl":
      return controlMission(!/^batal/i.test(input));
    case "item":
      return runItem(detectItem(input), recall("daftar"));
    case "context":
      return { text: describeContext() };
    case "tool":
      return runTool(detectTool(input));
    case "knowledge": {
      const hit = !findTopic(input) && findAtlas(input, memory.turns.at(-1)?.intent);
      if (hit) return { text: composeAnswer(hit, mode), entities: { topik: hit.concept.topic }, extras: { atlas: { konsep: hit.concept.id, skor: hit.score, detail: hit.depth } } };
      return { text: FACTS[findTopic(input)], entities: { topik: findTopic(input) } };
    }
    case "opinion_followup":
      return opinionReply(detectOpinion(input), mode);
    case "math_help_request":
      return { text: MATH_HELP[mode] };
    case "workshop": {
      const example = /neon/i.test(input) ? "neon" : /counter/i.test(input) ? "counter" : /kartu/i.test(input) ? "kartu" : undefined;
      return { text: "Workshop gue buka. Ubah kodenya, terus pencet Run aman (atau Run interaktif buat yang butuh klik).", action: { type: "workshop", example } };
    }
    case "learn": {
      const subject = /html|css/i.test(input) ? "web" : /coding/i.test(input) ? "javascript" : Object.keys(SUBJECTS).find((key) => input.toLowerCase().includes(key));
      return { text: "Gas, kita belajar sambil praktik. Academy gue buka.", action: { type: "academy", subject }, entities: { mapel: SUBJECTS[subject] } };
    }
    case "explain": {
      const last = state.lastMath;
      return { text: last ? `Langkahnya:\n${last.steps.join("\n") || last.expression}\nHasil akhir: ${last.formattedResult}` : "Belum ada hitungan yang bisa gue jelasin. Kirim soalnya dulu." };
    }
    case "realtime":
      return { text: realtimeReply(detectRealtime(input), mode) };
    case "explained":
      return { text: explanationReply(detectExplanation(input), mode) };
    case "score":
      return { text: scoreReply(detectScore(input), mode) };
    case "analogy_topic": {
      const previous = memory.turns.at(-1);
      const missed = previous?.intent === "unknown" ? `“${previous.user.slice(0, 80)}” belum ada di Atlas, jadi gue nggak mau ngarang analoginya. ` : "Gue belum tau topik yang mana. ";
      return { text: `${missed}Analogi buat apa nih? Tanya topiknya dulu, misal “kenapa langit biru?”, terus minta analoginya.` };
    }
    case "vault":
{
      const command = detectVault(input);
      const before = loadProfile().facts;
      let text = runVault(command, voice.vault);
      if (command.type === "wipe") {
        const vaultText = text;
        const local = wipeBrain();
        const done = (wipePending() ? wipeSettled() : Promise.resolve([])).then((late) => {
          const failed = [...(local ? [] : ["Persistent Brain"]), ...late];
          return { ok: !failed.length, failed, text: failed.length ? `⚠️ Penghapusan BELUM berhasil semua. Masih mungkin tersimpan: ${failed.join(", ")}.` : vaultText };
        });
        return { text: wipePending() ? PENDING : text, action: { type: "brain-wipe", done } };
      }
      else if (command.type === "forget") {
        const kept = loadProfile().facts.map((f) => f.value);
        const gone = before.map((f) => f.value).filter((v) => !kept.includes(v));
        const needles = [forgetTarget(command.target), ...gone].map((t) => t.toLowerCase()).filter((t) => t.length >= 3);
        const hit = (t) => needles.some((n) => String(t ?? "").toLowerCase().includes(n));
        forgetMemory(hit);
        forgetEntities(hit);
        if (forgetTurns([forgetTarget(command.target), ...gone]) && text === voice.vault.notFound) text = voice.vault.forgot;
      } else if (command.type === "save") saveBrain();
      else if (command.type === "list") text += describeBrain();
      return { text };
    }
    case "brain":
      return /^(export|ekspor)/i.test(input)
        ? { text: "Gue siapin file otak (riwayat ringkas, ingatan, mode). Simpan di tempat aman.", action: { type: "brain-export" } }
        : { text: "Pilih file otak lewat tombol di bawah. Isi otak sekarang bakal diganti.", action: { type: "brain-import" } };
    case "smalltalk": {
      const kind = detectSmalltalk(input);
      return { text: chooseNoRepeat(SMALLTALK[pack.id][kind], `smalltalk:${kind}`) };
    }
    case "chatty": {
      const chattyKind = detectChatty(input) ?? "gibberish";
      return { text: chooseNoRepeat(CHATTY_REPLIES[pack.id]?.[chattyKind] ?? CHATTY_REPLIES.badung[chattyKind], `chatty:${chattyKind}`) };
    }
    case "casual":
      return { text: casualReply(detectCasual(input, memory.turns.at(-1)?.intent), input, mode) };
    case "unknown": {
      if (!knowledgeReady()) return { text: "Atlas belum berhasil dimuat, jadi gue belum bisa cek topik ini. Coba kirim lagi pas koneksi stabil." };
      const near = nearMiss(input);
      return { text: unknownReply(input, atlasSize(), mode) + (near ? `\nYang ada di Atlas: “${near}”. Itu yang dimaksud?` : "") };
    }
    case "recall": {
      const turn = lastProblem();
      if (!turn) return { text: voice.nothing };
      const found = turn.findings.length ? `\n${formatFindings(turn.findings)}` : "";
      const quote = turn.user.length > 160 ? `${turn.user.slice(0, 160)}…` : turn.user;
      return { text: `${voice.recall}\n“${quote}”${found}` };
    }
    case "followup": {
      const last = state.lastMath;
      if (memory.focus.intent === "math" && last && /\b(lanjut|lanjutin|terus|trus)\b/i.test(input)) {
        const shown = last.meta?.type === "aljabar" ? `${last.expression}, ${last.meta.v} = ${last.result}` : `${pretty(last.normalizedExpression)} = ${last.formattedResult}`;
        return { text: `${voice.ack} Hitungan terakhir: ${shown}. Mau langkahnya (ketik "caranya?") atau kirim soal baru?` };
      }
      const text = followUp(pack, voice);
      // Kalau lanjutannya masih minta kode atau pesan error, tunggu jawabannya.
      const ask = text.endsWith(voice.needError) ? "error" : text.endsWith(voice.needCode) ? "code" : undefined;
      return { text, ask };
    }
    case "math": {
      const c = calculateMath(input);
      state.lastMath = c.ok ? buildLastMath(c, input) : null;
      state.mathError = c.ok ? null : c.error;
      if (!c.ok) return { text: `${pack.math.error}\n${c.error}`, entities: undefined };
      const core = mathLine(c);
      observe(`math:${core.replace(/\s/g, "")}`);
      let text = styleMath({ core, expression: c.expression, result: c.formattedResult }, { mode, label: pack.math.result, input, followsMath: memory.turns.at(-1)?.intent === "math" });
      if (asksSteps(input)) text += `\nLangkahnya:\n${c.steps.join("\n")}`;
      return { text, entities: c.ok ? { angka: c.result, satuan: c.unit } : undefined };
    }
    case "coding":
      return checkCode(input, pack);
    case "codeask":
      return { text: voice.needCode, ask: "code" };
    case "problem": {
      const known = explainError(input);
      return known ? explained(known) : { text: voice.needError, ask: "error" };
    }
    case "prank": {
      const prank = pickPrank(state.lastPick.prankIndex, input);
      state.lastPick.prankIndex = prank.index;
      return {
        text: `${pack.prank.intro} ${prank.title}\n${prank.description}\n\nSalin kode di bawah, simpan sebagai file HTML, lalu buka di browser. Efeknya lokal dan bisa ditutup.`,
        code: { label: prank.title, language: "html", content: prank.html }
      };
    }
    case "banter": {
      const match = detectBanter(input, pack, memory.turns.at(-1)?.intent);
      return { text: fill(chooseNoRepeat(match.replies, `banter:${match.key}`), pack) };
    }
    case "roasting":
      return { text: fill(chooseNoRepeat(pack.roasting, "roasting"), pack) };
    case "greeting":
      return { text: fill(chooseNoRepeat(pack.greeting, "greeting"), pack) };
    case "identity":
      return { text: pack.identity };
    case "thanks":
      return { text: chooseNoRepeat(voice.closing, "closing") };
    default: {
      if (isLikelyCapsLock(input)) return { text: chooseNoRepeat(pack.caps, "caps") };
      const keyword = keywordOf(input) ?? getKeyword(input);
      return { text: mirrorReply(keyword, mode), extras: { mirroredKeyword: keyword } };
    }
  }
}

const SKILLS = {
  math_help_request: "mintaSoal", self_banter: "guardReply", correction: "correctionReply",
  opinion_followup: "opinionReply", math_clarify: "Clarification Engine", math_followup: "Clarification Engine",
  math_misconception: "Doubt Resolver", math_clarify_offer: "Doubt Resolver", realtime: "Honest Fallback",
  mission: "createMission", missionctl: "decideMission", score: "scoreReply", explained: "explanationReply", analogy_topic: "Clarification Engine",
  tool: "runTool", knowledge: "FACTS", workshop: "openWorkshop", learn: "openAcademy", explain: "explainMath",
  vault: "runVault", recall: "lastProblem", followup: "followUp", math: "calculateMath", coding: "analyzeCode",
  codeask: "needCode", problem: "needError", prank: "pickPrank", banter: "detectBanter", roasting: "roasting",
  greeting: "greeting", identity: "identity", thanks: "closing", smalltalk: "SMALLTALK", chatty: "Chatty/Gibberish", fallback: "fallback",
  item: "runItem", brain: "Persistent Brain", casual: "casualReply", unknown: "unknownReply", context: "describeContext"
};
const LABELS = { score: "Nilai pribadi", explained: "Obrolan", analogy_topic: "Klarifikasi", realtime: "Info real-time", math_misconception: "Koreksi hitungan", math_clarify_offer: "Klarifikasi", math_clarify: "Klarifikasi", math_followup: "Klarifikasi", math_help_request: "Bantu hitung", self_banter: "Banter", correction: "Koreksi", opinion_followup: "Opini/Lanjutan", casual: "Obrolan", unknown: "Di luar Atlas", item: "Pocket OS", context: "Konteks", mission: "Misi", missionctl: "Misi", coding: "Cek Kode", codeask: "Coding", problem: "Masalah", explain: "Penjelasan", knowledge: "Info", learn: "Belajar", workshop: "Workshop", tool: "Pocket OS", fallback: "Belum paham", math: "Matematika", roasting: "Roasting", prank: "Prank", smalltalk: "Obrolan", chatty: "Obrolan singkat", greeting: "Sapaan", identity: "Identitas", banter: "Banter" };

// Satu pintu penghapusan untuk semua data. Semua dicoba dulu, baru dilaporkan mana yang gagal.
const PENDING = "Sedang menghapus data…";
const STORES = [["Memory Vault", resetProfile], ["catatan, tugas & timer", resetPocket], ["progres belajar", resetLearner], ["kode Workshop", resetDraft], ["riwayat misi", resetMissions], ["Persistent Brain", wipeBrain]];
export function wipeAll() {
  const failed = STORES.filter(([, reset]) => !reset()).map(([label]) => label);
  resetConversationState();
  const finish = (all) => {
    reportRemoval(all.length === 0);
    return { ok: all.length === 0, failed: all, text: wipeMessage({ ok: all.length === 0, failed: all }) };
  };
  // Status sukses/gagal baru diumumkan setelah backend async selesai.
  const done = wipePending() ? wipeSettled().then((late) => finish([...failed, ...late])) : Promise.resolve(finish(failed));
  return { ok: failed.length === 0, failed, done };
}

const wipeMessage = ({ ok, failed }) => ok
  ? "Ingatan, catatan, tugas, timer, progres belajar, kode Workshop, dan riwayat misi sudah dihapus."
  : `⚠️ Penghapusan BELUM berhasil semua. Masih mungkin tersimpan: ${failed.join(", ")}.\nCoba lagi, atau hapus data situs ini lewat pengaturan browser.`;

export const getSavedMode = () => loadProfile().preferences?.language ?? null;
export function saveMode(mode) {
  const profile = loadProfile();
  saveProfile({ ...profile, preferences: { language: normalizeMode(mode) } });
  saveBrain();
}

const classify = (text, pack) => resolveIntent(text, pack, memory.focus, memory.turns.at(-1)?.intent);

// Catat entitas dan pertanyaan tertunda dari satu hasil.
function settle(text, result) {
  trackText(text);
  for (const [type, value] of Object.entries(result.entities ?? {})) track(type, value);
  if (result.list) track("daftar", result.list);
  if (result.ask) expect(result.ask, result.tries);
}

const makeTrace = (input, understood, intent, rule, skill, language, memoryUsed, before) =>
  ({ input, intent, matchedRule: rule, skill, language, memoryUsed, ...(understood !== input ? { understood } : {}), state: `${before} → ${dialogState()}` });

// Data yang tidak masuk riwayat permanen.
const PRIVATE = ["vault", "brain", "tool", "item", "recall", "context"];

function saveSession() {
  const data = { ...snapshotMemory(), entities: snapshotEntities(), math: state.lastMath, atlas: snapshotAtlas(), pending: snapshotDialog() };
  // Sehabis hapus data isinya kosong; jangan bikin penyimpanan baru.
  if (data.turns.length || data.entities.length || data.pending) saveContext(data);
}

function restoreSession() {
  const saved = loadContext();
  if (!saved) return;
  restoreMemory(saved);
  restoreEntities(saved.entities);
  restoreAtlas(saved.atlas);
  restoreDialog(saved.pending, saved.at);
  // Trace disusun ulang dari soal aslinya, jadi penjelasannya sama persis dengan sebelum reload.
  const again = saved.math?.rawExpression ? calculateMath(saved.math.rawExpression) : null;
  state.lastMath = saved.math && { ...buildLastMath(again?.ok ? again : { ok: true, ...saved.math }, saved.math.rawExpression), timestamp: saved.math.timestamp };
}

// Impor langsung dipakai, tanpa reload.
export function importOtak(data) {
  if (!importBrain(data)) return false;
  resetConversationState();
  restoreContext();
  return true;
}

// Topik baru menggantikan yang lama; ganti obrolan total menghapusnya.
export function restoreContext() {
  if (!memory.turns.length) {
    for (const turn of recentTurns(8)) {
      remember(turn.u, turn.i ?? "fallback");
      if (["casual", "fallback"].includes(turn.i)) { seedTopic(keywordOf(turn.u)); seedConvo(turn.u); }
      else if (turn.i !== "opinion_followup") dropTopic();
    }
    restoreSession();
  }
  const saved = loadLedger();
  if (!saved || ledger.ref) return;
  setTopic(saved.ref, "restore", saved.unknown);
  ledger.used = [...saved.used];
}
// Normalisasi hanya dipakai kalau kalimat asli tidak kebaca jelas.
const LOOSE = new Set(["fallback", "unknown", "casual", "chatty"]);
function understand(original, pack) {
  const input = resolveContext(original, memory.turns.at(-1)?.intent);
  let found = { input, pair: classify(input, pack) };
  const plain = normalizeText(input);
  if (plain !== input.toLowerCase()) {
    const pair = classify(plain, pack);
    if (pair[1] === "CRISIS" || LOOSE.has(found.pair[0])) found = { input: plain, pair };
  }
  const [intent, rule] = found.pair;
  const free = rule === "CRISIS" || hasCodePayload(plain) ? null : route(plain, intent);
  if (free) return { input: plain, pair: [["ECHO", "GRAPH"].includes(free) && !isStatement(plain) ? intent : ({ SELF: "self_banter", BAMBU: "self_banter", KOREKSI: "correction" })[free] ?? "casual", free] };
  if ((intent === "fallback" || (intent === "casual" && !/lanjut|answer|self|activity|riddle|fun/.test(rule))) && isStatement(plain)) return { input: plain, pair: ["casual", "LEXICON"] };
  return found;
}
function devReply(input) {
  const name = input.match(/godot|gdscript|unity|roblox/i)?.[0];
  const honest = name ? `Jujur, ${name} belum ada di bank resep gue, jadi nggak mau ngarang. ` : "";
  const hint = /player|gerak/i.test(input) ? "\nCek cepat: fungsi update/physics kepanggil? Nama input cocok? Kecepatannya bukan nol?" : "";
  return { text: `${honest}Kirim detailnya: bahasa/framework, error log persis, dan potongan kodenya. Gue bisa bantu cek struktur dan typo umum (heuristik, bukan jalanin kodenya).${hint}` };
}
function updateLedger(input, intent, rule, result) {
  if (intent === "opinion_followup") { setTopic(result.extras.topicRef, intent); ledger.used = result.extras.usedAngles; return; }
  if (intent === "knowledge" && result.extras?.atlas) return setTopic({ topic: result.entities.topik, concept: result.extras.atlas.konsep }, intent);
  if (intent === "unknown") { const ref = topicOf(input); if (ref) setTopic(ref, intent, true); return; }
  if (["math", "coding", "knowledge", "prank", "learn"].includes(intent) || rule === "casual:sambung" || intent === "fallback") resetLedger();
}

// Konteks aktif: hitungan, konsep, atau temuan kode terakhir. Obrolan ringan dan jawaban
// "nggak tahu" tidak menghapusnya; ganti topik sungguhan (prank, opini, belajar, dst.) menghapus.
const SOFT = new Set(["fallback", "unknown", "casual", "chatty", "smalltalk", "greeting", "thanks", "banter", "roasting", "identity", "self_banter", "correction", "tool", "item", "context", "vault", "recall", "brain", "slot", "realtime", "score", "analogy_topic", "explained"]);
const MATH_TURNS = new Set(["math", "explain", "math_clarify", "math_followup", "math_misconception", OFFER]);
const SOFT_LIMIT = 5;
function findAnchor() {
  let skipped = 0;
  for (const turn of [...memory.turns].reverse()) {
    if (turn.intent === "followup") continue;
    // Pesan krisis memutus konteks: jangan lanjut membahas soal.
    if (turn.private && turn.intent === "smalltalk") return null;
    if (turn.findings.length) return { kind: "coding", turn };
    if (MATH_TURNS.has(turn.intent)) return { kind: "math", turn };
    if (turn.intent === "knowledge") return { kind: "knowledge", turn };
    if (!SOFT.has(turn.intent) || ++skipped > SOFT_LIMIT) return null;
  }
  return null;
}

function readClarification(input) {
  const anchor = findAnchor();
  if (!anchor) return null;
  const math = anchor.kind === "math" && Date.now() - (state.lastMath?.timestamp ?? 0) < 864e5 ? state.lastMath : null;
  const context = { kind: anchor.kind, result: math?.result };
  if (math) {
    const source = `${math.rawExpression} ${math.expression} ${math.orderedSteps.map((s) => s.description).join(" ")}`;
    const numbers = [...(source.replace(/(\d)\.(?=\d{3}\b)/g, "$1").match(/\d+(?:\.\d+)?/g) ?? []).map(Number), ...math.numbersInExpression, Number(math.result)];
    Object.assign(context, { category: math.kategoriSoal, source, numbers });
  }
  // Sudah ada pertanyaan baru yang belum terjawab: "kasih analogi" bukan lagi soal konsep lama.
  if (anchor.kind === "knowledge" && memory.turns.slice(memory.turns.lastIndexOf(anchor.turn) + 1).some((t) => t.intent === "unknown")) return null;
  const ask = (math && ((memory.turns.at(-1)?.intent === OFFER && answerOffer(input)) || detectGuess(input, math))) || detectClarify(input, context);
  return ask && { ask, anchor, math, error: anchor.kind === "math" ? state.mathError : null };
}

// Tawaran konfirmasi hanya tepat setelah giliran hitungan, dan tidak diulang dua kali beruntun.
const OFFERABLE = new Set([...LOOSE, "problem"]);
function findOffer(input, tone) {
  const last = memory.turns.at(-1)?.intent;
  if (!MATH_TURNS.has(last) || last === OFFER || Date.now() - (state.lastMath?.timestamp ?? 0) >= 864e5) return null;
  return offerContext(input, state.lastMath, tone);
}

function runTask(original, pack, mode) {
  const before = dialogState();
  // Koreksi saat ada misi menunggu = batalkan misinya.
  const cancelled = guardRule(original.toLowerCase()) === "KOREKSI" && pendingMission() ? decideMission(false) : null;
  const tone = mode === "jawa" ? "jawa" : mode === "sopan" ? (toneState.tone === "formal" ? "formal" : "sopan") : "santai";
  const found = classify(original, pack)[1] === "CRISIS" ? null : readClarification(original);
  const follow = found && (/^(doubt_resolve|offer_)/.test(found.ask.type) ? resolveDoubt(found.ask, found.math, tone) : clarify(found.ask, found.anchor, found, tone));
  if (follow) {
    // "jelaskan cara ngerjainnya" tetap tercatat sebagai penjelasan.
    if (follow.intent.startsWith("math_") && EXPLAIN.test(original)) follow.intent = "explain";
    observe(original.toLowerCase().replace(/\W+/g, " "));
    remember(original, follow.intent);
    // Angka terakhir tetap segar supaya "terus dikali 2" masih nyambung setelah bertanya.
    if (found.math) track("angka", found.math.result);
    const note = cancelled ? "Misi yang nunggu konfirmasi gue batalin. " : "";
    return { intent: follow.intent, text: note + follow.text, clarified: true, trace: { ...makeTrace(original, original, follow.intent, "CLARIFY", "Clarification Engine", mode, true, before), ...follow.info } };
  }
  const { input, pair: [intent, rule] } = understand(original, pack);
  const offer = OFFERABLE.has(intent) && rule !== "CRISIS" && findOffer(original, tone);
  if (offer) {
    remember(original, offer.intent);
    return { intent: offer.intent, text: offer.text, clarified: true, trace: { ...makeTrace(original, input, offer.intent, "CLARIFY_OFFER", "Doubt Resolver", mode, true, before), ...offer.info } };
  }
  if (rule === "CRISIS") markSerious();
  if (intent !== "math") observe(input.toLowerCase().replace(/\W+/g, " "));
  if (intent === "tool" && detectTool(input).tool === "wipe") {
    const outcome = wipeAll();
    return { intent, text: wipePending() ? PENDING : wipeMessage(outcome), action: { type: "wipe", done: outcome.done }, trace: makeTrace(original, input, intent, rule, "wipeAll", mode, false, before) };
  }
  const usedName = intent === "greeting" && Boolean(getName());
  const memoryUsed = input !== original || ["followup", "recall", "vault", "item", "context"].includes(intent) || usedName;
  const voice = getVoice(mode);
  const free = ["DADU","PILIH","FAKTA","NGELAMUN","SELF","BAMBU","KOREKSI","NGERTI","KLARIFIKASI","INTERJECT","GRAPH","ECHO"].includes(rule);
  const result = withQuestion(rule === "DEV_NATURAL" ? devReply(input) : free ? talk(rule, input, mode, memory.turns.at(-1)?.intent) : rule === "LEXICON" ? statementReply(input, mode) : answer(intent, input, pack, voice, mode), voice);
  if (intent === "vault" && detectVault(input).type === "wipe") resetContext();
  else {
    // Jawaban pengetahuan di luar Atlas membuat konsep Atlas lama tidak berlaku.
    if (intent === "knowledge" && !result.extras?.atlas) resetAtlas();
    remember(input, intent, result.extras?.findings, rule === "CRISIS" || PRIVATE.includes(intent));
    settle(input, result);
    // Obrolan bebas tidak menghapus ledger kecuali membuka topik baru.
    if (!free) updateLedger(input, intent, rule, result);
    else if (rule === "ECHO" || rule === "KOREKSI") resetLedger();
    if (["math","coding","knowledge","opinion_followup","prank","learn"].includes(intent)) dropTopic();
    saveLedger(ledger.ref ? { ref: ledger.ref, used: ledger.used, unknown: Boolean(ledger.lastUnknownTopic), at: Date.now() } : null);
  }
  const vibe = flavor(input, result, rule, intent, mode);
  if (cancelled) result.text = `Misi yang nunggu konfirmasi gue batalin. ${result.text}`;
  if (result.code && intent === "prank") result.code.preview = true;
  return { ...result, intent, trace: { ...makeTrace(original, input, intent, rule, rule === "ATLAS" ? "Knowledge Atlas" : SKILLS[intent], mode, memoryUsed, before), ...result.extras?.atlas, ...vibe, ledger: ledger.activeTopic ?? convo.topic ?? "-", ...(lexiconHit(input) && { kategori: `${lexiconHit(input).word} → ${lexiconHit(input).kategori}` }) } };
}

// null kalau pesan ini bukan jawaban atas pertanyaan yang tertunda.
function runAnswer(input, pack, mode) {
  const before = dialogState();
  const reply = takeAnswer(input, (text) => classify(text, pack));
  if (!reply) return null;
  const voice = getVoice(mode);
  const filled = fillSlot(reply, input, pack, voice);
  const result = withQuestion(filled.result, voice);
  remember(input, filled.intent, result.extras?.findings);
  settle(input, result);
  return { ...result, intent: filled.intent, trace: makeTrace(input, input, filled.intent, `State Machine: jawaban ${reply.kind}`, filled.skill, mode, true, before) };
}

function splitAnd(part, pack) {
  const pieces = part.split(AND);
  if (pieces.length < 2 || ["note", "tasks"].includes(detectTool(part)?.tool)) return [part];
  const intents = pieces.map((p) => classify(p, pack)[0]);
  // "petir dan guntur" itu satu topik Atlas, bukan dua pertanyaan.
  const topics = pieces.map((p) => findAtlas(p)?.concept.id);
  if (topics[0] && topics.every((id) => id === topics[0])) return [part];
  // "error dan bug" itu satu keluhan, bukan dua tugas.
  return intents.every((i) => COMMANDS.has(i)) && intents.some((i) => i !== "problem") ? pieces : [part];
}

function planTasks(input, pack) {
  const rule = classify(input, pack)[1];
  if (rule === "CRISIS" || rule === "MISSIONS" || readClarification(input)) return [input];
  const parts = hasCodePayload(input) ? splitTasks(input) : splitTasks(input).flatMap((p) => splitAnd(p, pack));
  if (parts.length < 2) return [input];
  // "hitung 2+2 terus dikali 3": sambungan hitungan dihitung sebagai tugas kalau angkanya memang akan ada.
  const intents = [];
  for (const part of parts) {
    const chained = isMathContinuation(part) && (recall("angka", 3) !== null || intents.includes("math"));
    intents.push(chained ? "math" : readClarification(part) ? "explain" : classify(part, pack)[0]);
  }
  if (hasCodePayload(input)) {
    // Kode hanya boleh di bagian pertama; sisanya harus perintah yang dikenal.
    const ok = intents[0] === "coding" && parts.slice(1).every((p, i) => !hasCodePayload(p) && RUNNABLE.has(intents[i + 1]));
    return ok ? parts : [input];
  }
  return intents.filter((i) => RUNNABLE.has(i)).length >= 2 ? parts : [input];
}

export function proses(userText, mode = "badung") {
  const input = String(userText ?? "").trim();
  const pack = getLangPack(mode);

  if (!input) {
    return makeResponse(pack.emptyMessage, state.topikTerakhir);
  }

  state.totalMsg += 1;
  state.micin = Math.min(10, Math.floor(state.totalMsg / 3));
  nextTurn();
  ageLedger();

  const answered = runAnswer(input, pack, normalizeMode(mode));
  const tasks = answered ? [input] : planTasks(input, pack);
  const results = answered ? [answered] : tasks.slice(0, MAX_TASKS).map((task) => runTask(task, pack, normalizeMode(mode)));
  // Hanya pertanyaan terakhir yang ditunggu; yang sebelumnya diberi tahu supaya jawabannya tidak nyasar.
  for (const skipped of results.filter((r) => r.ask && r.ask !== "confirm").slice(0, -1)) {
    skipped.text = "Bagian ini masih butuh jawaban. Ulangi setelah pertanyaan di bawah beres, biar nggak ketuker.";
  }
  const last = results.at(-1);
  let text = last.text;
  if (results.length > 1) {
    text = results.map((r, i) => `🧩 ${i + 1} · ${LABELS[r.intent] ?? r.intent}\n${r.text}`).join("\n\n");
    if (tasks.length > MAX_TASKS) text += `\n\n(Maksimal ${MAX_TASKS} tugas per pesan; sisanya belum dijalankan.)`;
  }
  text = vary(text, normalizeMode(mode), results.some((r) => r.trace.matchedRule === "CRISIS"));
  const code = results.find((r) => r.code)?.code ?? null;
  const intent = results.length > 1 ? "multi" : last.intent;
  const topic = ["followup", "recall", "multi"].includes(intent) ? memory.focus.intent : intent;

  // Perintah data dan pesan krisis tidak masuk riwayat permanen.
  if (!results.some((r) => PRIVATE.includes(r.intent) || r.trace.matchedRule === "CRISIS")) recordTurn(input, text, last.entities?.topik ?? keywordOf(input), last.intent);

  if (!results.some((r) => r.trace.matchedRule === "CRISIS")) saveSession();

  return makeResponse(text, topic, code, { ...last.extras, clarified: results.some((r) => r.clarified), intent, actions: results.map((r) => r.action).filter(Boolean), trace: results.map((r) => r.trace) });
}
