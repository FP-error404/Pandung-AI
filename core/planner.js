// Memecah satu pesan menjadi maksimal tiga tugas berdasarkan kata pemisah eksplisit.
const SEPARATOR = /\s*(?:,\s*)?\b(?:sekalian|lalu|terus|habis itu|abis itu|setelah itu|dan juga|kemudian)\b[,\s]*/i;
export const RUNNABLE = new Set(["math", "explain", "roasting", "prank", "smalltalk", "greeting", "identity", "banter",
  "coding", "codeask", "problem", "knowledge", "learn", "workshop", "tool", "item", "context"]);
export const MAX_TASKS = 3;
// "dan" biasa hanya dipecah kalau semua sisinya perintah.
export const COMMANDS = new Set(["math", "explain", "roasting", "prank", "workshop", "tool", "learn", "knowledge", "codeask", "problem", "item"]);
export const AND = /\s+dan\s+/i;

export const splitTasks = (text) => text.split(SEPARATOR).map((part) => part.trim()).filter(Boolean);
