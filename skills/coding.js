const TYPO_RULES = [
  {
    pattern: /\bconsoel\.log\b/gi,
    replacement: "console.log",
    message: "Typo `consoel.log` ditemukan.",
    fix: "Ganti menjadi `console.log`."
  },
  {
    pattern: /\bconsle\.log\b/gi,
    replacement: "console.log",
    message: "Typo `consle.log` ditemukan.",
    fix: "Ganti menjadi `console.log`."
  },
  {
    pattern: /\bdocumnet\b/gi,
    replacement: "document",
    message: "Typo `documnet` ditemukan.",
    fix: "Ganti menjadi `document`."
  },
  {
    pattern: /\bgetElementByID\b/g,
    replacement: "getElementById",
    message: "Kapitalisasi `getElementByID` tidak sesuai.",
    fix: "Gunakan `getElementById` (huruf d terakhir kecil)."
  },
  {
    pattern: /\binnerHtml\b/g,
    replacement: "innerHTML",
    message: "Kapitalisasi `innerHtml` tidak sesuai.",
    fix: "Gunakan `innerHTML`."
  },
  {
    pattern: /\bretrun\b/gi,
    replacement: "return",
    message: "Typo `retrun` ditemukan.",
    fix: "Ganti menjadi `return`."
  },
  {
    pattern: /\blengtn\b/gi,
    replacement: "length",
    message: "Typo `lengtn` ditemukan.",
    fix: "Ganti menjadi `length`."
  },
  {
    pattern: /\bfuncton\b/gi,
    replacement: "function",
    message: "Typo `functon` ditemukan.",
    fix: "Ganti menjadi `function`."
  },
  {
    pattern: /\bfuntion\b/gi,
    replacement: "function",
    message: "Typo `funtion` ditemukan.",
    fix: "Ganti menjadi `function`."
  },
  {
    pattern: /\balret\b/gi,
    replacement: "alert",
    message: "Typo `alret` ditemukan.",
    fix: "Ganti menjadi `alert`."
  },
  {
    pattern: /\bpromt\b/gi,
    replacement: "prompt",
    message: "Typo `promt` ditemukan.",
    fix: "Ganti menjadi `prompt`."
  },
  {
    pattern: /\bpritn\b/gi,
    replacement: "print",
    message: "Typo `pritn` ditemukan.",
    fix: "Ganti menjadi `print`."
  },
  {
    pattern: /\bimprot\b/gi,
    replacement: "import",
    message: "Typo `improt` ditemukan.",
    fix: "Ganti menjadi `import`."
  }
];

const PAYLOAD = [
  /```[\s\S]*?```/,
  /(^|\n|:)\s*(const|let|var)\s+[A-Za-z_$][\w$]*\s*(=|;)/,
  /\b(function\s*[\w$]*\s*\(|def\s+\w+\s*\(|class\s+\w+\s*[{(:])/,
  /(^|\n)\s*(import\s+[\w{]+.*\bfrom\b|import\s+\w+\s*$)/,
  /=>|\b[A-Za-z_$][\w$]*\.[A-Za-z_$][\w$]*\s*\(|\b(print|pritn|alert|alret|if|for|while)\s*\(.*\)/,
  /[{};]\s*(\n|$)/
];

export function hasCodePayload(input) {
  const text = String(input ?? "");
  return PAYLOAD.some((pattern) => pattern.test(text));
}

// Scanner leksikal: kosongkan string, komentar, dan regex literal.
function scan(source) {
  const isJs = /\b(const|let|var|function)\b|=>|;\s*$/m.test(source);
  const isPy = !isJs && /(^|\n)\s*(def |elif |class \w+.*:|if .*:\s*$|for .* in .*:|while .*:\s*$|print\(|from \w+ import|import \w+\s*$)/m.test(source);
  const regexAllowed = /(^|[(,=:[!&|?{};+\-*%<>~^]|\b(return|typeof|case|yield|await|delete|void|throw|in|of|else|do))\s*$/;
  const regexLiteral = /^\/(?![*\/])(\\.|\[(\\.|[^\]\\\n])*\]|[^\/\\\n[])+\/[a-z]*/;
  let code = "";
  let open = null;
  for (let i = 0; i < source.length; i += 1) {
    const rest = source.slice(i);
    const char = source[i];
    const spaceBefore = i === 0 || /\s/.test(source[i - 1]);
    if ((char === "#" && spaceBefore && (!isJs || rest[1] === " ")) || (!isPy && rest.startsWith("//"))) {
      const end = source.indexOf("\n", i);
      i = (end < 0 ? source.length : end) - 1;
    } else if (!isPy && rest.startsWith("/*")) {
      const end = source.indexOf("*/", i + 2);
      if (end < 0) { open = "comment"; break; }
      i = end + 1;
    } else if (char === "'" || char === '"' || char === "`") {
      const quote = isPy && rest.startsWith(char.repeat(3)) ? char.repeat(3) : char;
      let j = i + quote.length;
      while (j < source.length && !source.startsWith(quote, j)) {
        if (source[j] === "\n" && quote.length === 1 && char !== "`") break;
        j += source[j] === "\\" ? 2 : 1;
      }
      if (!source.startsWith(quote, j)) { open = quote; break; }
      code += '""';
      i = j + quote.length - 1;
    } else if (!isPy && char === "/" && regexAllowed.test(code) && regexLiteral.test(rest)) {
      code += '""';
      i += rest.match(regexLiteral)[0].length - 1;
    } else {
      code += char;
    }
  }
  return { code, open };
}

function inspectBrackets({ code, open }, findings) {
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  const add = (message, fix) => findings.push({ severity: "error", message, fix });
  for (const char of code) {
    if ("([{".includes(char)) stack.push(char);
    else if (pairs[char] && stack.pop() !== pairs[char]) {
      add(`Kurung penutup "${char}" tidak memiliki pasangan yang sesuai.`, "Periksa pasangan (), [], dan {}.");
    }
  }
  if (open === "comment") add("Komentar blok belum ditutup.", "Tambahkan penutup `*/`.");
  else if (open) add(`Tanda kutip ${open} belum ditutup.`, "Tambahkan tanda kutip penutup.");
  else stack.forEach((char) => add(`Kurung pembuka "${char}" belum memiliki pasangan penutup.`, "Tambahkan kurung penutup yang sesuai."));
}

function inspectPythonColons(source, findings) {
  const pythonHint = /(^|\n)\s*(def\s+\w+|elif\b|for\s+\w+\s+in\b|print\s*\(|import\s+\w+)|(^|\n)\s*(if|for|while)\s+(?!\()[^\n{;]+(?::\s*(?:#.*)?|$)|\bNone\b|\bTrue\b|\bFalse\b/m.test(source);

  if (!pythonHint) {
    return;
  }

  const controlLinePattern = /^(?:def\s+\w+|if\b|elif\b|else\b|for\b|while\b|class\s+\w+|try\b|except\b|finally\b|with\b)/;
  const lines = source.split(/\r?\n/);

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !controlLinePattern.test(trimmed)) {
      return;
    }
    if (trimmed.endsWith(":") || /:\s*(#.*)?$/.test(trimmed)) {
      return;
    }
    if (/\)\s*\{\s*$/.test(trimmed)) {
      return;
    }

    findings.push({
      severity: "error",
      message: `Baris ${index + 1} tampak seperti blok Python tanpa tanda titik dua (:).`,
      fix: `Tambahkan ":" di akhir baris ${index + 1}, jika memang sintaks Python.`
    });
  });
}

export function analyzeCode(input) {
  // Buang kalimat pengantar seperti "Cek kode ini:" dan pagar ```.
  const source = String(input ?? "")
    .replace(/^[^:\n]*\b(cek|periksa|debug|review|perbaiki|kode)\b[^:\n]*:\s*/i, "")
    .replace(/```\w*/g, "");
  const scanned = scan(source);
  const { code } = scanned;
  const findings = [];

  for (const rule of TYPO_RULES) {
    rule.pattern.lastIndex = 0;
    if (rule.pattern.test(code)) {
      findings.push({
        severity: "error",
        message: rule.message,
        fix: rule.fix,
        replacement: rule.replacement
      });
    }
  }

  if (/\bvar\s+[A-Za-z_$][\w$]*/.test(code)) {
    findings.push({
      severity: "warning",
      message: "Deklarasi `var` ditemukan.",
      fix: "Pertimbangkan `const` untuk nilai tetap atau `let` jika nilainya akan diubah."
    });
  }

  inspectBrackets(scanned, findings);
  inspectPythonColons(code, findings);

  const hasPythonSyntax = /\b(def|elif|print|None|True|False)\b/.test(code) ||
    /(^|\n)\s*(if|for|while)\s+(?!\()[^\n{;]+(?::\s*(?:#.*)?|$)/m.test(code);

  return {
    language: hasPythonSyntax ? "Python (perkiraan)" : "JavaScript / umum",
    findings
  };
}
