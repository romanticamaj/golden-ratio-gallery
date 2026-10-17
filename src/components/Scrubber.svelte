<script lang="ts">
  interface Props {
    count: number;
    current: number;
    progress: number; // 0..1 of the whole timeline
    titles: string[];
    playing: boolean;
    onjump: (k: number) => void;
    onseek: (p: number, done: boolean) => void;
    onplay: () => void;
    onlayers?: () => void;
    layersOpen?: boolean;
    compact?: boolean;
  }
  let { count, current, progress, titles, playing, onjump, onseek, onplay, onlayers, layersOpen = false, compact = false }: Props = $props();
  let track: HTMLDivElement;
  let dragging = false;
  function pAt(e: PointerEvent) {
    const r = track.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  }
  function down(e: PointerEvent) {
    dragging = true;
    track.setPointerCapture(e.pointerId);
    onseek(pAt(e), false);
  }
  function move(e: PointerEvent) {
    if (dragging) onseek(pAt(e), false);
  }
  function up(e: PointerEvent) {
    if (!dragging) return;
    dragging = false;
    onseek(pAt(e), true);
  }
</script>

<div class="scrub" class:compact>
  <button class="ctl" onclick={onplay} aria-pressed={playing} title={playing ? "暫停導覽 Pause tour (P)" : "自動導覽 Auto tour (P)"}>
    {#if playing}
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M6 4h2.5v12H6zM11.5 4H14v12h-2.5z" fill="currentColor" /></svg>
    {:else}
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M6 4l10 6-10 6z" fill="currentColor" /></svg>
    {/if}
    <span class="visually-hidden">{playing ? "暫停 Pause" : "播放 Play"}</span>
  </button>
  <div class="rail">
    <div
      class="track"
      bind:this={track}
      onpointerdown={down}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={up}
      role="slider"
      tabindex="-1"
      aria-label="時間軸 Timeline"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
    >
      <div class="fill" style="transform:scaleX({progress})"></div>
    </div>
    <ol class="dots" aria-label="步驟 Steps">
      {#each Array(count) as _, k}
        <li style="left:{((k + 1) / count) * 100}%">
          <button
            class="dot"
            class:done={k <= current}
            aria-current={k === current ? "step" : undefined}
            onclick={() => onjump(k)}
            title={`${String(k + 1).padStart(2, "0")} ${titles[k] ?? ""}`}
          >
            <span class="visually-hidden">步驟 Step {k + 1}: {titles[k]}</span>
          </button>
        </li>
      {/each}
    </ol>
  </div>
  <span class="count mono" aria-hidden="true">{String(current + 1).padStart(2, "0")}<span>&nbsp;/ {String(count).padStart(2, "0")}</span></span>
  {#if onlayers}
    <button class="ctl layers" onclick={onlayers} aria-expanded={layersOpen} title="圖層 Layers (L)">
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M10 3l7 4-7 4-7-4zM3 10.5l7 4 7-4M3 13.5l7 4 7-4" /></svg>
      <span class="lbl">圖層 <span class="en">Layers</span></span>
    </button>
  {/if}
</div>

<style>
  .scrub {
    display: flex;
    align-items: center;
    gap: 14px;
    height: 56px;
    padding: 0 4px;
  }
  .ctl {
    flex: none;
    min-width: 40px;
    height: 40px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    border-radius: 999px;
    color: var(--text-2);
    border: 1px solid var(--line-2);
    padding: 0 12px;
    font-size: 13px;
  }
  .ctl:hover,
  .ctl[aria-pressed="true"],
  .ctl[aria-expanded="true"] {
    color: var(--gold-bright);
    border-color: color-mix(in srgb, var(--gold) 60%, transparent);
  }
  .rail {
    position: relative;
    flex: 1;
    height: 40px;
    min-width: 0;
  }
  .track {
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    height: 24px;
    transform: translateY(-50%);
    cursor: pointer;
    touch-action: none;
  }
  .track::before,
  .fill {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    height: 1px;
    background: var(--line-2);
  }
  .fill {
    background: var(--gold);
    transform-origin: 0 50%;
    height: 1.5px;
    box-shadow: 0 0 8px rgba(217, 180, 90, 0.5);
  }
  .dots {
    list-style: none;
    margin: 0;
    padding: 0;
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .dots li {
    position: absolute;
    top: 50%;
    transform: translate(-50%, -50%);
  }
  .dot {
    pointer-events: auto;
    width: 28px;
    height: 28px;
    display: grid;
    place-items: center;
  }
  .dot::before {
    content: "";
    width: 9px;
    height: 9px;
    border-radius: 50%;
    border: 1px solid var(--muted);
    background: var(--bg);
    transition:
      transform var(--dur-3) var(--ease-phi-out),
      background var(--dur-3),
      border-color var(--dur-3);
  }
  .dot.done::before {
    border-color: var(--gold);
    background: var(--gold);
  }
  .dot[aria-current="step"]::before {
    transform: scale(1.45);
    background: var(--gold-bright);
    border-color: var(--gold-bright);
    box-shadow: 0 0 0 4px rgba(217, 180, 90, 0.18);
  }
  .count {
    font-size: 13px;
    color: var(--text);
    min-width: 58px;
  }
  .count span {
    color: var(--dim);
  }
  .layers .en {
    font-size: 14px;
  }
  .compact {
    height: 48px;
    gap: 10px;
  }
  .compact .count {
    min-width: 50px;
    font-size: 12px;
  }
  .compact .layers .lbl {
    display: none;
  }
  .compact .ctl {
    min-width: 36px;
    height: 36px;
    padding: 0 9px;
  }
</style>
