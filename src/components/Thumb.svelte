<script lang="ts">
  /** Tile art: the real image (cover), the placeholder plate, or a generated vignette. */
  import type { Work } from "../data/catalog";
  import Artwork from "./Artwork.svelte";
  import { untrack } from "svelte";
  import { arcSpiral, goldenSubdivide, PHI, GOLDEN_ANGLE_RAD } from "../lib/geometry";

  let { work, aspect = 1 }: { work: Work; aspect?: number } = $props();
  const { s, music, W } = untrack(() => ({ s: work.stage, music: work.music, W: 100 * aspect }));
  // a golden rect fitted to the tile, for vignettes
  const H = 100;
  const gr = (() => {
    let w = W * 0.84;
    let h = w / PHI;
    if (h > H * 0.84) {
      h = H * 0.84;
      w = h * PHI;
    }
    return { x: (W - w) / 2, y: (H - h) / 2, w, h };
  })();
  const spiral = arcSpiral(gr, { rotation: 0, flipX: false }, 9).d;
  const squares = goldenSubdivide(gr, { rotation: 0, flipX: false }, 7).squares;
  const seeds = Array.from({ length: 420 }, (_, i) => {
    const r = Math.sqrt(i + 1) * (Math.min(W, H) * 0.42) / Math.sqrt(420);
    const a = (i + 1) * GOLDEN_ANGLE_RAD;
    return { x: W / 2 + r * Math.cos(a), y: H / 2 + r * Math.sin(a), s: 0.55 + (i / 420) * 0.9 };
  });
  const naut = (() => {
    const b = Math.log(3) / (2 * Math.PI);
    const R = Math.min(W, H) * 0.42;
    let d = "";
    for (let i = 0; i <= 900; i++) {
      const t = (i / 900) * 3 * 2 * Math.PI;
      const r = R * Math.exp(-b * t);
      d += `${i ? "L" : "M"}${(W / 2 + r * Math.cos(-t)).toFixed(2)} ${(H / 2 + r * Math.sin(-t)).toFixed(2)}`;
    }
    return d;
  })();
  const bars = music ? music.sections.map((sec, i) => ({ a: (sec.start - 1) / music.total, b: sec.end / music.total, i })) : [];
  const pine = Array.from({ length: 160 }, (_, k) => {
    const f = ((k * 137.50776) % 360) / 360;
    return { x: W * 0.08 + f * W * 0.84, y: H * 0.92 - k * 0.0052 * W * 0.84 };
  }).filter((p) => p.y > H * 0.06);
</script>

{#if s === "image"}
  <Artwork {work} compact cover sizes="(min-width: 1024px) 40vw, 50vw" />
{:else}
  <svg class="vig" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {#if s === "fibonacci"}
      {#each squares as q}<rect x={q.x} y={q.y} width={q.size} height={q.size} class="sq" />{/each}
      <path d={spiral} class="glow" />
      <path d={spiral} class="sp" />
    {:else if s === "phyllotaxis"}
      {#each seeds as p, i}<circle cx={p.x} cy={p.y} r={p.s} class:hot={i % 34 < 1} class="seed" />{/each}
    {:else if s === "pineapple"}
      {#each pine as p}<ellipse cx={p.x} cy={p.y} rx={W * 0.02} ry={W * 0.016} class="pine" />{/each}
    {:else if s === "nautilus"}
      <path d={naut} class="glow" />
      <path d={naut} class="sp" />
    {:else if s === "parthenon"}
      <g class="temple">
        <path d="M{W * 0.18} {H * 0.74}L{W * 0.82} {H * 0.74}M{W * 0.16} {H * 0.78}L{W * 0.84} {H * 0.78}M{W * 0.2} {H * 0.42}L{W * 0.8} {H * 0.42}L{W * 0.8} {H * 0.36}L{W * 0.2} {H * 0.36}ZM{W * 0.19} {H * 0.36}L{W * 0.5} {H * 0.24}L{W * 0.81} {H * 0.36}" />
        {#each Array(8) as _, i}<path d="M{W * (0.23 + i * 0.077)} {H * 0.74}L{W * (0.23 + i * 0.077)} {H * 0.42}" />{/each}
      </g>
      <rect x={W * 0.16} y={H * 0.78 - (W * 0.68) / PHI} width={W * 0.68} height={(W * 0.68) / PHI} class="sp dashed" />
    {:else if s === "music"}
      {#each bars as b}
        <rect x={W * 0.1 + b.a * W * 0.8} y={H * 0.56} width={Math.max(0.6, (b.b - b.a) * W * 0.8)} height={H * 0.1} class="bar" class:alt={b.i % 2} />
      {/each}
      <path d="M{W * 0.1 + 0.618 * W * 0.8} {H * 0.26}L{W * 0.1 + 0.618 * W * 0.8} {H * 0.74}" class="sp" />
      <path d={`M${W * 0.1} ${H * 0.5} C ${W * 0.35} ${H * 0.46}, ${W * 0.5} ${H * 0.2}, ${W * 0.594} ${H * 0.28} S ${W * 0.8} ${H * 0.5}, ${W * 0.9} ${H * 0.52}`} class="curve" />
    {/if}
  </svg>
{/if}

<style>
  .vig {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    background:
      radial-gradient(80% 70% at 62% 60%, rgba(217, 180, 90, 0.07), transparent 65%),
      linear-gradient(160deg, #1a1612, #0e0c0a);
  }
  .vig :global(path),
  .vig rect {
    fill: none;
    vector-effect: non-scaling-stroke;
  }
  .sq {
    stroke: rgba(245, 241, 232, 0.28);
    stroke-width: 1;
  }
  .sp {
    stroke: #e8c46a;
    stroke-width: 1.6;
  }
  .glow {
    stroke: rgba(217, 180, 90, 0.18);
    stroke-width: 7;
  }
  .dashed {
    stroke-dasharray: 4 4;
  }
  .seed {
    fill: rgba(245, 241, 232, 0.55);
  }
  .seed.hot {
    fill: #f0d48a;
  }
  .pine {
    fill: rgba(217, 180, 90, 0.14);
    stroke: rgba(245, 241, 232, 0.4);
    stroke-width: 0.8;
    vector-effect: non-scaling-stroke;
  }
  .temple :global(path) {
    stroke: rgba(245, 241, 232, 0.7);
    stroke-width: 1.1;
  }
  .bar {
    fill: rgba(245, 241, 232, 0.08) !important;
    stroke: rgba(245, 241, 232, 0.35);
    stroke-width: 1;
  }
  .bar.alt {
    fill: rgba(245, 241, 232, 0.16) !important;
  }
  .curve {
    stroke: #e0845b;
    stroke-width: 1.4;
  }
</style>
