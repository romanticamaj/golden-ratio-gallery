<script lang="ts">
  /** A pineapple's surface unwrapped: fruitlet k at angle k·α around the cylinder, height k·dz. */
  import { GOLDEN_ANGLE_DEG } from "../lib/geometry";
  interface Props {
    params: Record<string, number>;
    A: number;
    heightPx: number;
  }
  let { params, A, heightPx }: Props = $props();
  const u = $derived(1 / Math.max(1, heightPx));
  let override = $state<number | null>(null);
  const angle = $derived(override ?? params.angle ?? GOLDEN_ANGLE_DEG);
  const X0 = 0.06;
  const W = $derived(A - 0.12);
  const Y1 = 0.93;
  const DZ = 0.0045;
  const pts = $derived.by(() => {
    const out: { x: number; y: number }[] = [];
    const H = 0.86;
    const n = Math.floor(H / (DZ * W));
    for (let k = 0; k < n; k++) {
      const f = (((k * angle) % 360) + 360) % 360 / 360;
      out.push({ x: X0 + f * W, y: Y1 - k * DZ * W });
    }
    return out;
  });
  function family(step: number): string {
    let d = "";
    const p = pts;
    for (let k = 0; k + step < p.length; k++) {
      const a = p[k];
      const b = p[k + step];
      if (Math.abs(b.x - a.x) < W / 2) d += `M${a.x.toFixed(4)} ${a.y.toFixed(4)}L${b.x.toFixed(4)} ${b.y.toFixed(4)}`;
    }
    return d;
  }
  const f5 = $derived(family(5));
  const f8 = $derived(family(8));
  const f13 = $derived(family(13));
  const r = $derived(W * 0.026);
</script>

<div class="wrap" style="--u:{u}">
  <svg viewBox="0 0 {A} 1" preserveAspectRatio="none" aria-hidden="true">
    <g data-ov="p5" data-kind="thirds" class="grp"><g data-enter="fade" class="prim c5"><path class="line" d={f5} /></g></g>
    <g data-ov="p8" data-kind="phi" class="grp"><g data-enter="fade" class="prim c8"><path class="line" d={f8} /></g></g>
    <g data-ov="p13" data-kind="lines" class="grp"><g data-enter="fade" class="prim c13"><path class="line" d={f13} /></g></g>
    <g data-ov="fruit" data-kind="marks" class="grp">
      <g data-enter="fade" class="prim">
        {#each pts as p}
          <ellipse cx={p.x} cy={p.y} rx={r} ry={r * 0.82} class="eye" />
        {/each}
      </g>
    </g>
  </svg>
  <div class="labels" aria-hidden="true">
    <span data-ov="fruit" class="l top">展開的鳳梨表面 <i>the surface, unrolled</i></span>
    <span data-ov="p5" class="l k5" style="top:8%">5</span>
    <span data-ov="p8" class="l k8" style="top:13%">8</span>
    <span data-ov="p13" class="l k13" style="top:18%">13</span>
  </div>
  <div data-ov="slider" class="ctrl">
    <span class="mono val">{angle.toFixed(2)}°</span>
    <input type="range" min="135" max="140" step="0.01" value={angle} aria-label="發散角 divergence angle" oninput={(e) => (override = Number((e.target as HTMLInputElement).value))} />
    <button class="chip" onclick={() => (override = GOLDEN_ANGLE_DEG)}>φ</button>
  </div>
</div>

<style>
  .wrap { position: absolute; inset: 0; background: linear-gradient(180deg, #1a150f, #0f0c09); }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  svg :global(path) { fill: none; stroke: currentColor; }
  .line { stroke-width: calc(1.3 * var(--u)); }
  .c5 { color: var(--cool); }
  .c8 { color: var(--ov-accent); }
  .c13 { color: var(--ov-warm); }
  .eye { fill: rgba(217, 180, 90, 0.16); stroke: rgba(245, 241, 232, 0.4); stroke-width: calc(0.8 * var(--u)); }
  .labels { position: absolute; inset: 0; pointer-events: none; }
  .l { position: absolute; right: 12px; font-family: var(--font-latin); font-style: italic; font-size: 22px; text-shadow: 0 0 6px #000; }
  .l.top { left: 12px; right: auto; top: 10px; font-family: var(--font-sans); font-style: normal; font-size: 11.5px; color: var(--muted); }
  .l.top i { font-family: var(--font-latin); }
  .k5 { color: var(--cool); }
  .k8 { color: var(--gold-bright); }
  .k13 { color: #f3b394; }
  .ctrl {
    position: absolute;
    left: 10px;
    right: 10px;
    bottom: 8px;
    display: flex;
    gap: 8px;
    align-items: center;
    background: rgba(16, 14, 12, 0.8);
    padding: 4px 8px;
    border-radius: 999px;
  }
  .ctrl input { flex: 1; min-width: 0; }
  .val { font-size: 12px; color: var(--gold-bright); width: 60px; }
  .ctrl .chip { min-height: 28px; padding: 0 10px; }
</style>
