<script lang="ts">
  /** The nautilus myth-buster: a real nautilus (~3× per turn) vs a golden spiral (φ per quarter turn ≈ 6.85× per turn). */
  import type { Work } from "../data/catalog";
  let { work, heightPx }: { work: Work; heightPx: number } = $props();
  const u = $derived(1 / Math.max(1, heightPx));
  const P = $derived(work.generative!.params as { golden: { b: number }; nautilus: { b: number }; turns: number });
  const C = { x: 0.53, y: 0.5 };
  const RMAX = 0.4;
  function spiral(b: number, turns: number, phase = 0): { x: number; y: number }[] {
    const out = [];
    const T = turns * 2 * Math.PI;
    for (let i = 0; i <= 360 * turns; i++) {
      const t = (i / (360 * turns)) * T; // 0 at the outer lip
      const r = RMAX * Math.exp(-b * t);
      out.push({ x: C.x + r * Math.cos(phase - t), y: C.y + r * Math.sin(phase - t) });
    }
    return out;
  }
  const d = (pts: { x: number; y: number }[]) => pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(4)} ${p.y.toFixed(4)}`).join("");
  const shell = $derived(spiral(P.nautilus.b, 3.2));
  const golden = $derived(spiral(P.golden.b, 3.2));
  // septa: from the whorl at θ to the previous whorl at θ + 2π, every 24°, curved slightly
  const septa = $derived.by(() => {
    const b = P.nautilus.b;
    const out: string[] = [];
    for (let deg = 30; deg < 360 * 2.2; deg += 24) {
      const t = (deg * Math.PI) / 180;
      const r1 = RMAX * Math.exp(-b * t);
      const r2 = RMAX * Math.exp(-b * (t + 2 * Math.PI));
      const a = -t;
      const p1 = { x: C.x + r1 * Math.cos(a), y: C.y + r1 * Math.sin(a) };
      const p2 = { x: C.x + r2 * Math.cos(a), y: C.y + r2 * Math.sin(a) };
      const m = { x: (p1.x + p2.x) / 2 + Math.cos(a - Math.PI / 2) * (r1 - r2) * 0.18, y: (p1.y + p2.y) / 2 + Math.sin(a - Math.PI / 2) * (r1 - r2) * 0.18 };
      out.push(`M${p1.x} ${p1.y}Q${m.x} ${m.y} ${p2.x} ${p2.y}`);
    }
    return out;
  });
  const sim = $derived.by(() => {
    // two chambers one full turn apart: same shape, scaled by e^(2πb) ≈ 3
    return [septa[3], septa[4], septa[3 + 15], septa[4 + 15]].filter(Boolean);
  });
  const perTurnN = $derived(Math.exp(P.nautilus.b * 2 * Math.PI));
  const perTurnG = $derived(Math.exp(P.golden.b * 2 * Math.PI));
</script>

<div class="wrap" style="--u:{u}">
  <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
    <g data-ov="shell" data-kind="frame" class="grp">
      <g data-enter="fade" class="prim"><path class="fill" d={d(shell) + "Z"} /></g>
      <g data-enter="draw" class="prim paper"><path class="halo draw" d={d(shell)} /><path class="line draw" d={d(shell)} /></g>
    </g>
    <g data-ov="chambers" data-kind="squares" class="grp">
      {#each septa as s, i}<g data-enter="draw" data-seq={i} class="prim paper"><path class="line draw thin" d={s} /></g>{/each}
    </g>
    <g data-ov="golden" data-kind="spiral" class="grp">
      <g data-enter="draw" class="prim gold"><path class="halo draw" d={d(golden)} /><path class="line draw" d={d(golden)} /></g>
    </g>
    <g data-ov="selfsim" data-kind="lines" class="grp">
      {#each sim as s, i}<g data-enter="draw" data-seq={i} class="prim warm"><path class="halo draw" d={s} /><path class="line draw" d={s} /></g>{/each}
    </g>
  </svg>
  <div class="labels" aria-hidden="true">
    <span data-ov="shell" class="l" style="left:6%;top:6%"><b>鸚鵡螺（模型）</b><i>nautilus, modelled: ×{perTurnN.toFixed(2)} per turn</i></span>
    <span data-ov="golden" class="l gold" style="left:6%;top:15%"><b>黃金螺線</b><i>golden spiral: ×{perTurnG.toFixed(2)} per turn</i></span>
    <span data-ov="ratio" class="l warm" style="left:6%;bottom:6%"><b>實測平均約 1.33（Falbo 2005）≠ 1.618</b><i>measured ≈ 1.33 on average, not φ</i></span>
    <span data-ov="selfsim" class="l warm" style="right:5%;bottom:6%;text-align:right;align-items:flex-end"><b>相隔一圈的兩個腔室：形狀相同</b><i>one turn apart: the same shape, ×{perTurnN.toFixed(1)}</i></span>
  </div>
</div>

<style>
  .wrap { position: absolute; inset: 0; background: radial-gradient(70% 70% at 53% 50%, rgba(245, 230, 200, 0.06), transparent 70%), #0f0d0b; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  svg :global(path) { fill: none; stroke: currentColor; stroke-linecap: round; }
  .fill { fill: rgba(224, 160, 110, 0.06); stroke: none; }
  .line { stroke-width: calc(1.4 * var(--u)); }
  .thin { stroke-width: calc(0.9 * var(--u)); opacity: 0.7; }
  .halo { stroke-width: calc(7 * var(--u)); opacity: 0.16; }
  .paper { color: rgba(245, 241, 232, 0.75); }
  .gold { color: var(--ov-accent); }
  .warm { color: var(--ov-warm); }
  .labels { position: absolute; inset: 0; pointer-events: none; }
  .l { position: absolute; display: flex; flex-direction: column; font-size: 12.5px; color: var(--text-2); text-shadow: 0 0 6px #000; max-width: 60%; }
  .l b { font-weight: 500; }
  .l i { font-family: var(--font-latin); color: var(--muted); font-size: 13px; }
  .l.gold b { color: var(--gold-bright); }
  .l.warm b { color: #f3b394; }
  @media (max-width: 719px) {
    .l { font-size: 10.5px; max-width: 48%; }
    .l i { font-size: 11px; }
  }
</style>
