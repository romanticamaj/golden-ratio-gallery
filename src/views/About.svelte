<script lang="ts">
  import { onMount } from "svelte";
  import { WORKS, CONFIDENCE } from "../data/catalog";
  import { href } from "../router.svelte";
  import { PHI, INV_PHI, fibRatios, pentagram, polyline, GOLDEN_ANGLE_DEG } from "../lib/geometry";
  import { phiChord, fibRhythm } from "../lib/audio/synth";
  import { gsap } from "../lib/motion/gsap";
  import { prefs } from "../lib/state/prefs.svelte";
  import ConfidenceBadge from "../components/ConfidenceBadge.svelte";
  import Footer from "../components/Footer.svelte";


  // 1. definition: drag the cut
  let cut = $state(0.5);
  let line = $state<HTMLDivElement>();
  let snapped = $derived(Math.abs(cut - INV_PHI) < 0.004);
  function dragCut(e: PointerEvent) {
    if (!line) return;
    const r = line.getBoundingClientRect();
    let t = Math.min(0.95, Math.max(0.05, (e.clientX - r.left) / r.width));
    if (Math.abs(t - INV_PHI) < 0.012) t = INV_PHI;
    cut = t;
  }
  let dragging = false;
  const longPart = $derived(Math.max(cut, 1 - cut));
  const shortPart = $derived(Math.min(cut, 1 - cut));

  // 3. Fibonacci convergence chart
  const rs = fibRatios(12);
  const cw = 600;
  const ch = 240;
  const cy = (v: number) => ch / 2 - (v - PHI) * 210;
  const cpts = rs.map((r, i) => ({ x: 30 + (i * (cw - 60)) / (rs.length - 1), y: cy(r.value), r }));

  // 4. golden angle
  const angleDots = Array.from({ length: 13 }, (_, i) => {
    const a = ((i * GOLDEN_ANGLE_DEG - 90) * Math.PI) / 180;
    const rr = 40 + i * 6.5;
    return { x: 150 + rr * Math.cos(a), y: 150 + rr * Math.sin(a), i };
  });

  // 5. pentagram
  const star = pentagram(150, 158, 120);
  const pentPath = polyline(star, true);
  // regular pentagon (outer)
  const pent = [0, 1, 2, 3, 4].map((i) => {
    const a = ((-90 + i * 72) * Math.PI) / 180;
    return { x: 150 + 120 * Math.cos(a), y: 158 + 120 * Math.sin(a) };
  });

  const myths = [
    { claim: "鸚鵡螺殼是黃金螺線 · The nautilus is a golden spiral", verdict: "debunked", note: "實測約 1.33（Falbo 2005）· measured ≈ 1.33", id: "nautilus-shell" },
    { claim: "帕德嫩神殿依 φ 設計 · The Parthenon was designed on φ", verdict: "debunked", note: "寬高比約 2.25，且無古代文獻 · ≈ 2.25, no ancient source", id: "parthenon-facade" },
    { claim: "秀拉用黃金分割構圖 · Seurat composed with the golden section", verdict: "debunked", note: "Herz-Fischler（1983）查無證據 · no evidence found", id: "seurat-parade-de-cirque" },
    { claim: "蒙娜麗莎的臉是黃金矩形 · Mona Lisa's face is a golden rectangle", verdict: "weak", note: "框線可以畫得很寬鬆 · the box can be drawn loosely", id: "leonardo-mona-lisa" },
    { claim: "維特魯威人的肚臍分割身高為 φ · Vitruvian navel = φ", verdict: "weak", note: "達文西用的是整數分數 · Leonardo used fractions", id: "leonardo-vitruvian-man" },
    { claim: "巴爾托克刻意用費波那契數 · Bartók used Fibonacci on purpose", verdict: "debated", note: "高潮在 ~62% 是事實，意圖未證 · climax at ~62%, intent unproven", id: "bartok-music-for-strings-percussion-celesta" },
    { claim: "向日葵種子排成費波那契螺旋 · Sunflowers show Fibonacci spirals", verdict: "strong", note: "有生長機制，但約五分之一例外 · real mechanism; ~1 in 5 exceptions", id: "sunflower-phyllotaxis" },
    { claim: "《維納斯的誕生》畫布接近 φ · Birth of Venus canvas ≈ φ", verdict: "strong", note: "1.617 是量測事實；意圖未知 · a measured fact; intent unknown", id: "botticelli-birth-of-venus" },
  ] as const;

  const imageWorks = WORKS.filter((w) => w.image);

  onMount(() => {
    if (prefs.reduced) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".ab-sec").forEach((el) => {
        gsap.from(el.querySelectorAll(".rv"), {
          autoAlpha: 0,
          y: 18,
          duration: 0.61,
          stagger: 0.089,
          scrollTrigger: { trigger: el, start: "top 78%", once: true },
        });
        el.querySelectorAll<SVGPathElement>(".drawme").forEach((p) =>
          gsap.from(p, { drawSVG: "0%", duration: 1.597, ease: "phi.inOut", scrollTrigger: { trigger: el, start: "top 70%", once: true } }),
        );
      });
    });
    return () => ctx.revert();
  });
</script>

<div class="page about">
  <header class="head">
    <p class="eyebrow">關於 φ · About</p>
    <h1><span class="brush">黃金比例</span></h1>
    <p class="lede">φ ≈ 1.618 是數學裡真實又優美的常數。它和藝術的關係，則有一半是事實、一半是傳說。這一頁把兩者分開。<span class="en">φ ≈ 1.618 is a real and beautiful constant. Its link to art is half fact, half legend. This page separates the two.</span></p>
  </header>

  <section class="ab-sec" aria-labelledby="s1">
    <p class="eyebrow rv">01 · 定義 Definition</p>
    <h2 id="s1" class="rv">切一刀 <span class="en">One cut</span></h2>
    <p class="rv">拖動切點。當「全長 : 長段」等於「長段 : 短段」時，你就找到 φ。<span class="en">Drag the cut. When whole : long equals long : short, you have found φ.</span></p>
    <div
      class="cutline rv"
      bind:this={line}
      role="slider"
      tabindex="0"
      aria-label="切點 cut position"
      aria-valuemin={5}
      aria-valuemax={95}
      aria-valuenow={Math.round(cut * 100)}
      onpointerdown={(e) => { dragging = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); dragCut(e); }}
      onpointermove={(e) => dragging && dragCut(e)}
      onpointerup={() => (dragging = false)}
      onkeydown={(e) => { if (e.key === "ArrowRight") cut = Math.min(0.95, cut + 0.005); if (e.key === "ArrowLeft") cut = Math.max(0.05, cut - 0.005); if (e.key === "Enter") cut = INV_PHI; }}
    >
      <div class="seg a" style="width:{cut * 100}%"></div>
      <div class="seg b" style="left:{cut * 100}%;width:{(1 - cut) * 100}%"></div>
      <div class="knob" class:snapped style="left:{cut * 100}%"></div>
    </div>
    <div class="ratios mono rv">
      <span>全長 / 長段 <b>{(1 / longPart).toFixed(4)}</b></span>
      <span>長段 / 短段 <b>{(longPart / shortPart).toFixed(4)}</b></span>
      <span class:hit={snapped}>{snapped ? "= φ ✓" : `Δ ${Math.abs(1 / longPart - longPart / shortPart).toFixed(4)}`}</span>
      <button class="chip" onclick={() => (cut = INV_PHI)}>跳到 φ <span class="en">snap</span></button>
    </div>
  </section>

  <section class="ab-sec" aria-labelledby="s2">
    <p class="eyebrow rv">02 · 代數 Algebra</p>
    <h2 id="s2" class="rv">φ² = φ + 1</h2>
    <p class="rv">設長段為 1、短段為 x，比例相等給出 x² + x = 1。正根取倒數，就是 φ = (1 + √5) / 2 = 1.6180339887…。它是唯一一個「平方等於自己加一」、「倒數等於自己減一」的正數。<span class="en">Set the long part to 1 and the short to x; equal ratios give x² + x = 1. The reciprocal of the positive root is φ = (1 + √5)/2. It is the only positive number whose square is itself plus one, and whose reciprocal is itself minus one.</span></p>
    <p class="formula mono rv">φ = (1 + √5) / 2 = 1.6180339887498948482…<br />1 / φ = φ − 1 = 0.6180339887…</p>
  </section>

  <section class="ab-sec" aria-labelledby="s3">
    <p class="eyebrow rv">03 · 費波那契 Fibonacci</p>
    <h2 id="s3" class="rv">相鄰兩項的比 <span class="en">Neighbours divided</span></h2>
    <p class="rv">1, 1, 2, 3, 5, 8, 13…相鄰兩項相除，會一上一下地逼近 φ。<span class="en">Divide neighbouring Fibonacci numbers and the ratio zig-zags onto φ.</span></p>
    <svg class="chart rv" viewBox="0 0 {cw} {ch}" role="img" aria-label="費波那契比值收斂圖 Fibonacci ratio convergence">
      <path d="M10 {cy(PHI)}H{cw - 10}" class="phiL" />
      <text x={cw - 12} y={cy(PHI) - 8} class="t gold" text-anchor="end">φ</text>
      <path class="drawme conv" d={polyline(cpts)} />
      {#each cpts as p, i}
        <circle cx={p.x} cy={p.y} r="3.5" class="pt" />
        {#if i < 7}<text x={p.x} y={p.y + (i % 2 ? 20 : -12)} class="t" text-anchor="middle">{p.r.num}/{p.r.den}</text>{/if}
      {/each}
    </svg>
  </section>

  <section class="ab-sec two" aria-labelledby="s4">
    <div>
      <p class="eyebrow rv">04 · 黃金角 Golden angle</p>
      <h2 id="s4" class="rv">137.5°</h2>
      <p class="rv">把一圈 360° 依 φ 切開，小的那份是 137.5°。植物每長一片新葉就轉這個角度，新芽總是長在最空的地方。<span class="en">Split 360° in the golden ratio and the smaller part is 137.5°. Plants that turn by it put each new bud in the biggest gap.</span></p>
      <a class="btn rv" href={href("/w/sunflower-phyllotaxis")}>玩向日葵 <span class="en">Play with the sunflower</span> →</a>
    </div>
    <svg class="angle rv" viewBox="0 0 300 300" role="img" aria-label="黃金角示意 golden angle">
      <circle cx="150" cy="150" r="130" class="ring" />
      <path class="drawme arc" d="M150 20 A130 130 0 0 1 {150 + 130 * Math.sin((GOLDEN_ANGLE_DEG * Math.PI) / 180)} {150 - 130 * Math.cos((GOLDEN_ANGLE_DEG * Math.PI) / 180)}" />
      {#each angleDots as d}<circle cx={d.x} cy={d.y} r={3 + d.i * 0.35} class="seed" /><text x={d.x} y={d.y - 8} class="t" text-anchor="middle">{d.i}</text>{/each}
      <text x="150" y="156" text-anchor="middle" class="t big gold">137.5°</text>
    </svg>
  </section>

  <section class="ab-sec two" aria-labelledby="s5">
    <svg class="angle rv" viewBox="0 0 300 300" role="img" aria-label="五角星 pentagram">
      <path class="ring" d={polyline(pent, true)} />
      <path class="drawme star" d={pentPath} />
      <path class="hl" d={polyline([star[0], star[1]])} />
      <text x="232" y="60" class="t gold">對角線 / 邊 = φ</text>
    </svg>
    <div>
      <p class="eyebrow rv">05 · 五角星 Pentagram</p>
      <h2 id="s5" class="rv">每個交點都是 φ <span class="en">φ at every crossing</span></h2>
      <p class="rv">正五邊形的對角線與邊長之比正好是 φ；五角星的每條線都被交點依 φ 切開，裡面又藏著一個更小的五邊形——無限嵌套。這是 φ 最古老、最確定的家。<span class="en">In a regular pentagon, diagonal : side = φ exactly; every line of the star is cut in φ by the crossings, and a smaller pentagon hides inside — forever. This is φ's oldest, surest home.</span></p>
    </div>
  </section>

  <section class="ab-sec" aria-labelledby="s6">
    <p class="eyebrow rv">06 · 迷思與證據 Myth vs evidence</p>
    <h2 id="s6" class="rv">哪些站得住？ <span class="en">What holds up?</span></h2>
    <p class="rv">「藝術中的黃金比例」大多是事後套上的（Markowsky 1992）。任何有趣的點，幾乎都能找到一條螺線剛好經過；φ 的 0.382 與三分法的 0.333 也只差 5%。所以這裡每件作品都標上可信度。<span class="en">Most 'golden ratio in art' claims are retrofits (Markowsky 1992). Almost any interesting point sits on some spiral, and φ's 0.382 is only 5% from the thirds' 0.333 — hence a confidence badge on every work.</span></p>
    <ul class="myths">
      {#each myths as m}
        <li class="rv">
          <a href={href(`/w/${m.id}`)}>{m.claim}</a>
          <ConfidenceBadge value={m.verdict} />
          <span class="note">{m.note}</span>
        </li>
      {/each}
    </ul>
    <div class="ladder rv">
      {#each Object.values(CONFIDENCE) as c}
        <span><b>{c.zh}</b> <span class="en">{c.en}</span> — {c.noteZh}</span>
      {/each}
    </div>
  </section>

  <section class="ab-sec" aria-labelledby="s7">
    <p class="eyebrow rv">07 · 聽 φ Hear φ</p>
    <h2 id="s7" class="rv">合成的 φ 音程 <span class="en">A synthesized φ interval</span></h2>
    <p class="rv">按下才會發聲：先是以 φ 為比例的三個音（不和諧、像鐘），再對照純五度 3 : 2。另有 2-3-5-8 的費波那契節奏。全部即時合成，沒有任何錄音。<span class="en">Sound only on press: three tones in φ ratios (bell-like, inharmonic), then a just fifth 3 : 2 for contrast; plus a 2-3-5-8 rhythm. All synthesized live; no recordings.</span></p>
    <div class="ctas rv">
      <button class="btn" onclick={() => phiChord()}>▶ φ 和弦 <span class="en">φ chord</span></button>
      <button class="btn" onclick={() => fibRhythm()}>▶ 2-3-5-8 節奏 <span class="en">rhythm</span></button>
    </div>
  </section>

  <section class="ab-sec" id="credits" aria-labelledby="s8">
    <p class="eyebrow rv">08 · 影像與授權 Credits &amp; licences</p>
    <h2 id="s8" class="rv">開放資料 <span class="en">Open data only</span></h2>
    <p class="rv">本展所有影像皆為公有領域或開放授權，並在每件作品旁標示出處。生成作品與音樂作品不使用任何影像或錄音；歌詞一律不收錄。<span class="en">Every image is public domain or openly licensed and credited beside the work. Generative and music pieces use no images or recordings; no lyrics are reproduced.</span></p>
    <ul class="credits">
      {#each imageWorks as w}
        <li class="rv">
          <a href={href(`/w/${w.id}`)} class="ct">{w.titleZh} <span class="en">{w.titleEn}</span></a>
          <span class="cr">{w.image!.credit}</span>
          <span class="lic">{w.image!.license}</span>
          <a class="src" href={w.image!.sourcePage.split(" ")[0]} target="_blank" rel="noopener">{w.image!.sourcePage.split(" ")[0].replace(/^https?:\/\//, "").slice(0, 70)} ↗</a>
        </li>
      {/each}
    </ul>
    <div class="fine rv">
      <p>字型：辰宇落雁體（SIL Open Font License 1.1，網頁子集）、Noto Serif TC / Noto Sans TC（OFL）、Cormorant Garamond（OFL）、JetBrains Mono（OFL）。<span class="en">Fonts: Chenyuluoyan (OFL 1.1, web subset), Noto Serif/Sans TC, Cormorant Garamond, JetBrains Mono — all OFL.</span></p>
      <p>程式碼以 MIT 授權釋出。疊圖座標為作者的讀法，歡迎用校準模式（網址加上 <code>?edit=1</code>）自己量。<span class="en">Code is MIT-licensed. Overlay coordinates are readings; measure for yourself in calibration mode (append <code>?edit=1</code>).</span></p>
      <p><a href="https://www.garyhsieh.com/" data-external>← 回到 garyhsieh.com</a></p>
    </div>
  </section>
</div>
<Footer />

<style>
  .about {
    max-width: 1100px;
  }
  .head {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin-bottom: var(--s-6);
  }
  h1 {
    font-size: clamp(56px, 9vw, 120px);
    font-weight: 400;
    color: var(--gold-bright);
    line-height: 1.1;
  }
  h1 .brush {
    padding: 0.08em 0.12em;
  }
  .lede,
  .ab-sec > p:not(.eyebrow),
  .ab-sec > div > p:not(.eyebrow) {
    font-size: 16.5px;
    line-height: 1.95;
    color: var(--text-2);
    max-width: 42rem;
  }
  .en {
    font-family: var(--font-latin);
    font-style: italic;
  }
  p .en,
  .lede .en {
    display: block;
    color: var(--muted);
    font-size: 17px;
    line-height: 1.6;
    margin-top: 8px;
  }
  .ab-sec {
    padding: var(--s-5) 0;
    border-top: 1px solid var(--line);
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .ab-sec.two {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--s-5);
    align-items: center;
  }
  .ab-sec.two > div {
    display: flex;
    flex-direction: column;
    gap: 14px;
    align-items: flex-start;
  }
  h2 {
    font-size: clamp(26px, 3vw, 38px);
  }
  h2 .en {
    font-size: 0.62em;
    color: var(--muted);
    font-weight: 400;
  }
  .cutline {
    position: relative;
    height: 56px;
    margin: 18px 0 4px;
    cursor: ew-resize;
    touch-action: none;
  }
  .seg {
    position: absolute;
    top: 50%;
    height: 3px;
    transform: translateY(-50%);
  }
  .seg.a {
    left: 0;
    background: var(--gold);
    box-shadow: 0 0 10px rgba(217, 180, 90, 0.5);
  }
  .seg.b {
    background: var(--accent-lift);
  }
  .knob {
    position: absolute;
    top: 50%;
    width: 22px;
    height: 44px;
    transform: translate(-50%, -50%);
    border: 1px solid var(--text);
    background: var(--bg);
    border-radius: 2px;
    transition: box-shadow var(--dur-3);
  }
  .knob.snapped {
    border-color: var(--gold-bright);
    box-shadow: 0 0 0 6px rgba(217, 180, 90, 0.2);
  }
  .ratios {
    display: flex;
    gap: 18px;
    flex-wrap: wrap;
    align-items: center;
    font-size: 13px;
    color: var(--muted);
  }
  .ratios b {
    color: var(--text);
    font-weight: 400;
  }
  .ratios .hit {
    color: var(--gold-bright);
  }
  .formula {
    font-size: clamp(14px, 1.6vw, 19px);
    color: var(--gold-bright);
    line-height: 2;
    padding: 18px 22px;
    border-left: 2px solid var(--gold);
    background: color-mix(in srgb, var(--gold) 5%, transparent);
  }
  .chart {
    width: 100%;
    max-width: 760px;
    overflow: visible;
  }
  .chart .phiL {
    stroke: var(--gold);
    stroke-dasharray: 4 5;
    stroke-width: 1;
  }
  .conv {
    fill: none;
    stroke: var(--accent-lift);
    stroke-width: 1.6;
  }
  .pt {
    fill: var(--gold-bright);
  }
  .t {
    fill: var(--muted);
    font-family: var(--font-mono);
    font-size: 11px;
  }
  .t.gold {
    fill: var(--gold-bright);
    font-family: var(--font-latin);
    font-style: italic;
    font-size: 16px;
  }
  .t.big {
    font-size: 22px;
  }
  .angle {
    width: 100%;
    max-width: 360px;
    justify-self: center;
    overflow: visible;
  }
  .ring {
    fill: none;
    stroke: var(--line-2);
  }
  .arc {
    fill: none;
    stroke: var(--gold);
    stroke-width: 2;
  }
  .seed {
    fill: rgba(245, 241, 232, 0.75);
  }
  .star {
    fill: none;
    stroke: var(--gold);
    stroke-width: 1.6;
  }
  .hl {
    stroke: var(--accent-lift);
    stroke-width: 3;
    opacity: 0.7;
  }
  .myths {
    list-style: none;
    margin: 10px 0 0;
    padding: 0;
    display: grid;
    gap: 2px;
  }
  .myths li {
    display: grid;
    grid-template-columns: 1.618fr auto 1fr;
    gap: 16px;
    align-items: center;
    padding: 14px 0;
    border-bottom: 1px solid var(--line);
  }
  .myths a {
    font-family: var(--font-serif);
    text-decoration: none;
    font-size: 15px;
  }
  .myths a:hover {
    text-decoration: underline;
  }
  .note {
    color: var(--muted);
    font-size: 13px;
  }
  .ladder {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px 24px;
    font-size: 13px;
    color: var(--muted);
    margin-top: 12px;
  }
  .ladder b {
    color: var(--text);
  }
  .ctas {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }
  .credits {
    list-style: none;
    padding: 0;
    margin: 10px 0 0;
    display: grid;
    gap: 2px;
  }
  .credits li {
    display: grid;
    grid-template-columns: 1fr 1.618fr;
    gap: 4px 24px;
    padding: 14px 0;
    border-bottom: 1px solid var(--line);
    font-size: 13px;
  }
  .ct {
    font-family: var(--font-serif);
    font-size: 15px;
    text-decoration: none;
    grid-row: span 3;
  }
  .cr {
    color: var(--text-2);
  }
  .lic {
    color: var(--muted);
  }
  .src {
    color: var(--dim);
    word-break: break-all;
  }
  .fine {
    display: grid;
    gap: 10px;
    font-size: 13.5px;
    color: var(--muted);
    margin-top: 14px;
    line-height: 1.8;
  }
  .fine .en {
    font-size: 14.5px;
  }
  code {
    font-family: var(--font-mono);
    color: var(--gold-bright);
  }
  @media (max-width: 719px) {
    .ab-sec.two {
      grid-template-columns: 1fr;
    }
    .myths li,
    .credits li {
      grid-template-columns: 1fr;
      gap: 6px;
    }
    .ct {
      grid-row: auto;
    }
    .ladder {
      grid-template-columns: 1fr;
    }
  }
</style>
