const PRANK_TEMPLATES = [
  {
    title: "Tombol Jangan Diklik",
    description: "Tombolnya sengaja menggoda. Saat ditekan, tombol memberi respons lucu dan tidak melakukan tindakan lain.",
    html: `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Jangan Diklik</title>
  <style>
    body { min-height: 100vh; display: grid; place-items: center; margin: 0; background: #101018; color: white; font-family: system-ui, sans-serif; }
    main { text-align: center; padding: 28px; }
    button { padding: 14px 22px; border: 0; border-radius: 12px; background: #e63946; color: white; font-size: 1rem; font-weight: 800; cursor: pointer; }
    p { color: #bbb; }
  </style>
</head>
<body>
  <main>
    <h1>⚠️ Area Rahasia</h1>
    <p>Pesan penting: tombol ini jangan diklik.</p>
    <button id="do-not-click" type="button">JANGAN DIKLIK</button>
    <p id="message" aria-live="polite"></p>
  </main>
  <script>
    const button = document.querySelector("#do-not-click");
    const message = document.querySelector("#message");
    button.addEventListener("click", () => {
      button.textContent = "KAN SUDAH DIBILANG 😭";
      message.textContent = "Selamat, rasa penasaranmu menang.";
    });
  </script>
</body>
</html>`
  },
  {
    title: "Judul Tab Kabur",
    description: "Judul tab browser berubah beberapa kali, kemudian berhenti. Tidak membuka tab baru atau mengirim data.",
    html: `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Halaman Normal</title>
  <style>
    body { display: grid; min-height: 100vh; place-items: center; margin: 0; background: #171923; color: #f8fafc; font-family: system-ui, sans-serif; text-align: center; }
    p { color: #aeb5c4; }
  </style>
</head>
<body>
  <main>
    <h1>Halaman terlihat normal 👀</h1>
    <p>Lihat judul tab browser selama beberapa detik.</p>
  </main>
  <script>
    const originalTitle = document.title;
    const titles = ["Ada yang lihat aku?", "Jangan pindah tab...", "Pandung mengawasimu 🐼", originalTitle];
    let index = 0;
    const timer = window.setInterval(() => {
      document.title = titles[index];
      index += 1;
      if (index >= titles.length) {
        window.clearInterval(timer);
      }
    }, 1100);
  </script>
</body>
</html>`
  },
  {
    title: "Fake Error Lucu",
    description: "Menampilkan dialog error palsu yang jelas merupakan lelucon dan bisa ditutup dengan tombol.",
    html: `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>System Check</title>
  <style>
    body { min-height: 100vh; display: grid; place-items: center; margin: 0; background: #111; color: #eee; font-family: system-ui, sans-serif; }
    .panel { width: min(420px, calc(100% - 40px)); padding: 24px; border: 1px solid #4a4a4a; border-radius: 16px; background: #202024; box-shadow: 0 20px 60px #0008; }
    .error { color: #ff6b75; font-weight: 800; }
    button { padding: 10px 16px; border: 0; border-radius: 8px; background: #4ade80; color: #102216; font-weight: 800; cursor: pointer; }
  </style>
</head>
<body>
  <main class="panel" id="panel">
    <p class="error">FAKE SYSTEM NOTICE</p>
    <h1>Oops! Panda kebanyakan bambu.</h1>
    <p>Tenang, ini cuma prank visual. Tidak ada file yang diubah atau proses sistem yang dijalankan.</p>
    <button id="close" type="button">Oke, saya paham</button>
  </main>
  <script>
    document.querySelector("#close").addEventListener("click", () => {
      document.querySelector("#panel").innerHTML = "<h1>✅ Aman!</h1><p>Prank selesai. Semoga harimu menyenangkan.</p>";
    });
  </script>
</body>
</html>`
  },
  {
    title: "Kursor Menolak",
    description: "Kursor berubah menjadi tanda tidak diizinkan saat tombol ditekan. Tekan lagi untuk mengembalikannya.",
    html: `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Kursor Bandel</title>
  <style>
    body { display: grid; min-height: 100vh; place-items: center; margin: 0; background: #101820; color: white; font-family: system-ui, sans-serif; text-align: center; }
    button { padding: 13px 20px; border: 0; border-radius: 10px; background: #4ade80; color: #102216; font-weight: 800; cursor: pointer; }
    .nope, .nope * { cursor: not-allowed !important; }
    p { color: #b8c5cc; }
  </style>
</head>
<body>
  <main>
    <h1>Kursor punya pendirian sendiri</h1>
    <p>Tekan tombol untuk mengaktifkan atau mematikan mode kursor bandel.</p>
    <button id="toggle" type="button">Aktifkan mode bandel</button>
  </main>
  <script>
    const button = document.querySelector("#toggle");
    button.addEventListener("click", () => {
      document.body.classList.toggle("nope");
      button.textContent = document.body.classList.contains("nope")
        ? "Matikan mode bandel"
        : "Aktifkan mode bandel";
    });
  </script>
</body>
</html>`
  },
  {
    title: "Gorilla Surprise",
    description: "Kartu kejutan gorila muncul di halaman dan dapat ditutup. Tidak mengambil gambar atau aset dari internet.",
    html: `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Surprise Madafaka</title>
  <style>
    body { display: grid; min-height: 100vh; place-items: center; margin: 0; background: #15111e; color: white; font-family: system-ui, sans-serif; text-align: center; }
    main { padding: 24px; }
    .gorilla { font-size: clamp(6rem, 24vw, 11rem); line-height: 1.1; }
    h1 { margin: 12px 0; color: #fda4af; }
    button { padding: 10px 18px; border: 0; border-radius: 9px; background: #e63946; color: white; font-weight: 800; cursor: pointer; }
    #surprise { display: none; }
  </style>
</head>
<body>
  <main>
    <div id="intro">
      <h1>Tekan untuk kejutan kecil</h1>
      <button id="open" type="button">Buka kejutan</button>
    </div>
    <section id="surprise" aria-live="polite">
      <div class="gorilla" role="img" aria-label="Gorila">🦍</div>
      <h1>Suprise Madafaka!</h1>
      <p>Pandung kirim salam dari hutan bambu.</p>
      <button id="close" type="button">Tutup prank</button>
    </section>
  </main>
  <script>
    document.querySelector("#open").addEventListener("click", () => {
      document.querySelector("#intro").style.display = "none";
      document.querySelector("#surprise").style.display = "block";
    });
    document.querySelector("#close").addEventListener("click", () => {
      document.querySelector("#surprise").style.display = "none";
      document.querySelector("#intro").style.display = "block";
    });
  </script>
</body>
</html>`
  }
];

export function getPrankTemplates() {
  return PRANK_TEMPLATES.map((template, index) => ({
    index,
    title: template.title,
    description: template.description
  }));
}

// Urutan sama dengan PRANK_TEMPLATES.
const REQUESTS = [/tombol|jangan diklik/i, /judul|tab/i, /fake error|error palsu/i, /kursor|cursor/i, /gorilla|gorila/i];

export function pickPrank(previousIndex = -1, request = "") {
  const wanted = REQUESTS.findIndex((pattern) => pattern.test(request));
  if (wanted >= 0) return { ...PRANK_TEMPLATES[wanted], index: wanted };

  let candidates = PRANK_TEMPLATES.map((template, index) => ({ ...template, index }));

  if (candidates.length > 1 && Number.isInteger(previousIndex) && previousIndex >= 0) {
    candidates = candidates.filter((template) => template.index !== previousIndex);
  }

  const selected = candidates[Math.floor(Math.random() * candidates.length)];
  return { ...selected };
}
