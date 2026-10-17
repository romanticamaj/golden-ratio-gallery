// Subset the handwritten display font 辰宇落雁體 (SIL OFL 1.1, assets/fonts/) to
// only the glyphs the gallery shows in display type, → src/gen/brush.woff2 +
// src/gen/brush.css. No-op with a warning if the font or subset-font is missing,
// in which case the CSS falls back to Noto Serif TC.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ttf = join(root, "assets/fonts/ChenYuluoyan-Thin.ttf");
const outDir = join(root, "src/gen");
const woff2 = join(outDir, "brush.woff2");
const css = join(outDir, "brush.css");
mkdirSync(outDir, { recursive: true });

// Display strings (keep in sync with components using .brush)
const DISPLAY =
  "黃金比例展廳關於實驗室結論迷思與證據定義代數費波那契黃金角五角星一二三四五第間房" + "0123456789";
const works = readFileSync(join(root, "src/data/works.ts"), "utf8");
const titles = [...works.matchAll(/titleZh: "([^"]+)"/g)].map((m) => m[1]).join("");
const text = [...new Set(DISPLAY + titles)].join("");

const empty = () => writeFileSync(css, "/* brush font unavailable — falls back to Noto Serif TC */\n");

if (!existsSync(ttf)) {
  console.warn("[fonts] ⚠ assets/fonts/ChenYuluoyan-Thin.ttf missing — display type falls back to Noto Serif TC");
  empty();
  process.exit(0);
}
const stamp = JSON.stringify({ text, size: statSync(ttf).size });
const stampFile = join(outDir, "brush.stamp");
if (existsSync(woff2) && existsSync(stampFile) && readFileSync(stampFile, "utf8") === stamp) {
  console.log("[fonts] ✓ brush subset up to date");
  process.exit(0);
}
try {
  const { default: subsetFont } = await import("subset-font");
  const out = await subsetFont(readFileSync(ttf), text, { targetFormat: "woff2" });
  writeFileSync(woff2, out);
  writeFileSync(
    css,
    `/* 辰宇落雁體 Chenyuluoyan (SIL OFL 1.1) — web subset of ${text.length} glyphs, see assets/fonts/OFL-ChenYuluoyan.txt */\n` +
      `@font-face {\n  font-family: "Golden Brush";\n  src: url("./brush.woff2") format("woff2");\n  font-display: swap;\n  font-weight: 100 900;\n}\n`,
  );
  writeFileSync(stampFile, stamp);
  console.log(`[fonts] ✓ brush subset: ${text.length} glyphs, ${(out.length / 1024).toFixed(1)} KB`);
} catch (e) {
  console.warn("[fonts] ⚠ subsetting failed — falling back to Noto Serif TC:", e?.message ?? e);
  empty();
}
