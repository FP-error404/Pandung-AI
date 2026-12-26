import { GRAPH, TWISTS } from "../data/topic-graph.js";
import { CARE, FACTS, MOODS, REASONS } from "../data/chaos-bank.js";
import { ASKS } from "../data/lexicon-id.js";
import { lexiconHit } from "./statement.js";
import { guardRule, guardReply, correctionReply } from "./guard.js";
import { compose, any } from "../core/composer.js";
import { ledger } from "../core/context.js";

const fresh = () => ({ topic: null, key: null, used: [], idle: 0, last: "", repeat: 0, turn: 0, mood: "santuy", nextMood: 5, lastChaos: -9 });
export let convo = fresh();
export const resetConvo = () => { convo = fresh(); };
export const dropTopic = () => Object.assign(convo, { topic: null, key: null, used: [], idle: 0 });

const SKIP = new Set("pandung panda bukan gitu salah batal cancel kok aku gue gua lu kamu saya tadi baru lagi abis habis udah mau pengen beli liat lihat punya dapet nemu ada itu ini yang biar buat sama di ke dari nih dong sih bre aja banget terus juga soal tentang cerita kemarin sekarang besok pagi siang malam hari lalu dan atau tapi karena kalau kalo si sang seekor sebuah baca main nonton makan minum".split(" "));
const ATTRS = new Set("second bekas irit murah mahal rusak oren lemot gede kecil".split(" "));
const keyOf = (w) => Object.keys(GRAPH).find((k) => GRAPH[k].keys.split(" ").includes(w));

// Entitas utama: benda yang dikenal topic graph menang; kalau tidak, kata isi pertama.
export function extract(text) {
  const words = text.toLowerCase().match(/[a-z]{3,}/g) ?? [];
  const content = words.filter((w) => !SKIP.has(w) && !ATTRS.has(w));
  const main = content.find((w) => keyOf(w) && !["uang", "warung"].includes(keyOf(w))) ?? content[0];
  return main ? { main, key: keyOf(main), attrs: words.filter((w) => ATTRS.has(w)) } : null;
}

const INTERJECT = /^(?:o+h+|oh gitu|gitu ya|gitu|hm+|hah|(?:wk){2,}[wk]*|(?:(?:wk){2,}[wk]* )?bener juga|anjir|gila|masa|masa sih|masa iya|beneran|serius|yaudah|sip|oke|lah kok|aduh|yaelah)$/;
const NEXT = /^(?:terus|terus apa|trus|kok gitu|kok bisa|emang|contohnya|beneran|lanjut)$/;
// Pertanyaan, koreksi, atau instruksi: tanpa bumbu absurd.
const CLEAR = /\?|\b(bukan|salah|batal|tolong|bantu\w*|jelasin|hitung|cek|serius)\b/i;
const SERIOUS = /\b(mati|meninggal|sakit|opname|kecelakaan|dipecat|putus|sedih|nangis|kehilangan|ditipu|kemalingan)\b/;
const plain = (t) => t.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

export function seedConvo(text) {
  const found = extract(text);
  if (found?.key) Object.assign(convo, { topic: found.main, key: found.key, used: [], idle: 0 });
}

// Aturan obrolan bebas. null = biarkan aturan lama yang menjawab.
export function route(input, intent) {
  const t = plain(input);
  // Perintah dan hitungan yang jelas tidak boleh ditimpa obrolan bebas.
  if (["math", "coding", "tool", "item", "vault", "brain", "mission", "missionctl", "explain", "knowledge", "math_help_request", "prank", "recall", "realtime", "score", "analogy_topic", "explained", "greeting"].includes(intent)) return null;
  const guarded = guardRule(t);
  if (guarded) return guarded;
  if (/^(lempar dadu|roll|undi nasib)$/.test(t)) return "DADU";
  if (/^pilih .+ atau .+/.test(t)) return "PILIH";
  if (/^(spill fakta|fakta unik)/.test(t)) return "FAKTA";
  if (/^(pandung )?lagi ngelamun$/.test(t)) return "NGELAMUN";
  if (/\b(kamu|lu|lo) (gak|ga|nggak) (ngerti|paham)\b/.test(t)) return "NGERTI";
  if (ledger.ref?.myth && /\b(kirain|jadi)\b.*\b(mitos|beneran|ada|nyata)\b/.test(t)) return "KLARIFIKASI";
  const topic = convo.topic ?? ledger.activeTopic;
  if (topic && INTERJECT.test(t) && !(ledger.ref && NEXT.test(t))) return "INTERJECT";
  const loose = ["fallback", "casual", "chatty", "smalltalk"].includes(intent);
  if (convo.key && (NEXT.test(t) || (loose && t.split(" ").length <= 3 && /\b(dong|sih|aja|seru)\b/.test(t)))) return "GRAPH";
  const statement = intent === "fallback" || (intent === "casual" && /\b(baru|lagi|abis|tadi|biar)\b/.test(t) && !/\b(ngapain|apa|kenapa|gimana)\b/.test(t));
  if (statement && !input.includes("?") && t.split(" ").length >= 3 && extract(t)) return "ECHO";
  return null;
}

export function talk(rule, input, mode, previous) {
  const t = plain(input), santai = !["sopan", "jawa"].includes(mode), topic = convo.topic ?? ledger.activeTopic;
  let text, node, entity;
  if (rule === "DADU") { const n = 1 + Math.floor(Math.random() * 20); text = `🎲 Dadu d20 menggelinding... dapet ${n}! ${n > 14 ? "Semesta merestui." : n > 6 ? "Nasib lumayan, jangan ngelunjak." : "Mending rebahan dulu."}`; }
  else if (rule === "PILIH") { const m = input.match(/pilih\s+(.+?)\s+atau\s+(.+?)[?.!]*$/i); const one = m ? any([m[1], m[2]]) : "yang pertama"; text = `Gue pilih ${one}, ${any(REASONS)}.`; }
  else if (rule === "FAKTA") text = `Fakta receh panda: ${any(FACTS)}`;
  else if (rule === "NGELAMUN") text = `...hah? Iya, lagi ngelamun soal bambu raksasa. Micin Level: ${1 + Math.floor(Math.random() * 10)}/10.`;
  else if (rule === "SELF" || rule === "BAMBU") text = guardReply(rule, mode);
  else if (rule === "KOREKSI") { dropTopic(); text = correctionReply(previous, mode); }
  else if (rule === "NGERTI") text = "Jujur, sebagian belum nyantol di otak if-else gue. Kasih satu detail: bendanya apa, atau kejadiannya apa?";
  else if (rule === "KLARIFIKASI") text = ledger.ref.myth === "flat_earth" ? "Bumi-nya nyata bre, yang mitos itu klaim datarnya 😂" : `Topiknya nyata, yang dibahas mitos itu klaimnya soal ${ledger.activeTopic} 😂`;
  else if (rule === "INTERJECT") text = /masa|serius|beneran/.test(t) ? `Iya, soal ${topic} tadi serius. Gue cuma if-else, tapi jujur 😂 Bagian mana yang bikin ragu?` : `${any(["Nah kan 😎", "Hehe, gitu deh.", "Panda manggut-manggut.", "Iya, begitulah hidup.", "Sip, masuk catatan bambu."])} Mau lanjut bahas ${topic} atau ganti?`;
  else if (rule === "GRAPH") {
    const nodes = GRAPH[convo.key].nodes;
    const i = nodes.findIndex((_, n) => !convo.used.includes(n));
    if (i >= 0) convo.used.push(i);
    node = `${convo.key}.${i < 0 ? "twist" : i}`;
    text = `${NEXT.test(t) ? "" : `${input.replace(/\s+(dong|sih|aja)\b.*$/i, "")} ya, noted. `}${i < 0 ? any(TWISTS) : nodes[i]}`;
  } else {
    const found = extract(t);
    entity = [found.main, ...found.attrs].join(" ");
    if (SERIOUS.test(t)) text = any(CARE);
    else {
      const cat = lexiconHit(t);
      // Kata yang tidak dikenali sebagai benda/topik tidak dibeo dan tidak dijadikan topik obrolan.
      const known = Boolean(found.key || ASKS[found.main] || lexiconHit(found.main) || found.attrs.length)
        || new RegExp(`\\b(beli|punya|dapet|dapat|nemu|liat|lihat|pelihara) (?:\\w+ )?${found.main}\\b`).test(t);
      if (known) Object.assign(convo, { topic: found.main, key: found.key ?? null, used: [], idle: 0 });
      else { dropTopic(); entity = undefined; }
      const line = (found.attrs.length ? null : ASKS[found.main] ?? (cat?.word === found.main ? ASKS[cat.kategori] : null))?.[mode === "sopan" ? 1 : mode === "jawa" ? 2 : 0]?.replaceAll("{w}", found.main).replace(/^(Oh|Wah|Wih),\s*/, "");
      const label = known ? entity[0].toUpperCase() + entity.slice(1) : "";
      const core = !known ? (santai ? any(["Gue nyimak. Ceritain dikit lagi dong.", "Panda dengerin. Lanjutin aja.", "Belum gue tangkep banget maksudnya. Jelasin dikit lagi dong."]) : mode === "jawa" ? "Tak rungokne, Lur. Terusna." : "Baik, saya simak. Silakan dilanjutkan.")
        : line ? line : `${label}${santai ? any(["? Semoga kondisinya nggak bikin kaget 😂", "? Panda langsung pasang kuping.", "? Gue simak.", "? Cerita baru nih."]) : "."}`;
      // Tidak dikenali: satu kalimat jujur saja, tanpa pembuka dan bumbu.
      text = known ? compose(mode, CLEAR.test(input), core) : core;
    }
  }
  if (mode === "gaul") text = text.replace(/\bbre\b/g, "bestie").replace(/\blu\b/g, "lo");
  return { text, extras: { atlas: { ...(node && { node }), ...(entity && { entitas: entity }), ...(convo.topic && { activeTopic: convo.topic }) } } };
}

// Mood, chaos (hanya obrolan santai, cooldown 3 giliran), dan sadar pengulangan.
export function flavor(input, result, rule, intent, mode) {
  convo.turn += 1;
  const t = plain(input);
  convo.repeat = t === convo.last ? convo.repeat + 1 : 1;
  convo.last = t;
  const trigger = [["bambu", "lapar_bambu"], ["warung", "mode_warung_mak"], ["micin", "konspirasi_micin"], ["mager", "mager"]].find(([w]) => t.includes(w));
  if (trigger || convo.turn >= convo.nextMood) {
    convo.mood = trigger?.[1] ?? any(Object.keys(MOODS));
    convo.nextMood = convo.turn + 4 + Math.floor(Math.random() * 5);
  }
  let chaos = false;
  if (CLEAR.test(input) || rule === "KOREKSI") convo.lastChaos = convo.turn;
  const safe = ["ECHO", "GRAPH", "INTERJECT", "LEXICON"].includes(rule) && !SERIOUS.test(t) && !["sopan", "jawa"].includes(mode);
  if (safe && convo.turn - convo.lastChaos > 3 && Math.random() < 0.23) { result.text += `\n${MOODS[convo.mood]}`; convo.lastChaos = convo.turn; chaos = true; }
  if (convo.repeat >= 3 && !["math", "coding", "knowledge"].includes(intent) && rule !== "CRISIS") result.text = `Ini udah ${convo.repeat}x pesan yang sama lho 👀\n${result.text}`;
  if (convo.topic && ++convo.idle > 5) dropTopic();
  return { mood: convo.mood, chaos: chaos ? "aktif" : convo.turn - convo.lastChaos <= 3 ? "cooldown" : "siaga" };
}
