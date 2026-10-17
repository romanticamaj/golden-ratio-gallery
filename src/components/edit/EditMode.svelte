<script lang="ts">
  /**
   * ?edit=1 — calibration mode. Drag / resize (φ-locked, Shift = free) / rotate /
   * flip overlays and focal points by eye, then "Copy JSON" and paste the result
   * over the work's `overlays` / `focalPoints` in src/data/works.ts.
   */
  import { onMount, untrack } from "svelte";
  import type { Overlay, Work } from "../../data/catalog";
  import { buildGroups, type FocalPoint } from "../../lib/overlay/shapes";
  import { lockPhi, rectAspect, PHI, nextOrientation, type Rotation } from "../../lib/geometry";
  import OverlayView from "../overlay/Overlay.svelte";

  let { work, A, w, h }: { work: Work; A: number; w: number; h: number } = $props();
  const KEY = untrack(() => `golden:edit:${work.id}`);
  const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

  let overlays = $state<Overlay[]>(untrack(() => clone(work.overlays)));
  let focal = $state<FocalPoint[]>(untrack(() => clone(work.focalPoints)));
  let sel = $state<string | null>(untrack(() => work.overlays[0]?.id ?? null));
  let draft = $state<{ overlays: Overlay[]; focal: FocalPoint[] } | null>(null);
  let copied = $state("");
  let showJson = $state(false);

  const groups = $derived(buildGroups(overlays, focal, A));
  const selOv = $derived(overlays.find((o) => o.id === sel));
  // the selected overlay's handles go last (on top) so it wins overlapping hits
  const drawOrder = $derived([...overlays.filter((o) => o.id !== sel), ...overlays.filter((o) => o.id === sel)]);

  onMount(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) draft = JSON.parse(raw);
    } catch {
      /* ignore */
    }
  });
  let saveT = 0;
  $effect(() => {
    const snap = JSON.stringify({ overlays, focal });
    clearTimeout(saveT);
    saveT = window.setTimeout(() => {
      try {
        if (snap !== JSON.stringify({ overlays: work.overlays, focalPoints: work.focalPoints })) localStorage.setItem(KEY, snap);
      } catch {
        /* ignore */
      }
    }, 300);
  });

  /** render the side panel at <body> level (escapes the sticky stage's stacking context) */
  function portal(node: HTMLElement) {
    document.body.appendChild(node);
    return { destroy: () => node.remove() };
  }

  const r4 = (v: number) => Math.round(v * 10000) / 10000;
  const isRectish = (o: Overlay): o is Extract<Overlay, { type: "goldenRect" | "spiral" | "rect" }> => o.type === "goldenRect" || o.type === "spiral" || o.type === "rect";
  const isGrid = (o: Overlay): o is Extract<Overlay, { type: "phiGrid" | "thirdsGrid" }> => o.type === "phiGrid" || o.type === "thirdsGrid";
  const portraitOf = (o: { rotation?: number }) => o.rotation === 90 || o.rotation === 270;

  function rectOf(o: Overlay): { x: number; y: number; w: number; h: number } | null {
    if (isRectish(o)) return { x: o.x, y: o.y, w: o.w, h: o.h };
    if (isGrid(o)) return { x: o.x ?? 0, y: o.y ?? 0, w: o.w ?? 1, h: o.h ?? 1 };
    return null;
  }
  function setRect(o: Overlay, r: { x: number; y: number; w: number; h: number }) {
    Object.assign(o, { x: r4(r.x), y: r4(r.y), w: r4(r.w), h: r4(r.h) });
    if (o.type === "spiral") {
      // keep the authored eye field in sync (renderer recomputes it anyway)
      const k = 0.7236;
      const rot = o.rotation;
      let ex = rot === 0 || rot === 270 ? k : 1 - k;
      const ey = rot === 0 || rot === 90 ? k : 1 - k;
      if (o.flipX) ex = 1 - ex;
      o.eye = { x: r4(o.x + ex * o.w), y: r4(o.y + ey * o.h) };
    }
  }

  // ---------- dragging ----------
  type Drag = { kind: string; id: string; idx?: number; sx: number; sy: number; start: unknown; shift: boolean };
  let drag: Drag | null = null;
  function begin(e: PointerEvent, kind: string, id: string, idx?: number) {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    sel = id === "focal" ? sel : id;
    const o = overlays.find((x) => x.id === id);
    drag = { kind, id, idx, sx: e.clientX, sy: e.clientY, start: clone(id === "focal" ? focal[idx!] : o), shift: e.shiftKey };
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    const dx = (e.clientX - drag.sx) / w;
    const dy = (e.clientY - drag.sy) / h;
    if (drag.id === "focal") {
      const s = drag.start as FocalPoint;
      focal[drag.idx!].x = r4(s.x + dx);
      focal[drag.idx!].y = r4(s.y + dy);
      return;
    }
    const o = overlays.find((x) => x.id === drag!.id);
    if (!o) return;
    const s = drag.start as Overlay;
    if (drag.kind === "body") {
      const r = rectOf(s);
      if (r) setRect(o, { ...r, x: r.x + dx, y: r.y + dy });
      else if (o.type === "line" && s.type === "line") Object.assign(o, { x1: r4(s.x1 + dx), y1: r4(s.y1 + dy), x2: r4(s.x2 + dx), y2: r4(s.y2 + dy) });
      else if (o.type === "circle" && s.type === "circle") Object.assign(o, { cx: r4(s.cx + dx), cy: r4(s.cy + dy) });
      else if (o.type === "point" && s.type === "point") Object.assign(o, { x: r4(s.x + dx), y: r4(s.y + dy) });
      else if (o.type === "pentagram" && s.type === "pentagram") Object.assign(o, { cx: r4(s.cx + dx), cy: r4(s.cy + dy) });
    } else if (drag.kind.startsWith("corner")) {
      const r0 = rectOf(s)!;
      const c = drag.kind.slice(6); // tl tr bl br
      let { x, y, w: rw, h: rh } = r0;
      if (c.includes("r")) rw = r0.w + dx;
      if (c.includes("l")) { x = r0.x + dx; rw = r0.w - dx; }
      if (c.includes("b")) rh = r0.h + dy;
      if (c.includes("t")) { y = r0.y + dy; rh = r0.h - dy; }
      const lock = (o.type === "goldenRect" || o.type === "spiral") && !e.shiftKey && !drag.shift;
      if (lock) {
        const locked = lockPhi({ x, y, w: Math.max(0.01, rw), h: rh }, A, portraitOf(o));
        if (c.includes("t")) locked.y = r0.y + r0.h - locked.h;
        rw = locked.w;
        rh = locked.h;
        y = locked.y;
      }
      setRect(o, { x, y, w: Math.max(0.01, rw), h: Math.max(0.01, rh) });
    } else if (drag.kind === "p1" && o.type === "line" && s.type === "line") {
      Object.assign(o, { x1: r4(s.x1 + dx), y1: r4(s.y1 + dy) });
    } else if (drag.kind === "p2" && o.type === "line" && s.type === "line") {
      Object.assign(o, { x2: r4(s.x2 + dx), y2: r4(s.y2 + dy) });
    } else if (drag.kind === "radius" && o.type === "circle" && s.type === "circle") {
      o.r = r4(Math.max(0.003, s.r + dx));
    }
  }
  function end() {
    drag = null;
  }

  // ---------- commands ----------
  function rotate(o: Overlay) {
    if (o.type !== "goldenRect" && o.type !== "spiral") return;
    const next = nextOrientation({ rotation: (o.rotation ?? 0) as Rotation, flipX: !!o.flipX });
    // cycle rotation only (flip has its own button)
    const rot = (((o.rotation ?? 0) + 90) % 360) as Rotation;
    void next;
    const wasPortrait = portraitOf(o);
    o.rotation = rot;
    if (wasPortrait !== portraitOf(o)) {
      const locked = lockPhi({ x: o.x, y: o.y, w: o.w, h: o.h }, A, portraitOf(o));
      setRect(o, locked);
    } else setRect(o, { x: o.x, y: o.y, w: o.w, h: o.h });
  }
  function flip(o: Overlay) {
    if (o.type !== "goldenRect" && o.type !== "spiral") return;
    o.flipX = !o.flipX;
    setRect(o, { x: o.x, y: o.y, w: o.w, h: o.h });
  }
  function depth(o: Overlay, d: number) {
    if (o.type !== "goldenRect") return;
    o.subdivisions = Math.max(1, Math.min(12, (o.subdivisions ?? 5) + d));
  }
  function relock(o: Overlay) {
    if (o.type !== "goldenRect" && o.type !== "spiral") return;
    setRect(o, lockPhi({ x: o.x, y: o.y, w: o.w, h: o.h }, A, portraitOf(o)));
  }
  function addFocal() {
    focal.push({ x: 0.5, y: 0.5, labelZh: "新焦點", labelEn: "new focal point" });
  }

  function onKey(e: KeyboardEvent) {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    const o = selOv;
    if (!o) return;
    const step = e.shiftKey ? 0.01 : 0.001;
    const nudge: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (nudge[e.key]) {
      e.preventDefault();
      const [dx, dy] = nudge[e.key];
      const r = rectOf(o);
      if (r) setRect(o, { ...r, x: r.x + dx, y: r.y + dy });
      else if (o.type === "line") Object.assign(o, { x1: r4(o.x1 + dx), y1: r4(o.y1 + dy), x2: r4(o.x2 + dx), y2: r4(o.y2 + dy) });
      else if (o.type === "circle") Object.assign(o, { cx: r4(o.cx + dx), cy: r4(o.cy + dy) });
      else if (o.type === "point") Object.assign(o, { x: r4(o.x + dx), y: r4(o.y + dy) });
    } else if (e.key === "r" || e.key === "R") rotate(o);
    else if (e.key === "f" || e.key === "F") flip(o);
  }
  onMount(() => {
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  // ---------- output ----------
  function literal(v: unknown, indent = "  "): string {
    const fmt = (x: unknown): string => {
      if (typeof x === "number") return String(r4(x));
      if (typeof x === "string") return JSON.stringify(x);
      if (typeof x === "boolean") return String(x);
      if (Array.isArray(x)) return `[${x.map(fmt).join(", ")}]`;
      if (x && typeof x === "object")
        return `{ ${Object.entries(x as Record<string, unknown>)
          .filter(([, val]) => val !== undefined)
          .map(([k, val]) => `${k}: ${fmt(val)}`)
          .join(", ")} }`;
      return "undefined";
    };
    return (v as unknown[]).map((x) => `${indent}  ${fmt(x)},`).join("\n");
  }
  const json = $derived(`  overlays: [\n${literal(overlays)}\n  ],\n  focalPoints: [\n${literal(focal)}\n  ],`);
  async function copy() {
    try {
      await navigator.clipboard.writeText(json);
      copied = "已複製 Copied ✓";
    } catch {
      showJson = true;
      copied = "請手動複製 Copy manually ↓";
    }
    setTimeout(() => (copied = ""), 2400);
  }
  function restore() {
    if (!draft) return;
    overlays = draft.overlays;
    focal = draft.focal;
    draft = null;
  }
  function discard() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    draft = null;
  }
  function resetAll() {
    overlays = clone(work.overlays);
    focal = clone(work.focalPoints);
  }
  const px = (x: number) => x * w;
  const py = (y: number) => y * h;
  const readout = $derived.by(() => {
    if (!selOv) return "";
    const r = rectOf(selOv);
    if (!r) return "";
    const ar = rectAspect(r, A);
    const rr = ar < 1 ? 1 / ar : ar;
    return `x ${r.x.toFixed(4)} y ${r.y.toFixed(4)} w ${r.w.toFixed(4)} h ${r.h.toFixed(4)} · 1:${rr.toFixed(3)} · Δφ ${(((rr - PHI) / PHI) * 100).toFixed(2)}%`;
  });
</script>

<div class="edit-ov">
  <OverlayView {groups} {A} heightPx={h} title="edit" />
</div>
<svg class="handles" width={w} height={h} onpointermove={move} onpointerup={end} onpointercancel={end} role="application" aria-label="校準模式 Calibration">
  {#each drawOrder as o (o.id)}
    {@const r = rectOf(o)}
    {#if r}
      <rect
        class="body"
        class:sel={sel === o.id}
        x={px(r.x)}
        y={py(r.y)}
        width={Math.max(4, px(r.w))}
        height={Math.max(4, py(r.h))}
        onpointerdown={(e) => begin(e, "body", o.id)}
        role="button"
        tabindex="-1"
        aria-label={o.id}
      />
      {#if sel === o.id}
        {#each [["tl", r.x, r.y], ["tr", r.x + r.w, r.y], ["bl", r.x, r.y + r.h], ["br", r.x + r.w, r.y + r.h]] as [c, cx, cy]}
          <circle class="hdl" cx={px(cx as number)} cy={py(cy as number)} r="7" onpointerdown={(e) => begin(e, "corner" + c, o.id)} role="button" tabindex="-1" aria-label="resize {c}" />
        {/each}
      {/if}
    {:else if o.type === "line"}
      <line class="body line" class:sel={sel === o.id} x1={px(o.x1)} y1={py(o.y1)} x2={px(o.x2)} y2={py(o.y2)} onpointerdown={(e) => begin(e, "body", o.id)} role="button" tabindex="-1" aria-label={o.id} />
      {#if sel === o.id}
        <circle class="hdl" cx={px(o.x1)} cy={py(o.y1)} r="7" onpointerdown={(e) => begin(e, "p1", o.id)} role="button" tabindex="-1" aria-label="start" />
        <circle class="hdl" cx={px(o.x2)} cy={py(o.y2)} r="7" onpointerdown={(e) => begin(e, "p2", o.id)} role="button" tabindex="-1" aria-label="end" />
      {/if}
    {:else if o.type === "circle"}
      <circle class="body" class:sel={sel === o.id} cx={px(o.cx)} cy={py(o.cy)} r={Math.max(8, px(o.r))} onpointerdown={(e) => begin(e, "body", o.id)} role="button" tabindex="-1" aria-label={o.id} />
      {#if sel === o.id}<circle class="hdl" cx={px(o.cx + o.r)} cy={py(o.cy)} r="7" onpointerdown={(e) => begin(e, "radius", o.id)} role="button" tabindex="-1" aria-label="radius" />{/if}
    {:else if o.type === "point"}
      <circle class="body pt" class:sel={sel === o.id} cx={px(o.x)} cy={py(o.y)} r="11" onpointerdown={(e) => begin(e, "body", o.id)} role="button" tabindex="-1" aria-label={o.id} />
    {/if}
  {/each}
  {#each focal as f, i}
    <circle class="hdl focal" cx={px(f.x)} cy={py(f.y)} r="9" onpointerdown={(e) => begin(e, "body", "focal", i)} role="button" tabindex="-1" aria-label="focal {f.labelEn}" />
  {/each}
</svg>

<aside class="panel" use:portal aria-label="校準面板 Calibration panel">
  <p class="eyebrow">校準模式 Calibration · ?edit=1</p>
  {#if draft}
    <div class="banner">
      有未套用的草稿 · unsaved draft found
      <button class="chip" onclick={restore}>還原 Restore</button>
      <button class="chip" onclick={discard}>捨棄 Discard</button>
    </div>
  {/if}
  <ul class="list">
    {#each overlays as o (o.id)}
      <li><button class:on={sel === o.id} onclick={() => (sel = o.id)}><span class="mono">{o.id}</span> <span class="t">{o.type}</span></button></li>
    {/each}
  </ul>
  {#if selOv}
    <div class="tools">
      {#if selOv.type === "goldenRect" || selOv.type === "spiral"}
        <button class="chip" onclick={() => rotate(selOv)} title="R">⟳ 轉向 {selOv.rotation ?? 0}°</button>
        <button class="chip" onclick={() => flip(selOv)} aria-pressed={!!selOv.flipX} title="F">⇋ 翻轉 flip</button>
        <button class="chip" onclick={() => relock(selOv)}>φ 鎖定 lock</button>
      {/if}
      {#if selOv.type === "goldenRect"}
        <button class="chip" onclick={() => depth(selOv, -1)}>− 層</button>
        <span class="mono">{selOv.subdivisions ?? 5}</span>
        <button class="chip" onclick={() => depth(selOv, 1)}>+ 層</button>
      {/if}
    </div>
    {#if readout}<p class="mono readout">{readout}</p>{/if}
  {/if}
  <p class="eyebrow">焦點 Focal points</p>
  <ul class="focal-list">
    {#each focal as f, i}
      <li>
        <input aria-label="中文標籤" bind:value={f.labelZh} />
        <input aria-label="English label" bind:value={f.labelEn} />
        <span class="mono">{f.x.toFixed(3)}, {f.y.toFixed(3)}</span>
        <button class="x" onclick={() => focal.splice(i, 1)} aria-label="刪除 remove">×</button>
      </li>
    {/each}
  </ul>
  <div class="tools">
    <button class="chip" onclick={addFocal}>+ 焦點 focal</button>
    <button class="chip" onclick={resetAll}>⟲ 重設 reset</button>
  </div>
  <div class="tools">
    <button class="btn solid" onclick={copy}>複製 JSON Copy</button>
    <button class="chip" onclick={() => (showJson = !showJson)}>{showJson ? "隱藏" : "顯示"} JSON</button>
    {#if copied}<span class="ok">{copied}</span>{/if}
  </div>
  {#if showJson}<textarea readonly rows="10" value={json}></textarea>{/if}
  <p class="help">拖曳框身移動、拖角縮放（φ 鎖定，Shift 自由）、方向鍵微調（Shift ×10）、R 轉向、F 翻轉。貼回 <code>src/data/works.ts</code> 的 <code>{work.id}</code>。</p>
</aside>

<style>
  .edit-ov {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .edit-ov :global([data-ov]),
  .edit-ov :global([data-enter]) {
    visibility: visible !important;
    opacity: 1 !important;
  }
  .handles {
    position: absolute;
    inset: 0;
    z-index: 5;
    touch-action: none;
  }
  .body {
    fill: transparent;
    stroke: rgba(159, 178, 196, 0.35);
    stroke-dasharray: 3 4;
    cursor: move;
  }
  .body.line {
    stroke-width: 12;
    stroke: rgba(159, 178, 196, 0.12);
    stroke-dasharray: none;
  }
  .body.sel {
    stroke: var(--gold-bright);
    stroke-dasharray: none;
    fill: rgba(217, 180, 90, 0.04);
  }
  .body.pt {
    fill: rgba(217, 180, 90, 0.1);
  }
  .hdl {
    fill: var(--bg);
    stroke: var(--gold-bright);
    stroke-width: 1.5;
    cursor: grab;
  }
  .hdl.focal {
    stroke: var(--accent-lift);
  }
  .panel {
    position: fixed;
    right: 16px;
    top: calc(var(--nav-h) + 8px);
    bottom: 16px;
    width: min(340px, calc(100vw - 32px));
    overflow: auto;
    z-index: 60;
    background: rgba(23, 20, 17, 0.96);
    border: 1px solid var(--line-2);
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    font-size: 13px;
  }
  .banner {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    padding: 8px;
    border: 1px solid color-mix(in srgb, var(--gold) 50%, transparent);
    color: var(--gold-bright);
  }
  .list,
  .focal-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 2px;
  }
  .list button {
    width: 100%;
    text-align: left;
    padding: 6px 8px;
    display: flex;
    justify-content: space-between;
  }
  .list button.on {
    background: color-mix(in srgb, var(--gold) 14%, transparent);
    color: var(--gold-bright);
  }
  .list .t {
    color: var(--dim);
  }
  .focal-list li {
    display: grid;
    grid-template-columns: 1fr 1fr auto auto;
    gap: 4px;
    align-items: center;
  }
  .focal-list input {
    min-width: 0;
    background: var(--surface-2);
    border: 1px solid var(--line);
    color: var(--text);
    padding: 4px 6px;
    font-size: 12px;
  }
  .focal-list .mono {
    font-size: 10.5px;
    color: var(--dim);
  }
  .x {
    width: 24px;
    color: var(--muted);
  }
  .tools {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    align-items: center;
  }
  .tools .chip {
    min-height: 30px;
    padding: 0 10px;
    font-size: 12px;
  }
  .readout {
    font-size: 11px;
    color: var(--gold-bright);
    word-break: break-word;
  }
  .ok {
    color: var(--gold-bright);
  }
  textarea {
    width: 100%;
    font-family: var(--font-mono);
    font-size: 11px;
    background: var(--ink-950);
    color: var(--text-2);
    border: 1px solid var(--line);
  }
  .help {
    color: var(--dim);
    font-size: 12px;
    line-height: 1.6;
  }
  code {
    font-family: var(--font-mono);
    color: var(--text-2);
  }
</style>
