<script lang="ts">
  import { href, type Route } from "../router.svelte";
  import { arcSpiral, PHI } from "../lib/geometry";
  let { route }: { route: Route } = $props();
  const d = arcSpiral({ x: 0, y: 0, w: PHI, h: 1 }, { rotation: 0, flipX: false }, 9).d;
</script>

<div class="page nf">
  <svg viewBox="-0.05 -0.05 {PHI + 0.1} 1.1" aria-hidden="true"><path {d} /></svg>
  <p class="eyebrow">404 · {route.path}</p>
  <h1>這裡沒有作品 <span class="en">Nothing hangs here</span></h1>
  <p>螺線收斂到了一個空的點。<span class="en">The spiral converged on an empty point.</span></p>
  <div class="links">
    <a class="btn solid" href={href("/")}>回到序 Home</a>
    <a class="btn" href={href("/works")}>展廳 Works</a>
    <a class="btn" href="https://www.garyhsieh.com/" data-external>garyhsieh.com</a>
  </div>
</div>

<style>
  .nf {
    min-height: 100svh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    text-align: center;
  }
  svg {
    width: min(320px, 70vw);
  }
  path {
    fill: none;
    stroke: var(--gold);
    stroke-width: 0.006;
    stroke-dasharray: 3;
    animation: unwind 6s var(--ease-phi-inout) infinite alternate;
  }
  @keyframes unwind {
    from { stroke-dashoffset: 0; }
    to { stroke-dashoffset: 3; }
  }
  h1 {
    font-size: clamp(26px, 4vw, 40px);
  }
  h1 .en {
    display: block;
    font-size: 0.6em;
    color: var(--muted);
    font-weight: 400;
  }
  .links {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    justify-content: center;
    margin-top: 10px;
  }
</style>
