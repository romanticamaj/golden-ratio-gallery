/**
 * Catalog: the curated, published list of works, built from the content source
 * (works.ts, plan B) plus presentation metadata (confidence, summary, order,
 * per-step layer choreography for music / generative pieces).
 * Pure data — imported by both the app and vite.config.ts (per-route HTML).
 * `reserveWorks` and gated works are deliberately NOT exposed.
 */
import { works as source, type Work as SourceWork, type Step as SourceStep, type Overlay } from "./works";

export type { Overlay, Category, MusicData } from "./works";

export type Confidence = "strong" | "debated" | "weak" | "reading" | "debunked" | "control";

export const CONFIDENCE: Record<Confidence, { zh: string; en: string; noteZh: string; noteEn: string; level: number }> = {
  strong: { zh: "強", en: "Strong", noteZh: "有量測或機制支持", noteEn: "measured, or a mechanism explains it", level: 4 },
  debated: { zh: "有爭議", en: "Debated", noteZh: "有文獻，也有反駁", noteEn: "published analysis, disputed", level: 3 },
  weak: { zh: "弱", en: "Weak", noteZh: "流行說法，證據薄弱", noteEn: "popular claim, thin evidence", level: 2 },
  reading: { zh: "讀法", en: "A reading", noteZh: "一種看畫的路徑，不是證據", noteEn: "a way of looking, not evidence", level: 1 },
  debunked: { zh: "迷思", en: "Debunked", noteZh: "已被檢驗、不成立", noteEn: "checked and found wanting", level: 0 },
  control: { zh: "對照組", en: "Control", noteZh: "刻意放入的「不是 φ」", noteEn: "deliberately not φ", level: 0 },
};

export const CATEGORY_LABEL: Record<string, { zh: string; en: string }> = {
  painting: { zh: "畫作", en: "Painting" },
  portrait: { zh: "人像", en: "Portrait" },
  photo: { zh: "攝影", en: "Photo" },
  sculpture: { zh: "雕塑", en: "Sculpture" },
  architecture: { zh: "建築", en: "Architecture" },
  music: { zh: "音樂", en: "Music" },
  nature: { zh: "自然", en: "Nature" },
  generative: { zh: "生成", en: "Generative" },
};

export interface Step extends SourceStep {
  verdict?: boolean;
  /** numeric targets for generative pieces (tweened by the step timeline) */
  params?: Record<string, number>;
}

export type StageKind = "image" | "music" | "fibonacci" | "parthenon" | "phyllotaxis" | "pineapple" | "nautilus";

export interface Work extends Omit<SourceWork, "steps"> {
  steps: Step[];
  confidence: Confidence;
  summary: { zh: string; en: string };
  featured: boolean;
  stage: StageKind;
  /** aspect (w/h) of the drawing canvas when there is no image */
  canvasAspect: number;
  /** ids of every layer the stage can show (for the verdict step + layers panel) */
  layerIds: string[];
}

interface Meta {
  confidence: Confidence;
  summaryZh: string;
  summaryEn: string;
  featured?: boolean;
  /** override `show` per step (music / generative have no image overlays) */
  shows?: string[][];
  params?: Record<string, number>[];
}

const PHI = (1 + Math.sqrt(5)) / 2;
const G = 137.50776405003785;

const META: Record<string, Meta> = {
  "fibonacci-golden-spiral": {
    confidence: "strong",
    summaryZh: "從一條線的切法開始：φ、費波那契數列與黃金螺線。",
    summaryEn: "It starts with one cut of a line: φ, the Fibonacci numbers and the golden spiral.",
    featured: true,
    shows: [["cut"], ["ratios"], ["squares", "nums"], ["squares", "spiral", "nums"], ["spiral"]],
  },
  "botticelli-birth-of-venus": {
    confidence: "strong",
    summaryZh: "畫布長寬比 1.617——本展最「硬」的數字，但意圖未證實。",
    summaryEn: "A canvas ratio of 1.617 — the hardest number here, intent unproven.",
    featured: true,
  },
  "fan-kuan-travelers-among-mountains": {
    confidence: "reading",
    summaryZh: "高遠的主峰、0.6 的雲霧帶，與藏了九百年的簽名。",
    summaryEn: "A towering peak, a mist band near 0.6, and a signature hidden for 900 years.",
    featured: true,
  },
  "hokusai-great-wave": {
    confidence: "reading",
    summaryZh: "浪頭的捲曲像一條螺線——但浪本來就會捲。",
    summaryEn: "The curl reads like a spiral — but waves curl anyway.",
    featured: true,
  },
  "sunflower-phyllotaxis": {
    confidence: "strong",
    summaryZh: "每顆種子轉 137.5°：φ 在自然界最站得住腳的地方。",
    summaryEn: "Each seed turns 137.5°: where φ in nature really holds up.",
    featured: true,
    shows: [["seeds"], ["seeds", "families"], ["seeds", "slider"], ["seeds", "families", "slider"]],
    params: [
      { n: 1000, angle: G, fam: 0 },
      { n: 1000, angle: G, fam: 1 },
      { n: 1000, angle: 137.0, fam: 0 },
      { n: 1000, angle: G, fam: 1 },
    ],
  },
  "leonardo-mona-lisa": {
    confidence: "weak",
    summaryZh: "臉上的黃金矩形可以畫得很寬鬆；兩條對不上的地平線更有趣。",
    summaryEn: "The face rectangle can be drawn loosely; the mismatched horizons are more interesting.",
  },
  "bartok-music-for-strings-percussion-celesta": {
    confidence: "debated",
    summaryZh: "89 小節、高潮在 55：Lendvai 的著名分析與它的爭議。",
    summaryEn: "89 bars, climax at 55: Lendvai's famous analysis and its critics.",
    featured: true,
    shows: [["band", "sections"], ["band", "sections", "fib", "markers", "phi"], ["band", "curve", "phi", "markers"], ["band", "sections", "phi", "half"]],
  },
  "guo-xi-early-spring": {
    confidence: "reading",
    summaryZh: "三遠同框、S 形的山勢：結構是「勢」，不是 φ。",
    summaryEn: "All three distances and an S-shaped surge: momentum, not φ.",
  },
  "vermeer-girl-with-a-pearl-earring": {
    confidence: "reading",
    summaryZh: "三個高光、一條收進珍珠的螺線。",
    summaryEn: "Three highlights and a spiral that closes on the pearl.",
  },
  "taiwan-pineapple-phyllotaxis": {
    confidence: "strong",
    summaryZh: "鳳梨眼排成 5、8、13 條螺旋——連續的費波那契數。",
    summaryEn: "Pineapple eyes line up in 5, 8 and 13 spirals — consecutive Fibonacci numbers.",
    shows: [["fruit"], ["fruit", "p8", "p13"], ["fruit", "p5", "p8", "p13", "slider"], ["fruit", "p8", "p13"]],
    params: [{ angle: G }, { angle: G }, { angle: G }, { angle: G }],
  },
  "michelangelo-creation-of-adam": {
    confidence: "weak",
    summaryZh: "最有名的空白——而 φ 完全取決於裁切。",
    summaryEn: "The most famous gap in art — and any φ depends on the crop.",
  },
  "debussy-reflets-dans-leau": {
    confidence: "debated",
    summaryZh: "94 小節裡的第 58 小節：Howat 的比例分析。",
    summaryEn: "Bar 58 of 94: Roy Howat's proportional reading.",
    shows: [["band", "sections"], ["band", "sections", "phi", "markers"], ["band", "curve", "phi", "phi2", "markers"]],
  },
  "leonardo-vitruvian-man": {
    confidence: "weak",
    summaryZh: "0.607 還是 0.618？達文西用的其實是整數分數。",
    summaryEn: "0.607 or 0.618? Leonardo actually used whole-number fractions.",
  },
  "npm-jadeite-cabbage": {
    confidence: "control",
    summaryZh: "高寬約 2 : 1——一件「不是 φ」也依然動人的國寶。",
    summaryEn: "About 2 : 1 — a treasure that isn't φ and doesn't need to be.",
  },
  "nautilus-shell": {
    confidence: "debunked",
    summaryZh: "黃金比例海報的主角，量起來卻是約 1.33。",
    summaryEn: "The poster child of φ measures about 1.33.",
    shows: [["shell", "chambers"], ["shell", "golden", "ratio"], ["shell", "chambers", "selfsim"]],
  },
  "teng-yu-hsien-bang-chhun-hong": {
    confidence: "reading",
    summaryZh: "起承轉合的十六小節：φ 點落在「轉」，但這幾乎是必然。",
    summaryEn: "Sixteen bars of qi-cheng-zhuan-he: φ lands on the turn, almost inevitably.",
    shows: [["band"], ["band", "sections"], ["band", "sections", "phi", "markers"], ["band", "sections", "phi", "window", "half"]],
  },
  "seurat-parade-de-cirque": {
    confidence: "debunked",
    summaryZh: "傳說中以黃金分割構成的畫，1983 年被數學家查證。",
    summaryEn: "The legendary golden-section painting, fact-checked in 1983.",
  },
  "parthenon-facade": {
    confidence: "debunked",
    summaryZh: "最常被引用的例子：用實測尺寸重畫，寬高比約 2.25。",
    summaryEn: "The most-cited example: redrawn to survey figures, about 2.25.",
    shows: [["temple", "popular"], ["temple", "honest"], ["temple", "popular", "honest"], ["temple", "refine"]],
  },
  "mozart-sonata-k279": {
    confidence: "debated",
    summaryZh: "38 與 62 小節，漂亮得像設計過——統計上卻不足為證。",
    summaryEn: "38 and 62 bars, almost too neat — statistically inconclusive.",
    shows: [["band", "sections"], ["band", "sections", "phi", "markers"], ["band", "sections", "putz"], ["band", "sections", "phi", "half", "thirds"]],
  },
};

/** Curator order (also the order of the φ-mosaic). */
export const ORDER = [
  "fibonacci-golden-spiral",
  "botticelli-birth-of-venus",
  "fan-kuan-travelers-among-mountains",
  "hokusai-great-wave",
  "sunflower-phyllotaxis",
  "leonardo-mona-lisa",
  "bartok-music-for-strings-percussion-celesta",
  "guo-xi-early-spring",
  "vermeer-girl-with-a-pearl-earring",
  "taiwan-pineapple-phyllotaxis",
  "michelangelo-creation-of-adam",
  "debussy-reflets-dans-leau",
  "leonardo-vitruvian-man",
  "npm-jadeite-cabbage",
  "nautilus-shell",
  "teng-yu-hsien-bang-chhun-hong",
  "seurat-parade-de-cirque",
  "parthenon-facade",
  "mozart-sonata-k279",
];

const MUSIC_LAYERS = ["band", "sections", "markers", "phi", "phi2", "half", "thirds", "curve", "fib", "window", "putz", "spiral"];

function stageOf(w: SourceWork): StageKind {
  if (w.category === "music") return "music";
  if (w.image) return "image";
  switch (w.generative?.kind) {
    case "fibonacci":
      return "fibonacci";
    case "parthenon":
      return "parthenon";
    case "phyllotaxis":
      return "phyllotaxis";
    case "pineapple":
      return "pineapple";
    case "nautilus":
      return "nautilus";
    default:
      return "image";
  }
}

function extraLayers(stage: StageKind): string[] {
  switch (stage) {
    case "music":
      return MUSIC_LAYERS;
    case "fibonacci":
      return ["cut", "ratios", "nums"];
    case "parthenon":
      return ["temple", "refine"];
    case "phyllotaxis":
      return ["seeds", "families", "slider"];
    case "pineapple":
      return ["fruit", "p5", "p8", "p13", "slider"];
    case "nautilus":
      return ["shell", "chambers", "golden", "ratio", "selfsim"];
    default:
      return ["focal"];
  }
}

function build(w: SourceWork): Work {
  const meta = META[w.id];
  if (!meta) throw new Error(`catalog: no META for ${w.id}`);
  const stage = stageOf(w);
  const layerIds = [...w.overlays.map((o) => o.id), ...extraLayers(stage)];
  const steps: Step[] = w.steps.map((s, i) => ({
    ...s,
    show: meta.shows?.[i] ?? s.show,
    params: meta.params?.[i],
  }));
  // Verdict: every layer at once (minus interactive-only bits), plus the skeptic note.
  const verdictShow =
    stage === "music"
      ? ["band", "sections", "phi", "markers", "spiral"]
      : stage === "image"
        ? [...w.overlays.map((o) => o.id), "focal"]
        : (meta.shows?.[meta.shows.length - 1] ?? layerIds).filter((id) => id !== "slider");
  steps.push({
    titleZh: "結論",
    titleEn: "Verdict",
    bodyZh: w.skepticNote?.zh ?? "",
    bodyEn: w.skepticNote?.en ?? "",
    show: verdictShow,
    verdict: true,
    params: meta.params?.[meta.params.length - 1],
  });
  return {
    ...w,
    steps,
    confidence: meta.confidence,
    summary: { zh: meta.summaryZh, en: meta.summaryEn },
    featured: !!meta.featured,
    stage,
    canvasAspect: stage === "music" ? PHI : stage === "phyllotaxis" || stage === "nautilus" ? 1 : stage === "pineapple" ? 1 / PHI : 16 / 9,
    layerIds,
  };
}

const byId = new Map(source.map((w) => [w.id, w]));

/** Published works in curator order. Gated works are excluded. */
export const WORKS: Work[] = ORDER.map((id) => byId.get(id))
  .filter((w): w is SourceWork => !!w && !w.gated)
  .map(build);

export const getWork = (id: string) => WORKS.find((w) => w.id === id);

export function neighbours(id: string): { prev: Work; next: Work } {
  const i = WORKS.findIndex((w) => w.id === id);
  return { prev: WORKS[(i - 1 + WORKS.length) % WORKS.length], next: WORKS[(i + 1) % WORKS.length] };
}

/** Static routes (relative to the base). */
export const ROUTES = ["/", "/works", "/about", "/lab", ...WORKS.map((w) => `/w/${w.id}`)];

export const SITE_TITLE = "黃金比例 Golden Ratio Gallery";
export const SITE_DESCRIPTION =
  "用動畫把 φ 疊上經典作品，一步一步拆解構圖，也誠實標出哪些是迷思。An animated, honest dissection of the golden ratio in art, music and nature — by Gary Hsieh.";

export function routeMeta(route: string): { title: string; description: string } {
  const m = route.match(/^\/w\/([^/]+)/);
  if (m) {
    const w = getWork(m[1]);
    if (w)
      return {
        title: `${w.titleZh} ${w.titleEn} — ${SITE_TITLE}`,
        description: `${w.artistZh}，${w.year}。${w.summary.zh} ${w.summary.en}`,
      };
  }
  switch (route) {
    case "/works":
      return { title: `展廳 Works — ${SITE_TITLE}`, description: `${WORKS.length} 件作品，排成一個黃金矩形。${WORKS.length} works, laid out as a golden rectangle.` };
    case "/about":
      return { title: `關於 φ About — ${SITE_TITLE}`, description: "φ 是什麼、從哪裡來、哪些說法是迷思。What φ is, where it comes from, and which claims are myths." };
    case "/lab":
      return { title: `實驗室 Lab — ${SITE_TITLE}`, description: "把黃金螺線疊到你自己的照片上——照片只在你的裝置上處理。Lay a golden spiral over your own photo, processed only on your device." };
    default:
      return { title: SITE_TITLE, description: SITE_DESCRIPTION };
  }
}
