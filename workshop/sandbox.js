// Kode pengguna dijalankan di iframe sandbox tanpa same-origin dan tanpa jaringan.
import { read, write, remove, isObj, isStr } from "../core/store.js";
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; form-action 'none'";
const CONSOLE = `for (const k of ["log","warn","error"]) console[k] = (...a) => parent.postMessage({ pandung: k, text: a.map(String).join(" ") }, "*");
addEventListener("error", (e) => console.error(e.message));`;

// Pratinjau mode aman: semua skrip (termasuk onclick di HTML) dimatikan. Dipakai bersama sandbox tanpa izin apa pun.
export function buildStaticDoc({ html, css }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data: blob:; form-action 'none'"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css.replace(/<\/style/gi, "<\\/style")}</style></head><body>${html}</body></html>`;
}

export function buildDoc({ html, css, js }, capture = true) {
  return `<!doctype html><html><head><meta charset="utf-8">${capture ? `<meta http-equiv="Content-Security-Policy" content="${CSP}">` : ""}<meta name="viewport" content="width=device-width, initial-scale=1"><style>${css.replace(/<\/style/gi, "<\\/style")}</style></head><body>${html}<script>${capture ? CONSOLE : ""}<\/script><script>${js.replace(/<\/script/gi, "<\\/script")}<\/script></body></html>`;
}

export const EXAMPLES = {
  neon: { html: '<button id="neon">Tombol Neon</button>', css: "body{background:#0f0f10;display:grid;place-items:center;height:90vh}\nbutton{background:none;color:#4ade80;border:2px solid #4ade80;padding:14px 24px;border-radius:12px;box-shadow:0 0 16px #4ade80}", js: 'document.querySelector("#neon").onclick = () => console.log("Neon menyala");' },
  counter: { html: '<button id="b">Klik: 0</button>', css: "body{font-family:sans-serif;padding:20px;background:#fff}", js: 'let n = 0;\nconst b = document.querySelector("#b");\nb.onclick = () => { b.textContent = "Klik: " + ++n; console.log(n); };' },
  kartu: { html: '<div class="kartu"><h2>Pandung</h2><p>Panda lokal.</p></div>', css: "body{font-family:sans-serif;background:#eee;padding:20px}\n.kartu{background:#fff;padding:20px;border-radius:16px;box-shadow:0 8px 24px #0002}", js: "" }
};

// Hanya menebak pola (kondisi berisi konstanta saja). Loop tanpa henti lain tetap bisa lolos.
export const RISKY_LOOP = /while\s*\((?:true|[\s\d!=<>+\-*\/%&|^~().])+\)|for\s*\([^;)]*;\s*(?:(?:true|1)\s*)?;/;

export const TEMPLATES = {
  portfolio: { html: '<header><h1>Nama Lu</h1><p>Web developer pemula</p></header>\n<section><h2>Karya</h2><div class="kartu">Project 1</div></section>\n<footer>Kontak: email@contoh.com</footer>', css: "body{font-family:sans-serif;margin:0;padding:24px;background:#fff;color:#111}\n.kartu{padding:16px;border-radius:12px;box-shadow:0 4px 16px #0002}", js: "" },
  landing: { html: '<main><h1>Judul Produk</h1><p>Satu kalimat penawaran.</p><button id="cta">Coba sekarang</button></main>', css: "body{font-family:sans-serif;text-align:center;padding:48px 16px;background:#fff}\nbutton{padding:14px 24px;border:0;border-radius:12px;background:#111;color:#fff}", js: 'document.querySelector("#cta").onclick = () => console.log("CTA diklik");' },
  game: { html: '<h1>Tebak 1-10</h1><input id="n" type="number"><button id="b">Tebak</button><p id="o"></p>', css: "body{font-family:sans-serif;padding:24px;background:#fff}", js: 'const secret = 1 + Math.floor(Math.random() * 10);\ndocument.querySelector("#b").onclick = () => {\n  const raw = document.querySelector("#n").value.trim();\n  const n = Number(raw);\n  document.querySelector("#o").textContent = raw === "" ? "Isi angka dulu" : !Number.isInteger(n) || n < 1 || n > 10 ? "Masukkan angka bulat 1-10" : n === secret ? "Benar!" : n < secret ? "Kekecilan" : "Kegedean";\n};' }
};

const DRAFT_KEY = "pandung.workshop.v1";
const repair = (d) => isObj(d) ? { ...d, ...Object.fromEntries(["html", "css", "js"].map((k) => [k, isStr(d[k]) ? d[k] : ""])) } : null;
export const loadDraft = () => read(DRAFT_KEY, repair) ?? { ...EXAMPLES.neon };
export const saveDraft = (draft) => write(DRAFT_KEY, draft);
export const resetDraft = () => remove(DRAFT_KEY);

// Kode contoh bawaan boleh langsung dijalankan tanpa konfirmasi.
export const isBuiltIn = ({ html, css, js }) => [...Object.values(EXAMPLES), ...Object.values(TEMPLATES)]
  .some((t) => t.html === html && t.css === css && t.js === js);

export const LOG_LIMIT = 100;
export const TEXT_LIMIT = 500;

// JS tanpa DOM dijalankan di Worker (thread terpisah) di dalam iframe sandbox, jadi bisa dimatikan paksa.
// Batas di dalam Worker cuma sopan santun (kode pengguna bisa memanggil postMessage langsung),
// jadi batas yang sebenarnya ditegakkan di sisi penerima: lewat batas, Worker dimatikan.
export function buildWorkerDoc(js, ms = 3000) {
  const prelude = `(() => { let n = 0; const send = postMessage.bind(self); for (const k of ["log","warn","error"]) console[k] = (...a) => { n++; if (n <= ${LOG_LIMIT}) send({ pandung: k, text: a.map(String).join(" ").slice(0, ${TEXT_LIMIT}) }); else if (n === ${LOG_LIMIT + 1}) send({ pandung: "warn", text: "Log dibatasi ${LOG_LIMIT} baris; sisanya dibuang." }); }; })();\n`;
  const source = JSON.stringify(prelude + js).replace(/</g, "\\u003c");
  return `<!doctype html><meta http-equiv="Content-Security-Policy" content="${CSP}; worker-src blob:"><script>
const say = (pandung, text) => parent.postMessage({ pandung, text }, "*");
const w = new Worker(URL.createObjectURL(new Blob([${source}], { type: "text/javascript" })));
let received = 0, stopped = false;
const stop = (text) => { if (stopped) return; stopped = true; clearTimeout(timer); w.terminate(); say("info", text); };
const relay = (kind, text) => {
  if (stopped) return;
  if (++received > ${LOG_LIMIT + 1}) return stop("Worker dihentikan: terlalu banyak pesan.");
  say(kind, typeof text === "string" ? text.slice(0, ${TEXT_LIMIT}) : "[bukan teks]");
};
w.onmessage = (e) => relay(["log", "warn", "error"].includes(e.data?.pandung) ? e.data.pandung : "log", e.data?.text);
w.onerror = (e) => { e.preventDefault(); relay("error", e.message); };
const timer = setTimeout(() => stop("Worker dihentikan (batas ${ms / 1000} detik)."), ${ms});
<\/script>`;
}
