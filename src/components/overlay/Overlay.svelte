<script lang="ts">
  import type { Group } from "../../lib/overlay/shapes";

  interface Props {
    groups: Group[];
    A: number;
    /** stage height in px (stroke widths are computed in viewBox units) */
    heightPx: number;
    title?: string;
    desc?: string;
  }
  let { groups, A, heightPx, title = "", desc = "" }: Props = $props();
  const u = $derived(1 / Math.max(1, heightPx));
</script>

<svg
  class="ov"
  viewBox="0 0 {A} 1"
  preserveAspectRatio="none"
  role="img"
  aria-label={title}
  style="--u:calc({u} / var(--cam, 1))"
>
  {#if title}<title>{title}</title>{/if}
  {#if desc}<desc>{desc}</desc>{/if}
  {#each groups as g (g.id)}
    <g data-ov={g.id} data-kind={g.kind} class="grp k-{g.kind}">
      {#each g.prims as p, i (i)}
        <g class="prim k-{p.kind}" class:faint={p.faint} class:dashed={p.dashed} data-enter={p.enter} data-seq={p.seq ?? 0}>
          {#if p.enter !== "pop"}
            <path class="halo draw" d={p.d} />
          {/if}
          <path
            class="line draw"
            class:dot={p.enter === "pop"}
            d={p.d}
            style={p.c ? `transform-origin:${p.c.x}px ${p.c.y}px` : undefined}
          />
        </g>
      {/each}
    </g>
  {/each}
</svg>
<div class="ov-labels" aria-hidden="true">
  {#each groups as g (g.id)}
    {#each g.labels as l, i (i)}
      <span
        data-ov={g.id}
        data-kind={g.kind}
        class="lbl k-{g.kind} a-{l.align ?? 'center'}"
        class:tick={l.tick}
        class:below={l.below}
        style="left:{(l.x * 100).toFixed(3)}%;top:{(l.y * 100).toFixed(3)}%"
        >{#if l.zh}<b>{l.zh}</b>{/if}{#if l.en}<i>{l.en}</i>{/if}</span
      >
    {/each}
  {/each}
</div>

<style>
  .ov {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
    opacity: var(--ov-opacity);
    shape-rendering: geometricPrecision;
  }
  .ov :global(path) {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .ov :global(.line) {
    stroke-width: calc(var(--ov-weight-n, 1.25) * var(--u));
  }
  .ov :global(.halo) {
    stroke-width: calc(var(--ov-weight-n, 1.25) * 5 * var(--u));
    opacity: 0.16;
  }
  .ov :global(.dashed .line) {
    stroke-dasharray: calc(5 * var(--u)) calc(5 * var(--u));
  }
  .ov :global(.dashed .halo) {
    display: none;
  }
  .ov :global(.faint .line) {
    opacity: 0.3;
  }
  .ov :global(.faint .halo) {
    display: none;
  }
  .ov :global(.dot) {
    fill: currentColor;
    stroke-width: 0;
  }
  .ov :global(.k-frame) {
    color: var(--ov-paper);
    stroke: currentColor;
  }
  .ov :global(.k-squares) {
    color: var(--ov-paper);
    stroke: currentColor;
  }
  .ov :global(.prim.k-squares .line),
  .ov :global(.prim.k-frame .line) {
    opacity: 0.62;
  }
  .ov :global(.prim.k-squares .halo),
  .ov :global(.prim.k-frame .halo),
  .ov :global(.prim.k-phi .halo),
  .ov :global(.prim.k-lines .halo) {
    opacity: 0.07;
  }
  .ov :global(.k-spiral),
  .ov :global(.k-phi),
  .ov :global(.k-marks) {
    color: var(--ov-accent);
    stroke: currentColor;
  }
  .ov :global(.prim.k-spiral .line) {
    stroke-width: calc(var(--ov-weight-n, 1.25) * 1.35 * var(--u));
  }
  .ov :global(.prim.k-spiral .halo) {
    stroke-width: calc(var(--ov-weight-n, 1.25) * 4.5 * var(--u));
    opacity: 0.22;
  }
  .ov :global(.prim.faint) {
    color: var(--ov-paper);
  }
  .ov :global(.k-thirds) {
    color: var(--cool);
    stroke: currentColor;
  }
  .ov :global(.k-lines),
  .ov :global(.k-focal) {
    color: var(--ov-warm);
    stroke: currentColor;
  }

  .ov-labels {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: var(--ov-opacity);
  }
  .lbl {
    position: absolute;
    scale: calc(1 / var(--cam, 1));
    transform: translate(-50%, -100%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0;
    white-space: nowrap;
    font-size: 12px;
    line-height: 1.25;
    color: var(--text);
    text-shadow:
      0 0 6px rgba(10, 8, 6, 0.95),
      0 0 2px rgba(10, 8, 6, 0.95);
    padding: 2px 4px;
  }
  .lbl.below {
    transform: translate(-50%, 0);
  }
  .lbl.a-left {
    transform: translate(0, -100%);
    align-items: flex-start;
  }
  .lbl.a-left.below {
    transform: translate(0, 0);
  }
  .lbl.a-right {
    transform: translate(-100%, -100%);
    align-items: flex-end;
  }
  .lbl.a-right.below {
    transform: translate(-100%, 0);
  }
  .lbl b {
    font-weight: 500;
    font-family: var(--font-sans);
    letter-spacing: 0.06em;
  }
  .lbl i {
    font-family: var(--font-latin);
    font-size: 13px;
    color: var(--text-2);
  }
  .lbl.tick {
    font-family: var(--font-mono);
    transform: translate(-50%, -50%);
  }
  .lbl.tick b {
    font-family: var(--font-mono);
    font-weight: 400;
    font-size: 10.5px;
    letter-spacing: 0.04em;
  }
  .lbl.tick.a-right {
    transform: translate(-100%, -120%);
  }
  .lbl.tick.a-left {
    transform: translate(0, -120%);
  }
  .lbl.tick.below.a-left {
    transform: translate(0, 0);
  }
  .lbl.k-phi b,
  .lbl.k-marks b {
    color: var(--gold-bright);
  }
  .lbl.k-thirds b {
    color: var(--cool);
  }
  .lbl.k-lines b,
  .lbl.k-focal b {
    color: #f3b394;
  }
  @media (max-width: 719px) {
    .lbl {
      font-size: 10.5px;
    }
    .lbl i {
      font-size: 11px;
    }
    .lbl.tick b {
      font-size: 9.5px;
    }
  }
</style>
