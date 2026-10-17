// Turn art/originals/<id>.<ext> into responsive AVIF/WebP + a blur placeholder,
// recording real intrinsic sizes in src/gen/images.json. Also renders public/og.png.
// Missing originals (or a missing sharp binary) → warning, empty manifest, build continues.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname, join, basename } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = join(root, "art/originals");
const outDir = join(root, "public/art");
const genDir = join(root, "src/gen");
const manifestPath = join(genDir, "images.json");
const WIDTHS = [480, 960, 1600, 2400];
mkdirSync(genDir, { recursive: true });

let sharp;
try {
  sharp = (await import("sharp")).default;
} catch (e) {
  console.warn("[images] ⚠ sharp unavailable — skipping image pipeline:", e?.message ?? e);
  if (!existsSync(manifestPath)) writeFileSync(manifestPath, "{}\n");
  process.exit(0);
}

// ---- OG card (geometry only, no text → no font dependency) -----------------
const PHI = (1 + Math.sqrt(5)) / 2;
function ogSvg() {
  const W = 1200, H = 630, h = 520, w = h * PHI, x0 = (W - w) / 2, y0 = (H - h) / 2;
  let x = x0, y = y0, rw = w, rh = h, d = "", sq = "";
  const sides = ["l", "t", "r", "b"];
  for (let i = 0; i < 10; i++) {
    const s = Math.min(rw, rh), side = sides[i % 4];
    let sx = x, sy = y, p0, p3;
    if (side === "l") { p0 = [x, y + s]; p3 = [x + s, y]; x += s; rw -= s; }
    else if (side === "t") { p0 = [x, y]; p3 = [x + s, y + s]; y += s; rh -= s; }
    else if (side === "r") { sx = x + rw - s; p0 = [sx + s, y]; p3 = [sx, y + s]; rw -= s; }
    else { sy = y + rh - s; p0 = [x + s, sy + s]; p3 = [x, sy]; rh -= s; }
    sq += `<rect x="${sx}" y="${sy}" width="${s}" height="${s}"/>`;
    d += (i === 0 ? `M${p0[0]} ${p0[1]}` : "") + ` A${s} ${s} 0 0 1 ${p3[0]} ${p3[1]}`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><radialGradient id="g" cx="0.62" cy="0.62" r="0.8"><stop offset="0" stop-color="#2a221b"/><stop offset="1" stop-color="#0c0a09"/></radialGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <g fill="none" stroke="#f5f1e8" stroke-opacity="0.22" stroke-width="1.2">${sq}</g>
  <path d="${d}" fill="none" stroke="#d9b45a" stroke-opacity="0.25" stroke-width="9"/>
  <path d="${d}" fill="none" stroke="#e8c46a" stroke-width="2.4"/>
</svg>`;
}
try {
  mkdirSync(join(root, "public"), { recursive: true });
  await sharp(Buffer.from(ogSvg())).png().toFile(join(root, "public/og.png"));
} catch (e) {
  console.warn("[images] ⚠ og.png not rendered:", e?.message ?? e);
}

// ---- artwork pipeline ------------------------------------------------------
const prev = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8") || "{}") : {};
const files = existsSync(srcDir)
  ? readdirSync(srcDir).filter((f) => /\.(jpe?g|png|webp|tiff?|avif)$/i.test(f))
  : [];
if (!files.length) {
  console.warn("[images] ⚠ no originals in art/originals/ — the gallery will show placeholder plates. Run `npm run fetch:art`.");
  writeFileSync(manifestPath, "{}\n");
  process.exit(0);
}
mkdirSync(outDir, { recursive: true });
const manifest = {};
for (const f of files) {
  const id = basename(f, extname(f));
  const file = join(srcDir, f);
  const st = statSync(file);
  const stamp = `${st.size}-${st.mtimeMs}`;
  const widthsOut = (m) => WIDTHS.filter((w) => w < m.width).concat(m.width <= 2400 ? [m.width] : []).filter((v, i, a) => a.indexOf(v) === i);
  if (prev[id]?.stamp === stamp && prev[id].widths.every((w) => existsSync(join(outDir, `${id}-${w}.avif`)))) {
    manifest[id] = prev[id];
    continue;
  }
  try {
    const img = sharp(file, { limitInputPixels: false }).rotate();
    const meta = await img.metadata();
    const width = meta.autoOrient?.width ?? meta.width;
    const height = meta.autoOrient?.height ?? meta.height;
    const widths = widthsOut({ width }).filter((w) => w <= 2400);
    for (const w of widths) {
      const pipe = sharp(file, { limitInputPixels: false }).rotate().resize({ width: w });
      await pipe.clone().avif({ quality: 55, effort: 4 }).toFile(join(outDir, `${id}-${w}.avif`));
      await pipe.clone().webp({ quality: 78 }).toFile(join(outDir, `${id}-${w}.webp`));
    }
    const lqipBuf = await sharp(file, { limitInputPixels: false }).rotate().resize({ width: 24 }).blur(1.2).webp({ quality: 40 }).toBuffer();
    const { dominant } = await sharp(file, { limitInputPixels: false }).stats();
    const hex = "#" + [dominant.r, dominant.g, dominant.b].map((v) => v.toString(16).padStart(2, "0")).join("");
    manifest[id] = { width, height, widths, lqip: `data:image/webp;base64,${lqipBuf.toString("base64")}`, dominant: hex, stamp };
    console.log(`[images] ✓ ${id} ${width}×${height} → ${widths.join("/")}w`);
  } catch (e) {
    console.warn(`[images] ⚠ ${f} failed:`, e?.message ?? e);
  }
}
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
console.log(`[images] ✓ manifest: ${Object.keys(manifest).length} image(s)`);
