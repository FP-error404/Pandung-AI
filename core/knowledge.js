// Loader Knowledge Atlas. Data di memori; salinan offline ada di Cache API (service worker).
// Sengaja tidak menulis localStorage supaya "hapus semua data" tetap bersih.
const fetchJson = async (path) => {
  const res = await fetch(new URL(`../knowledge/${path}`, import.meta.url));
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return res.json();
};
let concepts = [], pending = null, ready = false;
export const getConcepts = () => concepts;
export const knowledgeReady = () => ready;
export function loadKnowledge(read = fetchJson) {
  pending ??= (async () => {
    const { packs } = await read("manifest.json");
    // Satu pack rusak tidak boleh mematikan yang lain.
    const loaded = await Promise.allSettled(packs.map((p) => read(p.file)));
    concepts = loaded.flatMap((r) => r.value?.concepts ?? []).filter((c) => c?.id && c.aliases?.length && c.facts?.length && c.explanation?.simple && c.explanation.detailed);
    if (loaded.some((r) => r.status === "rejected")) pending = null;
    return (ready = concepts.length > 0);
  })().catch(() => { pending = null; return false; });
  return pending;
}
