<script lang="ts">
  import { onMount, tick, untrack } from "svelte";
  import { getWork, neighbours, CATEGORY_LABEL, CONFIDENCE, type Work } from "../data/catalog";
  import { href, router, type Route } from "../router.svelte";
  import { prefs } from "../lib/state/prefs.svelte";
  import { aspectOf, imageOf } from "../lib/images";
  import { buildGroups, type Kind } from "../lib/overlay/shapes";
  import { defaultLayerPrefs, stageClasses, stageVars, type LayerPrefs } from "../lib/overlay/layerPrefs";
  import { buildDissection, SEG, type Built } from "../lib/timeline/build";
  import { gsap, Observer, ScrollTrigger } from "../lib/motion/gsap";
  import { scrollToY } from "../lib/motion/lenis";
  import { uiTick } from "../lib/audio/synth";
  import Stage from "../components/Stage.svelte";
  import Scrubber from "../components/Scrubber.svelte";
  import LayersPanel from "../components/LayersPanel.svelte";
  import ConfidenceBadge from "../components/ConfidenceBadge.svelte";
  import NotFound from "./NotFound.svelte";
  import EditMode from "../components/edit/EditMode.svelte";

  let { route }: { route: Route } = $props();
  const work = untrack(() => getWork(route.id ?? "")) as Work | undefined;
  const editing = untrack(() => route.query.get("edit") === "1") && !!work && (work.overlays.length > 0 || work.focalPoints.length > 0);
  const startQuery = untrack(() => route.query.get("step"));

  // ---------- layout ----------
  let vw = $state(typeof innerWidth !== "undefined" ? innerWidth : 1440);
  let vh = $state(typeof innerHeight !== "undefined" ? innerHeight : 900);
  const wide = $derived(vw >= 1024);
  const finePointer = typeof matchMedia !== "undefined" && matchMedia("(hover: hover) and (pointer: fine)").matches;
  // scroll-scrub only on wide + fine pointer + motion allowed; otherwise step mode
  const scrollMode = !editing && !prefs.reduced && finePointer && (typeof innerWidth === "undefined" || innerWidth >= 1024);

  let boxEl = $state<HTMLDivElement>();
  let boxW = $state(0);
  let boxH = $state(0);
  let stageRoot = $state<HTMLDivElement>();
  let cameraEl = $state<HTMLDivElement>();
  let capsEl = $state<HTMLDivElement>();

  const A = work ? aspectOf(work) : 1;
  const steps = work?.steps ?? [];
  const N = steps.length;
  const groups = work ? buildGroups(work.overlays, work.stage === "image" ? work.focalPoints : [], A) : [];
  const paramState = $state<Record<string, number>>({ n: 0, angle: 137.50776405003785, fam: 0 });
  const initialParams: Record<string, number> = work?.stage === "phyllotaxis" ? { n: 0, angle: 137.50776405003785, fam: 0 } : { angle: 137.50776405003785 };

  let cur = $state(0);
  let progress = $state(0);
  let playing = $state(false);
  let layersOpen = $state(false);
  let lp = $state<LayerPrefs>(defaultLayerPrefs());
  let bare = $state(false);
  let kinds = $state<Kind[]>([]);
  let built: Built | null = null;
  const nb = work ? neighbours(work.id) : null;
  const hasImage = work ? !!imageOf(work.id) : false;

  const stepDesc = $derived(steps[cur] ? `${steps[cur].titleZh} — ${steps[cur].bodyZh}` : "");

  // ---------- step control ----------
  function setCur(k: number, fromScroll = false) {
    if (k === cur) return;
    cur = k;
    if (prefs.sound) uiTick(k === N - 1);
    replaceStepThrottled();
    if (!fromScroll) announce();
  }
  let qTimer = 0;
  function replaceStepThrottled() {
    clearTimeout(qTimer);
    qTimer = window.setTimeout(() => router.replaceQuery({ step: String(cur) }), 160);
  }
  let live = $state("");
  function announce() {
    const s = steps[cur];
    if (s) live = `${cur + 1} / ${N}：${s.titleZh} ${s.titleEn}`;
  }

  /** Go to step k (all input methods end here). */
  function goTo(k: number, instant = false) {
    if (!built) return;
    k = Math.max(0, Math.min(N - 1, k));
    if (scrollMode && !instant) {
      scrollToY(yForStep(k));
      return;
    }
    const t = built.labelTime(k);
    const back = t < built.tl.time();
    setCur(k);
    if (instant || prefs.reduced) {
      built.tl.pause().time(t);
      progress = built.tl.progress();
      if (prefs.reduced && capsEl) gsap.fromTo(capsEl.querySelector(".cap.on"), { opacity: 0 }, { opacity: 1, duration: 0.144, ease: "none" });
      return;
    }
    built.tl.tweenTo(t, {
      duration: Math.min(SEG * 1.3, Math.abs(t - built.tl.time()) / (back ? 1.618 : 1)) || 0.01,
      ease: back ? "phi.out" : "none",
      onUpdate: () => (progress = built!.tl.progress()),
    });
  }
  const next = () => goTo(cur + 1);
  const prev = () => goTo(cur - 1);

  // ---------- scroll mode ----------
  let sectionYs: number[] = [];
  function measure() {
    if (!capsEl) return;
    const secs = [...capsEl.querySelectorAll<HTMLElement>(".cap")];
    const sy = scrollY;
    sectionYs = secs.map((s) => {
      const r = s.getBoundingClientRect();
      return Math.max(0, Math.round(r.top + sy + r.height - innerHeight));
    });
    sectionYs[0] = 0; // step 0 is the top of the page
    // make strictly increasing
    for (let i = 1; i < sectionYs.length; i++) if (sectionYs[i] <= sectionYs[i - 1]) sectionYs[i] = sectionYs[i - 1] + 1;
  }
  const yForStep = (k: number) => sectionYs[k] ?? 0;
  function timeForY(y: number): number {
    const ys = sectionYs;
    if (!ys.length) return SEG;
    if (y <= ys[0]) return SEG;
    for (let k = 1; k < ys.length; k++) {
      if (y <= ys[k]) return (k + (y - ys[k - 1]) / (ys[k] - ys[k - 1])) * SEG;
    }
    return N * SEG;
  }
  let scrubTween: gsap.core.Tween | null = null;
  function onScroll(e?: Event) {
    if (!built || introRunning) return;
    const t = timeForY(scrollY);
    scrubTween?.kill();
    scrubTween = gsap.to(built.tl, {
      time: t,
      duration: 0.6,
      ease: "power2.out",
      overwrite: true,
      onUpdate: () => (progress = built!.tl.progress()),
    });
    const k = Math.max(0, Math.min(N - 1, Math.floor(t / SEG - 0.5)));
    setCur(k, true);
    if (e) scheduleSnap();
  }
  let snapTimer = 0;
  let lastY = 0;
  function scheduleSnap() {
    clearTimeout(snapTimer);
    const dir = Math.sign(scrollY - lastY);
    lastY = scrollY;
    snapTimer = window.setTimeout(() => {
      const y = scrollY;
      const ys = sectionYs;
      if (!ys.length || y > ys[ys.length - 1] + 4) return; // past the last step: free scroll (credits)
      let target = ys[0];
      for (let k = 0; k < ys.length; k++) {
        const prevY = k ? ys[k - 1] : ys[0];
        if (y <= ys[k]) {
          const frac = (y - prevY) / Math.max(1, ys[k] - prevY);
          target = dir >= 0 ? (frac > 0.2 ? ys[k] : prevY) : frac < 0.8 ? prevY : ys[k];
          break;
        }
      }
      if (Math.abs(target - y) > 3) scrollToY(target);
    }, 220);
  }

  // ---------- auto tour ----------
  let tourTimer = 0;
  function togglePlay() {
    playing = !playing;
    if (playing) stepTour();
    else clearTimeout(tourTimer);
  }
  function stepTour() {
    if (!playing) return;
    if (cur >= N - 1) {
      playing = false;
      return;
    }
    goTo(cur + 1);
    tourTimer = window.setTimeout(stepTour, SEG * 1000 + 2600);
  }

  function onSeek(p: number, done: boolean) {
    if (!built) return;
    const t = p * built.tl.duration();
    if (scrollMode) {
      // map timeline time back to a scroll position
      const f = t / SEG; // k + frac, label k at k+1
      const k = Math.max(1, Math.min(N - 1, Math.ceil(f) - 1));
      const y0 = sectionYs[k - 1] ?? 0;
      const y1 = sectionYs[k] ?? y0;
      const frac = Math.max(0, Math.min(1, f - k));
      scrollToY(f <= 1 ? sectionYs[0] : y0 + (y1 - y0) * frac, !done);
      return;
    }
    built.tl.pause().time(t);
    progress = built.tl.progress();
    const k = Math.max(0, Math.min(N - 1, Math.floor(t / SEG - 0.5)));
    setCur(k);
    if (done) goTo(Math.max(0, Math.min(N - 1, Math.round(t / SEG) - 1)));
  }

  // ---------- keyboard ----------
  function onKey(e: KeyboardEvent) {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || editing) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === "ArrowRight" || k === "ArrowDown" || k === "j" || (k === " " && !e.shiftKey)) {
      e.preventDefault();
      next();
    } else if (k === "ArrowLeft" || k === "ArrowUp" || k === "k" || (k === " " && e.shiftKey)) {
      e.preventDefault();
      prev();
    } else if (k === "Home") {
      e.preventDefault();
      goTo(0);
    } else if (k === "End") {
      e.preventDefault();
      goTo(N - 1);
    } else if (/^[1-9]$/.test(k)) goTo(Number(k) - 1);
    else if (k === "l" || k === "L") layersOpen = !layersOpen;
    else if (k === "p" || k === "P") togglePlay();
    else if (k === "h" || k === "H") bare = true;
    else if (k === "Escape") {
      if (layersOpen) layersOpen = false;
      else router.go(href("/works"));
    }
  }
  function onKeyUp(e: KeyboardEvent) {
    if (e.key === "h" || e.key === "H") bare = false;
  }

  // ---------- mount ----------
  let introRunning = false;
  onMount(() => {
    if (!work) return;
    const ro = new ResizeObserver(() => {
      vw = innerWidth;
      vh = innerHeight;
      if (boxEl) {
        boxW = boxEl.clientWidth;
        boxH = boxEl.clientHeight;
      }
      if (scrollMode) {
        measure();
        ScrollTrigger.refresh();
      }
    });
    if (boxEl) ro.observe(boxEl);
    ro.observe(document.documentElement);
    let obs: Observer | null = null;
    let st: ScrollTrigger | null = null;
    const start = async () => {
      await tick();
      boxW = boxEl?.clientWidth ?? 0;
      boxH = boxEl?.clientHeight ?? 0;
      await tick();
      if (!stageRoot) return;
      kinds = [...new Set([...stageRoot.querySelectorAll<HTMLElement>("[data-kind]")].map((e) => e.dataset.kind as Kind))].filter(Boolean);
      if (editing) return;
      built = buildDissection({
        root: stageRoot,
        steps: steps.map((s) => ({ show: s.show, focus: s.focus, params: s.params })),
        camera: cameraEl,
        params: work.stage === "phyllotaxis" || work.stage === "pineapple" ? { state: paramState, initial: initialParams } : undefined,
      });
      const qs = Number(startQuery);
      const startStep = Number.isFinite(qs) && qs > 0 ? Math.min(N - 1, Math.floor(qs)) : 0;
      if (scrollMode) {
        measure();
        if (startStep > 0) {
          await new Promise((r) => requestAnimationFrame(r));
          measure();
          scrollToY(yForStep(startStep), true);
          built.tl.time(built.labelTime(startStep));
          cur = startStep;
          progress = built.tl.progress();
        } else {
          introRunning = true;
          built.tl.tweenTo("step-0", { duration: SEG, ease: "none", onUpdate: () => (progress = built!.tl.progress()), onComplete: () => { introRunning = false; onScroll(); } });
        }
        st = ScrollTrigger.create({ trigger: capsEl, start: "top top", end: "bottom bottom", onRefresh: measure });
        addEventListener("scroll", onScroll, { passive: true });
      } else {
        if (startStep > 0 || prefs.reduced) goTo(startStep, true);
        else {
          built.tl.tweenTo("step-0", { duration: SEG, ease: "none", onUpdate: () => (progress = built!.tl.progress()) });
        }
        cur = startStep;
        if (stageRoot) {
          obs = Observer.create({
            target: stageRoot,
            type: "touch,pointer",
            tolerance: 24,
            dragMinimum: 6,
            preventDefault: false,
            onLeft: () => next(),
            onRight: () => prev(),
            onUp: () => next(),
            onDown: () => prev(),
          });
        }
      }
      announce();
    };
    start();
    addEventListener("keydown", onKey);
    addEventListener("keyup", onKeyUp);
    return () => {
      ro.disconnect();
      obs?.kill();
      st?.kill();
      scrubTween?.kill();
      built?.tl.kill();
      clearTimeout(tourTimer);
      clearTimeout(snapTimer);
      clearTimeout(qTimer);
      removeEventListener("scroll", onScroll);
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKeyUp);
    };
  });

  // tap zones on the stage (step mode): right 38.2% → next, left 38.2% → prev
  let downAt: { x: number; y: number; t: number } | null = null;
  function stageDown(e: PointerEvent) {
    downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
  }
  function stageUp(e: PointerEvent) {
    if (scrollMode || editing || !downAt || !stageRoot) return;
    const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
    const dt = performance.now() - downAt.t;
    downAt = null;
    if ((e.target as HTMLElement).closest("button, input, a, label")) return;
    if (moved > 10 || dt > 500) return;
    const r = stageRoot.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width;
    if (fx > 0.618) next();
    else if (fx < 0.382) prev();
  }

  // Light artworks (paper, sky, plaster) swap the overlay palette to ink so lines stay legible.
  const lightArt = (() => {
    const hex = work ? imageOf(work.id)?.dominant : undefined;
    if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return false;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6;
  })();
  const cls = $derived(`${stageClasses(lp)}${bare ? " bare" : ""}${editing ? " edit" : ""}${lightArt ? " light-art" : ""}`);
  const vars = $derived(stageVars(lp));
  const credit = work?.image?.credit;
  const licence = work?.image?.license;
</script>

{#if !work}
  <NotFound {route} />
{:else}
  <article class="dz" class:wide class:scroll={scrollMode} class:stepmode={!scrollMode} style="--A:{A};--vh:{vh}px">
    <div class="stagecol">
      {#if !wide}
        <header class="mhead">
          <div class="titles">
            <h1><span class="zh">{work.titleZh}</span></h1>
            <p class="sub"><span class="en">{work.titleEn}</span> · {work.artistZh}{#if work.year !== "—"} · <span class="mono">{work.year}</span>{/if}</p>
          </div>
        </header>
      {/if}
      <div class="box" bind:this={boxEl} onpointerdown={stageDown} onpointerup={stageUp} role="presentation">
        <Stage
          {work}
          {A}
          groups={editing ? [] : groups}
          params={paramState}
          {boxW}
          {boxH}
          {stepDesc}
          bind:root={stageRoot}
          bind:camera={cameraEl}
          classes={cls}
          styleVars={vars}
        >
          {#snippet children(size)}
            {#if editing && stageRoot}
              <EditMode {work} {A} w={size.w} h={size.h} />
            {/if}
          {/snippet}
        </Stage>
        {#if !scrollMode && !editing}
          <div class="tapcue" aria-hidden="true"><span>‹</span><span>›</span></div>
        {/if}
      </div>
      {#if credit}
        <p class="credit">
          {#if hasImage}{credit}{:else}<span class="pend">影像待取得 · image pending</span>{/if}
          <span class="lic">· {licence?.split(/[.;(]/)[0].trim()}</span>
          · <a href={work.image!.sourcePage.split(" ")[0]} target="_blank" rel="noopener">來源 Source ↗</a>
        </p>
      {/if}
      {#if !editing}
        <div class="scrubwrap">
          <Scrubber
            count={N}
            current={cur}
            {progress}
            titles={steps.map((s) => `${s.titleZh} ${s.titleEn}`)}
            {playing}
            onjump={(k) => goTo(k)}
            onseek={onSeek}
            onplay={togglePlay}
            onlayers={() => (layersOpen = !layersOpen)}
            {layersOpen}
            compact={!wide}
          />
          {#if layersOpen}
            <div class="layerspop">
              <LayersPanel {kinds} bind:prefs={lp} onclose={() => (layersOpen = false)} />
            </div>
          {/if}
        </div>
      {/if}
    </div>

    <div class="capcol" bind:this={capsEl} aria-live="polite">
      {#if wide}
        <header class="whead">
          <a class="back" href={href("/works")}>← 展廳 <span class="en">Works</span></a>
          <p class="eyebrow">{CATEGORY_LABEL[work.category].zh} {CATEGORY_LABEL[work.category].en} · {work.region === "taiwan" ? "台灣 Taiwan" : "世界 World"}</p>
          <h1>{work.titleZh}</h1>
          <p class="en ttl-en">{work.titleEn}</p>
          <p class="artist">{work.artistZh} <span class="en">{work.artistEn}</span>{#if work.year !== "—"} · <span class="mono">{work.year}</span>{/if}</p>
          <ConfidenceBadge value={work.confidence} />
        </header>
      {/if}
      {#each steps as s, k}
        <section class="cap" class:on={k === cur} class:verdict={s.verdict} aria-hidden={!scrollMode && k !== cur ? "true" : undefined} data-step={k}>
          <div class="capin">
            <p class="num mono"><span>{String(k + 1).padStart(2, "0")}</span> / {String(N).padStart(2, "0")}</p>
            <h2>{s.titleZh}</h2>
            <p class="en h2en">{s.titleEn}</p>
            {#if s.verdict}<p class="label eyebrow skept">懷疑者筆記 · Skeptic's note</p>{/if}
            {#if s.bodyZh}<p class="zh-body">{s.bodyZh}</p>{/if}
            {#if s.bodyEn}<p class="en-body" lang="en">{s.bodyEn}</p>{/if}
            {#if s.verdict}
              <div class="verdict-box">
                <ConfidenceBadge value={work.confidence} detailed />
                <p class="label eyebrow">資料來源 · Sources</p>
                <ul class="sources">
                  {#each work.sources as src}<li>{src}</li>{/each}
                </ul>
                {#if work.music}<p class="mini">{work.music.sourceNote.split("—")[0]}</p>{/if}
                {#if credit}<p class="mini">影像 Image: {credit} {licence}</p>{/if}
                <nav class="nextprev" aria-label="上一件、下一件 Prev / next">
                  <a href={href(`/w/${nb!.prev.id}`)} class="np"><span class="eyebrow">← 上一件 Prev</span><span>{nb!.prev.titleZh}</span></a>
                  <a href={href(`/w/${nb!.next.id}`)} class="np nx"><span class="eyebrow">下一件 Next →</span><span>{nb!.next.titleZh}</span></a>
                </nav>
              </div>
            {/if}
            {#if !scrollMode}
              <div class="stepnav">
                <button class="chip" onclick={prev} disabled={k === 0}>← 上一步</button>
                <button class="chip on" onclick={next} disabled={k === N - 1}>下一步 →</button>
              </div>
            {/if}
          </div>
        </section>
      {/each}
      <p class="visually-hidden" aria-live="polite">{live}</p>
      {#if scrollMode}
        <div class="tail">
          <p class="eyebrow">{CONFIDENCE[work.confidence].zh} · {CONFIDENCE[work.confidence].en}</p>
          <p class="hint">捲動、方向鍵或點時間軸前後移動 · Scroll, arrow keys or the timeline</p>
        </div>
      {/if}
    </div>
  </article>
{/if}

<style>
  .dz {
    --capw: 38.2vw;
    position: relative;
  }
  /* ---------- wide: stage 61.8% | captions 38.2% ---------- */
  .dz.wide {
    display: grid;
    grid-template-columns: 61.8fr 38.2fr;
    min-height: 100svh;
  }
  .wide .stagecol {
    position: sticky;
    top: 0;
    height: 100svh;
    padding: calc(var(--nav-h) + 8px) 28px 12px var(--gutter);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .box {
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .credit {
    font-size: 11.5px;
    color: var(--dim);
    line-height: 1.5;
    text-align: center;
    padding: 2px 8px 0;
  }
  .credit a {
    color: var(--muted);
  }
  .credit .pend {
    color: rgba(217, 180, 90, 0.7);
  }
  .scrubwrap {
    position: relative;
  }
  .layerspop {
    position: absolute;
    right: 0;
    bottom: calc(100% + 8px);
    z-index: 30;
  }
  .capcol {
    position: relative;
  }
  .wide .capcol {
    padding: 0 var(--gutter) 0 clamp(16px, 2.6vw, 44px);
    border-left: 1px solid var(--line);
  }
  .whead {
    padding: calc(var(--nav-h) + 6vh) 0 4vh;
    display: flex;
    flex-direction: column;
    gap: 10px;
    align-items: flex-start;
  }
  .back {
    font-size: 13px;
    color: var(--muted);
    text-decoration: none;
    margin-bottom: 1.5vh;
  }
  .back:hover {
    color: var(--text);
  }
  .whead h1 {
    font-size: clamp(30px, 3vw, 46px);
    font-weight: 700;
    letter-spacing: 0.06em;
    line-height: 1.25;
  }
  .ttl-en {
    font-size: clamp(19px, 1.6vw, 24px);
    color: var(--text-2);
    line-height: 1.3;
    margin-top: -4px;
  }
  .artist {
    color: var(--muted);
    font-size: 14px;
    margin-bottom: 6px;
  }
  .artist .en {
    font-size: 15.5px;
  }
  .scroll .cap {
    min-height: 100svh;
    display: flex;
    align-items: center;
    padding: 12vh 0;
  }
  .scroll .cap:first-of-type {
    min-height: 64svh;
    align-items: flex-start;
    padding-top: 2vh;
  }
  .capin {
    max-width: 34rem;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .scroll .cap .capin {
    opacity: 0.32;
    transition: opacity var(--dur-5) var(--ease-phi-out);
  }
  .scroll .cap.on .capin {
    opacity: 1;
  }
  .num {
    font-size: 12px;
    color: var(--dim);
    letter-spacing: 0.12em;
  }
  .num span {
    font-size: 30px;
    color: var(--gold-bright);
    letter-spacing: 0;
    margin-right: 4px;
    font-family: var(--font-latin);
    font-style: italic;
  }
  h2 {
    font-size: clamp(22px, 2vw, 30px);
    font-weight: 600;
    letter-spacing: 0.05em;
  }
  .h2en {
    font-size: 18px;
    color: var(--muted);
    margin-top: -8px;
  }
  .zh-body {
    font-size: 17px;
    line-height: 1.9;
    color: var(--text);
    letter-spacing: 0.02em;
    margin-top: 6px;
  }
  .en-body {
    font-family: var(--font-latin);
    font-size: 17px;
    line-height: 1.6;
    color: var(--muted);
  }
  .verdict-box {
    margin-top: 14px;
    padding-top: 18px;
    border-top: 1px solid var(--line);
    display: flex;
    flex-direction: column;
    gap: 10px;
    align-items: flex-start;
  }
  .label {
    margin-top: 8px;
  }
  .skept {
    color: #f3b394;
    margin-top: 4px;
  }
  .mini {
    font-size: 12.5px;
    color: var(--dim);
    line-height: 1.6;
  }
  .sources {
    margin: 0;
    padding-left: 1.1em;
    font-size: 13px;
    color: var(--text-2);
    line-height: 1.6;
    display: grid;
    gap: 4px;
  }
  .nextprev {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    width: 100%;
    margin-top: 14px;
  }
  .np {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 14px;
    border: 1px solid var(--line-2);
    text-decoration: none;
    font-family: var(--font-serif);
    font-size: 15px;
    transition: border-color var(--dur-3), background var(--dur-3);
  }
  .np:hover {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 6%, transparent);
  }
  .np.nx {
    text-align: right;
    align-items: flex-end;
  }
  .tail {
    padding: 4vh 0 22vh;
    color: var(--dim);
  }
  .hint {
    font-size: 12px;
    margin-top: 6px;
  }
  .stepnav {
    display: flex;
    gap: 8px;
    margin-top: 10px;
  }
  .stepnav .chip:disabled {
    opacity: 0.35;
    cursor: default;
  }
  /* ---------- step mode (touch / reduced motion) ---------- */
  .stepmode .cap {
    display: none;
  }
  .stepmode .cap.on {
    display: block;
  }
  .wide.stepmode .capcol {
    height: 100svh;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    padding-bottom: 6vh;
  }
  .wide.stepmode .cap.on {
    padding: 2vh 0 4vh;
  }
  .tapcue {
    display: none;
  }
  /* ---------- narrow (phones, small tablets) ---------- */
  .dz:not(.wide) {
    display: flex;
    flex-direction: column;
    height: 100svh;
    overflow: hidden;
  }
  .dz:not(.wide) .stagecol {
    flex: none;
    padding: var(--nav-h) 16px 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .mhead {
    padding: 2px 0 8px;
  }
  .mhead h1 {
    font-size: 22px;
    font-weight: 700;
    letter-spacing: 0.06em;
    line-height: 1.3;
  }
  .mhead .sub {
    font-size: 12px;
    color: var(--muted);
    line-height: 1.5;
    margin-top: 2px;
  }
  .mhead .sub .en {
    font-size: 13.5px;
    color: var(--text-2);
  }
  .dz:not(.wide) .box {
    flex: none;
    height: min(calc((var(--vh) - var(--nav-h)) * 0.5), calc((100vw - 32px) / var(--A)));
  }
  .dz:not(.wide) .credit {
    font-size: 10.5px;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .dz:not(.wide) .capcol {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 6px 18px 28px;
    border-top: 1px solid var(--line);
    -webkit-overflow-scrolling: touch;
  }
  .dz:not(.wide) .capin {
    gap: 6px;
  }
  .dz:not(.wide) .num span {
    font-size: 22px;
  }
  .dz:not(.wide) h2 {
    font-size: 20px;
  }
  .dz:not(.wide) .h2en {
    font-size: 15.5px;
    margin-top: -6px;
  }
  .dz:not(.wide) .zh-body {
    font-size: 15.5px;
    line-height: 1.85;
    margin-top: 2px;
  }
  .dz:not(.wide) .en-body {
    font-size: 15px;
  }
  .dz:not(.wide) .layerspop {
    position: fixed;
    left: 16px;
    right: 16px;
    bottom: 16px;
    top: auto;
    display: flex;
    justify-content: center;
  }
  .dz:not(.wide) .tapcue {
    display: flex;
    position: absolute;
    inset: 0;
    pointer-events: none;
    justify-content: space-between;
    align-items: center;
    padding: 0 2px;
    color: rgba(245, 241, 232, 0.28);
    font-size: 22px;
  }
</style>
