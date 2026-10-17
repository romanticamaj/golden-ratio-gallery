// Download each image work's open-data file into art/originals/<id>.<ext>.
// Sources: Wikimedia Commons (Special:FilePath, width-capped), The Met Open Access
// API (CC0). NPM (故宮) Open Data files must be downloaded by hand — see README.
// Safe to re-run: existing files are skipped. Offline / blocked → warnings only.
//   npm run fetch:art            # fetch missing
//   npm run fetch:art -- --force # re-download everything
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "art/originals");
mkdirSync(outDir, { recursive: true });
const force = process.argv.includes("--force");
const UA = "GoldenRatioGallery/1.0 (https://www.garyhsieh.com/golden; romanticamaj@users.noreply.github.com)";

let works;
try {
  ({ works } = await import("../src/data/works.ts"));
} catch (e) {
  console.error("[fetch:art] needs Node ≥ 22.18 (TypeScript type stripping) to read src/data/works.ts:", e?.message ?? e);
  process.exit(0);
}

const have = new Set(readdirSync(outDir).map((f) => f.replace(/\.[^.]+$/, "")));
const ext = (type, url) =>
  /png/.test(type) ? "png" : /webp/.test(type) ? "webp" : /tiff?/.test(type) ? "tif" : /\.png($|\?)/i.test(url) ? "png" : "jpg";

async function get(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow" });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res;
}

async function resolveMet(sourcePage) {
  const id = sourcePage.match(/search\/(\d+)/)?.[1];
  if (!id) return null;
  const res = await get(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`);
  const j = await res.json();
  if (!j.isPublicDomain) throw new Error(`Met object ${id} is not flagged public domain — skipping`);
  return j.primaryImage || null;
}

let ok = 0, skipped = 0, failed = 0;
for (const w of works) {
  if (!w.image) continue;
  if (w.gated) { console.log(`[fetch:art] · ${w.id}: gated (no concrete file yet) — skipped`); skipped++; continue; }
  if (have.has(w.id) && !force) { console.log(`[fetch:art] · ${w.id}: already present`); skipped++; continue; }
  const { fileUrl, sourcePage } = w.image;
  try {
    let url = null;
    if (/metmuseum\.org/.test(sourcePage)) url = await resolveMet(sourcePage).catch((e) => (console.warn(`  Met API: ${e.message}`), null));
    if (!url && fileUrl && !/TODO/.test(fileUrl)) url = /Special:FilePath/.test(fileUrl) ? `${fileUrl}?width=2400` : fileUrl;
    if (!url) {
      console.warn(`[fetch:art] ⚠ ${w.id}: no direct file URL yet (${w.image.license.slice(0, 60)}…). Download it by hand from ${sourcePage} → art/originals/${w.id}.jpg`);
      failed++;
      continue;
    }
    const res = await get(url);
    const buf = Buffer.from(await res.arrayBuffer());
    const file = join(outDir, `${w.id}.${ext(res.headers.get("content-type") ?? "", url)}`);
    writeFileSync(file, buf);
    console.log(`[fetch:art] ✓ ${w.id} ← ${url} (${(buf.length / 1024).toFixed(0)} KB)`);
    ok++;
  } catch (e) {
    console.warn(`[fetch:art] ⚠ ${w.id}: ${e?.message ?? e}`);
    failed++;
  }
}
console.log(`[fetch:art] done: ${ok} downloaded, ${skipped} skipped, ${failed} need attention. Next: npm run build:images`);
