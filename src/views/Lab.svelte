<script lang="ts">
  /**
   * Lab 實驗室 — lay golden geometry over your own photo.
   * 100% local: the file is decoded in the browser and never uploaded.
   */
  import { onMount } from "svelte";
  import {
    PHI,
    arcSpiral,
    goldenSubdivide,
    phiGrid,
    thirdsGrid,
    diagonals,
    goldenTriangles,
    armature,
    polyline,
    rectPath,
    ALL_ORIENTATIONS,
    orientationKey,
    type Orientation,
  } from "../lib/geometry";
  import Footer from "../components/Footer.svelte";


  type LayerKey = "spiral" | "squares" | "phi" | "thirds" | "diag" | "triangles" | "armature";
  const LAYERS: { k: LayerKey; zh: string; en: string }[] = [
    { k: "spiral", zh: "螺旋", en: "Spiral" },
    { k: "squares", zh: "切分", en: "Squares" },
    { k: "phi", zh: "φ 網格", en: "φ grid" },
    { k: "thirds", zh: "三分法", en: "Thirds" },
    { k: "diag", zh: "對角線", en: "Diagonals" },
    { k: "triangles", zh: "黃金三角", en: "Golden triangles" },
    { k: "armature", zh: "和諧骨架", en: "Armature" },
  ];
  let on = $state<Record<LayerKey, boolean>>({ spiral: true, squares: true, phi: false, thirds: false, diag: false, triangles: false, armature: false });
  let color = $state("#e8c46a");
  let weight = $state(1.5);
  let opacity = $state(0.95);
  let watermark = $state(true);

  // photo
  let bitmap = $state<ImageBitmap | HTMLCanvasElement | null>(null);
  let photoW = $state(0);
  let photoH = $state(0);
  let fileName = $state("");
  let error = $state("");
  let canvas = $state<HTMLCanvasElement>();
  let stageEl = $state<HTMLDivElement>();
  let boxW = $state(0);
  let boxH = $state(0);
  let dropping = $state(false);
  let fileInput = $state<HTMLInputElement>();

  // overlay transform (photo-normalized centre, width as fraction of photo width)
  let cx = $state(0.5);
  let cy = $state(0.5);
  let scale = $state(0.9);
  let rot = $state(0);
  let orient = $state<Orientation>({ rotation: 0, flipX: false });

  const A = $derived(photoW && photoH ? photoW / photoH : 1.5);
  const disp = $derived.by(() => {
    if (!boxW || !boxH) return { w: 0, h: 0 };
    let w = boxW;
    let h = w / A;
    if (h > boxH) {
      h = boxH;
      w = h * A;
    }
    return { w: Math.floor(w), h: Math.floor(h) };
  });
  const portrait = $derived(orient.rotation === 90 || orient.rotation === 270);
  // local golden frame in display px
  const gw = $derived(scale * disp.w);
  const gh = $derived(portrait ? gw * PHI : gw / PHI);
  const frame = $derived({ x: 0, y: 0, w: gw, h: gh });
  const paths = $derived.by(() => {
    const out: { k: LayerKey; d: string; dashed?: boolean }[] = [];
    if (!gw) return out;
    const f = frame;
    out.push({ k: "squares", d: rectPath(f) });
    if (on.squares) for (const s of goldenSubdivide(f, orient, 8).squares) out.push({ k: "squares", d: rectPath({ x: s.x, y: s.y, w: s.size, h: s.size }) });
    if (on.spiral) out.push({ k: "spiral", d: arcSpiral(f, orient, 10).d });
    if (on.phi) for (const [a, b] of phiGrid(f)) out.push({ k: "phi", d: polyline([a, b]) });
    if (on.thirds) for (const [a, b] of thirdsGrid(f)) out.push({ k: "thirds", d: polyline([a, b]), dashed: true });
    if (on.diag) for (const [a, b] of diagonals(f, "both")) out.push({ k: "diag", d: polyline([a, b]) });
    if (on.triangles) for (const [a, b] of goldenTriangles(f, orient.flipX)) out.push({ k: "triangles", d: polyline([a, b]) });
    if (on.armature) for (const [a, b] of armature(f)) out.push({ k: "armature", d: polyline([a, b]) });
    return out;
  });
  const transform = $derived(`translate(${cx * disp.w} ${cy * disp.h}) rotate(${rot}) translate(${-gw / 2} ${-gh / 2})`);

  // ---------- loading ----------
  async function loadFile(file: File | Blob | null | undefined, name = "photo") {
    error = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      error = "請選擇圖片檔 · Please choose an image file.";
      return;
    }
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      bitmap = bmp;
      photoW = bmp.width;
      photoH = bmp.height;
      fileName = (file as File).name ?? name;
      fit(photoW >= photoH ? "landscape" : "portrait");
    } catch {
      error = "無法讀取這張圖片 · Could not decode this image.";
    }
  }
  function sample() {
    // a procedural "photo" made right here (no download): dusk sea, sun, headland
    const c = document.createElement("canvas");
    c.width = 1600;
    c.height = 1000;
    const g = c.getContext("2d")!;
    const sky = g.createLinearGradient(0, 0, 0, 640);
    sky.addColorStop(0, "#1b2433");
    sky.addColorStop(0.6, "#b0664a");
    sky.addColorStop(1, "#e7a970");
    g.fillStyle = sky;
    g.fillRect(0, 0, 1600, 640);
    const sea = g.createLinearGradient(0, 618, 0, 1000);
    sea.addColorStop(0, "#5d4a48");
    sea.addColorStop(1, "#121419");
    g.fillStyle = sea;
    g.fillRect(0, 618, 1600, 382);
    g.fillStyle = "#ffe2b0";
    g.beginPath();
    g.arc(988, 560, 52, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#0e0f12";
    g.beginPath();
    g.moveTo(0, 700);
    g.bezierCurveTo(260, 520, 420, 470, 610, 640);
    g.lineTo(610, 1000);
    g.lineTo(0, 1000);
    g.fill();
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(255,220,170,${0.05 + Math.random() * 0.12})`;
      g.fillRect(900 + Math.random() * 180, 630 + i * 9, 30 + Math.random() * 120, 2);
    }
    bitmap = c;
    photoW = c.width;
    photoH = c.height;
    fileName = "sample";
    fit("landscape");
  }
  function onDrop(e: DragEvent) {
    e.preventDefault();
    dropping = false;
    loadFile(e.dataTransfer?.files?.[0]);
  }
  function onPaste(e: ClipboardEvent) {
    const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith("image/"));
    if (item) loadFile(item.getAsFile(), "pasted");
  }

  // ---------- fit / orientation ----------
  function fit(kind: "landscape" | "portrait") {
    const want: Orientation = kind === "portrait" ? { rotation: 90, flipX: orient.flipX } : { rotation: 0, flipX: orient.flipX };
    orient = want;
    rot = 0;
    cx = 0.5;
    cy = 0.5;
    // largest golden rect inside the photo
    const Aph = photoW / photoH || 1.5;
    if (kind === "landscape") scale = Math.min(1, PHI / Aph);
    else scale = Math.min(1, 1 / (PHI * Aph));
  }
  function cycle() {
    const i = ALL_ORIENTATIONS.findIndex((o) => orientationKey(o) === orientationKey(orient));
    const wasPortrait = portrait;
    orient = ALL_ORIENTATIONS[(i + 1) % ALL_ORIENTATIONS.length];
    if (wasPortrait !== portrait) scale = Math.min(scale, portrait ? 1 / (PHI * A) : 1);
  }
  function flip() {
    orient = { ...orient, flipX: !orient.flipX };
  }

  // ---------- drawing the photo ----------
  $effect(() => {
    if (!canvas || !disp.w) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(disp.w * dpr);
    canvas.height = Math.round(disp.h * dpr);
    const g = canvas.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, disp.w, disp.h);
    if (bitmap) g.drawImage(bitmap, 0, 0, disp.w, disp.h);
  });

  // ---------- pointer interaction (move / scale / rotate, pinch + twist) ----------
  const pointers = new Map<number, { x: number; y: number }>();
  let mode: "move" | "scale" | "rotate" | null = null;
  let start = { cx: 0, cy: 0, scale: 0, rot: 0, x: 0, y: 0, dist: 0, ang: 0 };
  function local(e: PointerEvent) {
    const r = stageEl!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function twoInfo() {
    const [a, b] = [...pointers.values()];
    return { dist: Math.hypot(b.x - a.x, b.y - a.y), ang: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI };
  }
  function down(e: PointerEvent, m: "move" | "scale" | "rotate") {
    if (!bitmap) return;
    e.preventDefault();
    e.stopPropagation();
    stageEl!.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, local(e));
    mode = m;
    const p = local(e);
    start = { cx, cy, scale, rot, x: p.x, y: p.y, dist: 0, ang: 0 };
    if (pointers.size === 2) {
      const t = twoInfo();
      start = { ...start, dist: t.dist, ang: t.ang };
    }
  }
  function move(e: PointerEvent) {
    if (!pointers.has(e.pointerId) || !mode) return;
    pointers.set(e.pointerId, local(e));
    if (pointers.size === 2) {
      const t = twoInfo();
      if (start.dist === 0) start = { ...start, dist: t.dist, ang: t.ang, scale, rot };
      scale = Math.max(0.08, Math.min(3, start.scale * (t.dist / start.dist)));
      rot = start.rot + (t.ang - start.ang);
      return;
    }
    const p = local(e);
    const ox = cx * disp.w;
    const oy = cy * disp.h;
    if (mode === "move") {
      cx = start.cx + (p.x - start.x) / disp.w;
      cy = start.cy + (p.y - start.y) / disp.h;
    } else if (mode === "scale") {
      const d0 = Math.hypot(start.x - ox, start.y - oy);
      const d1 = Math.hypot(p.x - ox, p.y - oy);
      scale = Math.max(0.08, Math.min(3, start.scale * (d1 / Math.max(1, d0))));
    } else if (mode === "rotate") {
      let a = (Math.atan2(p.y - oy, p.x - ox) * 180) / Math.PI + 90;
      if (e.shiftKey) a = Math.round(a / 15) * 15;
      rot = a;
    }
  }
  function up(e: PointerEvent) {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) start.dist = 0;
    if (!pointers.size) mode = null;
  }
  function onWheel(e: WheelEvent) {
    if (!bitmap) return;
    e.preventDefault();
    scale = Math.max(0.08, Math.min(3, scale * (e.deltaY < 0 ? 1.04 : 1 / 1.04)));
  }
  function onKey(e: KeyboardEvent) {
    if (!bitmap) return;
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === "INPUT" && (e.target as HTMLInputElement).type !== "checkbox") return;
    const s = e.shiftKey ? 0.02 : 0.005;
    let used = true;
    switch (e.key) {
      case "ArrowLeft": cx -= s; break;
      case "ArrowRight": cx += s; break;
      case "ArrowUp": cy -= s; break;
      case "ArrowDown": cy += s; break;
      case "[": rot -= e.shiftKey ? 15 : 1; break;
      case "]": rot += e.shiftKey ? 15 : 1; break;
      case "+": case "=": scale = Math.min(3, scale * 1.03); break;
      case "-": scale = Math.max(0.08, scale / 1.03); break;
      case "f": case "F": flip(); break;
      case "o": case "O": cycle(); break;
      default: used = false;
    }
    if (used) e.preventDefault();
  }

  // ---------- export ----------
  async function exportPng() {
    if (!bitmap) return;
    const k0 = Math.min(1, 4096 / Math.max(photoW, photoH));
    const W = Math.round(photoW * k0);
    const H = Math.round(photoH * k0);
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d")!;
    g.drawImage(bitmap, 0, 0, W, H);
    const k = W / disp.w; // display px → output px
    g.save();
    g.globalAlpha = opacity;
    g.translate(cx * W, cy * H);
    g.rotate((rot * Math.PI) / 180);
    g.scale(k, k);
    g.translate(-gw / 2, -gh / 2);
    g.lineCap = "round";
    g.lineJoin = "round";
    for (const p of paths) {
      const path = new Path2D(p.d);
      g.setLineDash(p.dashed ? [5, 5] : []);
      if (p.k === "spiral") {
        g.strokeStyle = color;
        g.globalAlpha = opacity * 0.22;
        g.lineWidth = weight * 6;
        g.stroke(path);
        g.globalAlpha = opacity;
        g.lineWidth = weight * 1.5;
      } else {
        g.lineWidth = weight;
        g.strokeStyle = p.k === "squares" ? "rgba(245,241,232,0.7)" : p.k === "thirds" ? "#9fb2c4" : p.k === "phi" ? color : "#e0845b";
      }
      g.stroke(path);
    }
    g.restore();
    if (watermark) {
      const fs = Math.max(12, Math.round(W / 90));
      g.font = `${fs}px ui-monospace, monospace`;
      g.fillStyle = "rgba(245,241,232,0.75)";
      g.textAlign = "right";
      g.fillText("garyhsieh.com/golden · φ", W - fs, H - fs);
    }
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/png"));
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `golden-${(fileName || "photo").replace(/\.[^.]+$/, "")}.png`;
    a.dataset.external = "";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  onMount(() => {
    const ro = new ResizeObserver(() => {
      if (!stageEl) return;
      const parent = stageEl.parentElement!;
      boxW = parent.clientWidth;
      boxH = parent.clientHeight;
    });
    if (stageEl?.parentElement) ro.observe(stageEl.parentElement);
    addEventListener("paste", onPaste);
    addEventListener("keydown", onKey);
    return () => {
      ro.disconnect();
      removeEventListener("paste", onPaste);
      removeEventListener("keydown", onKey);
    };
  });
</script>

<div class="lab">
  <header class="lhead">
    <p class="eyebrow">實驗室 · Lab</p>
    <h1><span class="brush">實驗室</span> <span class="en">Try your own photo</span></h1>
    <p class="privacy"><span class="lock" aria-hidden="true">◎</span> 照片只在你的裝置上處理，不會上傳。<span class="en">Your photo is processed on this device only — never uploaded.</span></p>
  </header>
  <div class="grid">
    <div
      class="area"
      style={bitmap && boxW < 860 ? `height:${Math.round(Math.min(boxW / A + 76, 760))}px` : undefined}
      class:dropping
      ondragover={(e) => { e.preventDefault(); dropping = true; }}
      ondragleave={() => (dropping = false)}
      ondrop={onDrop}
      role="region"
      aria-label="照片區 Photo area"
    >
      <div
        class="stage"
        bind:this={stageEl}
        style="width:{bitmap ? disp.w : 0}px;height:{bitmap ? disp.h : 0}px"
        onpointermove={move}
        onpointerup={up}
        onpointercancel={up}
        onwheel={onWheel}
        role="application"
        aria-label="疊圖：拖曳移動、角落縮放、上方把手旋轉 Overlay: drag to move, corner to scale, top handle to rotate"
      >
        <canvas bind:this={canvas} style="width:{disp.w}px;height:{disp.h}px"></canvas>
        {#if bitmap}
          <svg class="ovl" width={disp.w} height={disp.h} style="opacity:{opacity};--c:{color};--wt:{weight}px">
            <g {transform}>
              {#each paths as p}
                {#if p.k === "spiral"}<path class="halo" d={p.d} />{/if}
                <path class="p k-{p.k}" class:dashed={p.dashed} d={p.d} />
              {/each}
              <rect class="hit" x="0" y="0" width={gw} height={gh} onpointerdown={(e) => down(e, "move")} role="button" tabindex="-1" aria-label="移動 move" />
              <circle class="h" cx={gw} cy={gh} r="9" onpointerdown={(e) => down(e, "scale")} role="button" tabindex="-1" aria-label="縮放 scale" />
              <circle class="h" cx="0" cy="0" r="9" onpointerdown={(e) => down(e, "scale")} role="button" tabindex="-1" aria-label="縮放 scale" />
              <path class="stem" d="M{gw / 2} 0V-26" />
              <circle class="h rot" cx={gw / 2} cy="-30" r="9" onpointerdown={(e) => down(e, "rotate")} role="button" tabindex="-1" aria-label="旋轉 rotate" />
            </g>
          </svg>
        {/if}
      </div>
      {#if !bitmap}
        <div class="drop">
          <svg viewBox="0 0 162 100" width="162" aria-hidden="true"><rect x="1" y="1" width="160" height="98" /><path d={arcSpiral({ x: 1, y: 1, w: 160, h: 98 }, { rotation: 0, flipX: false }, 8).d} /></svg>
          <p class="big">把照片拖進來 <span class="en">Drop a photo here</span></p>
          <p class="small">或貼上（⌘/Ctrl + V）· or paste</p>
          <div class="btns">
            <label class="btn solid">
              選擇照片 <span class="en">Choose</span>
              <input bind:this={fileInput} class="visually-hidden" type="file" accept="image/*" data-testid="lab-file" onchange={(e) => loadFile((e.target as HTMLInputElement).files?.[0])} />
            </label>
            <label class="btn">
              拍照 <span class="en">Camera</span>
              <input class="visually-hidden" type="file" accept="image/*" capture="environment" onchange={(e) => loadFile((e.target as HTMLInputElement).files?.[0])} />
            </label>
            <button class="btn" onclick={sample}>範例 <span class="en">Sample</span></button>
          </div>
          {#if error}<p class="err" role="alert">{error}</p>{/if}
        </div>
      {/if}
    </div>

    <aside class="ctrl" aria-label="控制 Controls">
      <fieldset>
        <legend class="eyebrow">疊圖 Overlays</legend>
        <div class="chips">
          {#each LAYERS as l}
            <button class="chip" aria-pressed={on[l.k]} onclick={() => (on[l.k] = !on[l.k])}>{l.zh} <span class="en">{l.en}</span></button>
          {/each}
        </div>
      </fieldset>
      <fieldset>
        <legend class="eyebrow">位置 Placement</legend>
        <div class="chips">
          <button class="chip" onclick={() => fit("landscape")} disabled={!bitmap}>貼合（橫）<span class="en">Fit ▭</span></button>
          <button class="chip" onclick={() => fit("portrait")} disabled={!bitmap}>貼合（直）<span class="en">Fit ▯</span></button>
          <button class="chip" onclick={cycle} disabled={!bitmap} title="O">⟳ 方向 <span class="en">{orient.rotation}°{orient.flipX ? " ⇋" : ""}</span></button>
          <button class="chip" onclick={flip} disabled={!bitmap} aria-pressed={orient.flipX} title="F">⇋ 翻轉 <span class="en">Flip</span></button>
        </div>
        <label class="row">旋轉 <span class="en">Rotate</span> <span class="mono">{rot.toFixed(0)}°</span>
          <input type="range" min="-180" max="180" step="1" bind:value={rot} disabled={!bitmap} />
        </label>
        <label class="row">大小 <span class="en">Size</span> <span class="mono">{(scale * 100).toFixed(0)}%</span>
          <input type="range" min="0.08" max="2" step="0.005" bind:value={scale} disabled={!bitmap} />
        </label>
      </fieldset>
      <fieldset>
        <legend class="eyebrow">樣式 Style</legend>
        <div class="chips">
          {#each [["#e8c46a", "金"], ["#e0845b", "赭"], ["#f5f1e8", "紙"], ["#1a1714", "墨"]] as [c, n]}
            <button class="swatch" class:on={color === c} style="--s:{c}" onclick={() => (color = c)} aria-pressed={color === c} title={n}><span class="visually-hidden">{n}</span></button>
          {/each}
          {#each [1, 1.5, 2.5] as w}
            <button class="chip" aria-pressed={weight === w} onclick={() => (weight = w)}>{w}px</button>
          {/each}
        </div>
        <label class="row">不透明度 <span class="en">Opacity</span> <span class="mono">{Math.round(opacity * 100)}</span>
          <input type="range" min="0.1" max="1" step="0.01" bind:value={opacity} />
        </label>
        <label class="check"><input type="checkbox" bind:checked={watermark} /> 浮水印 <span class="en">Watermark</span></label>
      </fieldset>
      <div class="acts">
        <button class="btn solid" onclick={exportPng} disabled={!bitmap} data-testid="lab-export">下載 PNG <span class="en">Export</span></button>
        {#if bitmap}<button class="btn" onclick={() => { bitmap = null; fileName = ""; if (fileInput) fileInput.value = ""; }}>換一張 <span class="en">New photo</span></button>{/if}
      </div>
      <p class="keys">鍵盤：方向鍵移動、[ ] 旋轉、+ − 縮放、F 翻轉、O 換方向。觸控：雙指縮放與旋轉。<span class="en">Keys: arrows move, [ ] rotate, + − scale, F flip, O orientation. Touch: pinch and twist.</span></p>
    </aside>
  </div>
</div>
<Footer />

<style>
  .lab {
    padding: calc(var(--nav-h) + var(--s-4)) var(--gutter) var(--s-5);
    max-width: 1600px;
    margin: 0 auto;
  }
  .lhead {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: var(--s-4);
  }
  h1 {
    font-weight: 400;
    font-size: clamp(38px, 5vw, 64px);
    display: flex;
    gap: 0.3em;
    align-items: baseline;
    flex-wrap: wrap;
    line-height: 1.15;
  }
  h1 .brush {
    color: var(--gold-bright);
    padding: 0.05em 0.1em;
  }
  h1 .en {
    font-size: 0.4em;
    color: var(--muted);
  }
  .privacy {
    font-size: 14px;
    color: var(--text-2);
  }
  .privacy .lock {
    color: var(--gold);
    margin-right: 6px;
  }
  .en {
    font-family: var(--font-latin);
    font-style: italic;
  }
  .privacy .en {
    color: var(--muted);
    margin-left: 6px;
    font-size: 15px;
  }
  .grid {
    display: grid;
    grid-template-columns: 61.8fr 38.2fr;
    gap: var(--s-4);
    align-items: start;
  }
  .area {
    position: relative;
    height: min(72svh, 860px);
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px dashed var(--line-2);
    background:
      radial-gradient(70% 60% at 60% 55%, rgba(217, 180, 90, 0.05), transparent 70%),
      var(--surface);
  }
  .area.dropping {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 8%, var(--surface));
  }
  .stage {
    position: relative;
    touch-action: none;
    user-select: none;
  }
  .stage canvas {
    display: block;
  }
  .ovl {
    position: absolute;
    inset: 0;
    overflow: visible;
  }
  .ovl :global(path) {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .p {
    stroke: var(--c);
    stroke-width: var(--wt);
  }
  .p.k-squares {
    stroke: rgba(245, 241, 232, 0.7);
  }
  .p.k-spiral {
    stroke-width: calc(var(--wt) * 1.5);
  }
  .p.k-thirds {
    stroke: var(--cool);
  }
  .p.k-diag,
  .p.k-triangles,
  .p.k-armature {
    stroke: var(--accent-lift);
  }
  .p.dashed {
    stroke-dasharray: 5 5;
  }
  .halo {
    stroke: var(--c);
    stroke-width: calc(var(--wt) * 6);
    opacity: 0.2;
  }
  .hit {
    fill: transparent;
    cursor: move;
  }
  .h {
    fill: var(--bg);
    stroke: var(--gold-bright);
    stroke-width: 1.5;
    cursor: nwse-resize;
  }
  .h.rot {
    cursor: grab;
  }
  .stem {
    stroke: var(--gold-bright);
    stroke-width: 1;
  }
  .drop {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    text-align: center;
    padding: 20px;
  }
  .drop svg rect,
  .drop svg path {
    fill: none;
    stroke: var(--gold);
    stroke-width: 1;
    opacity: 0.7;
  }
  .drop .big {
    font-family: var(--font-serif);
    font-size: 20px;
  }
  .drop .big .en {
    display: block;
    color: var(--muted);
    font-size: 18px;
  }
  .drop .small {
    font-size: 13px;
    color: var(--dim);
  }
  .btns {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    justify-content: center;
    margin-top: 6px;
  }
  .btns label {
    cursor: pointer;
  }
  .btns .en {
    font-size: 15px;
  }
  .err {
    color: #f3b394;
  }
  .ctrl {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  fieldset {
    border: 0;
    border-top: 1px solid var(--line);
    padding: 14px 0 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  legend {
    padding: 0 8px 0 0;
  }
  .chips {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    align-items: center;
  }
  .chips .chip .en {
    font-size: 13.5px;
  }
  .chip:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .row {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 4px 8px;
    font-size: 13px;
    align-items: center;
  }
  .row input {
    grid-column: 1 / -1;
    width: 100%;
  }
  .row .en {
    color: var(--muted);
  }
  .swatch {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: var(--s);
    box-shadow: 0 0 0 1px var(--line-2);
  }
  .swatch.on {
    box-shadow:
      0 0 0 2px var(--bg),
      0 0 0 3px var(--gold-bright);
  }
  .check {
    font-size: 13px;
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .acts {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .acts .btn:disabled {
    opacity: 0.4;
  }
  .acts .en {
    font-size: 15px;
  }
  .keys {
    font-size: 12.5px;
    color: var(--dim);
    line-height: 1.7;
  }
  .keys .en {
    display: block;
    font-size: 13.5px;
  }
  @media (max-width: 899px) {
    .grid {
      grid-template-columns: 1fr;
    }
    .area {
      height: min(62svh, 120vw);
    }
  }
</style>
