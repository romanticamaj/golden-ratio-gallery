<script lang="ts">
  import { onMount } from "svelte";
  import { href, type Route } from "../router.svelte";
  import { prefs } from "../lib/state/prefs.svelte";
  import { gsap, ScrollTrigger, phiStagger } from "../lib/motion/gsap";
  import { arcSpiral, goldenSubdivide, fibRatios, PHI_DIGITS, EYE_UNIT } from "../lib/geometry";
  import { WORKS } from "../data/catalog";
  import Works from "./Works.svelte";
  import Footer from "../components/Footer.svelte";

  let { route }: { route: Route } = $props();
  const L = 34;
  const S = 21;
  const R = { x: 0, y: 0, w: L, h: S };
  const O = { rotation: 0 as const, flipX: false };
  const { squares } = goldenSubdivide(R, O, 8); // 21, 13, 8, 5, 3, 2, 1, 1
  const spiral = arcSpiral(R, O, 8).d;
  const FIB = [21, 13, 8, 5, 3, 2, 1, 1];
  const eye = { x: EYE_UNIT * L, y: EYE_UNIT * S };
  const ratios = fibRatios(8).slice(1); // 2/1 … 34/21

  let svg = $state<SVGSVGElement>();
  let hero = $state<HTMLElement>();
  let zoomG = $state<SVGGElement>();
  let counter = $state("1 / 1 = 1");
  let digits = $state("");
  let done = $state(false);

  function vb(from: number): string {
    // bounding box of squares [from … end], padded, aspect ≈ 34:21
    const sq = squares.slice(from);
    const x0 = Math.min(...sq.map((s) => s.x));
    const y0 = Math.min(...sq.map((s) => s.y));
    const x1 = Math.max(...sq.map((s) => s.x + s.size));
    const y1 = Math.max(...sq.map((s) => s.y + s.size));
    let w = x1 - x0;
    let h = y1 - y0;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const ar = L / S;
    if (w / h < ar) w = h * ar;
    else h = w / ar;
    w *= 1.18;
    h *= 1.18;
    return `${cx - w / 2} ${cy - h / 2} ${w} ${h}`;
  }

  onMount(() => {
    if (!svg) return;
    const seen = (() => {
      try {
        return sessionStorage.getItem("golden:opened") === "1";
      } catch {
        return false;
      }
    })();
    const sqEls = [...svg.querySelectorAll<SVGGElement>(".sq")].reverse(); // smallest first
    const numEls = [...svg.querySelectorAll<SVGTextElement>(".num")].reverse();
    const spiralEls = svg.querySelectorAll(".spiral");
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true, onComplete: () => (done = true) });
      gsap.set(svg!, { attr: { viewBox: vb(7) } });
      gsap.set(sqEls, { autoAlpha: 0 });
      gsap.set(numEls, { autoAlpha: 0 });
      gsap.set(spiralEls, { drawSVG: "100% 100%" });
      gsap.set(".op-reveal", { autoAlpha: 0, y: 14 });
      gsap.set(".op-title", { clipPath: "inset(0 100% 0 0)" });
      const offs = phiStagger(sqEls.length, 0.377).map((t, i) => t * 0.9 + i * 0.06);
      sqEls.forEach((el, i) => {
        const at = 0.2 + offs[i];
        tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.233 }, at);
        tl.fromTo(el.querySelector("rect"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.377, ease: "phi.out" }, at);
        tl.fromTo(numEls[i], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.233 }, at + 0.12);
        tl.to(svg!, { attr: { viewBox: vb(7 - i) }, duration: 0.61, ease: "phi.inOut" }, at);
        const r = ratios[Math.min(ratios.length - 1, i)];
        tl.call(() => (counter = `${r.num} / ${r.den} = ${r.value.toFixed(3)}`), [], at);
      });
      const tSp = 0.2 + offs[offs.length - 1] + 0.45;
      tl.to(spiralEls, { drawSVG: "0% 100%", duration: 1.597, ease: "phi.inOut" }, tSp);
      tl.to(".nums", { opacity: 0.45, duration: 0.61 }, tSp + 0.6);
      const typing = { n: 0 };
      tl.to(typing, { n: PHI_DIGITS.length, duration: 1.2, ease: "none", onUpdate: () => (digits = PHI_DIGITS.slice(0, Math.round(typing.n))) }, tSp + 0.4);
      tl.to(".op-title", { clipPath: "inset(0 0% 0 0)", duration: 1.2, ease: "ink" }, tSp + 0.5);
      tl.to(".op-reveal", { autoAlpha: 1, y: 0, duration: 0.61, stagger: 0.089 }, tSp + 1.1);

      const finish = () => {
        tl.progress(1);
        digits = PHI_DIGITS;
        counter = `${ratios[ratios.length - 1].num} / ${ratios[ratios.length - 1].den} = ${ratios[ratios.length - 1].value.toFixed(3)}`;
      };
      if (seen || prefs.reduced) finish();
      else tl.play();
      try {
        sessionStorage.setItem("golden:opened", "1");
      } catch {
        /* ignore */
      }
      const skip = (e: Event) => {
        if (tl.progress() < 1 && !(e.target as HTMLElement)?.closest?.("a,button")) finish();
      };
      addEventListener("keydown", skip, { once: true });
      addEventListener("pointerdown", skip, { once: true });
      addEventListener("wheel", skip, { once: true, passive: true });

      // after the opening: scroll zooms into the spiral's eye (φ² per screen), fading out
      if (!prefs.reduced && zoomG && hero) {
        gsap.to(zoomG, {
          scale: 2.618,
          svgOrigin: `${eye.x} ${eye.y}`,
          ease: "none",
          scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.6 },
        });
        gsap.to(".op-art", { opacity: 0.15, ease: "none", scrollTrigger: { trigger: hero, start: "40% top", end: "bottom top", scrub: 0.6 } });
      }
      return () => {
        removeEventListener("keydown", skip);
        removeEventListener("pointerdown", skip);
        removeEventListener("wheel", skip);
      };
    });
    return () => {
      ctx.revert();
      ScrollTrigger.getAll().forEach((s) => s.vars.trigger === hero && s.kill());
    };
  });
</script>

<section class="hero" bind:this={hero} aria-labelledby="op-title">
  <div class="op-text">
    <p class="eyebrow op-reveal">謝冠宇的展廳 · A gallery by Gary Hsieh</p>
    <h1 id="op-title" class="op-title brush">黃金比例</h1>
    <p class="op-sub en op-reveal">The Golden Ratio Gallery</p>
    <p class="digits mono" aria-label="φ = 1.6180339887498948482">
      <span class="phi">φ</span> = <span class="d">{digits}</span><span class="caret" class:off={done}></span>
    </p>
    <p class="lede op-reveal">
      用動畫把 φ 疊上 {WORKS.length} 件經典作品，一步一步拆解構圖——也誠實標出哪些只是「一種讀法」，哪些是迷思。
      <span class="en">An animated, honest dissection of φ in art, music and nature: which readings hold up, and which are myths.</span>
    </p>
    <div class="ctas op-reveal">
      <a class="btn solid" href={href("/works")}>進入展廳 <span class="en">Enter</span> →</a>
      <a class="btn" href={href("/w/fibonacci-golden-spiral")}>從 φ 開始 <span class="en">Start with φ</span></a>
    </div>
  </div>
  <div class="op-art" aria-hidden="true">
    <svg bind:this={svg} viewBox="0 0 {L} {S}" preserveAspectRatio="xMidYMid meet" class="construction">
      <g bind:this={zoomG}>
        {#each squares as s}
          <g class="sq"><rect x={s.x} y={s.y} width={s.size} height={s.size} /></g>
        {/each}
        <g class="nums">
          {#each squares as s, i}
            <text class="num" x={s.x + s.size / 2} y={s.y + s.size / 2} font-size={s.size * 0.26}>{FIB[i]}</text>
          {/each}
        </g>
        <path class="spiral halo" d={spiral} />
        <path class="spiral line" d={spiral} />
      </g>
    </svg>
    <p class="counter mono">{counter}</p>
  </div>
  <div class="cue op-reveal" aria-hidden="true"><span>捲動 Scroll</span><i></i></div>
</section>

<section class="intro page" aria-label="關於這個展廳 About this gallery">
  <div class="cols">
    <div>
      <p class="eyebrow">01 · 怎麼看 How to look</p>
      <p>每件作品都是一條時間軸：捲動（或點、滑、按方向鍵）一步一步疊上黃金矩形、螺線、φ 網格與三分線。<span class="en">Each work is a timeline: scroll, tap, swipe or use the arrow keys to lay on rectangles, spirals and grids, one step at a time.</span></p>
    </div>
    <div>
      <p class="eyebrow">02 · 誠實 Honesty</p>
      <p>每件作品都附上「可信度」與「懷疑者筆記」。鸚鵡螺不是 φ，帕德嫩也不是。<span class="en">Every piece carries a confidence badge and a skeptic's note. The nautilus isn't φ; neither is the Parthenon.</span></p>
    </div>
    <div>
      <p class="eyebrow">03 · 開放資料 Open data</p>
      <p>所有影像都來自公有領域或開放授權（故宮 Open Data、Met Open Access、Wikimedia Commons）。<span class="en">Every image is public domain or openly licensed, credited next to the work.</span></p>
    </div>
  </div>
</section>

<section class="page gallery" aria-label="展廳 Works">
  <h2 class="gh"><span class="brush">展廳</span> <span class="en">The rooms</span></h2>
  <Works {route} embedded />
</section>
<Footer />

<style>
  .hero {
    position: relative;
    min-height: 100svh;
    display: grid;
    grid-template-columns: 38.2fr 61.8fr;
    align-items: center;
    gap: clamp(16px, 3vw, 56px);
    padding: calc(var(--nav-h) + 2vh) var(--gutter) 6vh;
    overflow: hidden;
  }
  .op-text {
    display: flex;
    flex-direction: column;
    gap: 14px;
    position: relative;
    z-index: 2;
  }
  .op-title {
    font-size: clamp(64px, 9.2vw, 150px);
    line-height: 1.05;
    color: var(--text);
    letter-spacing: 0.04em;
    padding: 0.12em 0.18em 0.15em 0.04em;
    margin: -0.12em 0 -0.1em -0.04em;
    white-space: nowrap;
    text-shadow: 0 0 40px rgba(217, 180, 90, 0.18);
  }
  .op-sub {
    font-size: clamp(22px, 2.2vw, 32px);
    color: var(--gold-bright);
    margin-top: -6px;
  }
  .digits {
    font-size: clamp(13px, 1.05vw, 16px);
    color: var(--text-2);
    letter-spacing: 0.06em;
    min-height: 1.6em;
    white-space: nowrap;
  }
  .digits .phi {
    font-family: var(--font-latin);
    font-style: italic;
    font-size: 1.4em;
    color: var(--gold);
  }
  .caret {
    display: inline-block;
    width: 0.55em;
    height: 1.1em;
    vertical-align: -0.2em;
    border-bottom: 1.5px solid var(--gold);
    margin-left: 2px;
    animation: blink 1.2s steps(2) infinite;
  }
  .caret.off {
    animation: none;
    opacity: 0;
  }
  @keyframes blink {
    50% {
      opacity: 0;
    }
  }
  .lede {
    font-size: 16px;
    line-height: 1.95;
    color: var(--text-2);
    max-width: 30rem;
    margin-top: 6px;
  }
  .lede .en {
    display: block;
    font-size: 17px;
    color: var(--muted);
    line-height: 1.6;
    margin-top: 8px;
  }
  .ctas {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    margin-top: 10px;
  }
  .ctas .en {
    font-size: 16px;
  }
  .op-art {
    position: relative;
    height: min(78svh, 62vw);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
  }
  .construction {
    width: 100%;
    flex: 1;
    min-height: 0;
    overflow: visible;
  }
  .construction :global(rect) {
    fill: rgba(245, 241, 232, 0.012);
    stroke: rgba(245, 241, 232, 0.38);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }
  .num {
    fill: rgba(245, 241, 232, 0.8);
    font-family: var(--font-latin);
    font-style: italic;
    text-anchor: middle;
    dominant-baseline: central;
  }
  .spiral {
    fill: none;
    stroke-linecap: round;
  }
  .spiral.line {
    stroke: #ecc96f;
    stroke-width: 2;
    vector-effect: non-scaling-stroke;
  }
  .spiral.halo {
    stroke: rgba(217, 180, 90, 0.22);
    stroke-width: 10;
    vector-effect: non-scaling-stroke;
  }
  .counter {
    font-size: 13px;
    color: var(--muted);
    letter-spacing: 0.08em;
  }
  .cue {
    position: absolute;
    left: 50%;
    bottom: 22px;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    font-size: 11px;
    color: var(--dim);
    letter-spacing: 0.2em;
  }
  .cue i {
    width: 1px;
    height: 34px;
    background: linear-gradient(var(--gold), transparent);
  }
  .intro {
    padding-top: 10vh;
    padding-bottom: 6vh;
  }
  .cols {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: clamp(20px, 4vw, 64px);
    border-top: 1px solid var(--line);
    padding-top: var(--s-5);
  }
  .cols p:not(.eyebrow) {
    margin-top: 12px;
    font-size: 15.5px;
    line-height: 1.9;
    color: var(--text-2);
  }
  .cols .en {
    display: block;
    color: var(--muted);
    font-size: 16px;
    line-height: 1.55;
    margin-top: 6px;
  }
  .gallery {
    padding-top: 2vh;
  }
  .gh {
    font-weight: 400;
    font-size: clamp(36px, 4.5vw, 60px);
    display: flex;
    align-items: baseline;
    gap: 0.3em;
    margin-bottom: var(--s-4);
  }
  .gh .brush {
    color: var(--gold-bright);
    padding: 0.05em 0.1em;
  }
  .gh .en {
    font-size: 0.42em;
    color: var(--muted);
  }
  @media (max-width: 899px) {
    .hero {
      grid-template-columns: 1fr;
      align-content: start;
      gap: 0;
      padding-top: calc(var(--nav-h) + 8px);
      padding-bottom: 80px;
    }
    .op-art {
      order: -1;
      margin-bottom: 18px;
      height: auto;
      aspect-ratio: 34 / 24;
      width: 100%;
    }
    .op-title {
      font-size: clamp(62px, 19vw, 110px);
    }
    .digits {
      font-size: 12.5px;
    }
    .cols {
      grid-template-columns: 1fr;
    }
    .cue {
      display: none;
    }
  }
</style>
