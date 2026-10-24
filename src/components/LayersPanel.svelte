<script lang="ts">
  import { KIND_LABEL, type Kind } from "../lib/overlay/shapes";
  import { defaultLayerPrefs, type LayerMode, type LayerPrefs } from "../lib/overlay/layerPrefs";
  interface Props {
    kinds: Kind[];
    prefs: LayerPrefs;
    onclose: () => void;
  }
  let { kinds, prefs = $bindable(), onclose }: Props = $props();

  const SWATCHES = [
    { v: "", zh: "自動", en: "auto — follows the artwork's brightness" },
    { v: "#d9b45a", zh: "金", en: "gold" },
    { v: "#e0845b", zh: "赭", en: "terracotta" },
    { v: "#f5f1e8", zh: "紙", en: "washi" },
    { v: "#1a1714", zh: "墨", en: "ink" },
  ];
  const WEIGHTS = [1, 1.25, 2];
  const MODE_LABEL: Record<LayerMode, string> = { auto: "隨步驟 auto", on: "顯示 on", off: "隱藏 off" };

  function cycle(k: Kind) {
    const m = prefs.modes[k] ?? "auto";
    prefs.modes = { ...prefs.modes, [k]: m === "auto" ? "on" : m === "on" ? "off" : "auto" };
  }
  function reset() {
    prefs = defaultLayerPrefs();
  }
</script>

<div class="panel" role="dialog" aria-label="圖層 Layers" tabindex="-1">
  <div class="head">
    <span class="eyebrow">圖層 Layers</span>
    <button class="x" onclick={onclose} aria-label="關閉 Close">×</button>
  </div>
  <ul>
    {#each kinds as k}
      {@const m = prefs.modes[k] ?? "auto"}
      <li>
        <button class="row m-{m}" onclick={() => cycle(k)} aria-label="{KIND_LABEL[k].zh} {KIND_LABEL[k].en}: {MODE_LABEL[m]}">
          <span class="sw k-{k}" aria-hidden="true"></span>
          <span class="name">{KIND_LABEL[k].zh} <span class="en">{KIND_LABEL[k].en}</span></span>
          <span class="mode mono">{m === "auto" ? "AUTO" : m === "on" ? "ON" : "OFF"}</span>
        </button>
      </li>
    {/each}
  </ul>
  <label class="slider">
    <span>不透明度 <span class="en">Opacity</span> <span class="mono">{Math.round(prefs.opacity * 100)}</span></span>
    <input type="range" min="0" max="1" step="0.01" bind:value={prefs.opacity} />
  </label>
  <div class="opts">
    <span class="lab">顏色 <span class="en">Colour</span></span>
    {#each SWATCHES as s}
      <button class="swatch" class:auto={!s.v} class:on={prefs.color === s.v} style="--c:{s.v}" onclick={() => (prefs.color = s.v)} aria-pressed={prefs.color === s.v} title="{s.zh} {s.en}">
        <span class="visually-hidden">{s.zh} {s.en}</span>
      </button>
    {/each}
  </div>
  <div class="opts">
    <span class="lab">線寬 <span class="en">Weight</span></span>
    {#each WEIGHTS as w}
      <button class="chip" aria-pressed={prefs.weight === w} onclick={() => (prefs.weight = w)}>{w}px</button>
    {/each}
  </div>
  <div class="foot">
    <button class="chip" onclick={reset}>⟲ 重設 <span class="en">Reset</span></button>
    <span class="hint">按住 <kbd>H</kbd> 看原圖 · hold H for before / after</span>
  </div>
</div>

<style>
  .panel {
    width: min(320px, calc(100vw - 32px));
    background: rgba(23, 20, 17, 0.97);
    border: 1px solid var(--line-2);
    box-shadow: 0 24px 60px -20px rgba(0, 0, 0, 0.9);
    padding: 14px 16px 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    font-size: 13px;
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .x {
    width: 32px;
    height: 32px;
    font-size: 20px;
    color: var(--muted);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 2px;
  }
  .row {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 6px;
    border-radius: 2px;
    text-align: left;
  }
  .row:hover {
    background: var(--surface-2);
  }
  .name {
    flex: 1;
  }
  .en {
    font-family: var(--font-latin);
    font-style: italic;
    color: var(--muted);
    font-size: 14px;
  }
  .mode {
    font-size: 10.5px;
    color: var(--dim);
    letter-spacing: 0.1em;
  }
  .m-on .mode {
    color: var(--gold-bright);
  }
  .m-off .mode {
    color: #f3b394;
  }
  .m-off .name {
    opacity: 0.5;
    text-decoration: line-through;
  }
  .sw {
    width: 16px;
    height: 2px;
    background: var(--ov-accent);
  }
  .sw.k-frame,
  .sw.k-squares {
    background: var(--ov-paper);
  }
  .sw.k-thirds {
    background: var(--cool);
  }
  .sw.k-lines,
  .sw.k-focal {
    background: var(--ov-warm);
  }
  .slider {
    display: grid;
    gap: 4px;
  }
  .slider input {
    width: 100%;
  }
  .opts {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .lab {
    min-width: 92px;
  }
  .swatch {
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: var(--c);
    box-shadow: 0 0 0 1px var(--line-2);
  }
  .swatch.auto {
    background: linear-gradient(135deg, #d9b45a 50%, #1a1714 50%);
  }
  .swatch.on {
    box-shadow:
      0 0 0 2px var(--bg),
      0 0 0 3px var(--gold-bright);
  }
  .opts .chip {
    min-height: 28px;
    padding: 0 10px;
  }
  .foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
  .hint {
    color: var(--dim);
    font-size: 11.5px;
  }
  kbd {
    font-family: var(--font-mono);
    border: 1px solid var(--line-2);
    padding: 0 4px;
    border-radius: 2px;
  }
</style>
