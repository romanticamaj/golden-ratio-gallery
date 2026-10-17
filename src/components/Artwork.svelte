<script lang="ts">
  /** The work image (<picture> AVIF/WebP) or, when not yet fetched, a placeholder plate. */
  import type { Work } from "../data/catalog";
  import { fallbackSrc, imageOf, srcset } from "../lib/images";

  interface Props {
    work: Work;
    sizes?: string;
    compact?: boolean;
    priority?: boolean;
    focusX?: number;
    focusY?: number;
    cover?: boolean;
  }
  let { work, sizes = "62vw", compact = false, priority = false, cover = false, focusX = 0.5, focusY = 0.5 }: Props = $props();
  const m = $derived(imageOf(work.id));
  const credit = $derived(work.image?.credit ?? "");
</script>

{#if m}
  <picture class="art" class:cover>
    <source type="image/avif" srcset={srcset(work.id, "avif")} {sizes} />
    <source type="image/webp" srcset={srcset(work.id, "webp")} {sizes} />
    <img
      src={fallbackSrc(work.id)}
      width={m.width}
      height={m.height}
      alt={`${work.titleZh}（${work.artistZh}，${work.year}）— ${work.titleEn}, ${work.artistEn}`}
      loading={priority ? "eager" : "lazy"}
      fetchpriority={priority ? "high" : "auto"}
      decoding="async"
      style="background-color:{m.dominant};background-image:url({m.lqip});object-position:{focusX * 100}% {focusY * 100}%"
    />
  </picture>
{:else}
  <div
    class="plate"
    class:compact
    role="img"
    aria-label={`${work.titleZh} ${work.titleEn}（影像待取得 image pending）`}
  >
    <div class="mount">
      <div class="corner tl"></div>
      <div class="corner tr"></div>
      <div class="corner bl"></div>
      <div class="corner br"></div>
      <div class="ink">
        {#if !compact}<span class="artist">{work.artistZh} <span class="en">{work.artistEn}</span></span>{/if}
        <span class="title brush" style="--n:{work.titleZh.length}">{work.titleZh}</span>
        {#if !compact}<span class="en sub">{work.titleEn}</span>
        <span class="year mono">{work.year}</span>{/if}
      </div>
      {#if !compact}
        <div class="foot">
          <span class="pending mono">影像待取得 · Image pending — run <code>npm run fetch:art</code></span>
          {#if credit}<span class="credit">{credit}</span>{/if}
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
  .art,
  .art img {
    display: block;
    width: 100%;
    height: 100%;
  }
  .art img {
    object-fit: contain;
    background-size: cover;
  }
  .art.cover img {
    object-fit: cover;
  }
  .plate {
    position: absolute;
    inset: 0;
    overflow: hidden;
    container-type: size;
    background:
      radial-gradient(120% 90% at 62% 62%, rgba(255, 236, 200, 0.07), transparent 60%),
      radial-gradient(80% 60% at 20% 15%, rgba(177, 80, 47, 0.07), transparent 70%),
      linear-gradient(160deg, #1d1915, #141110 55%, #0f0c0a);
  }
  .plate::before,
  .plate::after {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .plate::before {
    background-image: var(--fibre);
    background-size: 600px 600px;
    opacity: 0.09;
    mix-blend-mode: screen;
  }
  .plate::after {
    background-image: var(--grain);
    opacity: 0.08;
    mix-blend-mode: screen;
    box-shadow: inset 0 0 12cqmin rgba(0, 0, 0, 0.65);
  }
  .mount {
    position: absolute;
    inset: max(10px, 4.5cqmin);
    border: 1px solid rgba(245, 241, 232, 0.09);
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    padding: 6cqmin;
    z-index: 1;
  }
  .corner {
    position: absolute;
    width: 3.2cqmin;
    height: 3.2cqmin;
    border-color: rgba(217, 180, 90, 0.45);
    border-style: solid;
    border-width: 0;
  }
  .tl { left: -1px; top: -1px; border-left-width: 1px; border-top-width: 1px; }
  .tr { right: -1px; top: -1px; border-right-width: 1px; border-top-width: 1px; }
  .bl { left: -1px; bottom: -1px; border-left-width: 1px; border-bottom-width: 1px; }
  .br { right: -1px; bottom: -1px; border-right-width: 1px; border-bottom-width: 1px; }
  .ink {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 1.6cqmin;
    max-width: 100%;
  }
  .title {
    font-size: max(18px, min(13cqmin, calc(84cqw / var(--n, 6)), 120px));
    line-height: 1.12;
    color: rgba(245, 241, 232, 0.86);
    letter-spacing: 0.08em;
    padding: 0.08em 0.12em;
    text-wrap: balance;
    word-break: keep-all;
    overflow-wrap: anywhere;
  }
  .sub {
    font-size: clamp(12px, 4.2cqmin, 30px);
    color: var(--muted);
    text-wrap: balance;
  }
  .artist {
    font-family: var(--font-serif);
    font-size: clamp(10px, 3.2cqmin, 18px);
    letter-spacing: 0.2em;
    color: var(--dim);
  }
  .artist .en {
    letter-spacing: 0.02em;
  }
  .year {
    font-size: clamp(9px, 2.6cqmin, 13px);
    color: var(--dim);
  }
  .foot {
    position: absolute;
    left: 4cqmin;
    right: 4cqmin;
    bottom: 3cqmin;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.6em;
    text-align: center;
  }
  .pending {
    font-size: clamp(9px, 2.2cqmin, 12px);
    color: rgba(217, 180, 90, 0.75);
    letter-spacing: 0.04em;
  }
  .pending code {
    font: inherit;
    color: var(--gold-bright);
  }
  .credit {
    font-size: clamp(9px, 2cqmin, 11.5px);
    color: var(--dim);
    line-height: 1.5;
    max-width: 62ch;
  }
  .compact .mount {
    inset: max(6px, 4cqmin);
    padding: 5cqmin;
  }
  .compact .title {
    font-size: min(13cqmin, calc(76cqw / var(--n, 6)), 84px);
    white-space: nowrap;
    color: rgba(245, 241, 232, 0.5);
  }
  .compact .ink {
    margin-bottom: 18cqmin;
  }
  @container (max-height: 260px) {
    .foot {
      display: none;
    }
  }
</style>
