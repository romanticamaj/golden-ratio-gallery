<script lang="ts">
  import "./lib/motion/gsap";
  import { onMount, type Component } from "svelte";
  import { router, setTransition, type RouteName } from "./router.svelte";
  import { prefs } from "./lib/state/prefs.svelte";
  import { routeMeta } from "./data/catalog";
  import { phiCut } from "./lib/motion/phiCut";
  import { startLenis, stopLenis, wantsSmooth } from "./lib/motion/lenis";
  import Chrome from "./components/Chrome.svelte";
  import PhiReadout from "./components/PhiReadout.svelte";
  import { stopAllSound } from "./lib/audio/synth";

  const loaders: Record<RouteName, () => Promise<{ default: Component<any> }>> = {
    home: () => import("./views/Home.svelte"),
    works: () => import("./views/Works.svelte"),
    work: () => import("./views/Dissection.svelte"),
    about: () => import("./views/About.svelte"),
    lab: () => import("./views/Lab.svelte"),
    notfound: () => import("./views/NotFound.svelte"),
  };

  let View = $state<Component<any> | null>(null);
  let viewKey = $state("");

  async function load(name: RouteName) {
    const m = await loaders[name]();
    View = m.default;
    viewKey = router.current.path;
  }

  $effect(() => {
    const r = router.current;
    void router.nav;
    document.title = routeMeta(r.name === "notfound" ? "/404" : r.path).title;
    stopAllSound();
    load(r.name);
  });

  $effect(() => {
    document.documentElement.classList.toggle("reduce-motion", prefs.reduced);
    if (wantsSmooth(prefs.reduced)) startLenis();
    else stopLenis();
  });

  onMount(() => {
    setTransition(async (swap, to, from) => {
      // work ↔ work uses the dissection's own spiral unwind; skip the cut there
      const forward = to.path.length >= from.path.length;
      await phiCut(async () => {
        await swap();
        // wait for the lazily loaded view to mount
        const m = await loaders[to.name]();
        View = m.default;
        viewKey = to.path;
        await new Promise((r) => requestAnimationFrame(() => r(null)));
      }, prefs.reduced, forward);
    });
  });
</script>

<Chrome />
<main id="main" tabindex="-1">
  {#if View}
    {#key viewKey}
      <View route={router.current} />
    {/key}
  {/if}
</main>
<PhiReadout />

<style>
  main {
    outline: none;
    min-height: 100svh;
  }
  :global(.phicut) {
    position: fixed;
    inset: 0;
    z-index: 900;
    pointer-events: none;
    display: none;
  }
  :global(.phicut-panel) {
    position: absolute;
    background: var(--ink-950);
    box-shadow: inset 0 0 0 1px rgba(217, 180, 90, 0.16);
  }
</style>
