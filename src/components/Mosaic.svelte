<script lang="ts">
  /**
   * The φ-mosaic: rooms of golden rectangles, tiles in spiral order (desktop);
   * a φ-height stack on phones (one golden tile, then two squares, repeat).
   */
  import { tick } from "svelte";
  import { CATEGORY_LABEL, type Work } from "../data/catalog";
  import { href } from "../router.svelte";
  import { goldenRooms, arcSpiral, ROOM_PATTERN, PHI } from "../lib/geometry";
  import { gsap, Flip } from "../lib/motion/gsap";
  import { prefs } from "../lib/state/prefs.svelte";
  import Thumb from "./Thumb.svelte";
  import ConfidenceBadge from "./ConfidenceBadge.svelte";

  let { works, wide }: { works: Work[]; wide: boolean } = $props();
  const PER = 5;
  const NUM = ["一", "二", "三", "四", "五", "六", "七", "八"];
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
  const rooms = $derived(goldenRooms(works.length, PER, 2));
  const threads = ROOM_PATTERN.map((o) => arcSpiral({ x: 0, y: 0, w: PHI, h: 1 }, o, 8).d);

  let root = $state<HTMLDivElement>();
  let firstPaint = true;
  // FLIP re-layout when the filtered list changes
  let flipState: Flip.FlipState | null = null;
  $effect.pre(() => {
    void works;
    if (root && !firstPaint && !prefs.reduced) flipState = Flip.getState(root.querySelectorAll(".tile[data-flip-id]"));
  });
  $effect(() => {
    void works;
    if (firstPaint) {
      firstPaint = false;
      return;
    }
    if (!flipState) return;
    const st = flipState;
    flipState = null;
    tick().then(() => {
      Flip.from(st, {
        duration: 0.61,
        ease: "phi.inOut",
        stagger: 0.034,
        absolute: true,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.61 }),
        onLeave: (els) => gsap.to(els, { opacity: 0, duration: 0.233 }),
      });
    });
  });

  const tileAspect = (t: { w: number; h: number }) => (t.w * PHI) / t.h;
</script>

<div class="mosaic" class:wide bind:this={root}>
  {#if wide}
    {#each rooms as room, r}
      <section class="room" aria-label="第{NUM[r]}間 Room {ROMAN[r]}">
        <svg class="thread" viewBox="0 0 {PHI} 1" preserveAspectRatio="none" aria-hidden="true">
          <path d={threads[r % threads.length]} />
        </svg>
        {#each room as t (t.slot)}
          {@const w = t.item >= 0 ? works[t.item] : null}
          <div class="slot" style="left:{t.x * 100}%;top:{t.y * 100}%;width:{t.w * 100}%;height:{t.h * 100}%">
            {#if w}
              <a class="tile s{t.slot}" href={href(`/w/${w.id}`)} data-flip-id={w.id} data-id={w.id}>
                <div class="art"><Thumb work={w} aspect={tileAspect(t)} /></div>
                <div class="meta">
                  <span class="cat eyebrow">{CATEGORY_LABEL[w.category].zh} · {w.region === "taiwan" ? "台灣" : "世界"}</span>
                  <span class="t">{w.titleZh}</span>
                  <span class="en">{w.titleEn}</span>
                  {#if t.slot < 3}<span class="by">{w.artistZh} · <span class="mono">{w.year}</span></span>{/if}
                  {#if t.slot === 0}<span class="sum">{w.summary.zh}</span>{/if}
                </div>
                {#if t.slot < 2}<span class="badge-wrap"><ConfidenceBadge value={w.confidence} /></span>{/if}
              </a>
            {:else if t.slot === PER}
              <div class="deco room-no">
                <span class="brush">第{NUM[r]}間</span>
                <span class="en">Room {ROMAN[r]}</span>
              </div>
            {:else if t.slot === PER + 1}
              <div class="deco small"><span class="mono">{r * PER + 1}–{Math.min(works.length, (r + 1) * PER)}</span></div>
            {:else}
              <div class="deco eye" aria-hidden="true"><span>φ</span></div>
            {/if}
          </div>
        {/each}
      </section>
    {/each}
  {:else}
    <div class="stack">
      {#each works as w, i (w.id)}
        <a class="tile ph" class:golden={i % 3 === 0} href={href(`/w/${w.id}`)} data-flip-id={w.id} data-id={w.id}>
          <div class="art"><Thumb work={w} aspect={i % 3 === 0 ? PHI : 1} /></div>
          <div class="meta">
            <span class="cat eyebrow">{CATEGORY_LABEL[w.category].zh} · {w.region === "taiwan" ? "台灣" : "世界"}</span>
            <span class="t">{w.titleZh}</span>
            <span class="en">{w.titleEn}</span>
          </div>
        </a>
      {/each}
    </div>
  {/if}
  {#if !works.length}
    <p class="empty">這個篩選沒有作品。No works match this filter.</p>
  {/if}
</div>

<style>
  .room {
    position: relative;
    width: 100%;
    aspect-ratio: 1.6180339887 / 1;
    margin-bottom: clamp(24px, 3vw, 48px);
  }
  .thread {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 2;
    overflow: visible;
  }
  .thread path {
    fill: none;
    stroke: rgba(217, 180, 90, 0.32);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }
  .slot {
    position: absolute;
    padding: clamp(3px, 0.35vw, 6px);
  }
  .tile {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    overflow: hidden;
    text-decoration: none;
    background: var(--surface);
    outline-offset: -2px;
  }
  .art {
    position: absolute;
    inset: 0;
    transition: transform var(--dur-6) var(--ease-phi-out), filter var(--dur-5);
  }
  .tile:hover .art,
  .tile:focus-visible .art {
    transform: scale(1.035);
  }
  .meta {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    padding: clamp(10px, 1.2vw, 22px);
    display: flex;
    flex-direction: column;
    gap: 2px;
    background: linear-gradient(to top, rgba(10, 8, 6, 0.92), rgba(10, 8, 6, 0.55) 60%, transparent);
    transform: translateY(18%);
    opacity: 0;
    transition:
      transform var(--dur-4) var(--ease-phi-out),
      opacity var(--dur-4);
    z-index: 3;
  }
  .tile.s0 .meta,
  .tile.s1 .meta,
  .tile:hover .meta,
  .tile:focus-visible .meta,
  .tile.ph .meta {
    transform: none;
    opacity: 1;
  }
  .t {
    font-family: var(--font-serif);
    font-weight: 600;
    font-size: 15px;
    letter-spacing: 0.06em;
    line-height: 1.35;
  }
  .meta .en {
    font-size: 14px;
    color: var(--text-2);
    line-height: 1.3;
  }
  .s0 .t {
    font-size: clamp(22px, 2.4vw, 36px);
  }
  .s0 .en {
    font-size: clamp(16px, 1.4vw, 21px);
  }
  .s1 .t {
    font-size: clamp(18px, 1.7vw, 26px);
  }
  .s1 .en {
    font-size: 16px;
  }
  .by {
    font-size: 12.5px;
    color: var(--muted);
    margin-top: 4px;
  }
  .sum {
    margin-top: 8px;
    font-size: 14px;
    color: var(--text-2);
    max-width: 36em;
    line-height: 1.7;
  }
  .cat {
    font-size: 10px;
    margin-bottom: 4px;
  }
  .s3 .cat,
  .s4 .cat,
  .s4 .en {
    display: none;
  }
  .s4 .t {
    font-size: 13px;
  }
  .s4 .meta {
    padding: 8px;
  }
  .badge-wrap {
    position: absolute;
    top: clamp(10px, 1.2vw, 20px);
    left: clamp(10px, 1.2vw, 20px);
    z-index: 3;
    background: rgba(12, 10, 8, 0.7);
    border-radius: 999px;
  }
  .deco {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--line);
    color: var(--muted);
    text-align: center;
  }
  .room-no .brush {
    font-size: clamp(16px, 1.6vw, 26px);
    color: var(--gold-bright);
    letter-spacing: 0.1em;
  }
  .room-no .en {
    font-size: 13px;
  }
  .small .mono {
    font-size: 10px;
    color: var(--dim);
  }
  .eye span {
    font-family: var(--font-latin);
    font-style: italic;
    color: var(--gold);
    font-size: 13px;
  }
  /* phone stack */
  .stack {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .tile.ph {
    aspect-ratio: 1;
  }
  .tile.ph.golden {
    grid-column: 1 / -1;
    aspect-ratio: 1.6180339887;
  }
  .tile.ph .meta {
    padding: 10px 12px;
  }
  .tile.ph .t {
    font-size: 14px;
  }
  .tile.ph .en {
    font-size: 12.5px;
  }
  .tile.ph.golden .t {
    font-size: 19px;
  }
  .tile.ph.golden .en {
    font-size: 15px;
  }
  .tile.ph:not(.golden) .cat {
    display: none;
  }
  .empty {
    color: var(--muted);
    padding: 10vh 0;
    text-align: center;
  }
</style>
