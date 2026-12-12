import fs from "node:fs";
import path from "node:path";

// Regex untuk mendeteksi emoji umum, simbol pictograph, panah teks, dan simbol silang/centang
// Termasuk range:
// \u{1F300}-\u{1FAFF} : Emojis & Pictographs
// \u{2600}-\u{27BF}   : Miscellaneous Symbols & Dingbats
// \u{2190}-\u{21FF}   : Arrows (←, →, ↑, ↓, etc.)
// \u{2B00}-\u{2BFF}   : Miscellaneous Symbols and Arrows
// \u{FE00}-\u{FE0F}   : Variation Selectors
// \u{2713}-\u{2715}   : Checkmarks & Crosses
// \u{00D7}           : Multiplication sign / cross (×)
// \u{25B6}           : Black right-pointing triangle (▶)
// \u{23F8}           : Pause button (⏸)
// \u{2715}           : Multiplication X (✕)
const EMOJI_AND_SYMBOLS_REGEX = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\u{FE00}-\u{FE0F}\u{2713}-\u{2715}\u{00D7}\u{25B6}\u{23F8}\u{2715}]/u;

const DIRS_TO_SCAN = [
  path.join(process.cwd(), "src", "components"),
  path.join(process.cwd(), "src", "app"),
];

const EXCLUDE_DIRS = [
  path.join(process.cwd(), "src", "app", "admin"),
  path.join(process.cwd(), "src", "app", "api"),
];

function getFiles(dir) {
  let results = [];
  if (!fs.existsSync(dir)) return results;
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const fullPath = path.join(dir, file);
    if (EXCLUDE_DIRS.some((exc) => fullPath.startsWith(exc))) {
      continue;
    }
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      results = results.concat(getFiles(fullPath));
    } else if (/\.(tsx|ts|jsx|js|mjs)$/.test(file)) {
      results.push(fullPath);
    }
  }
  return results;
}

const files = DIRS_TO_SCAN.flatMap(getFiles);
let foundErrors = 0;
const findings = [];

for (const filePath of files) {
  const content = fs.readFileSync(filePath, "utf-8");
  const lines = content.split("\n");
  lines.forEach((line, index) => {
    const match = line.match(EMOJI_AND_SYMBOLS_REGEX);
    if (match) {
      foundErrors++;
      const relPath = path.relative(process.cwd(), filePath).replace(/\\/g, "/");
      findings.push({
        file: relPath,
        line: index + 1,
        symbol: match[0],
        codePoint: `U+${match[0].codePointAt(0).toString(16).toUpperCase()}`,
        content: line.trim(),
      });
    }
  });
}

if (findings.length > 0) {
  console.log(`Ditemukan ${findings.length} emoji / simbol keyboard di UI tamu:`);
  findings.forEach((f) => {
    console.log(`- ${f.file}:${f.line} [${f.symbol} (${f.codePoint})] -> ${f.content}`);
  });
  process.exit(1);
} else {
  console.log("Bersih: Tidak ada emoji atau simbol keyboard di UI tamu.");
  process.exit(0);
}
