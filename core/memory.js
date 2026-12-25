// Memori ringan: delapan giliran terakhir dan fokus obrolan.
const MAX_TURNS = 8;
// Topik utama menimpa fokus; obrolan ringan hanya mengisi fokus yang masih kosong.
const TOPICAL = new Set(["coding", "codeask", "problem", "math", "prank", "knowledge"]);
const LIGHT = new Set(["banter", "roasting", "identity", "fallback"]);
const blank = () => ({ intent: null, entity: null, lastQuestion: null, findings: [] });

const PROBLEMS = new Set(["coding", "codeask", "problem"]);

// `problem` bertahan sampai diganti masalah baru, sama seperti fokus.
export const memory = { turns: [], focus: blank(), problem: null };

export function remember(userText, intent, findings, hidden = false) {
  const pattern = intent === "coding" ? /\b[\w.-]+\.(js|html|css|py|kt)\b/i : /\b[\w.-]+\.(js|html|css|py|kt)\b|\b\w+\(\)/i;
  const entity = userText.match(pattern)?.[0] ?? null;
  const turn = { user: userText, intent, entity, findings: findings ?? [], private: hidden };
  memory.turns.push(turn);
  if (PROBLEMS.has(intent)) memory.problem = turn;
  if (memory.turns.length > MAX_TURNS) memory.turns.shift();
  if (hidden) return;
  if (!TOPICAL.has(intent) && !(LIGHT.has(intent) && !TOPICAL.has(memory.focus.intent))) return;
  memory.focus = {
    intent,
    entity,
    lastQuestion: userText,
    findings: findings ?? []
  };
}

export const lastProblem = () => memory.problem;

export function resetMemory() {
  memory.turns = [];
  memory.focus = blank();
  memory.problem = null;
}

const pack = (t) => t && { user: t.user ?? t.lastQuestion, intent: t.intent, entity: t.entity, findings: t.findings };
export const snapshotMemory = () => ({ turns: memory.turns.filter((t) => !t.private).map(pack), focus: memory.focus.intent ? pack(memory.focus) : null, problem: pack(memory.problem) });
export function restoreMemory({ turns, focus, problem }) {
  memory.turns = turns.slice(-MAX_TURNS);
  memory.problem = problem;
  memory.focus = focus ? { intent: focus.intent, entity: focus.entity, lastQuestion: focus.user, findings: focus.findings } : blank();
}
// "lupakan ..." juga harus membersihkan memori halaman, supaya tidak tersimpan ulang.
export function forgetMemory(hit) {
  memory.turns = memory.turns.filter((t) => !hit(t.user));
  if (hit(memory.focus.lastQuestion)) memory.focus = blank();
  if (hit(memory.problem?.user)) memory.problem = null;
}
