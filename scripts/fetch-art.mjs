// Download each image work's open-data file into art/originals/<id>.<ext>.
// Sources: Wikimedia Commons (Special:FilePath, width-capped), The Met Open Access
// API (CC0). NPM (故宮) Open Data files must be downloaded by hand — see README.
// Safe to re-run: existing files are skipped. Offline / blocked → warnings only.
//   npm run fetch:art            # fetch missing
//   npm run fetch:art -- --force # re-download everything
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

const have = new Set(readdirSync(outDir).filter((f) => !f.startsWith("_") && f !== "README.md").map((f) => f.replace(/\.[^.]+$/, "")));
const ext = (type, url) =>
  /png/.test(type) ? "png" : /webp/.test(type) ? "webp" : /tiff?/.test(type) ? "tif" : /\.png($|\?)/i.test(url) ? "png" : "jpg";

async function get(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow" });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res;
}

// What each downloaded file actually is (title / artist / size / license as the
// source reports it) → art/originals/_sources.json, so a wrong object id or file
// name shows up as a mismatched title instead of silently shipping the wrong picture.
const sourcesPath = join(outDir, "_sources.json");
const sources = existsSync(sourcesPath) ? JSON.parse(readFileSync(sourcesPath, "utf8")) : {};

const MET = "https://collectionapi.metmuseum.org/public/collection/v1";
async function resolveMet(sourcePage, w) {
  const id = sourcePage.match(/search\/(\d+)/)?.[1];
  if (!id) return null;
  const want = w.image.matchTitle ? new RegExp(w.image.matchTitle, "i") : null;
  const surname = w.artistEn.split(/\s+/).pop();
  const ok = (j) => j.isPublicDomain && j.primaryImage && (!want || want.test(j.title ?? "")) && (j.artistDisplayName ?? "").includes(surname);
  let j = await (await get(`${MET}/objects/${id}`)).json();
  if (!ok(j)) {
    console.warn(`  Met ${id} is "${j.title}" by ${j.artistDisplayName} — not ${w.titleEn}; searching the Met…`);
    const q = w.image.matchTitle?.split("|")[0] ?? w.titleEn;
    const { objectIDs } = await (await get(`${MET}/search?hasImages=true&q=${encodeURIComponent(q)}`)).json();
    j = null;
    for (const oid of (objectIDs ?? []).slice(0, 25)) {
      const c = await (await get(`${MET}/objects/${oid}`)).json();
      if (ok(c)) { j = c; break; }
    }
    if (!j) throw new Error(`no public-domain Met object matching /${w.image.matchTitle}/ by ${surname}`);
    console.warn(`  → using Met ${j.objectID}: "${j.title}" — update sourcePage in works.ts`);
  }
  return {
    url: j.primaryImage,
    meta: { source: "met", objectID: j.objectID, title: j.title, artist: j.artistDisplayName, date: j.objectDate, license: "CC0 (Met Open Access)", page: j.objectURL },
  };
}

async function resolveCommons(fileUrl) {
  const name = decodeURIComponent(fileUrl.split("Special:FilePath/")[1] ?? "");
  if (!name) return null;
  const api =
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=2400&titles=" +
    encodeURIComponent(`File:${name}`);
  const j = await (await get(api)).json();
  const page = Object.values(j.query?.pages ?? {})[0];
  const info = page?.imageinfo?.[0];
  if (!info) throw new Error(`Commons file not found: File:${name}`);
  const em = info.extmetadata ?? {};
  // extmetadata carries Wikidata label dumps ("…title QS:P1476,…label QS:Lzh,…") — keep the readable head
  const strip = (v) => String(v?.value ?? "").replace(/<[^>]+>/g, "").replace(/(title|label|date) QS:[\s\S]*$/, "").replace(/^[A-Z][a-z]+:\s+/, "").trim();
  return {
    url: info.thumburl || info.url,
    meta: {
      source: "commons", file: name, width: info.width, height: info.height,
      title: strip(em.ObjectName), artist: strip(em.Artist), date: strip(em.DateTimeOriginal),
      license: strip(em.LicenseShortName), page: info.descriptionurl,
    },
  };
}

// Last resort when no file is pinned: search Commons' File: namespace for the artist + title and
// take the first hit whose file name matches matchTitle (log it so works.ts can be pinned to it).
async function searchCommons(w) {
  const want = new RegExp(w.image.matchTitle, "i");
  const surname = w.artistEn.split(/\s+/).pop();
  const q = `${surname} ${w.image.matchTitle.split("|")[0]}`;
  const api = `https://commons.wikimedia.org/w/api.php?action=query&format=json&list=search&srnamespace=6&srlimit=20&srsearch=${encodeURIComponent(q)}`;
  const j = await (await get(api)).json();
  const titles = (j.query?.search ?? []).map((r) => r.title).filter((t) => /\.(jpe?g|png|tiff?)$/i.test(t));
  const pick = titles.find((t) => want.test(t) && t.includes(surname));
  if (!pick) throw new Error(`no Commons file for "${q}" (saw: ${titles.slice(0, 5).join(" | ")})`);
  console.warn(`  → Commons: ${pick} — pin it as fileUrl in works.ts`);
  return resolveCommons("Special:FilePath/" + encodeURIComponent(pick.replace(/^File:/, "").replace(/ /g, "_")));
}

let ok = 0, skipped = 0, failed = 0;
for (const w of works) {
  if (!w.image) continue;
  if (w.gated) { console.log(`[fetch:art] · ${w.id}: gated (no concrete file yet) — skipped`); skipped++; continue; }
  if (have.has(w.id) && !force) { console.log(`[fetch:art] · ${w.id}: already present`); skipped++; continue; }
  const { fileUrl, sourcePage } = w.image;
  try {
    let hit = null;
    if (/metmuseum\.org/.test(sourcePage)) hit = await resolveMet(sourcePage, w).catch((e) => (console.warn(`  Met API: ${e.message}`), null));
    if (!hit && fileUrl && /Special:FilePath/.test(fileUrl) && !/TODO/.test(fileUrl)) hit = await resolveCommons(fileUrl);
    if (!hit && w.image.matchTitle) hit = await searchCommons(w).catch((e) => (console.warn(`  Commons search: ${e.message}`), null));
    if (!hit && fileUrl && /^https?:/.test(fileUrl) && !/TODO/.test(fileUrl)) hit = { url: fileUrl, meta: { source: "direct" } };
    const url = hit?.url;
    if (!url) {
      console.warn(`[fetch:art] ⚠ ${w.id}: no direct file URL yet (${w.image.license.slice(0, 60)}…). Download it by hand from ${sourcePage} → art/originals/${w.id}.jpg`);
      failed++;
      continue;
    }
    const res = await get(url);
    let buf = Buffer.from(await res.arrayBuffer());
    let type = res.headers.get("content-type") ?? "";
    // Met primaryImage files can be 20+ MB: cap the committed original at 2400px.
    try {
      const sharp = (await import("sharp")).default;
      const m = await sharp(buf).metadata();
      if (Math.max(m.width ?? 0, m.height ?? 0) > 2400) {
        buf = await sharp(buf).resize(2400, 2400, { fit: "inside" }).jpeg({ quality: 88 }).toBuffer();
        type = "image/jpeg";
      }
    } catch { /* sharp missing → keep the original */ }
    const file = join(outDir, `${w.id}.${ext(type, type === "image/jpeg" ? "x.jpg" : url)}`);
    for (const f of readdirSync(outDir)) if (f.replace(/\.[^.]+$/, "") === w.id) rmSync(join(outDir, f));
    writeFileSync(file, buf);
    sources[w.id] = { ...hit.meta, downloaded: url, expected: `${w.titleEn} — ${w.artistEn}` };
    writeFileSync(sourcesPath, JSON.stringify(sources, null, 2) + "\n");
    console.log(`  ↳ source says: ${hit.meta.title ?? "?"} / ${hit.meta.artist ?? "?"} (${hit.meta.width ?? "?"}×${hit.meta.height ?? "?"}, ${hit.meta.license ?? "?"})`);
    console.log(`[fetch:art] ✓ ${w.id} ← ${url} (${(buf.length / 1024).toFixed(0)} KB)`);
    ok++;
  } catch (e) {
    console.warn(`[fetch:art] ⚠ ${w.id}: ${e?.message ?? e}`);
    failed++;
  }
}
console.log(`[fetch:art] done: ${ok} downloaded, ${skipped} skipped, ${failed} need attention. Next: npm run build:images`);
