// Memori ringan: empat giliran terakhir dan fokus obrolan.
const MAX_TURNS = 4;
// Topik utama menimpa fokus; obrolan ringan hanya mengisi fokus yang masih kosong.
const TOPICAL = new Set(["coding", "codeask", "problem", "math", "prank"]);
const LIGHT = new Set(["banter", "roasting", "identity", "fallback"]);
const blank = () => ({ intent: null, entity: null, lastQuestion: null, findings: [] });

const PROBLEMS = new Set(["coding", "codeask", "problem"]);

// `problem` bertahan sampai diganti masalah baru, sama seperti fokus.
export const memory = { turns: [], focus: blank(), problem: null };

export function remember(userText, intent, findings) {
  const pattern = intent === "coding" ? /\b[\w.-]+\.(js|html|css|py|kt)\b/i : /\b[\w.-]+\.(js|html|css|py|kt)\b|\b\w+\(\)/i;
  const entity = userText.match(pattern)?.[0] ?? null;
  const turn = { user: userText, intent, entity, findings: findings ?? [] };
  memory.turns.push(turn);
  if (PROBLEMS.has(intent)) memory.problem = turn;
  if (memory.turns.length > MAX_TURNS) memory.turns.shift();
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
