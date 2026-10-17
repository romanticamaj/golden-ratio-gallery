<script lang="ts">
  /** Schematic east façade from survey-style figures (metres) — a line drawing, no photo. */
  import type { Work } from "../data/catalog";
  import { polyline } from "../lib/geometry";
  let { work, A, heightPx }: { work: Work; A: number; heightPx: number } = $props();
  const u = $derived(1 / Math.max(1, heightPx));
  const P = $derived(work.generative!.params as Record<string, number>);
  const geo = $derived.by(() => {
    const x0 = 0.1 * A;
    const W = 0.8 * A;
    const s = W / P.stylobateWidth; // units per metre
    const base = 0.95;
    const sty = base - P.stepsHeight * s;
    // the pediment (≈13° pitch) must fit under the authored apex height; if column +
    // entablature already reach it, squeeze them proportionally (schematic only)
    const pedH = (P.stylobateWidth / 2) * Math.tan((13 * Math.PI) / 180);
    const k = Math.min(1, (P.apexAboveStylobate - pedH) / (P.columnHeight + P.entablature));
    const colTop = sty - P.columnHeight * k * s;
    const entTop = colTop - P.entablature * k * s;
    const apex = sty - P.apexAboveStylobate * s;
    const steps: string[] = [];
    for (let i = 0; i <= P.steps; i++) {
      const y = base - (i * (base - sty)) / P.steps;
      const inset = i * 0.004 * A;
      steps.push(polyline([{ x: x0 - 0.012 + inset, y }, { x: x0 + W + 0.012 - inset, y }]));
    }
    const cols: string[] = [];
    const n = P.columns;
    const cw = (W * 0.62) / n / 1.15;
    for (let i = 0; i < n; i++) {
      const cx = x0 + W * 0.04 + (i * (W * 0.92)) / (n - 1);
      const lx = cx - cw / 2;
      const rx = cx + cw / 2;
      cols.push(`M${lx} ${sty}L${lx + cw * 0.08} ${colTop}M${rx} ${sty}L${rx - cw * 0.08} ${colTop}`);
      cols.push(`M${cx} ${sty}L${cx} ${colTop}`);
    }
    const ent = `M${x0} ${colTop}L${x0 + W} ${colTop}L${x0 + W} ${entTop}L${x0} ${entTop}Z M${x0} ${colTop - (colTop - entTop) * 0.45}L${x0 + W} ${colTop - (colTop - entTop) * 0.45}`;
    const triglyphs: string[] = [];
    for (let i = 0; i <= 16; i++) {
      const x = x0 + (i * W) / 16;
      triglyphs.push(`M${x} ${colTop - (colTop - entTop) * 0.45}L${x} ${entTop}`);
    }
    const ped = `M${x0 - 0.01} ${entTop}L${x0 + W / 2} ${apex}L${x0 + W + 0.01} ${entTop}Z`;
    const refineBase = `M${x0} ${sty}Q${x0 + W / 2} ${sty - 0.035} ${x0 + W} ${sty}`;
    const lean = cols.filter((_, i) => i % 2 === 1).map((_, i) => {
      const cx = x0 + W * 0.04 + (i * (W * 0.92)) / (n - 1);
      const k = (cx - (x0 + W / 2)) / (W / 2);
      return `M${cx} ${sty}L${cx - k * 0.02} ${colTop}`;
    });
    return { steps, cols, ent, triglyphs, ped, refineBase, lean, sty, apex, x0, W };
  });
</script>

<div class="wrap" style="--u:{u}">
  <svg viewBox="0 0 {A} 1" preserveAspectRatio="none" aria-hidden="true">
    <g data-ov="temple" data-kind="frame" class="grp">
      {#each geo.steps as d}<g data-enter="draw" data-seq={0} class="prim"><path class="line draw" {d} /></g>{/each}
      {#each geo.cols as d}<g data-enter="draw" data-seq={1} class="prim"><path class="line draw thin" {d} /></g>{/each}
      <g data-enter="draw" data-seq={2} class="prim"><path class="line draw" d={geo.ent} /></g>
      {#each geo.triglyphs as d}<g data-enter="draw" data-seq={3} class="prim"><path class="line draw thin" {d} /></g>{/each}
      <g data-enter="draw" data-seq={4} class="prim"><path class="line draw" d={geo.ped} /></g>
    </g>
    <g data-ov="refine" data-kind="lines" class="grp">
      <g data-enter="draw" class="prim warm"><path class="halo draw" d={geo.refineBase} /><path class="line draw" d={geo.refineBase} /></g>
      {#each geo.lean as d, i}<g data-enter="draw" data-seq={i + 1} class="prim warm"><path class="line draw" {d} /></g>{/each}
    </g>
  </svg>
  <div class="labels" aria-hidden="true">
    <span data-ov="temple" class="l" style="left:50%;top:4%">東立面示意 · 台基寬 {P.stylobateWidth} m · <i>schematic east façade</i></span>
    <span data-ov="refine" class="l warm" style="left:50%;top:{(geo.sty - 0.09) * 100}%">台基微微隆起、柱子內傾（誇大示意）<i>curved stylobate, inward-leaning columns — exaggerated</i></span>
  </div>
</div>

<style>
  .wrap {
    position: absolute;
    inset: 0;
    background: radial-gradient(80% 70% at 50% 60%, rgba(245, 241, 232, 0.05), transparent 70%), linear-gradient(170deg, #17130f, #0e0c0a);
  }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  svg :global(path) { fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; }
  .grp { color: rgba(245, 241, 232, 0.7); }
  .line { stroke-width: calc(1.2 * var(--u)); }
  .thin { stroke-width: calc(0.8 * var(--u)); opacity: 0.75; }
  .halo { stroke-width: calc(6 * var(--u)); opacity: 0.18; }
  .warm { color: var(--ov-warm); }
  .labels { position: absolute; inset: 0; pointer-events: none; }
  .l {
    position: absolute;
    transform: translate(-50%, -50%);
    font-size: 11.5px;
    color: var(--muted);
    white-space: nowrap;
    text-shadow: 0 0 6px rgba(10, 8, 6, 0.9);
  }
  .l i { font-family: var(--font-latin); font-size: 12.5px; }
  .l.warm { color: #f3b394; }
  @media (max-width: 719px) {
    .l { font-size: 9.5px; }
    .l i { display: none; }
  }
</style>
