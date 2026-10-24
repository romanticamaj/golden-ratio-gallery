<script lang="ts">
  /**
   * The dissection stage: a box of exactly the work's aspect, fitted (contain)
   * into the available space. Inside a "camera" (zoom target): the backdrop
   * (image / plate / generative piece) and the overlay SVG + labels.
   */
  import type { Snippet } from "svelte";
  import type { Work } from "../data/catalog";
  import type { Group } from "../lib/overlay/shapes";
  import Artwork from "./Artwork.svelte";
  import Overlay from "./overlay/Overlay.svelte";
  import MusicStage from "../generative/MusicStage.svelte";
  import FibonacciBackdrop from "../generative/FibonacciBackdrop.svelte";
  import Parthenon from "../generative/Parthenon.svelte";
  import Phyllotaxis from "../generative/Phyllotaxis.svelte";
  import Pineapple from "../generative/Pineapple.svelte";
  import Nautilus from "../generative/Nautilus.svelte";

  interface Props {
    work: Work;
    A: number;
    groups: Group[];
    params: Record<string, number>;
    boxW: number;
    boxH: number;
    stepDesc?: string;
    root?: HTMLDivElement;
    camera?: HTMLDivElement;
    classes?: string;
    styleVars?: string;
    children?: Snippet<[{ w: number; h: number }]>;
  }
  let {
    work,
    A,
    groups,
    params,
    boxW,
    boxH,
    stepDesc = "",
    root = $bindable(),
    camera = $bindable(),
    classes = "",
    styleVars = "",
    children,
  }: Props = $props();

  const size = $derived.by(() => {
    if (!boxW || !boxH) return { w: 0, h: 0 };
    let w = boxW;
    let h = w / A;
    if (h > boxH) {
      h = boxH;
      w = h * A;
    }
    return { w: Math.floor(w), h: Math.floor(h) };
  });
  const title = $derived(`${work.titleZh} ${work.titleEn} — 黃金比例構圖疊圖 golden-ratio overlay`);
</script>

<div
  class="stage {classes}"
  bind:this={root}
  style="width:{size.w}px;height:{size.h}px;{styleVars}"
  data-stage={work.stage}
>
  <div class="camera" bind:this={camera}>
    {#if work.stage === "image"}
      <Artwork {work} priority sizes="(min-width: 1024px) 62vw, 100vw" />
    {:else if work.stage === "music"}
      <MusicStage {work} heightPx={size.h} />
    {:else if work.stage === "fibonacci"}
      <div class="gen-bg"></div>
      <FibonacciBackdrop {work} {A} heightPx={size.h} />
    {:else if work.stage === "parthenon"}
      <Parthenon {work} {A} heightPx={size.h} />
    {:else if work.stage === "phyllotaxis"}
      <Phyllotaxis {params} widthPx={size.w} heightPx={size.h} />
    {:else if work.stage === "pineapple"}
      <Pineapple {params} {A} heightPx={size.h} />
    {:else if work.stage === "nautilus"}
      <Nautilus {work} heightPx={size.h} />
    {/if}
    {#if groups.length}
      <Overlay {groups} {A} heightPx={size.h} {title} desc={stepDesc} />
    {/if}
  </div>
  {@render children?.(size)}
</div>

<style>
  .stage {
    position: relative;
    overflow: hidden;
    background: var(--ink-950);
    box-shadow:
      0 0 0 1px rgba(245, 241, 232, 0.06),
      0 30px 80px -30px rgba(0, 0, 0, 0.8);
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
  }
  .camera {
    position: absolute;
    inset: 0;
    transform-origin: 50% 50%;
    will-change: transform;
  }
  .gen-bg {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(80% 70% at 62% 62%, rgba(217, 180, 90, 0.07), transparent 65%),
      linear-gradient(165deg, #18140f, #0e0c0a);
  }
  /* layers panel overrides (beat the choreography) */
  /* light artworks: ink-coloured frames/squares, deeper gold, light casing */
  .stage.light-art {
    --ov-paper: rgba(28, 22, 16, 0.78);
    --ov-accent: #a8740f;
    --ov-warm: #b0452a;
    --ov-casing: rgba(255, 250, 240, 0.3);
  }
  .stage.light-art :global(.lbl.k-phi b),
  .stage.light-art :global(.lbl.k-marks b) {
    color: #7a5208;
  }
  .stage.light-art :global(.lbl.k-thirds b) {
    color: #24506e;
  }
  .stage.light-art :global(.lbl.k-lines b),
  .stage.light-art :global(.lbl.k-focal b) {
    color: #9a3a1f;
  }
  .stage.light-art :global(.lbl i) {
    color: rgba(28, 22, 16, 0.72);
  }
  .stage.light-art :global(.lbl) {
    color: #1c1610;
    text-shadow:
      0 0 4px rgba(255, 250, 240, 0.85),
      0 0 1px rgba(255, 250, 240, 0.9);
  }
  .stage.bare :global(.ov),
  .stage.bare :global(.ov-labels) {
    opacity: 0 !important;
    transition: opacity var(--dur-3);
  }
  .stage.off-frame :global([data-kind="frame"]),
  .stage.off-squares :global([data-kind="squares"]),
  .stage.off-spiral :global([data-kind="spiral"]),
  .stage.off-phi :global([data-kind="phi"]),
  .stage.off-thirds :global([data-kind="thirds"]),
  .stage.off-lines :global([data-kind="lines"]),
  .stage.off-marks :global([data-kind="marks"]),
  .stage.off-focal :global([data-kind="focal"]) {
    display: none !important;
  }
  .stage.on-frame :global([data-kind="frame"]),
  .stage.on-squares :global([data-kind="squares"]),
  .stage.on-spiral :global([data-kind="spiral"]),
  .stage.on-phi :global([data-kind="phi"]),
  .stage.on-thirds :global([data-kind="thirds"]),
  .stage.on-lines :global([data-kind="lines"]),
  .stage.on-marks :global([data-kind="marks"]),
  .stage.on-focal :global([data-kind="focal"]) {
    visibility: visible !important;
    opacity: 1 !important;
  }
  .stage.on-frame :global([data-kind="frame"] [data-enter]),
  .stage.on-squares :global([data-kind="squares"] [data-enter]),
  .stage.on-spiral :global([data-kind="spiral"] [data-enter]),
  .stage.on-phi :global([data-kind="phi"] [data-enter]),
  .stage.on-thirds :global([data-kind="thirds"] [data-enter]),
  .stage.on-lines :global([data-kind="lines"] [data-enter]),
  .stage.on-marks :global([data-kind="marks"] [data-enter]),
  .stage.on-focal :global([data-kind="focal"] [data-enter]) {
    visibility: visible !important;
    opacity: 1 !important;
    transform: none !important;
  }
  .stage.on-frame :global([data-kind="frame"] [data-enter]:not(.dashed) .draw),
  .stage.on-squares :global([data-kind="squares"] [data-enter]:not(.dashed) .draw),
  .stage.on-spiral :global([data-kind="spiral"] [data-enter]:not(.dashed) .draw),
  .stage.on-phi :global([data-kind="phi"] [data-enter]:not(.dashed) .draw),
  .stage.on-thirds :global([data-kind="thirds"] [data-enter]:not(.dashed) .draw),
  .stage.on-lines :global([data-kind="lines"] [data-enter]:not(.dashed) .draw),
  .stage.on-marks :global([data-kind="marks"] [data-enter]:not(.dashed) .draw),
  .stage.on-focal :global([data-kind="focal"] [data-enter]:not(.dashed) .draw) {
    stroke-dasharray: none !important;
  }
  .stage.edit :global([data-ov]),
  .stage.edit :global([data-enter]) {
    visibility: visible !important;
    opacity: 1 !important;
  }
</style>
