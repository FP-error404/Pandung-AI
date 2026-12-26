// Jaringan dulu supaya update masuk; cache dipakai saat offline.
const CACHE = "pandung-v6.7.8";
const FILES = ["./", "index.html", "style.css", "manifest.webmanifest", "academy/academy.js", "core/brain.js", "core/clarify.js", "core/misconception.js", "core/slips.js", "core/trace.js", "core/reasons.js", "data/myth-bank.js", "skills/guard.js", "data/tone-rules.js", "data/tone-packs.js", "core/tone.js", "core/auto.js", "data/chaos-bank.js", "data/topic-graph.js", "core/composer.js", "skills/echo.js", "data/lexicon-id.js", "core/normalize.js", "skills/statement.js", "skills/opinion.js", "core/context.js", "core/dialog.js", "core/engine.js", "core/entities.js", "core/intent.js", "core/knowledge.js", "knowledge/manifest.json", "knowledge/packs/science-core.json", "core/memory.js", "core/mission.js", "core/personality.js", "core/planner.js", "core/profile-memory.js", "core/store.js", "core/voice.js", "icons/icon-192.png", "icons/icon-512.png", "langs/id_badung.js", "langs/id_gaul.js", "langs/id_sopan.js", "langs/jawa.js", "skills/banter.js", "skills/chatty.js", "skills/casual.js", "skills/coding.js", "skills/errors.js", "skills/knowledge.js", "skills/math.js", "skills/prank.js", "skills/realtime.js", "skills/nilai.js", "skills/greeting.js", "skills/smalltalk.js", "tools/pocket.js", "ui/panels.js", "workshop/sandbox.js"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys()
  .then((keys) => Promise.all(keys.filter((k) => k.startsWith("pandung-") && k !== CACHE).map((k) => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
