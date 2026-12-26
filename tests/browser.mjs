// Tes UI di Chromium. Opsional: butuh Playwright (npm i -D playwright && npx playwright install chromium).
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { extname, join, normalize } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webmanifest": "application/manifest+json", ".json": "application/json" };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^[/\\]+/, "") || "index.html";
  try {
    const body = await readFile(join(ROOT, path));
    res.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const url = `http://127.0.0.1:${server.address().port}/`;

let fail = 0;
const check = (ok, label) => { if (!ok) fail++; console.log(ok ? "OK  " : "GAGAL", label); };
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await context.newPage();
page.setDefaultTimeout(8000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

const say = async (text) => {
  await page.fill("#message-input", text);
  const count = await page.locator(".message-bot").count();
  await page.press("#message-input", "Enter");
  await page.waitForFunction((n) => document.querySelectorAll(".message-bot").length > n, count);
  return page.locator(".message-bot .message-text").last().innerText();
};
const closeDialog = async () => { if (await page.locator("dialog[open]").count()) await page.click("dialog[open] .panel-head > .copy-button"); };
const btn = (name) => page.locator("dialog[open]").getByRole("button", { name, exact: true });
const logText = () => page.locator("dialog[open] .panel-body .trace-box").first().innerText();
const fillCode = async ({ html = "", css = "", js = "" }) => {
  const areas = page.locator("dialog[open] textarea");
  for (const [i, value] of [html, css, js].entries()) await areas.nth(i).fill(value);
};
const waitLog = (part) => page.waitForFunction((p) => document.querySelector("dialog[open] .panel-body .trace-box")?.innerText.includes(p), part, { timeout: 8000 }).then(() => true, () => false);

try {
  await page.goto(url);
  await page.waitForSelector(".message-bot");

  // Math wrapper dan chatty/gibberish harus tersambung sampai UI.
  check((await say("3+3 berapa oy?")).includes("= 6"), "UI math wrapper: 3+3 berapa oy?");
  for (const text of ["oy", "tiktik", "wkwk"]) {
    check(!(await say(text)).includes("butuh petunjuk lagi"), `UI chatty: ${text}`);
  }

  // Obrolan multi-giliran
  check((await say("pasang timer")).includes("Timer berapa lama"), "bertanya durasi timer");
  await say("25 menit");
  await page.waitForSelector(".timer-bar:not([hidden])");
  check((await page.locator(".timer-bar").innerText()).includes("2"), "timer tampil");
  await say("hitung 25 x 4");
  check((await say("terus dibagi 5")).includes("= 20"), "hitungan bersambung");
  await page.locator(".message-bot").last().getByRole("button", { name: /Kok bisa/ }).click();
  check((await page.locator(".message-bot").last().locator(".trace-box").innerText()).includes("Dipahami sebagai: 100 / 5"), "Kok bisa menampilkan hasil resolver");

  // Misi: tanya jenis, lalu setujui lewat tombol panel
  await say("bantu gue bikin website");
  await say("1");
  await page.waitForSelector("dialog[open]");
  await btn("Jalankan").click();
  check((await page.locator("dialog[open]").innerText()).includes("Disiapkan"), "misi dijalankan dari panel");
  await closeDialog();

  // Workshop: default aman
  await page.locator(".tool-nav").getByRole("button", { name: /Workshop/ }).click();
  await fillCode({ html: '<p id="p">halo</p><img src="x" onerror="console.log(\'BOCOR\')"><button onclick="console.log(\'BOCOR\')">tes</button>', js: 'console.log("dari worker", 1 + 1)' });
  await btn("▶ Run aman (stop 3 dtk)").click();
  check(await waitLog("dari worker 2"), "Run aman: JS jalan di worker");
  const preview = page.frameLocator('dialog[open] iframe[title="Pratinjau tanpa skrip"]');
  await preview.getByRole("button", { name: "tes" }).click();
  await page.waitForTimeout(300);
  check((await preview.locator("#p").innerText()) === "halo" && !(await logText()).includes("BOCOR"), "Run aman: skrip di HTML tidak jalan");

  await fillCode({ js: "while (true) {}" });
  await btn("▶ Run aman (stop 3 dtk)").click();
  await page.waitForTimeout(500);
  const t0 = Date.now();
  await page.evaluate(() => 1);
  check(Date.now() - t0 < 1000, "loop tanpa henti tidak membekukan halaman");
  check(await waitLog("batas 3 detik"), "loop dimatikan setelah 3 detik");

  await fillCode({ js: 'for (let i = 0; i < 100000; i++) postMessage({ pandung: "log", text: "x".repeat(5000) });' });
  await btn("▶ Run aman (stop 3 dtk)").click();
  check(await waitLog("terlalu banyak pesan"), "banjir postMessage dihentikan");
  const rows = await page.locator("dialog[open] .panel-body .trace-box").first().locator("div").count();
  check(rows <= 102 && (await logText()).length < 60000, `log dibatasi (${rows} baris)`);

  await fillCode({ js: "document.title = 'x'" });
  await btn("▶ Run aman (stop 3 dtk)").click();
  await page.waitForFunction(() => document.querySelector("dialog[open]").innerText.includes("butuh halaman (DOM)"));
  check(true, "kode DOM diarahkan ke Run interaktif");

  // Run interaktif harus minta izin
  await fillCode({ html: "<p>x</p>", js: 'console.log("interaktif jalan")' });
  await btn("⚡ Run interaktif").dblclick();
  await page.waitForTimeout(300);
  check((await page.locator(".run-gate:visible").count()) === 1 && (await page.locator('dialog[open] iframe[title="Hasil kode"]').count()) === 0, "klik dobel tidak meloloskan");
  await btn("Ya, jalankan tanpa batas waktu").click();
  check(await waitLog("interaktif jalan"), "jalan setelah diizinkan");
  await btn("⚡ Run interaktif").click();
  check((await page.locator(".run-gate:visible").count()) === 0, "kode yang sama tidak ditanya lagi");
  await fillCode({ js: "while (true) {}" });
  await btn("⚡ Run interaktif").click();
  check(await btn("Ya, jalankan tanpa batas waktu").isDisabled(), "kode berisiko: tombol terkunci");
  await page.locator(".run-gate input").check();
  check(await btn("Ya, jalankan tanpa batas waktu").isEnabled(), "terbuka setelah dicentang");
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await btn("Batal").click();
  check((await page.locator('dialog[open] iframe[title="Hasil kode"]').count()) === 0, "Batal tidak menjalankan");
  await btn("Contoh counter").click();
  await btn("⚡ Run interaktif").click();
  const counter = page.frameLocator('dialog[open] iframe[title="Hasil kode"]');
  await counter.getByRole("button").click();
  check((await counter.getByRole("button").innerText()) === "Klik: 1", "contoh bawaan langsung interaktif");

  // Academy
  await closeDialog();
  await page.locator(".tool-nav").getByRole("button", { name: /Academy/ }).click();
  await btn("JavaScript").click();
  await btn("Pandung").click();
  check((await page.locator("dialog[open]").innerText()).includes("Benar!"), "kuis Academy");
  await closeDialog();

  check((await say("kenapa langit biru?")).includes("biru"), "atlas di UI");

  const settled = () => page.evaluate(async () => { await (await import("./core/brain.js")).brainSettled(); });
  const stored = () => page.evaluate(async () => { const b = await import("./core/brain.js"); await b.brainSettled(); return (await indexedDB.databases()).some((d) => d.name === "pandung-brain"); });
  check(await stored(), "otak di IndexedDB");
  check((await page.locator("#brain-badge").innerText()).includes("Aktif"), "indikator memori");
  await page.reload();
  await page.waitForSelector(".message-bot");
  await stored();
  const recap = await say("apa yang lu ingat tentang gue?");
  check(recap.includes("/30") && !recap.includes(" 0/30"), "otak bertahan setelah reload");

  // Penghapusan gagal lalu berhasil
  await say("ingat nama gue Budi");
  await page.evaluate(() => { window.realRemove = Storage.prototype.removeItem; Storage.prototype.removeItem = () => { throw new Error("x"); }; });
  check((await say("hapus semua data")).includes("BELUM"), "gagal hapus dilaporkan di chat");
  check((await page.locator("p[role=alert]").innerText()).includes("Penghapusan gagal"), "gagal hapus tampil di halaman");
  await page.evaluate(() => { Storage.prototype.removeItem = window.realRemove; });
  // Isi ulang dulu: percobaan gagal tadi sudah menghapus IndexedDB.
  await say("ingat nama gue Budi");
  check(await stored(), "data terisi lagi sebelum hapus");
  // Tahan penghapusan IndexedDB: selama belum selesai, tidak boleh ada klaim sukses.
  await page.evaluate(() => {
    const real = IDBFactory.prototype.deleteDatabase;
    IDBFactory.prototype.deleteDatabase = function (name) {
      IDBFactory.prototype.deleteDatabase = real;
      const held = {};
      window.lepas = () => { const q = real.call(this, name); q.onsuccess = () => held.onsuccess(); q.onerror = () => held.onerror(); };
      return held;
    };
  });
  const bots = await page.locator(".message-bot").count();
  await page.fill("#message-input", "hapus semua data");
  await page.press("#message-input", "Enter");
  await page.waitForFunction(() => window.lepas);
  check((await page.locator(".message-bot").count()) === bots && !(await page.locator("body").innerText()).includes("Data sudah dihapus"), "belum klaim sukses selagi diproses");
  await page.evaluate(() => window.lepas());
  await page.waitForFunction((n) => document.querySelectorAll(".message-bot").length > n, bots);
  check((await page.locator(".message-bot .message-text").last().innerText()).includes("sudah dihapus"), "hapus berhasil");
  check((await page.evaluate(() => Object.keys(localStorage).length)) === 0, "localStorage kosong");
  check(!(await stored()), "IndexedDB kosong");
  check((await page.locator("#brain-badge").getAttribute("title")).includes("0 giliran"), "indikator memori reset");

  // Gagal di IndexedDB saja
  await say("ingat nama gue Budi");
  await page.evaluate(() => {
    const real = IDBFactory.prototype.deleteDatabase;
    IDBFactory.prototype.deleteDatabase = () => { IDBFactory.prototype.deleteDatabase = real; const q = {}; setTimeout(() => q.onerror()); return q; };
  });
  const gagal = await say("hapus semua data");
  check(gagal.includes("BELUM") && gagal.includes("IndexedDB"), "gagal IndexedDB disebut spesifik");
  check((await page.locator("p[role=alert]").innerText()).includes("Penghapusan gagal"), "gagal IndexedDB tampil di halaman");

  // "hapus semua ingatan" tidak boleh menulis ulang database setelah dihapus.
  await say("ingat nama gue Budi");
  await say("hapus semua ingatan");
  check(!(await stored()), "hapus ingatan tidak membuat database lagi");

  check((await say("5x5+2-1 berapa bre?")).includes("26") && (await say("Bukannya perkalian dulu ya?")).includes("5 × 5 = 25"), "klarifikasi hitungan di UI");
  check((await say("Berapa hasil 12 / 3 + 4?")).includes("= 8") && (await say("Kenapa bisa begitu?")).includes("4 + 4 = 8") && (await say("Jawaban kenapa bisa begitu? Kenapa jadi 8 bukan 3 bukan 4 atau 5?")).includes("12 ÷ 3 = 4"), "v675 skenario HP");
  await say("5 (5 x 2 ) + (15 - 5) berapa?");
  const koreksi = await say("Oh kirain hasilnya 25");
  check(koreksi.includes("60") && koreksi.includes("5 × 5 = 25") && !koreksi.includes("Hehe iya"), "v676 koreksi tebakan di UI");
  await page.locator(".message-bot").last().getByRole("button", { name: /Kok bisa/ }).click();
  const panel = await page.locator(".message-bot").last().locator(".trace-box").innerText();
  check(panel.includes("userGuess: 25") && panel.includes("expectedResult: 60") && panel.includes("suspectedSlipReason:"), "v676 panel Kok bisa");
  check((await say("Berapa harga Bitcoin hari ini?")).includes("offline"), "v677 info real-time dijawab jujur");
  check((await say("Selesaikan 3x + 7 = 31.")).includes("x = 8"), "v677 kalimat perintah aljabar");
  await say("Ingat ya, project gue namanya Chess Overlay.");
  check((await say("Apa nama project gue?")).includes("Chess Overlay"), "v677 memori bahasa sehari-hari");

  await say("Yuhuuuu");
  const jelas = await say("Itu hanya kata sapaan saja pengganti halo");
  check(jelas.includes("sapaan") && !jelas.includes("Hanya?"), "v678 penjelasan sapaan di UI");
  check((await say("Cari x: 2x - 11 = 3")).includes("x = 7"), "v678 aljabar dengan titik dua");
  check((await say("Persegi dengan sisi 12 cm, luasnya berapa?")).includes("144 cm²"), "v678 geometri urutan bebas");
  check(!(await say("Skor ujian matematika gue 90, apakah itu bagus?")).includes("offline"), "v678 skor ujian bukan pertandingan");
  await say("Ingat gue sedang belajar Rust.");
  check((await say("Apa yang sedang gue pelajari?")).includes("Rust"), "v678 memori atribut");

  // Offline lewat service worker
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForSelector(".message-bot");
  await say("kenapa bumi datar?");
  await settled();
  await page.reload();
  await page.waitForSelector(".message-bot");
  await settled();
  check((await say("terus?")).toLowerCase().includes("geoid"), "konteks pulih setelah reload");
  check((await page.locator("#language-mode").count()) === 0, "dropdown dihapus");
  await say("Mohon jelaskan apa itu html");
  await settled();
  await page.reload();
  await page.waitForSelector(".message-bot");
  await settled();
  check((await page.locator("#tone-indicator").innerText()).includes("Formal"), "gaya pulih setelah reload");
  await say("lagi baca manhwa");
  await settled();
  await page.reload();
  await page.waitForSelector(".message-bot");
  await settled();
  check((await say("terus?")).includes("manhwa"), "follow-up setelah reload");
  check((await page.locator("#tone-indicator").innerText()).includes("Kecocokan gaya"), "label kecocokan");
  await context.setOffline(true);
  server.close();
  await page.reload();
  check((await say("2+2")).includes("= 4"), "jalan offline");

  check(errors.length === 0, `tanpa error halaman ${errors.join(" | ")}`);
} catch (error) {
  check(false, `berhenti: ${error.message.split("\n")[0]}`);
}
await browser.close();
server.close();
console.log(`${fail} gagal`);
process.exit(fail ? 1 : 0);
