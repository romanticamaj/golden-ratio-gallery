<script lang="ts">
  import { router } from "../router.svelte";
  import { PHI_DIGITS } from "../lib/geometry/phi";
  import { prefs } from "../lib/state/prefs.svelte";

  // digits "tick" on every route change: briefly scramble the tail, settle to φ
  let shown = $state(PHI_DIGITS.slice(0, 12));
  let raf = 0;
  $effect(() => {
    void router.nav;
    if (prefs.reduced) return;
    const start = performance.now();
    cancelAnimationFrame(raf);
    const run = (t: number) => {
      const k = Math.min(1, (t - start) / 610);
      const fixed = 2 + Math.floor(k * 10);
      shown = PHI_DIGITS.slice(0, fixed) + Array.from({ length: 12 - fixed }, () => Math.floor(Math.random() * 10)).join("");
      if (k < 1) raf = requestAnimationFrame(run);
      else shown = PHI_DIGITS.slice(0, 12);
    };
    raf = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf);
  });
</script>

<div class="readout mono" class:hide={router.current.name === "work" || router.current.name === "lab"} aria-hidden="true">
  <span class="phi">φ</span> = {shown}…
</div>

<style>
  .readout {
    position: fixed;
    left: var(--gutter);
    bottom: 14px;
    z-index: 40;
    font-size: 11px;
    color: var(--dim);
    letter-spacing: 0.08em;
    pointer-events: none;
    mix-blend-mode: normal;
  }
  .phi {
    color: var(--gold);
    font-family: var(--font-latin);
    font-style: italic;
    font-size: 14px;
  }
  .hide {
    display: none;
  }
  @media (max-width: 1023px) {
    .readout {
      display: none;
    }
  }
</style>
