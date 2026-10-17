<script lang="ts">
  /** Extra layers for the prologue: the cut line, the ratio ladder, square numbers. */
  import { untrack } from "svelte";
  import type { Work } from "../data/catalog";
  import { fibRatios, goldenSubdivide, polyline, PHI, INV_PHI } from "../lib/geometry";

  let { work, A, heightPx }: { work: Work; A: number; heightPx: number } = $props();
  const u = $derived(1 / Math.max(1, heightPx));
  const sqOv = $derived(work.overlays.find((o) => o.type === "goldenRect") as Extract<Work["overlays"][number], { type: "goldenRect" }>);
  const squares = $derived(
    sqOv
      ? goldenSubdivide({ x: sqOv.x * A, y: sqOv.y, w: sqOv.w * A, h: sqOv.h }, { rotation: (sqOv.rotation ?? 0) as 0, flipX: !!sqOv.flipX }, sqOv.subdivisions ?? 8).squares
      : [],
  );
  const FIB = [34, 21, 13, 8, 5, 3, 2, 1, 1];

  // the cut: a+b on one line, divided at 1/φ
  const AA = untrack(() => A);
  const cx0 = 0.14 * AA, cx1 = 0.86 * AA, cy = 0.46;
  const cut = cx0 + (cx1 - cx0) * INV_PHI;

  // ratio ladder chart
  const rs = fibRatios(9);
  const rx0 = 0.16 * AA, rx1 = 0.84 * AA, ry = (v: number) => 0.55 - (v - PHI) * 0.55;
  const rpts = rs.map((r, i) => ({ x: rx0 + (i / (rs.length - 1)) * (rx1 - rx0), y: ry(r.value), r }));
</script>

<svg viewBox="0 0 {A} 1" preserveAspectRatio="none" class="bd" style="--u:{u}" aria-hidden="true">
  <g data-ov="cut" data-kind="lines" class="grp">
    <g data-enter="draw" class="prim warm"><path class="halo draw" d={polyline([{ x: cx0, y: cy }, { x: cx1, y: cy }])} /><path class="line draw" d={polyline([{ x: cx0, y: cy }, { x: cx1, y: cy }])} /></g>
    <g data-enter="draw" data-seq="1" class="prim gold"><path class="line draw" d={polyline([{ x: cut, y: cy - 0.07 }, { x: cut, y: cy + 0.07 }])} /></g>
    <g data-enter="draw" data-seq="2" class="prim paper">
      <path class="line draw" d={`M${cx0} ${cy + 0.1}L${cx0} ${cy + 0.12}L${cut - 0.006} ${cy + 0.12}L${cut - 0.006} ${cy + 0.1}`} />
      <path class="line draw" d={`M${cut + 0.006} ${cy + 0.1}L${cut + 0.006} ${cy + 0.12}L${cx1} ${cy + 0.12}L${cx1} ${cy + 0.1}`} />
      <path class="line draw" d={`M${cx0} ${cy - 0.1}L${cx0} ${cy - 0.12}L${cx1} ${cy - 0.12}L${cx1} ${cy - 0.1}`} />
    </g>
  </g>
  <g data-ov="ratios" data-kind="phi" class="grp">
    <g data-enter="fade" class="prim gold dashed"><path class="line" d={polyline([{ x: rx0 - 0.04, y: ry(PHI) }, { x: rx1 + 0.04, y: ry(PHI) }])} /></g>
    <g data-enter="draw" data-seq="1" class="prim warm"><path class="halo draw" d={polyline(rpts)} /><path class="line draw" d={polyline(rpts)} /></g>
    {#each rpts as p, i}
      <g data-enter="pop" data-seq={i + 1} class="prim gold"><circle class="dot" cx={p.x} cy={p.y} r="0.009" /></g>
    {/each}
  </g>
</svg>
<div class="bd-labels" aria-hidden="true">
  <span data-ov="cut" class="l" style="left:{((cx0 + cx1) / 2 / A) * 100}%;top:{(cy - 0.2) * 100}%"><b class="mono">a + b</b></span>
  <span data-ov="cut" class="l" style="left:{((cx0 + cut) / 2 / A) * 100}%;top:{(cy + 0.14) * 100}%"><b class="mono">a</b></span>
  <span data-ov="cut" class="l" style="left:{((cut + cx1) / 2 / A) * 100}%;top:{(cy + 0.14) * 100}%"><b class="mono">b</b></span>
  <span data-ov="cut" class="l big" style="left:50%;top:{(cy + 0.26) * 100}%">
    <b class="mono">(a + b) : a = a : b = φ ≈ 1.618</b><i>全長比長段 ＝ 長段比短段 · whole : long = long : short</i>
  </span>
  {#each rpts as p, i}
    <span data-ov="ratios" class="l frac" style="left:{(p.x / A) * 100}%;top:{(p.y + (i % 2 ? 0.05 : -0.1)) * 100}%">
      <b class="mono">{p.r.num}/{p.r.den}</b><i class="mono">{p.r.value.toFixed(3)}</i>
    </span>
  {/each}
  <span data-ov="ratios" class="l phi" style="left:{((rx1 + 0.05) / A) * 100}%;top:{(ry(PHI) - 0.035) * 100}%"><b class="mono">φ</b></span>
  {#each squares as s, i}
    <span data-ov="nums" class="l num" style="left:{((s.x + s.size / 2) / A) * 100}%;top:{(s.y + s.size / 2) * 100}%;font-size:{Math.max(9, 26 * Math.pow(0.68, i))}px">{FIB[i]}</span>
  {/each}
</div>

<style>
  .bd {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .bd :global(path) { fill: none; stroke: currentColor; stroke-linecap: round; }
  .line { stroke-width: calc(1.4 * var(--u)); }
  .halo { stroke-width: calc(7 * var(--u)); opacity: 0.18; }
  .dashed .line { stroke-dasharray: calc(5 * var(--u)) calc(5 * var(--u)); }
  .warm { color: var(--ov-warm); }
  .gold { color: var(--ov-accent); }
  .paper { color: var(--ov-paper); }
  .dot { fill: var(--ov-accent); }
  .bd-labels { position: absolute; inset: 0; pointer-events: none; }
  .l {
    position: absolute;
    transform: translate(-50%, -50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    white-space: nowrap;
    color: var(--text);
    text-shadow: 0 0 6px rgba(10, 8, 6, 0.9);
  }
  .l b { font-weight: 400; font-size: 14px; color: var(--text); }
  .l i { font-family: var(--font-sans); font-style: normal; font-size: 12px; color: var(--muted); margin-top: 6px; }
  .l.big b { font-size: clamp(13px, 1.5vw, 20px); color: var(--gold-bright); letter-spacing: 0.04em; }
  .frac b { font-size: 12px; }
  .frac i { margin-top: 0; font-size: 10.5px; }
  .phi b { font-family: var(--font-latin); font-style: italic; font-size: 20px; color: var(--gold-bright); }
  .num { font-family: var(--font-latin); font-style: italic; color: rgba(245, 241, 232, 0.72); }
  @media (max-width: 719px) {
    .l i { font-size: 10px; white-space: normal; width: 70vw; text-align: center; }
    .frac i { display: none; }
    .frac b { font-size: 9.5px; }
  }
</style>
