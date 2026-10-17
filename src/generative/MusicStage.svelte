<script lang="ts">
  /**
   * A music work's "image": the piece as a timeline band inside a golden rectangle
   * (viewBox 0 0 φ 1). The first square of the golden rectangle ends exactly at
   * 0.618 of the band — the golden cut. Generated tones only (off by default).
   */
  import type { Work } from "../data/catalog";
  import { arcSpiral, goldenSubdivide, rectPath, polyline, PHI, INV_PHI, INV_PHI2 } from "../lib/geometry";
  import { playStructure, stopAllSound } from "../lib/audio/synth";

  interface Props {
    work: Work;
    heightPx: number;
  }
  let { work, heightPx }: Props = $props();
  const m = $derived(work.music!);
  const A = PHI;
  const X0 = 0.15;
  const X1 = PHI - 0.15;
  const WB = X1 - X0;
  const YB = 0.83; // band bottom
  const YT = 0.75; // band top
  const u = $derived(1 / Math.max(1, heightPx));
  const xAt = (t: number) => X0 + t * WB;
  const nx = (x: number) => (x / A) * 100;
  const total = $derived(m.total);
  const tOf = (bar: number) => bar / total;

  const sections = $derived(
    m.sections.map((s, i) => {
      const a = (s.start - 1) / total;
      const b = s.end / total;
      return { ...s, a, b, i, narrow: b - a < 0.09 };
    }),
  );
  const climax = $derived(
    m.markers.find((mk) => /climax|高潮/.test(mk.labelEn + mk.labelZh))?.at ?? m.goldenPoint,
  );

  // schematic intensity curve (示意): explicit dynamics for Bartók, otherwise rise → climax → fall
  const DYN: Record<string, number> = { ppp: 0.05, pp: 0.12, p: 0.25, "p→": 0.36, mf: 0.5, f: 0.75, ff: 0.88, fff: 1 };
  const curvePts = $derived.by(() => {
    const raw = work.generative?.params?.dynamicsCurve as [number, string][] | undefined;
    let pts: [number, number][];
    if (raw) pts = raw.map(([bar, d]) => [Math.min(1, (bar - 0.5) / total), DYN[d] ?? 0.5]);
    else {
      const c = tOf(climax);
      pts = [[0, 0.16], [c * 0.45, 0.32], [c * 0.82, 0.62], [c, 1], [c + (1 - c) * 0.3, 0.42], [1, 0.08]];
    }
    const yTop = 0.14;
    const yBot = 0.64;
    const P = pts.map(([t, v]) => ({ x: xAt(t), y: yBot - v * (yBot - yTop) }));
    // Catmull-Rom → cubic Bézier
    let d = `M${P[0].x} ${P[0].y}`;
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[i - 1] ?? P[i];
      const p1 = P[i];
      const p2 = P[i + 1];
      const p3 = P[i + 2] ?? p2;
      d += `C${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6} ${p2.x} ${p2.y}`;
    }
    return { d, area: `${d}L${P[P.length - 1].x} ${yBot}L${P[0].x} ${yBot}Z` };
  });

  const ticks = $derived.by(() => {
    const step = total > 60 ? 1 : 1;
    const out: { x: number; major: boolean; bar: number }[] = [];
    const major = total <= 20 ? 4 : total <= 60 ? 8 : 10;
    for (let b = 0; b <= total; b += step) out.push({ x: xAt(b / total), major: b % major === 0, bar: b });
    return out;
  });

  const spiralRect = { x: X0, y: YB - WB / PHI, w: WB, h: WB / PHI };
  const spiralD = arcSpiral(spiralRect, { rotation: 0, flipX: false }, 9).d;
  const spiralSquares = goldenSubdivide(spiralRect, { rotation: 0, flipX: false }, 6).squares;

  const isMozart = $derived(work.id === "mozart-sonata-k279");
  const fibs = $derived((work.generative?.params?.showFibonacci as number[] | undefined) ?? []);

  let playing = $state(false);
  let head = $state(0);
  function play() {
    if (playing) {
      stopAllSound();
      playing = false;
      return;
    }
    playing = true;
    const goldenBars = [m.goldenPoint, total * INV_PHI].filter((v, i, a) => a.findIndex((x) => Math.abs(x - v) < 0.5) === i);
    playStructure(total, m.sections, goldenBars, (p) => {
      head = p;
      if (p >= 1) playing = false;
    });
  }
  $effect(() => () => stopAllSound());
</script>

<div class="music" style="--u:{u}">
  <svg viewBox="0 0 {A} 1" preserveAspectRatio="none" class="ov" aria-hidden="true">
    <!-- the piece: band + bar ticks -->
    <g data-ov="band" data-kind="frame" class="grp">
      <g data-enter="draw" class="prim k-frame"><path class="line draw" d={rectPath({ x: X0, y: YT, w: WB, h: YB - YT })} /></g>
      <g data-enter="fade" class="prim k-frame">
        {#each ticks as t}
          <path class="line tickline" class:major={t.major} d={polyline([{ x: t.x, y: YB }, { x: t.x, y: YB + (t.major ? 0.022 : 0.01) }])} />
        {/each}
      </g>
    </g>
    <g data-ov="sections" data-kind="squares" class="grp">
      {#each sections as s}
        <g data-enter="fade" data-seq={s.i} class="prim">
          <rect x={xAt(s.a)} y={YT} width={Math.max(0.002, (s.b - s.a) * WB)} height={YB - YT} class="sec" class:alt={s.i % 2 === 1} class:hot={s.narrow} />
        </g>
        <g data-enter="draw" data-seq={s.i} class="prim k-frame"><path class="line draw" d={polyline([{ x: xAt(s.a), y: YT - 0.03 }, { x: xAt(s.a), y: YB }])} /></g>
      {/each}
    </g>
    <g data-ov="spiral" data-kind="spiral" class="grp">
      {#each spiralSquares as sq, i}
        <g data-enter="fade" data-seq={i} class="prim k-spiral faint"><path class="line" d={rectPath({ x: sq.x, y: sq.y, w: sq.size, h: sq.size })} /></g>
      {/each}
      <g data-enter="draw" class="prim k-spiral"><path class="halo draw" d={spiralD} /><path class="line draw" d={spiralD} /></g>
    </g>
    <g data-ov="curve" data-kind="lines" class="grp">
      <g data-enter="fade" class="prim"><path d={curvePts.area} class="area" /></g>
      <g data-enter="draw" class="prim k-lines"><path class="halo draw" d={curvePts.d} /><path class="line draw" d={curvePts.d} /></g>
    </g>
    <g data-ov="half" data-kind="thirds" class="grp">
      <g data-enter="fade" class="prim k-thirds dashed"><path class="line" d={polyline([{ x: xAt(0.5), y: 0.1 }, { x: xAt(0.5), y: YB + 0.03 }])} /></g>
    </g>
    <g data-ov="thirds" data-kind="thirds" class="grp">
      {#each [1 / 3, 2 / 3] as t}
        <g data-enter="fade" class="prim k-thirds dashed"><path class="line" d={polyline([{ x: xAt(t), y: 0.1 }, { x: xAt(t), y: YB + 0.03 }])} /></g>
      {/each}
    </g>
    <g data-ov="window" data-kind="thirds" class="grp">
      <g data-enter="fade" class="prim"><rect x={xAt(0.5)} y={0.1} width={0.25 * WB} height={YB - 0.1} class="window" /></g>
    </g>
    <g data-ov="phi" data-kind="phi" class="grp">
      <g data-enter="draw" class="prim k-phi"><path class="halo draw" d={polyline([{ x: xAt(INV_PHI), y: 0.06 }, { x: xAt(INV_PHI), y: YB + 0.04 }])} /><path class="line draw" d={polyline([{ x: xAt(INV_PHI), y: 0.06 }, { x: xAt(INV_PHI), y: YB + 0.04 }])} /></g>
      {#if isMozart}
        <g data-enter="draw" data-seq="1" class="prim k-phi"><path class="line draw" d={polyline([{ x: xAt(INV_PHI2), y: 0.06 }, { x: xAt(INV_PHI2), y: YB + 0.04 }])} /></g>
      {/if}
    </g>
    <g data-ov="phi2" data-kind="phi" class="grp">
      {#each [INV_PHI2 * INV_PHI, INV_PHI2, INV_PHI + INV_PHI2 * INV_PHI] as t, i}
        <g data-enter="draw" data-seq={i} class="prim k-phi"><path class="line draw" d={polyline([{ x: xAt(t), y: 0.3 }, { x: xAt(t), y: YB + 0.02 }])} /></g>
      {/each}
    </g>
    <g data-ov="markers" data-kind="marks" class="grp">
      {#each m.markers as mk, i}
        <g data-enter="draw" data-seq={i} class="prim k-marks"><path class="line draw" d={polyline([{ x: xAt(tOf(mk.at)), y: YT }, { x: xAt(tOf(mk.at)), y: YB + 0.05 }])} /></g>
        <g data-enter="pop" data-seq={i} class="prim k-marks"><circle class="dot" cx={xAt(tOf(mk.at))} cy={YT} r="0.007" style="transform-origin:{xAt(tOf(mk.at))}px {YT}px" /></g>
      {/each}
    </g>
    <g data-ov="fib" data-kind="marks" class="grp">
      {#each fibs.filter((f) => f <= total + 1) as f, i}
        <g data-enter="draw" data-seq={i} class="prim k-phi"><path class="line draw" d={polyline([{ x: xAt(Math.min(1, f / total)), y: YT - 0.05 }, { x: xAt(Math.min(1, f / total)), y: YT }])} /></g>
      {/each}
    </g>
    <g data-ov="putz" data-kind="lines" class="grp">
      <g data-enter="draw" class="prim k-lines"><path class="line draw" d={`M${xAt(0)} ${YT - 0.06}L${xAt(0)} ${YT - 0.09}L${xAt(0.38)} ${YT - 0.09}L${xAt(0.38)} ${YT - 0.06}`} /></g>
      <g data-enter="draw" data-seq="1" class="prim k-phi"><path class="line draw" d={`M${xAt(0.385)} ${YT - 0.06}L${xAt(0.385)} ${YT - 0.09}L${xAt(1)} ${YT - 0.09}L${xAt(1)} ${YT - 0.06}`} /></g>
    </g>
    {#if playing || head > 0}
      <path class="playhead" d={polyline([{ x: xAt(head), y: 0.06 }, { x: xAt(head), y: YB + 0.02 }])} />
    {/if}
  </svg>

  <div class="labels">
    <span data-ov="band" class="lbl tick" style="left:{nx(X0)}%;top:{(YB + 0.06) * 100}%">1</span>
    <span data-ov="band" class="lbl tick" style="left:{nx(X1)}%;top:{(YB + 0.06) * 100}%">{total}</span>
    <span data-ov="band" class="lbl meta" style="left:{nx(X0)}%;top:3%">
      {total} 小節 bars{#if m.meter}<span class="meter"> · {m.meter}</span>{/if}
    </span>
    {#each sections as s}
      <span
        data-ov="sections"
        class="lbl sec-l"
        class:narrow={s.narrow}
        style="left:{nx(xAt((s.a + s.b) / 2))}%;top:{(s.narrow ? YT - 0.075 : YT - 0.012) * 100}%;{s.narrow ? '' : `width:${(((s.b - s.a) * WB) / A) * 100 - 0.8}%`}"
      >
        <b>{s.labelZh}</b>{#if !s.narrow}<i>{s.labelEn}</i>{/if}
      </span>
    {/each}
    <span data-ov="phi" class="lbl phi-l" style="left:{nx(xAt(INV_PHI))}%;top:9%">
      <b>φ · 0.618</b><i>bar {(total * INV_PHI).toFixed(1)}</i>
    </span>
    {#if isMozart}
      <span data-ov="phi" class="lbl phi-l" style="left:{nx(xAt(INV_PHI2))}%;top:9%"><b>0.382</b><i>bar {(total * INV_PHI2).toFixed(1)}</i></span>
    {/if}
    {#each m.markers as mk, i}
      <span
        data-ov="markers"
        class="lbl mk"
        class:right={tOf(mk.at) > 0.72}
        style="left:{nx(xAt(tOf(mk.at)))}%;top:{(YB + 0.055 + (i % 2) * 0.06) * 100}%"
      >
        <b>{mk.labelZh}</b>
      </span>
    {/each}
    <span data-ov="curve" class="lbl meta warm" style="left:{nx(X0)}%;top:14%">力度 · 示意 <i>intensity, schematic</i></span>
    <span data-ov="half" class="lbl tick cool" style="left:{nx(xAt(0.5))}%;top:9%">½</span>
    <span data-ov="thirds" class="lbl tick cool" style="left:{nx(xAt(1 / 3))}%;top:9%">⅓</span>
    <span data-ov="thirds" class="lbl tick cool" style="left:{nx(xAt(2 / 3))}%;top:9%">⅔</span>
    <span data-ov="window" class="lbl meta cool" style="left:{nx(xAt(0.625))}%;top:14%;transform:translateX(-50%)">「轉」可能落點 50–75% <i>where any turn must fall</i></span>
    <span data-ov="phi2" class="lbl tick" style="left:{nx(xAt(INV_PHI2 * INV_PHI))}%;top:27%">0.236</span>
    <span data-ov="phi2" class="lbl tick" style="left:{nx(xAt(INV_PHI2))}%;top:27%">0.382</span>
    <span data-ov="phi2" class="lbl tick" style="left:{nx(xAt(INV_PHI + INV_PHI2 * INV_PHI))}%;top:27%">0.854</span>
    {#each fibs.filter((f) => f <= total + 1) as f}
      <span data-ov="fib" class="lbl tick gold" style="left:{nx(xAt(Math.min(1, f / total)))}%;top:{(YT - 0.08) * 100}%">{f}</span>
    {/each}
    <span data-ov="putz" class="lbl meta warm" style="left:{nx(xAt(0.19))}%;top:{(YT - 0.15) * 100}%;transform:translateX(-50%)">a = 38</span>
    <span data-ov="putz" class="lbl meta gold" style="left:{nx(xAt(0.69))}%;top:{(YT - 0.15) * 100}%;transform:translateX(-50%)">b = 62 · b/a ≈ 1.63</span>
  </div>

  <button class="synth" onclick={play} aria-pressed={playing}>
    {#if playing}■ 停止 Stop{:else}▶ 合成試聽 <span class="en">Synth sketch</span>{/if}
  </button>
  {#if playing}<span class="tag mono">♪ 合成音 synthesized · 非錄音 no recording</span>{/if}
</div>

<style>
  .music {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(90% 70% at 62% 58%, rgba(217, 180, 90, 0.06), transparent 65%),
      linear-gradient(170deg, #17130f, #0f0d0b);
  }
  .ov {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .ov :global(path) {
    fill: none;
    stroke-linecap: round;
  }
  .line {
    stroke-width: calc(1.25 * var(--u));
    stroke: currentColor;
  }
  .halo {
    stroke-width: calc(6 * var(--u));
    stroke: currentColor;
    opacity: 0.18;
  }
  .tickline {
    opacity: 0.35;
  }
  .tickline.major {
    opacity: 0.7;
  }
  .k-frame { color: rgba(245, 241, 232, 0.6); }
  .k-spiral, .k-phi, .k-marks { color: var(--ov-accent); }
  .k-lines { color: var(--ov-warm); }
  .k-thirds { color: var(--cool); }
  .faint .line { opacity: 0.22; }
  .dashed .line { stroke-dasharray: calc(5 * var(--u)) calc(5 * var(--u)); }
  .k-spiral .line { stroke-width: calc(1.8 * var(--u)); }
  .sec {
    fill: rgba(245, 241, 232, 0.05);
  }
  .sec.alt {
    fill: rgba(245, 241, 232, 0.1);
  }
  .sec.hot {
    fill: rgba(224, 132, 91, 0.55);
  }
  .area {
    fill: rgba(224, 132, 91, 0.07);
  }
  .window {
    fill: rgba(159, 178, 196, 0.08);
  }
  .dot {
    fill: var(--ov-accent);
  }
  .playhead {
    stroke: var(--text);
    stroke-width: calc(1.5 * var(--u));
  }
  .labels {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .lbl {
    position: absolute;
    transform: translate(-50%, 0);
    font-size: 12px;
    line-height: 1.3;
    white-space: nowrap;
    display: flex;
    flex-direction: column;
    align-items: center;
    color: var(--text-2);
    text-shadow: 0 0 6px rgba(10, 8, 6, 0.9);
  }
  .lbl b {
    font-weight: 500;
    letter-spacing: 0.04em;
  }
  .lbl i {
    font-family: var(--font-latin);
    font-size: 12.5px;
    color: var(--muted);
  }
  .tick {
    font-family: var(--font-mono);
    font-size: 10.5px;
    color: var(--muted);
  }
  .meta {
    transform: none;
    flex-direction: row;
    gap: 0.5em;
    align-items: baseline;
    font-size: 11.5px;
    color: var(--muted);
  }
  .sec-l {
    transform: translate(-50%, -100%);
    white-space: normal;
    text-align: center;
    justify-content: flex-end;
  }
  .sec-l b {
    font-size: 11.5px;
    line-height: 1.35;
  }
  .sec-l i {
    font-size: 12px;
    line-height: 1.2;
  }
  .sec-l.narrow {
    white-space: nowrap;
  }
  .sec-l.narrow b {
    color: #f3b394;
  }
  .phi-l {
    transform: translate(10px, 0);
    align-items: flex-start;
  }
  .phi-l b {
    color: var(--gold-bright);
    font-family: var(--font-mono);
    font-weight: 400;
    font-size: 11.5px;
  }
  .phi-l i {
    font-family: var(--font-mono);
    font-style: normal;
    font-size: 10.5px;
  }
  .mk b {
    color: var(--gold-bright);
    font-size: 11.5px;
  }
  .mk.right {
    transform: translate(-90%, 0);
  }
  .warm { color: #f3b394; }
  .cool { color: var(--cool); }
  .gold { color: var(--gold-bright); }
  .synth {
    position: absolute;
    right: 12px;
    top: 10px;
    z-index: 3;
    min-height: 36px;
    padding: 0 14px;
    font-size: 12.5px;
    border: 1px solid var(--line-2);
    border-radius: 999px;
    background: rgba(16, 14, 12, 0.7);
    color: var(--text-2);
  }
  .synth:hover {
    color: var(--text);
    border-color: var(--gold);
  }
  .synth .en {
    font-size: 13px;
  }
  .tag {
    position: absolute;
    right: 14px;
    top: 52px;
    font-size: 10.5px;
    color: var(--gold);
  }
  @media (max-width: 719px) {
    .lbl { font-size: 10px; }
    .lbl i { display: none; }
    .sec-l b { font-size: 9.5px; }
    .tick, .meta, .phi-l b, .mk b { font-size: 9.5px; }
    .synth { right: 6px; top: 6px; min-height: 28px; font-size: 10.5px; padding: 0 9px; }
    .meter { display: none; }
    .synth .en { display: none; }
    .tag { display: none; }
  }
</style>
