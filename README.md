# 黃金比例 Golden Ratio Gallery

> 用動畫把 φ 疊上經典作品，一步一步拆解構圖——也誠實標出哪些只是「一種讀法」，哪些是迷思。
> An animated, honest dissection of the golden ratio in art, music and nature — by [Gary Hsieh 謝冠宇](https://www.garyhsieh.com).

A standalone static site (Svelte 5 + Vite). Clone, `npm ci`, `npm run dev` — that's it.
It builds for any base path (`GOLDEN_BASE`), so it can also be mounted under a sub-path such as `garyhsieh.com/golden/`.

## 這是什麼 What it is

- **展廳 Works** — 19 works (painting, portrait, sculpture, architecture, music, nature, generative), laid out as a golden-rectangle mosaic.
- **解剖 Dissection** — each work is one GSAP timeline with a label per step: frame → squares → spiral → φ grid vs thirds → verdict. Scroll-scrub on desktop, tap / swipe on phones, ← → keys everywhere, a scrubber, and `?step=N` deep links. A layers panel (frame, squares, spiral, φ grid, thirds, lines, marks, focal points; opacity, colour, weight; hold **H** for before/after).
- **誠實 Honesty** — every work carries a confidence badge (強 / 有爭議 / 弱 / 讀法 / 迷思 / 對照組) and a skeptic's note. The nautilus (≈1.33) and the Parthenon (≈2.25) are in here *because* they are myths.
- **音樂 Music** — pieces are drawn as structure timelines inside a golden rectangle. An optional WebAudio sketch uses **generated tones only** (off by default): no recordings, no lyrics.
- **生成 Generative** — Fibonacci squares, a sunflower with a golden-angle slider, a pineapple lattice (5/8/13), the nautilus myth-buster, a schematic Parthenon.
- **實驗室 Lab** — lay spirals / grids / golden triangles / armature over your own photo; move, scale, rotate, flip, 8 orientations; export a PNG. **The photo never leaves the browser.**
- **關於 φ About** — definition, algebra, Fibonacci convergence, golden angle, pentagram, myth vs evidence, credits.

Stack: Svelte 5 (runes) · Vite 8 · TypeScript 5.9 · GSAP 3.15 (ScrollTrigger, DrawSVG, SplitText, Flip, Observer, CustomEase) · Lenis · sharp (build) · Vitest · Playwright. `prefers-reduced-motion` is fully respected (no smooth scroll, no scrub, steps cross-fade, opening shows its end state).

## 開發 Development

Node ≥ 22.18 recommended (`.nvmrc`).

```bash
npm ci
npm run dev            # http://localhost:5173/  (first run builds AVIF/WebP image variants — a few minutes, cached after)
npm test               # vitest: geometry + data validation
npm run check          # svelte-check / TypeScript
npm run build          # → dist/   (base "/" by default)
GOLDEN_BASE=/golden/ npm run build   # what the main site runs
npm run test:e2e       # Playwright: builds with GOLDEN_BASE=/golden/ and serves dist at /golden/
```

`npm run build` = subset the brush font → build image variants (no-op with a warning when `art/originals/` is empty) → `vite build`, then a small plugin writes one `index.html` per route (`dist/works/`, `dist/about/`, `dist/lab/`, `dist/w/<id>/`) with its own `<title>`, description and OG tags, plus `dist/routes.json` — so a static host serves deep links without rewrites. It needs nothing beyond npm (no network for images).

Screenshots: `node scripts/serve-dist.mjs 4173` then `npm run shots` (writes `docs/screenshots/`).

## 影像 Images: `npm run fetch:art`

The open-data originals are committed in `art/originals/` (with `_sources.json`: what each source reported — title, artist, real size, licence — so a wrong file is caught by its title). A work without a file still works: it shows an aspect-correct *plate* ("影像待取得 · Image pending") under the fully working overlays.

The **Fetch open-data art** GitHub Action runs `fetch:art` on a GitHub runner and commits new originals back to the branch (on push to `src/data/works.ts` / `scripts/fetch-art.mjs`, or manually from the Actions tab).

```bash
npm run fetch:art      # downloads open-data files into art/originals/<id>.<ext>
npm run build:images   # sharp → AVIF/WebP 480/960/1600/2400w + blur placeholder + real size
git add art/originals  # originals are committed; generated variants are not
```

`fetch:art` resolves Wikimedia Commons files through the Commons API (and The Met Open Access API), checks each result against `image.matchTitle`, and falls back to a Commons search when no file is pinned. 翠玉白菜 still needs a file by hand from 故宮 Open Data <https://open.npm.gov.tw/>. Needs Node ≥ 22.18 (it reads `src/data/works.ts` directly).

## 校準 Edit / calibration mode

All image overlays were calibrated against the real files (2026-10). To adjust one by eye:

1. Open any work with `?edit=1`, e.g. `/golden/w/hokusai-great-wave?edit=1`.
2. Drag a rectangle to move it; drag a corner to resize (φ-locked; hold **Shift** for free); **R** rotates the spiral's first square (0/90/180/270), **F** flips; arrows nudge 0.001 (Shift ×10). Drag line ends, circle radii, points and focal points; edit focal labels.
3. Press **複製 JSON Copy** and paste the `overlays:` / `focalPoints:` blocks over that work in `src/data/works.ts`. Drafts autosave in `localStorage` (restore / discard banner).

Coordinates are normalized to the image (0–1). See the header of `src/data/works.ts` for the spiral conventions.

## 授權 Licensing

- **Code**: MIT — see [LICENSE](LICENSE).
- **Images**: public domain / CC0 / CC BY 4.0 only (Gary's open-data rule). Licence, source and credit are recorded per work in `src/data/works.ts`, shown next to every image and listed on `/about#credits`. 陳澄波《夏日街景》 is gated (hidden) until a concrete public-domain file is pinned.
- **Music**: facts only (bar counts, section boundaries from cited analyses). No recordings; no lyrics (e.g. 〈望春風〉 lyrics by 李臨秋 remain in copyright until the end of 2029).
- **Fonts**: 辰宇落雁體 Chenyuluoyan (SIL OFL 1.1; a web subset is generated at build), Noto Serif/Sans TC, Cormorant Garamond, JetBrains Mono (all OFL, via Fontsource).

## Layout

```
src/lib/geometry/   pure φ geometry (unit-tested): subdivide, spiral, orientations (D4), grids, mosaic
src/lib/timeline/   data → GSAP master timeline with step labels
src/lib/overlay/    overlay primitives shared by stage, edit mode and exporters
src/data/works.ts   content (plan B) · src/data/catalog.ts  presentation layer + routes
src/views/          Home (opening) · Works · Dissection · About · Lab · NotFound
src/generative/     MusicStage · Phyllotaxis · Pineapple · Nautilus · Parthenon · FibonacciBackdrop
scripts/            fonts · build-images · fetch-art · serve-dist · screenshots
```
