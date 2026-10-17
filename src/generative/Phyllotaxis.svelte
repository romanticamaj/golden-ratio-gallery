<script lang="ts">
  /** Vogel's sunflower: seed n at angle n·α, radius c·√n. Canvas 2D, DPR ≤ 2. */
  import { GOLDEN_ANGLE_DEG } from "../lib/geometry";

  interface Props {
    params: Record<string, number>;
    widthPx: number;
    heightPx: number;
    interactive?: boolean;
  }
  let { params, widthPx, heightPx, interactive = true }: Props = $props();
  let canvas: HTMLCanvasElement;
  let override = $state<number | null>(null);
  const angle = $derived(override ?? params.angle ?? GOLDEN_ANGLE_DEG);
  const N = 1000;
  const PRESETS = [
    { v: 137.0, l: "137.0°" },
    { v: GOLDEN_ANGLE_DEG, l: "137.5° φ" },
    { v: 138.0, l: "138.0°" },
    { v: 135, l: "360·3/8" },
  ];

  // when the step's target angle changes, drop the user's override
  let lastTarget = 0;
  $effect(() => {
    const t = Math.round((params.angle ?? 0) * 100);
    if (t !== lastTarget) {
      lastTarget = t;
      override = null;
    }
  });

  $effect(() => {
    const n = Math.round(params.n ?? N);
    const fam = params.fam ?? 0;
    const a = (angle * Math.PI) / 180;
    if (!canvas || !widthPx || !heightPx) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(widthPx * dpr);
    canvas.height = Math.round(heightPx * dpr);
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, widthPx, heightPx);
    const R = Math.min(widthPx, heightPx) * 0.43;
    const cx = widthPx / 2;
    const cy = heightPx * 0.47;
    const c = R / Math.sqrt(N);
    for (let i = 1; i <= n; i++) {
      const r = c * Math.sqrt(i);
      const th = i * a;
      const x = cx + r * Math.cos(th);
      const y = cy + r * Math.sin(th);
      const s = c * (0.34 + 0.12 * (i / N));
      // colour alternate members of the 34 parastichies → 34 visible arms
      const arm = (i % 34) % 2 === 0;
      const base = 0.42 + 0.4 * (i / N);
      let col = `rgba(245,241,232,${base})`;
      if (fam > 0.01 && arm) {
        const k = fam;
        col = `rgba(${Math.round(245 - 5 * k)},${Math.round(241 - 29 * k)},${Math.round(232 - 94 * k)},${base + (1 - base) * k})`;
      } else if (fam > 0.01) col = `rgba(245,241,232,${base * (1 - 0.45 * fam)})`;
      ctx.beginPath();
      ctx.arc(x, y, s, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    }
  });
</script>

<div class="wrap">
  <canvas bind:this={canvas} style="width:{widthPx}px;height:{heightPx}px" aria-hidden="true"></canvas>
  <span class="visually-hidden">向日葵葉序模擬 sunflower phyllotaxis, divergence angle {angle.toFixed(2)}°</span>
  <div class="readout" aria-live="polite">
    <span class="mono big">{angle.toFixed(3)}°</span>
    <span class="mono small">{Math.abs(angle - GOLDEN_ANGLE_DEG) < 0.005 ? "= 360°/φ² 黃金角 golden angle" : `Δ ${(angle - GOLDEN_ANGLE_DEG).toFixed(2)}°`}</span>
  </div>
  <div data-ov="families" class="legend">
    <span><i class="sw gold"></i>34 條順時針 <em>34 one way</em></span>
    <span><i class="sw paper"></i>反方向 55 條 <em>55 the other</em></span>
  </div>
  {#if interactive}
    <div data-ov="slider" class="ctrl">
      <label>
        <span class="visually-hidden">發散角 Divergence angle</span>
        <input type="range" min="135" max="140" step="0.01" value={angle} oninput={(e) => (override = Number((e.target as HTMLInputElement).value))} />
      </label>
      <div class="presets">
        {#each PRESETS as p}
          <button class="chip" aria-pressed={Math.abs(angle - p.v) < 0.005} onclick={() => (override = p.v)}>{p.l}</button>
        {/each}
      </div>
    </div>
  {/if}
</div>

<style>
  .wrap {
    position: absolute;
    inset: 0;
    background: radial-gradient(60% 60% at 50% 47%, rgba(217, 180, 90, 0.08), transparent 70%), #0f0d0b;
  }
  canvas { position: absolute; inset: 0; }
  .readout {
    position: absolute;
    left: 16px;
    top: 14px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .big { font-size: 22px; color: var(--gold-bright); }
  .small { font-size: 11px; color: var(--muted); }
  .legend {
    position: absolute;
    right: 16px;
    top: 16px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 12px;
    color: var(--text-2);
  }
  .legend em { font-family: var(--font-latin); color: var(--muted); }
  .sw { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 6px; vertical-align: -1px; }
  .sw.gold { background: #f0d48a; }
  .sw.paper { background: rgba(245, 241, 232, 0.6); }
  .ctrl {
    position: absolute;
    left: 16px;
    right: 16px;
    bottom: 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: center;
  }
  .ctrl label { width: min(420px, 100%); }
  .ctrl input { width: 100%; height: 28px; }
  .presets { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; }
  .presets .chip { min-height: 30px; padding: 0 10px; font-size: 12px; background: rgba(16, 14, 12, 0.75); }
  @media (max-width: 719px) {
    .big { font-size: 16px; }
    .legend { font-size: 10px; right: 10px; top: 10px; }
    .legend em { display: none; }
    .small { display: none; }
    .readout { left: 10px; top: 10px; }
    .ctrl { left: 8px; right: 8px; bottom: 6px; gap: 4px; }
    .presets .chip { min-height: 26px; font-size: 10.5px; padding: 0 8px; }
  }
</style>
