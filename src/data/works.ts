// Golden Ratio Gallery — curated works + dissection data (content source: plan B)
// ---------------------------------------------------------------------------
// COORDINATES: every x / y / w / h is normalized 0..1 of the IMAGE width / height
// (for generative / music works: of the drawing canvas). Values for image works
// are best estimates authored WITHOUT seeing the image — every one must be
// checked in the calibration edit mode before publishing (see `verify`).
//
// GOLDEN RECT IN NORMALIZED UNITS (A = imgW / imgH):
//   landscape golden rect (w_px / h_px = φ):  w_n / h_n = φ / A
//   portrait  golden rect (h_px / w_px = φ):  h_n / w_n = φ * A
//
// SPIRAL CONVENTION (quarter-circle arcs inside a golden rect, squares peeled
// clockwise). `rotation` = side of the FIRST (largest) square:
//   landscape rect:  0   = first square LEFT,   eye at (0.7236, 0.7236) of rect
//                    180 = first square RIGHT,  eye at (0.2764, 0.2764)
//   portrait  rect:  90  = first square TOP,    eye at (0.2764, 0.7236)
//                    270 = first square BOTTOM, eye at (0.7236, 0.2764)
//   flipX mirrors horizontally (eye.x -> 1 - eye.x) and makes the peel counter-clockwise.
//   (0.7236 = φ² / (φ² + 1) ... the pole of the golden spiral.)
//   `eye` is given explicitly in absolute normalized image coords for convenience;
//   it is derived, so the renderer may recompute it from rect + rotation + flipX.
//
// circle.r is normalized to image WIDTH.
// ---------------------------------------------------------------------------

export type Category =
  | "painting" | "portrait" | "photo" | "sculpture"
  | "architecture" | "music" | "nature" | "generative";

export type Overlay =
  | { id: string; type: "goldenRect"; x: number; y: number; w: number; h: number; rotation?: 0 | 90 | 180 | 270; flipX?: boolean; subdivisions?: number }
  | { id: string; type: "spiral"; x: number; y: number; w: number; h: number; rotation: 0 | 90 | 180 | 270; flipX?: boolean; eye: { x: number; y: number } }
  | { id: string; type: "phiGrid" | "thirdsGrid"; axes?: "both" | "v" | "h"; x?: number; y?: number; w?: number; h?: number }
  | { id: string; type: "rect"; x: number; y: number; w: number; h: number; labelZh?: string; labelEn?: string }
  | { id: string; type: "line"; x1: number; y1: number; x2: number; y2: number; dashed?: boolean; phiMarks?: boolean; labelZh?: string; labelEn?: string }
  | { id: string; type: "circle"; cx: number; cy: number; r: number; labelZh?: string; labelEn?: string }
  | { id: string; type: "point"; x: number; y: number; labelZh?: string; labelEn?: string }
  | { id: string; type: "pentagram"; cx: number; cy: number; r: number; rotation?: number };

export interface Step {
  titleZh: string; titleEn: string;
  bodyZh: string; bodyEn: string;
  show: string[];                       // overlay ids
  focus?: { x: number; y: number; zoom: number };
}

export interface MusicData {
  unit: "bar";
  total: number;
  meter?: string;
  sections: { labelZh: string; labelEn: string; start: number; end: number }[];
  markers: { at: number; labelZh: string; labelEn: string }[];
  goldenPoint: number;                  // in bars from the start
  sourceNote: string;
}

export interface Work {
  id: string;
  titleZh: string; titleEn: string;
  artistZh: string; artistEn: string;
  year: string;
  category: Category;
  region: "taiwan" | "world";
  image?: {
    sourcePage: string;
    fileUrl: string;                    // Special:FilePath (append ?width=2400 when fetching)
    license: string;
    credit: string;
    width: number; height: number;      // intrinsic aspect (px if known, else physical cm)
    aspectNote?: string;
    /** Regex the source's reported title must match; on a Met mismatch fetch-art searches the Met by it. */
    matchTitle?: string;
  };
  generative?: { kind: "fibonacci" | "phyllotaxis" | "pineapple" | "nautilus" | "parthenon" | "timeline"; params: Record<string, unknown> };
  overlays: Overlay[];
  focalPoints: { x: number; y: number; labelZh: string; labelEn: string }[];
  steps: Step[];
  skepticNote?: { zh: string; en: string };
  music?: MusicData;
  tags: string[];
  sources: string[];
  verify?: string[];                    // things Gary / implementer must confirm
  /** hidden from the UI until a concrete open-data file is pinned */
  gated?: boolean;
}

const FP = "https://commons.wikimedia.org/wiki/Special:FilePath/";
const FILE = "https://commons.wikimedia.org/wiki/File:";
const PHI = 1.618033988749895;
export const GOLDEN_ANGLE_DEG = 137.50776405003785;

// ===========================================================================
// 0. PROLOGUE — generative
// ===========================================================================
const fibonacci: Work = {
  id: "fibonacci-golden-spiral",
  titleZh: "費波那契方塊與黃金螺線", titleEn: "Fibonacci Squares & the Golden Spiral",
  artistZh: "數學本身", artistEn: "Mathematics",
  year: "c. 300 BCE (Euclid) / 1202 (Fibonacci)",
  category: "generative", region: "world",
  generative: { kind: "fibonacci", params: { terms: [1, 1, 2, 3, 5, 8, 13, 21, 34], showRatios: true, animateArcs: true } },
  overlays: [
    // fitted inside the 16:9 canvas (w 0.84 → h ≈ 0.923)
    { id: "squares", type: "goldenRect", x: 0.08, y: 0.038, w: 0.84, h: 0.84 * (1 / PHI) * (16 / 9), rotation: 0, subdivisions: 8 },
    { id: "spiral", type: "spiral", x: 0.08, y: 0.038, w: 0.84, h: 0.84 * (1 / PHI) * (16 / 9), rotation: 0, eye: { x: 0.08 + 0.7236 * 0.84, y: 0.038 + 0.7236 * 0.84 * (1 / PHI) * (16 / 9) } },
  ],
  focalPoints: [],
  steps: [
    { titleZh: "一條線，切兩刀", titleEn: "One line, one cut",
      bodyZh: "把一條線段切成長短兩段，讓「全長 : 長段」剛好等於「長段 : 短段」。這個唯一的比例約是 1.618，叫做 φ。歐幾里得稱它為「中末比」。",
      bodyEn: "Cut a segment so that whole : long = long : short. The only ratio that works is about 1.618 — φ. Euclid called it division in 'extreme and mean ratio'.",
      show: [] },
    { titleZh: "1, 1, 2, 3, 5, 8…", titleEn: "1, 1, 2, 3, 5, 8…",
      bodyZh: "每一項都是前兩項相加。相鄰兩項相除：2/1、3/2、5/3、8/5…會一路逼近 1.618。這就是費波那契數列跟 φ 的關係。",
      bodyEn: "Each term is the sum of the two before it. Divide neighbors — 2/1, 3/2, 5/3, 8/5 — and the ratio closes in on 1.618.",
      show: [] },
    { titleZh: "方塊拼出黃金矩形", titleEn: "Squares tile a golden rectangle",
      bodyZh: "用邊長 1、1、2、3、5、8… 的正方形順時針排列，外框會越來越接近長寬比 φ 的「黃金矩形」。從黃金矩形切掉一個正方形，剩下的仍是黃金矩形，可以無限切下去。",
      bodyEn: "Lay squares of side 1, 1, 2, 3, 5, 8… clockwise and the outline approaches a golden rectangle. Remove a square from it and what remains is golden again — forever.",
      show: ["squares"] },
    { titleZh: "在每個方塊畫四分之一圓", titleEn: "A quarter circle in each square",
      bodyZh: "把每個正方形的對角連成四分之一圓弧，就得到藝術分析最常用的「黃金螺線」。它會收斂到一個點，我們叫它螺線的「眼」。接下來的每件作品，都會用這把尺量一量。",
      bodyEn: "Join opposite corners of each square with a quarter arc and you get the 'golden spiral' used in countless art overlays. It converges to a single point — its eye. Every work that follows gets measured with this ruler.",
      show: ["squares", "spiral"] },
    { titleZh: "先打個預防針", titleEn: "A word of caution first",
      bodyZh: "這把尺很好用，也很好「硬套」。圖片上任何一個有趣的點，幾乎都能找到一個螺線剛好經過。所以在這個展覽裡，每件作品都附上一段「懷疑者筆記」。",
      bodyEn: "This ruler is easy to use — and easy to force. Almost any interesting point in a picture can be made to sit on some spiral. That is why every work here comes with a skeptic's note.",
      show: ["spiral"] },
  ],
  skepticNote: {
    zh: "嚴格說，藝術分析常用的「黃金螺線」是由圓弧拼成的近似，並不是真正的對數螺線；而費波那契方塊的外框，也只是「趨近」黃金矩形。",
    en: "Strictly, the arc-built 'golden spiral' only approximates a true logarithmic spiral, and Fibonacci squares only approach a golden rectangle.",
  },
  tags: ["數學", "math", "intro"],
  sources: ["Euclid, Elements VI, Def. 3", "Livio, M. (2002). The Golden Ratio. Broadway Books.", "Markowsky, G. (1992). Misconceptions about the Golden Ratio. College Mathematics Journal 23(1): 2–19."],
};

// ===========================================================================
// TAIWAN
// ===========================================================================
const fanKuan: Work = {
  id: "fan-kuan-travelers-among-mountains",
  titleZh: "谿山行旅圖", titleEn: "Travelers among Mountains and Streams",
  artistZh: "范寬（北宋）", artistEn: "Fan Kuan (Northern Song)",
  year: "c. 1000",
  category: "painting", region: "taiwan",
  image: {
    sourcePage: FILE + "Fan_Kuan_-_Travelers_Among_Mountains_and_Streams_-_Google_Art_Project.jpg",
    fileUrl: FP + "Fan_Kuan_-_Travelers_Among_Mountains_and_Streams_-_Google_Art_Project.jpg",
    license: "Public domain (PD-Art) — Wikimedia Commons",
    credit: "范寬《谿山行旅圖》，國立故宮博物院藏 / Fan Kuan, Travelers among Mountains and Streams. Collection of the National Palace Museum, Taipei. Image: Wikimedia Commons (public domain).",
    width: 2809, height: 5633, aspectNote: "hanging scroll 206.3 × 103.3 cm; A ≈ 0.50",
  },
  overlays: [
    { id: "peakRect", type: "goldenRect", x: 0.15, y: 0.03, w: 0.70, h: 0.567, rotation: 90, subdivisions: 4 },
    { id: "phi", type: "phiGrid", axes: "both" },
    { id: "mist", type: "line", x1: 0, y1: 0.63, x2: 1, y2: 0.63, dashed: true, labelZh: "雲霧帶", labelEn: "mist band" },
    { id: "heightLine", type: "line", x1: 0.06, y1: 0.0, x2: 0.06, y2: 1.0, phiMarks: true },
    { id: "falls", type: "point", x: 0.82, y: 0.45, labelZh: "瀑布", labelEn: "waterfall" },
    { id: "caravan", type: "circle", cx: 0.825, cy: 0.875, r: 0.06, labelZh: "行旅隊伍", labelEn: "the travelers" },
    { id: "signature", type: "circle", cx: 0.86, cy: 0.8, r: 0.08, labelZh: "落款一帶", labelEn: "signature area" },
  ],
  focalPoints: [
    { x: 0.5, y: 0.15, labelZh: "主峰", labelEn: "main peak" },
    { x: 0.82, y: 0.45, labelZh: "一線飛瀑", labelEn: "thread of waterfall" },
    { x: 0.825, y: 0.875, labelZh: "騾隊與行人", labelEn: "mule train" },
    { x: 0.86, y: 0.8, labelZh: "樹叢中的署名", labelEn: "signature in the foliage" },
  ],
  steps: [
    { titleZh: "抬頭：高遠", titleEn: "Look up: 'high distance'",
      bodyZh: "郭熙說山水有「三遠」，這幅是「高遠」的代表：巨大的主峰幾乎頂到畫框，佔去上方大半，觀者只能抬頭仰望。",
      bodyEn: "Guo Xi named three kinds of distance in landscape; this is the model of 'high distance' — a monumental peak that nearly touches the top edge and fills most of the scroll.",
      show: ["peakRect"], focus: { x: 0.5, y: 0.3, zoom: 1.3 } },
    { titleZh: "天與地的分界", titleEn: "Where heaven meets earth",
      bodyZh: "主峰底部有一道雲霧，把畫面分成上方的「山」與下方的「人間」。這條霧線大約在由上往下 0.63 的位置，和 φ 分割線（0.618）非常接近。",
      bodyEn: "A band of mist at the foot of the peak separates the mountain above from the human world below. It sits about 0.63 of the way down — very close to the φ line at 0.618.",
      show: ["phi", "mist", "heightLine"] },
    { titleZh: "找找看人在哪裡", titleEn: "Find the people",
      bodyZh: "右下角有一支小小的騾隊正走進畫面。人和山的尺度差了上百倍，宋人用這個落差說「人在天地之間很小」。",
      bodyEn: "Lower right, a tiny mule train walks into the picture. The scale gap between people and mountain is the whole point: we are small within heaven and earth.",
      show: ["caravan"], focus: { x: 0.8, y: 0.86, zoom: 3 } },
    { titleZh: "藏了九百年的簽名", titleEn: "A signature hidden for 900 years",
      bodyZh: "1958 年，故宮研究員李霖燦在右下角、行旅隊伍上方的樹叢裡找到「范寬」兩字落款，這幅畫的作者才有了直接證據。在這種解析度下肉眼幾乎看不到，圈出的是大約位置。",
      bodyEn: "In 1958, NPM researcher Li Lin-ts'an found the characters 'Fan Kuan' hidden among the leaves at lower right — the first direct evidence of authorship. At this resolution it is practically invisible; the circle marks the area.",
      show: ["signature"], focus: { x: 0.78, y: 0.82, zoom: 2.2 } },
  ],
  skepticNote: {
    zh: "北宋畫家沒有「黃金比例」的概念，他們想的是三遠、留白與氣韻。霧線接近 0.618 可以是一種有趣的讀法，但不是證據；何況千年來的重裱也可能裁切過畫心。",
    en: "Song painters had no concept of φ; they thought in terms of the 'three distances', empty space and qi. A mist line near 0.618 is a fun reading, not evidence — and centuries of remounting may have trimmed the silk.",
  },
  tags: ["故宮", "山水", "宋畫", "NPM"],
  sources: ["國立故宮博物院 典藏資料 / NPM collection record", "郭熙《林泉高致》", "李霖燦 (1958) 發現范寬款識之相關記述 — NPM publications"],
  verify: ["Confirm Commons file name & px size; or swap to NPM Open Data file (https://theme.npm.edu.tw/opendata/) and record its exact license string", "Calibrate mist line, waterfall, caravan, signature positions"],
};

const chenChengPo: Work = {
  id: "chen-cheng-po-summer-street-scene",
  gated: true, // GATED: no concrete PD file pinned yet — see verify[]
  titleZh: "夏日街景", titleEn: "Summer Street Scene",
  artistZh: "陳澄波", artistEn: "Chen Cheng-po",
  year: "1927",
  category: "painting", region: "taiwan",
  image: {
    sourcePage: "https://commons.wikimedia.org/wiki/Category:Chen_Cheng-po",
    fileUrl: FP + "TODO_VERIFY_Chen_Cheng-po_Summer_Street_Scene_1927.jpg",
    license: "Public domain in Taiwan (author d. 1947; life+50 expired 1997) and in the US (published 1927, and not URAA-restored: Taiwan's URAA date is 2002-01-01, when it was already PD)",
    credit: "陳澄波《夏日街景》，1927，油彩畫布 / Chen Cheng-po, Summer Street Scene, 1927, oil on canvas.",
    width: 98, height: 79, aspectNote: "≈ 98 × 79 cm (verify); A ≈ 1.24",
  },
  overlays: [
    { id: "phi", type: "phiGrid", axes: "both" },
    { id: "thirds", type: "thirdsGrid", axes: "both" },
    { id: "gr", type: "goldenRect", x: 0, y: 0.117, w: 1, h: 0.766, rotation: 0, subdivisions: 4 },
    { id: "tree", type: "point", x: 0.40, y: 0.35, labelZh: "大樹", labelEn: "the great tree" },
  ],
  focalPoints: [
    { x: 0.40, y: 0.35, labelZh: "樹蔭", labelEn: "the shade tree" },
    { x: 0.60, y: 0.75, labelZh: "曬得發亮的路面", labelEn: "sun-bleached road" },
  ],
  steps: [
    { titleZh: "台灣人第一次站上帝展", titleEn: "A Taiwanese at the Imperial Exhibition",
      bodyZh: "陳澄波 1926 年以《嘉義街外》成為第一位入選日本帝展的台灣畫家，隔年再以這幅《夏日街景》入選。畫的是他的家鄉嘉義。",
      bodyEn: "In 1926 Chen became the first Taiwanese painter accepted to Japan's Imperial Exhibition; this Chiayi street scene got him in again the following year.",
      show: [] },
    { titleZh: "南台灣的光", titleEn: "Southern light",
      bodyZh: "先別急著量。看大樹投下的濃蔭和被太陽曬白的路面——這幅畫最強的「結構」其實是明暗，而不是幾何。",
      bodyEn: "Before measuring, look at the deep shade under the tree against the sun-bleached road. The strongest structure here is light and dark, not geometry.",
      show: ["tree"] },
    { titleZh: "φ 線 vs 三分線", titleEn: "φ lines vs thirds",
      bodyZh: "把黃金分割線（0.382 / 0.618）和三分線（0.333 / 0.667）同時疊上去。兩組線只差了大約 5%，你會發現：樹幹、屋簷貼近哪一組，其實很難說。",
      bodyEn: "Overlay φ lines (0.382 / 0.618) and thirds (0.333 / 0.667) together. They differ by about 5% of the frame — try deciding which set the trunk and rooflines 'really' follow.",
      show: ["phi", "thirds"] },
    { titleZh: "陳澄波的「心的透視」", titleEn: "Chen's 'perspective of the heart'",
      bodyZh: "陳澄波的街景常帶著微微傾斜、略顯樸拙的透視，那是他刻意保留的個人筆調。比起找出完美比例，不如欣賞他如何讓畫面「熱鬧又溫暖」。",
      bodyEn: "Chen's street scenes often tilt slightly, with a deliberately naive perspective — his personal signature. Rather than hunting for perfect ratios, enjoy how he makes a scene feel crowded and warm.",
      show: ["gr"] },
  ],
  skepticNote: {
    zh: "沒有任何文獻顯示陳澄波以黃金比例構圖。這件作品放在這裡，是為了示範「φ 與三分法很難分辨」，以及一幅好畫不需要 φ 也能成立。",
    en: "Nothing suggests Chen composed with φ. It is here to show how hard φ is to tell apart from thirds — and that a great painting needs no φ at all.",
  },
  tags: ["台灣美術", "嘉義", "帝展", "油畫"],
  sources: ["陳澄波文化基金會出版品 / Chen Cheng-po Cultural Foundation publications", "國家文化記憶庫 https://memory.culture.tw/"],
  verify: [
    "FILE NAME UNKNOWN: browse Commons Category:Chen_Cheng-po and pick an existing file for 夏日街景 (or swap to another pre-1947 work that IS on Commons, e.g. 淡水 1935 / 嘉義公園 1937 — all PD by the same reasoning).",
    "Composition notes (tree position, road) written from memory — Gary must check against the real image and rewrite step 2 if needed.",
    "Confirm year / exhibition (8th Teiten 1927) and canvas size.",
    "The Chen Cheng-po Cultural Foundation has historically asserted reproduction rights; legally faithful 2D reproductions of PD works are generally not new works, but Gary may prefer a courtesy credit.",
  ],
};

const huangTuShui: Work = {
  id: "huang-tu-shui-water-buffalo",
  titleZh: "水牛群像（南國）", titleEn: "Water Buffaloes (The South)",
  artistZh: "黃土水", artistEn: "Huang Tu-shui",
  year: "1930",
  category: "sculpture", region: "taiwan",
  image: {
    sourcePage: "https://commons.wikimedia.org/wiki/Category:Water_Buffalo_(Huang_Tu-shui)",
    fileUrl: FP + "TODO_VERIFY_Huang_Tu-shui_Water_Buffaloes.jpg",
    license: "Sculpture: PD (author d. 1930). PHOTO must be CC BY / CC BY-SA / CC0 — verify the photographer's license on the file page.",
    credit: "黃土水《水牛群像》，1930，石膏浮雕，臺北市中山堂。攝影：<photographer>，<license>",
    width: 555, height: 250, aspectNote: "relief ≈ 555 × 250 cm; A ≈ 2.22 — a photo may be cropped differently",
  },
  overlays: [
    { id: "gr", type: "goldenRect", x: 0, y: 0, w: 0.729, h: 1, rotation: 0, subdivisions: 4 },
    { id: "phi", type: "phiGrid", axes: "v" },
    { id: "backs", type: "line", x1: 0.05, y1: 0.45, x2: 0.95, y2: 0.45, dashed: true, labelZh: "牛背的節奏線", labelEn: "rhythm of the backs" },
  ],
  focalPoints: [
    { x: 0.45, y: 0.5, labelZh: "牛群的中段", labelEn: "middle of the herd" },
  ],
  steps: [
    { titleZh: "一位 35 歲雕塑家的最後巨作", titleEn: "A 35-year-old's final masterpiece",
      bodyZh: "黃土水是第一位入選帝展的台灣雕塑家。他在 1930 年完成這件長五公尺多的浮雕，同年底病逝東京，年僅 35 歲。作品如今在臺北中山堂。",
      bodyEn: "Huang was the first Taiwanese sculptor accepted to the Imperial Exhibition. He finished this 5.5 m relief in 1930 and died in Tokyo that December, aged 35. It now hangs in Zhongshan Hall, Taipei.",
      show: [] },
    { titleZh: "像一段旋律", titleEn: "Read it like a melody",
      bodyZh: "芭蕉葉下，水牛與牧童一字排開，牛背的起伏像一段樂句：強、弱、強……這件作品的骨架是「重複與變化」。",
      bodyEn: "Under banana leaves, buffaloes and herd boys stretch across the panel; the rise and fall of their backs reads like a musical phrase. Its skeleton is repetition and variation.",
      show: ["backs"] },
    { titleZh: "量一量長條畫面", titleEn: "Measuring a long frame",
      bodyZh: "在這麼長的畫面上，黃金矩形只能貼住一側。把它靠左放，裡面的正方形邊界大約在畫面 0.45 處；你可以拖動它，看看哪個位置最能「卡住」牛群的分組。",
      bodyEn: "On such a long panel a golden rectangle can only hug one end. Anchored left, its square ends near 0.45 of the width; drag it and see where it best catches the grouping of the herd.",
      show: ["gr", "phi"] },
  ],
  skepticNote: {
    zh: "浮雕的長寬比是由牆面決定的，不是由 φ 決定的。與其說它符合黃金比例，不如說它示範了「節奏」也是一種比例。",
    en: "The panel's proportions were set by the wall, not by φ. Better to say it shows that rhythm is a kind of proportion too.",
  },
  tags: ["台灣雕塑", "中山堂", "國寶"],
  sources: ["國家文化記憶庫 / 文化部文化資產局 國寶指定資料", "臺北市立美術館 黃土水相關展覽資料"],
  verify: [
    "FIND A FREELY LICENSED PHOTO (Commons, or 文化部/臺北市 open data). If none exists, ship this work as a line-drawing schematic instead of a photo.",
    "Confirm 國寶 designation year and the count of buffaloes / herd boys before mentioning numbers.",
    "Calibrate all overlays to the chosen photo's crop.",
  ],
};

const presidentialOffice: Work = {
  id: "presidential-office-building",
  titleZh: "總統府（原臺灣總督府）", titleEn: "Presidential Office Building (former Governor-General's Office)",
  artistZh: "長野宇平治 原設計，森山松之助 修改", artistEn: "Design: Nagano Uheiji, revised by Moriyama Matsunosuke",
  year: "1912–1919",
  category: "architecture", region: "taiwan",
  image: {
    sourcePage: "https://commons.wikimedia.org/wiki/Category:Presidential_Office_Building_(Taipei)",
    fileUrl: FP + "TODO_VERIFY_Presidential_Office_Building_Taipei_front.jpg",
    license: "Building: architects d. 1937 / 1949 → PD; also Taiwan Copyright Act Art. 58 (freedom of panorama). PHOTO: must be CC BY / BY-SA / CC0 — pick a frontal, level shot.",
    credit: "總統府正面。攝影：<photographer>，<license>，via Wikimedia Commons",
    width: 3000, height: 2000, aspectNote: "assumes a 3:2 frontal photo; recalibrate after choosing",
  },
  overlays: [
    { id: "axis", type: "line", x1: 0.5, y1: 0, x2: 0.5, y2: 1, dashed: true, labelZh: "中軸", labelEn: "axis" },
    { id: "phi", type: "phiGrid", axes: "both" },
    { id: "height", type: "line", x1: 0.56, y1: 0.06, x2: 0.56, y2: 0.86, phiMarks: true, labelZh: "塔頂到地面", labelEn: "tower top to ground" },
    { id: "cornice", type: "line", x1: 0.05, y1: 0.50, x2: 0.95, y2: 0.50, labelZh: "主體簷口", labelEn: "main cornice" },
    { id: "wings", type: "goldenRect", x: 0.5, y: 0.5, w: 0.45, h: 0.45 * 1.5 / PHI, rotation: 180 },
  ],
  focalPoints: [
    { x: 0.5, y: 0.10, labelZh: "中央高塔", labelEn: "central tower" },
    { x: 0.5, y: 0.78, labelZh: "正門", labelEn: "main entrance" },
  ],
  steps: [
    { titleZh: "一百年的紅磚與白帶", titleEn: "A century of red brick and white bands",
      bodyZh: "1907 年設計競圖由長野宇平治勝出，森山松之助在施工時修改並拉高中央塔，1919 年完工。紅磚夾白色飾帶的立面，是日治時期常見的西洋歷史式樣。",
      bodyEn: "Nagano Uheiji won the 1907 competition; Moriyama Matsunosuke revised it and raised the tower during construction, finished 1919. Red brick banded with white is typical of the Western historicist style of the era.",
      show: [] },
    { titleZh: "絕對的左右對稱", titleEn: "Strict symmetry",
      bodyZh: "整棟建築以一條中軸鏡像展開，唯一刺破天際線的是中央高塔。對稱是權力建築最古老的語言。",
      bodyEn: "The whole building mirrors about one axis; only the central tower breaks the skyline. Symmetry is the oldest language of official architecture.",
      show: ["axis"] },
    { titleZh: "塔與主體的比例", titleEn: "Tower vs. body",
      bodyZh: "從地面量到塔頂，看主體簷口落在哪裡：如果它接近由下往上 0.382 的位置，塔身與主體的比就接近 φ。拖動校準點，用照片自己驗證。",
      bodyEn: "Measure from ground to tower top and see where the main cornice falls. If it sits near 0.382 from the bottom, tower and body are in φ proportion. Calibrate and judge from the photo.",
      show: ["height", "cornice", "phi"] },
    { titleZh: "照片會說謊", titleEn: "Photos lie",
      bodyZh: "從地面往上拍，越高的部分看起來越矮——透視會壓縮塔身。要認真談建築比例，得看立面圖，而不是照片。",
      bodyEn: "Shot from the ground, higher parts look shorter: perspective compresses the tower. Serious claims about building proportions need elevation drawings, not photos.",
      show: ["height"] },
  ],
  skepticNote: {
    zh: "日治時期官廳建築的比例，來自西洋古典柱式與競圖規範，沒有證據顯示設計者刻意使用 φ。這裡更想示範的是：用照片量建築，誤差往往比 φ 與 1.5 的差距還大。",
    en: "Its proportions come from classical orders and competition briefs; there's no evidence of deliberate φ. The point here: measuring buildings from photos introduces errors larger than the gap between φ and 1.5.",
  },
  tags: ["建築", "日治時期", "臺北", "古蹟"],
  sources: ["文化部文化資產局 國定古蹟 總統府 資料", "著作權法 第 58 條（公開展示之建築／美術著作）"],
  verify: ["Pick a CC-licensed frontal photo and recalibrate everything", "Confirm tower height (~60 m) before stating numbers", "Copy is deliberately politically neutral — keep it that way"],
};

const tengYuHsien: Work = {
  id: "teng-yu-hsien-bang-chhun-hong",
  titleZh: "望春風（旋律結構）", titleEn: "Longing for the Spring Breeze (melodic structure)",
  artistZh: "鄧雨賢 作曲", artistEn: "Teng Yu-hsien (composer)",
  year: "1933",
  category: "music", region: "taiwan",
  generative: { kind: "timeline", params: { showHalf: true, showThirds: true, showPhi: true } },
  overlays: [],
  focalPoints: [],
  music: {
    unit: "bar", total: 16, meter: "4/4",
    sections: [
      { labelZh: "起", labelEn: "Qi — opening", start: 1, end: 4 },
      { labelZh: "承", labelEn: "Cheng — continuation", start: 5, end: 8 },
      { labelZh: "轉", labelEn: "Zhuan — the turn", start: 9, end: 12 },
      { labelZh: "合", labelEn: "He — resolution", start: 13, end: 16 },
    ],
    markers: [
      { at: 8, labelZh: "一半", labelEn: "halfway" },
      { at: 9.9, labelZh: "φ 點（16 × 0.618）", labelEn: "φ point (16 × 0.618)" },
    ],
    goldenPoint: 9.89,
    sourceNote: "Bar count & phrase layout assume the common 16-bar, four-phrase reading of the 1933 melody; verify against a PD score edition. Melody PD in Taiwan (composer d. 1944). LYRICS by 李臨秋 (d. 1979) remain copyrighted until end of 2029 — DO NOT quote them.",
  },
  steps: [
    { titleZh: "台灣歌謠的經典", titleEn: "A Taiwanese classic",
      bodyZh: "1933 年，鄧雨賢寫下《望春風》的旋律，用的是五聲音階。九十多年來，它幾乎是每個台灣人都哼得出來的歌。",
      bodyEn: "Teng Yu-hsien wrote this pentatonic melody in 1933. Ninety years on, almost everyone in Taiwan can hum it.",
      show: [] },
    { titleZh: "起、承、轉、合", titleEn: "Opening, continuing, turning, closing",
      bodyZh: "旋律由四個四小節的樂句組成，正好對應漢詩的「起承轉合」。把 16 小節攤成一條時間軸來看。",
      bodyEn: "Four four-bar phrases mirror the qi-cheng-zhuan-he structure of classical Chinese verse. Lay all 16 bars out as a timeline.",
      show: [] },
    { titleZh: "φ 點落在「轉」", titleEn: "φ lands in the 'turn'",
      bodyZh: "16 × 0.618 ≈ 9.9，φ 點落在第三句「轉」的開頭附近——旋律開始變化、情緒轉折的地方。",
      bodyEn: "16 × 0.618 ≈ 9.9: the φ point falls near the start of the third phrase — the 'turn', where the melody shifts and the feeling changes.",
      show: [] },
    { titleZh: "但這幾乎是必然的", titleEn: "But it's almost inevitable",
      bodyZh: "只要是四句式結構，「轉」一定落在全曲 50% 到 75% 之間，而 0.618 就在這個區間裡。這不是鄧雨賢藏了數學密碼，而是「起承轉合」本身就把高潮放在後半段的前段。",
      bodyEn: "In any four-phrase form, the 'turn' must sit between 50% and 75%, and 0.618 is inside that window. Not a hidden code — the form itself puts the turn just past the middle.",
      show: [] },
  ],
  skepticNote: {
    zh: "短曲的小節數太少，任何「接近 0.618」的巧合都很容易發生。這件作品的重點是起承轉合，φ 只是順便。",
    en: "With so few bars, near-0.618 coincidences are cheap. The real story is the four-phrase form; φ is a footnote.",
  },
  tags: ["台灣歌謠", "鄧雨賢", "五聲音階", "music"],
  sources: ["鄧雨賢相關研究：國家文化記憶庫、客家委員會資料", "著作權法 第 30 條（生存期間及其死亡後五十年）"],
  verify: ["Confirm 16-bar / 4×4 phrase structure against a PD score; if the phrase boundaries differ, update sections", "If a melodic high point is cited later, check it on the score first", "Never include lyrics (李臨秋, d. 1979)"],
};

const pineapple: Work = {
  id: "taiwan-pineapple-phyllotaxis",
  titleZh: "鳳梨的螺旋", titleEn: "The Spirals of a Pineapple",
  artistZh: "台灣鳳梨（自然）", artistEn: "Taiwanese pineapple (nature)",
  year: "—",
  category: "nature", region: "taiwan",
  generative: { kind: "pineapple", params: { divergenceDeg: GOLDEN_ANGLE_DEG, rows: 13, highlightParastichies: [5, 8, 13], cylinderUnwrapped: true } },
  overlays: [],
  focalPoints: [],
  steps: [
    { titleZh: "數數鳳梨的「眼」", titleEn: "Count the pineapple's 'eyes'",
      bodyZh: "鳳梨表面的每一格「鳳梨眼」其實是一朵小花結成的果實。它們排成好幾組斜斜的螺旋。",
      bodyEn: "Each 'eye' on a pineapple is a fruitlet grown from a single flower. Together they line up in several families of slanted spirals.",
      show: [] },
    { titleZh: "8 條往一邊，13 條往另一邊", titleEn: "8 one way, 13 the other",
      bodyZh: "沿著平緩的方向數，通常是 8 條；陡的方向是 13 條；還有一組 5 條。5、8、13——連續三個費波那契數。",
      bodyEn: "Counted along the gentle slant you usually get 8 spirals, along the steep one 13, and a third family of 5. 5, 8, 13: three consecutive Fibonacci numbers.",
      show: [] },
    { titleZh: "137.5° 的秘密", titleEn: "The 137.5° secret",
      bodyZh: "每一朵新花都比上一朵轉了約 137.5°（黃金角 = 360° ÷ φ²）。用這個角度一圈圈堆上去，就會自然長出 5、8、13 的螺旋。拖動角度滑桿，看看差 1° 會怎樣。",
      bodyEn: "Each new flower is rotated about 137.5° from the last (the golden angle, 360° / φ²). Stack them at that angle and 5-8-13 spirals emerge by themselves. Drag the angle slider and see what 1° off does.",
      show: [] },
    { titleZh: "為什麼是台灣？", titleEn: "Why Taiwan?",
      bodyZh: "台灣曾是鳳梨罐頭的世界出口大國，現在的金鑽鳳梨（台農 17 號）也是在地改良的品種。下次切鳳梨前，先數一數。",
      bodyEn: "Taiwan was once a leading exporter of canned pineapple, and today's Tainung No. 17 'golden diamond' is a home-grown cultivar. Count before you cut.",
      show: [] },
  ],
  skepticNote: {
    zh: "這是黃金比例「真的出現」的少數例子：葉序的黃金角有植物生長機制可以解釋（新芽長在最空的位置）。但個體仍有變異，不是每顆鳳梨都完美是 8/13。",
    en: "One of the few places φ genuinely appears, with a growth mechanism behind it (new primordia form in the largest gap). Individual fruits still vary; not every pineapple is a perfect 8/13.",
  },
  tags: ["自然", "葉序", "phyllotaxis", "台灣農業"],
  sources: ["Onderdonk, P. B. (1970). Pineapples and Fibonacci numbers. Fibonacci Quarterly 8(5): 507–508.", "Douady, S. & Couder, Y. (1992). Phyllotaxis as a physical self-organized growth process. PRL 68: 2098.", "農業部 農業試驗所 台農 17 號資料"],
  verify: ["Double-check the Onderdonk citation details", "Optional: a CC photo of a Taiwanese pineapple could be added later; not required"],
};

// ===========================================================================
// WORLD — paintings / portraits
// ===========================================================================
const greatWave: Work = {
  id: "hokusai-great-wave",
  titleZh: "神奈川沖浪裏", titleEn: "The Great Wave off Kanagawa",
  artistZh: "葛飾北齋", artistEn: "Katsushika Hokusai",
  year: "c. 1831",
  category: "painting", region: "world",
  image: {
    sourcePage: "https://www.metmuseum.org/art/collection/search/45434",
    matchTitle: "Great Wave|Wave off Kanagawa",
    fileUrl: FP + "Tsunami_by_hokusai_19th_century.jpg",
    license: "Public domain; Met impression released CC0 (Open Access)",
    credit: "Katsushika Hokusai, Under the Wave off Kanagawa, c. 1830–32. The Metropolitan Museum of Art, H. O. Havemeyer Collection (CC0).",
    width: 2400, height: 1613, aspectNote: "ōban print ≈ 25.7 × 37.9 cm; A ≈ 1.475",
  },
  overlays: [
    { id: "gr", type: "goldenRect", x: 0.2765, y: 0.1821, w: 0.7, h: 0.6437, rotation: 180, subdivisions: 6 },
    { id: "spiral", type: "spiral", x: 0.2765, y: 0.1821, w: 0.7, h: 0.6437, rotation: 180, eye: { x: 0.47, y: 0.36 } },
    { id: "phi", type: "phiGrid", axes: "both" },
    { id: "fuji", type: "point", x: 0.632, y: 0.665, labelZh: "富士山", labelEn: "Mt. Fuji" },
    { id: "horizon", type: "line", x1: 0, y1: 0.72, x2: 1, y2: 0.72, dashed: true, labelZh: "海平線", labelEn: "horizon" },
  ],
  focalPoints: [
    { x: 0.52, y: 0.3, labelZh: "浪頭的「爪」", labelEn: "the claw-like crest" },
    { x: 0.632, y: 0.665, labelZh: "富士山", labelEn: "Mt. Fuji" },
    { x: 0.55, y: 0.87, labelZh: "押送船", labelEn: "fishing boats" },
  ],
  steps: [
    { titleZh: "大與小", titleEn: "Big and small",
      bodyZh: "畫面裡最高的山，富士山，被畫得比浪還小。北齋用一個近大遠小的西洋透視技巧，把日本的聖山推到了配角的位置。",
      bodyEn: "Japan's highest mountain is drawn smaller than a wave. Using Western-style perspective, Hokusai pushes the sacred peak into a supporting role.",
      show: ["fuji"] },
    { titleZh: "浪的弧線", titleEn: "The curl of the wave",
      bodyZh: "在畫面上放一個黃金矩形與螺線，讓螺線的眼落在浪頭捲起的地方。巨浪的弧線大致沿著螺線外圈掃過，視線會被一路帶進浪心。",
      bodyEn: "Place a golden rectangle and spiral so the eye sits inside the breaking crest. The wave's arc roughly follows the outer turns, pulling your gaze into the curl.",
      show: ["gr", "spiral"] },
    { titleZh: "富士山在 φ 線上", titleEn: "Fuji on the φ lines",
      bodyZh: "再疊上黃金分割線：富士山的山頂落在 0.632，幾乎就在右側 0.618 的垂直線上。但海平線在 0.72，和下方 0.618 的水平線差了一截——不是每條線都對得上。",
      bodyEn: "Add φ lines: Fuji's summit sits at 0.632, almost on the vertical 0.618 line. But the horizon is at 0.72, well below the horizontal 0.618 — not every line lands.",
      show: ["phi", "horizon", "fuji"] },
    { titleZh: "凍結的一瞬間", titleEn: "A frozen instant",
      bodyZh: "浪在落下前的最高點被凍結。螺線之所以「看起來很對」，是因為浪本身就是一條會捲曲的曲線——自然的捲曲與數學的螺線長得像，並不奇怪。",
      bodyEn: "The wave is frozen at its peak, just before it falls. The spiral 'looks right' largely because a breaking wave is itself a curling curve.",
      show: ["spiral"] },
  ],
  skepticNote: {
    zh: "畫面長寬比 1.47 是浮世繪「大判」的標準紙張，不是北齋選的。螺線可以套在幾乎任何弧線上，所以這比較像「看畫的一種路徑」，而非北齋的設計圖。",
    en: "The 1.47 aspect is simply the standard ōban sheet. A spiral fits almost any curve, so treat it as a path for the eye, not Hokusai's blueprint.",
  },
  tags: ["浮世繪", "ukiyo-e", "Japan", "spiral"],
  sources: ["The Met, object 45434 (JP1847)", "Livio (2002)", "Markowsky (1992)"],
  verify: ["Confirm Met object id 45434 and the Commons file's px size; file may have margins/border — recalibrate", "Calibrate spiral eye to the curl"],
};

const pearlEarring: Work = {
  id: "vermeer-girl-with-a-pearl-earring",
  titleZh: "戴珍珠耳環的少女", titleEn: "Girl with a Pearl Earring",
  artistZh: "維梅爾", artistEn: "Johannes Vermeer",
  year: "c. 1665",
  category: "portrait", region: "world",
  image: {
    sourcePage: FILE + "1665_Girl_with_a_Pearl_Earring.jpg",
    fileUrl: FP + "1665_Girl_with_a_Pearl_Earring.jpg",
    license: "Public domain (PD-Art)",
    credit: "Johannes Vermeer, Girl with a Pearl Earring, c. 1665. Mauritshuis, The Hague.",
    width: 12285, height: 14550, aspectNote: "44.5 × 39 cm; A ≈ 0.876",
  },
  overlays: [
    { id: "phi", type: "phiGrid", axes: "both" },
    { id: "thirds", type: "thirdsGrid", axes: "both" },
    { id: "spiral", type: "spiral", x: 0.2482, y: 0.0345, w: 0.5125, h: 0.7, rotation: 90, flipX: true, eye: { x: 0.619, y: 0.541 } },
    { id: "pearl", type: "circle", cx: 0.619, cy: 0.541, r: 0.03, labelZh: "珍珠", labelEn: "pearl" },
    { id: "eyeL", type: "point", x: 0.345, y: 0.373 },
    { id: "eyeR", type: "point", x: 0.463, y: 0.39 },
    { id: "lips", type: "point", x: 0.382, y: 0.523 },
  ],
  focalPoints: [
    { x: 0.345, y: 0.373, labelZh: "眼睛", labelEn: "eye" },
    { x: 0.382, y: 0.523, labelZh: "微啟的嘴唇", labelEn: "parted lips" },
    { x: 0.619, y: 0.541, labelZh: "珍珠", labelEn: "the pearl" },
  ],
  steps: [
    { titleZh: "從黑暗裡轉過頭來", titleEn: "Turning out of the dark",
      bodyZh: "背景幾乎全黑，少女像是剛好回頭看見你。畫面上只有三個高光：眼睛、嘴唇、珍珠。",
      bodyEn: "Against a near-black ground she seems to have just turned toward you. There are only three highlights: eye, lips, pearl.",
      show: ["eyeL", "lips", "pearl"] },
    { titleZh: "眼睛在哪條線上？", titleEn: "Which line is the eye on?",
      bodyZh: "同時疊上 φ 線與三分線。眼睛的高度接近上方 0.382 那條 φ 線——不過三分線 0.333 也離得不遠，你覺得哪條比較「準」？",
      bodyEn: "Show φ lines and thirds together. The eye sits near the upper φ line at 0.382 — but the thirds line at 0.333 isn't far off. Which looks 'right' to you?",
      show: ["phi", "thirds", "eyeL"] },
    { titleZh: "螺線收在珍珠", titleEn: "The spiral ends at the pearl",
      bodyZh: "讓螺線從頭巾頂端繞下，經過臉頰，最後收進那顆珍珠。這條路徑，跟我們看這幅畫時目光移動的順序很像。",
      bodyEn: "Let the spiral sweep down from the turban, past the cheek, and close on the pearl — much like the order in which our eyes actually travel.",
      show: ["spiral", "pearl"], focus: { x: 0.5, y: 0.4, zoom: 1.2 } },
    { titleZh: "不是肖像，是「tronie」", titleEn: "Not a portrait, a 'tronie'",
      bodyZh: "這其實不是某個人的肖像，而是荷蘭當時流行的「人物頭像習作」（tronie）。那顆珍珠甚至可能只是錫或玻璃，被維梅爾用兩筆光畫活了。",
      bodyEn: "This isn't a portrait of a sitter but a Dutch 'tronie', a character study. The 'pearl' may be glass or tin, brought to life with two strokes of light.",
      show: ["pearl"] },
  ],
  skepticNote: {
    zh: "維梅爾沒有留下任何構圖筆記。我們能確定的是光與暗的設計；螺線是後人的讀法。",
    en: "Vermeer left no notes on composition. What we can be sure of is his design of light and dark; the spiral is a later reading.",
  },
  tags: ["荷蘭黃金時代", "portrait", "spiral"],
  sources: ["Mauritshuis collection page (inv. 670)", "Mauritshuis 'Girl in the Spotlight' research project (2018)"],
  verify: ["Calibrate eye/lips/pearl positions (authored from memory)", "Confirm Commons px size"],
};

const birthOfVenus: Work = {
  id: "botticelli-birth-of-venus",
  titleZh: "維納斯的誕生", titleEn: "The Birth of Venus",
  artistZh: "波提切利", artistEn: "Sandro Botticelli",
  year: "c. 1484–86",
  category: "painting", region: "world",
  image: {
    sourcePage: FILE + "Sandro_Botticelli_-_La_nascita_di_Venere_-_Google_Art_Project_-_edited.jpg",
    fileUrl: FP + "Sandro_Botticelli_-_La_nascita_di_Venere_-_Google_Art_Project_-_edited.jpg",
    license: "Public domain (PD-Art)",
    credit: "Sandro Botticelli, The Birth of Venus, c. 1485. Gallerie degli Uffizi, Florence.",
    width: 30000, height: 18840, aspectNote: "canvas 172.5 × 278.9 cm (1.617); this file is cropped to 1.592",
  },
  overlays: [
    { id: "canvas", type: "goldenRect", x: 0, y: 0, w: 1, h: 1, rotation: 180, subdivisions: 5 },
    { id: "phi", type: "phiGrid", axes: "v" },
    { id: "spiral", type: "spiral", x: 0.3906, y: 0.0077, w: 0.45, h: 0.4426, rotation: 180, eye: { x: 0.515, y: 0.13 } },
    { id: "body", type: "line", x1: 0.51, y1: 0.085, x2: 0.51, y2: 0.845, phiMarks: true, labelZh: "頭頂到腳", labelEn: "head to foot" },
    { id: "navel", type: "point", x: 0.495, y: 0.415, labelZh: "肚臍", labelEn: "navel" },
  ],
  focalPoints: [
    { x: 0.515, y: 0.14, labelZh: "維納斯的臉", labelEn: "Venus's face" },
    { x: 0.31, y: 0.17, labelZh: "西風之神", labelEn: "Zephyr" },
    { x: 0.79, y: 0.3, labelZh: "時序女神與披風", labelEn: "the Hora with cloak" },
    { x: 0.46, y: 0.8, labelZh: "扇貝", labelEn: "the shell" },
  ],
  steps: [
    { titleZh: "畫布本身就是黃金矩形", titleEn: "The canvas itself is golden",
      bodyZh: "原畫 172.5 × 278.9 公分，長寬比約 1.617——幾乎就是 φ，是本展覽裡最「硬」的一個數字。（這張數位檔四邊略有裁切，量出來是 1.59。）",
      bodyEn: "At 172.5 × 278.9 cm, the canvas ratio is about 1.617 — almost exactly φ, the hardest number in this gallery. (This digital file is slightly cropped and measures 1.59.)",
      show: ["canvas"] },
    { titleZh: "三段式舞台", titleEn: "A three-part stage",
      bodyZh: "兩條 φ 垂直線把畫面分成三段：左邊是吹風的西風之神，右邊是捧著披風的女神，維納斯站在中間那段。",
      bodyEn: "The two vertical φ lines split the stage in three: Zephyr blowing from the left, the Hora with her cloak on the right, Venus in the central band.",
      show: ["phi"] },
    { titleZh: "臉在螺線的眼", titleEn: "The face at the spiral's eye",
      bodyZh: "把較小的黃金螺線收在維納斯的臉上，外圈正好沿著她飄動的長髮與肩線展開。",
      bodyEn: "Close a smaller spiral on Venus's face and its outer turns follow her flowing hair and shoulder.",
      show: ["spiral"], focus: { x: 0.515, y: 0.2, zoom: 1.8 } },
    { titleZh: "肚臍的老話題", titleEn: "The old navel claim",
      bodyZh: "常見說法是：肚臍把身高分成 φ。拿線段量一量就知道，在這幅畫裡會差多少——取決於你把「頭頂」和「腳底」放在哪裡。",
      bodyEn: "The classic claim: the navel divides the height at φ. Measure it here and see how much depends on exactly where you put 'top of head' and 'sole of foot'.",
      show: ["body", "navel"] },
  ],
  skepticNote: {
    zh: "畫布接近 φ 是事實，但沒有證據證明是刻意的；帕喬利的《神聖比例》要到 1509 年才出版。維納斯的長脖子與不合解剖的左肩也提醒我們：波提切利在乎的是線條之美，不是精確比例。",
    en: "The near-φ canvas is real, but intent is unproven — Pacioli's De Divina Proportione was published only in 1509. Venus's elongated neck and impossible left shoulder remind us Botticelli cared about line, not measurement.",
  },
  tags: ["文藝復興", "Renaissance", "Uffizi"],
  sources: ["Uffizi collection page", "Pacioli, L. (1509). De Divina Proportione.", "Markowsky (1992)"],
  verify: ["The '- edited' Commons file may be slightly cropped; check its px ratio ≈ 1.617 before claiming the canvas is golden in the UI", "Calibrate face / navel / body line"],
};

const vitruvian: Work = {
  id: "leonardo-vitruvian-man",
  titleZh: "維特魯威人", titleEn: "Vitruvian Man",
  artistZh: "達文西", artistEn: "Leonardo da Vinci",
  year: "c. 1490",
  category: "portrait", region: "world",
  image: {
    sourcePage: FILE + "Da_Vinci_Vitruve_Luc_Viatour.jpg",
    fileUrl: FP + "Da_Vinci_Vitruve_Luc_Viatour.jpg",
    license: "Public domain (PD-Art); verify the file page's tag — photographer Luc Viatour",
    credit: "Leonardo da Vinci, Vitruvian Man, c. 1490. Gallerie dell'Accademia, Venice. Photo: Luc Viatour / Wikimedia Commons.",
    width: 2258, height: 3070, aspectNote: "sheet 34.4 × 24.5 cm; this scan includes margins, A ≈ 0.735",
  },
  overlays: [
    { id: "square", type: "rect", x: 0.145, y: 0.215, w: 0.705, h: 0.514, labelZh: "正方形", labelEn: "square" },
    { id: "circle", type: "circle", cx: 0.5, cy: 0.4145, r: 0.4277, labelZh: "圓", labelEn: "circle" },
    { id: "navel", type: "point", x: 0.5, y: 0.4145, labelZh: "肚臍（圓心）", labelEn: "navel (circle centre)" },
    { id: "groin", type: "point", x: 0.5, y: 0.472, labelZh: "方形中心", labelEn: "square centre" },
    { id: "height", type: "line", x1: 0.885, y1: 0.215, x2: 0.885, y2: 0.729, phiMarks: true, labelZh: "身高", labelEn: "height" },
  ],
  focalPoints: [
    { x: 0.5, y: 0.4145, labelZh: "肚臍", labelEn: "navel" },
    { x: 0.5, y: 0.265, labelZh: "臉", labelEn: "face" },
  ],
  steps: [
    { titleZh: "一句兩千年前的話", titleEn: "A 2,000-year-old sentence",
      bodyZh: "羅馬建築師維特魯威寫道：人張開手腳，能同時放進一個圓和一個正方形。達文西把這句話畫了出來。",
      bodyEn: "The Roman architect Vitruvius wrote that a man with limbs outstretched fits both a circle and a square. Leonardo drew it.",
      show: ["square", "circle"] },
    { titleZh: "兩個中心", titleEn: "Two centres",
      bodyZh: "達文西的關鍵發明：圓和方不共用中心。圓心在肚臍，方形的中心在胯下，所以圓往上「浮」了起來，只在底邊相切。",
      bodyEn: "Leonardo's key move: circle and square don't share a centre. The circle is centred on the navel, the square on the groin — so the circle floats up, touching only at the base.",
      show: ["square", "circle", "navel", "groin"] },
    { titleZh: "0.607 還是 0.618？", titleEn: "0.607 or 0.618?",
      bodyZh: "量量看肚臍到腳底占身高的比例：在這張圖上大約 0.61～0.62。很接近 φ 的 0.618——但肚臍點落在哪一筆線上，數字就跟著動。",
      bodyEn: "Measure navel-to-feet as a fraction of height: about 0.61–0.62 here. Close to φ's 0.618 — but move the navel mark by one pen stroke and the number moves too.",
      show: ["height", "navel"] },
    { titleZh: "達文西自己用的是分數", titleEn: "Leonardo used fractions",
      bodyZh: "畫上方與下方的鏡像文字，寫的是整數分數：臉是身高的 1/10、手掌是 1/24……「肚臍 = φ」的說法，是 1854 年德國學者蔡辛（Zeising）才推廣的。",
      bodyEn: "The mirror-writing notes give whole-number fractions — the face is 1/10 of height, the palm 1/24. 'Navel = φ' was popularised only in 1854 by Adolf Zeising.",
      show: [] },
  ],
  skepticNote: {
    zh: "這是一個「看起來很像 φ，但作者用的是另一套系統」的經典案例。0.61 是圓與方幾何安排的結果，不是黃金比例的證明。",
    en: "A classic case of 'looks like φ, but the author used another system'. The ~0.61 falls out of the circle-and-square geometry; it is not proof of φ.",
  },
  tags: ["文藝復興", "人體比例", "drawing"],
  sources: ["Vitruvius, De architectura, Book III.1", "Zeising, A. (1854). Neue Lehre von den Proportionen des menschlichen Körpers.", "Markowsky (1992)"],
  verify: ["Square/circle placement computed from typical layout (text above and below) — calibrate", "Confirm Commons license tag on Luc Viatour's file"],
};

const monaLisa: Work = {
  id: "leonardo-mona-lisa",
  titleZh: "蒙娜麗莎", titleEn: "Mona Lisa",
  artistZh: "達文西", artistEn: "Leonardo da Vinci",
  year: "c. 1503–1519",
  category: "portrait", region: "world",
  image: {
    sourcePage: FILE + "Mona_Lisa,_by_Leonardo_da_Vinci,_from_C2RMF_retouched.jpg",
    fileUrl: FP + "Mona_Lisa,_by_Leonardo_da_Vinci,_from_C2RMF_retouched.jpg",
    license: "Public domain (PD-Art)",
    credit: "Leonardo da Vinci, Mona Lisa, c. 1503–19. Musée du Louvre. Image: C2RMF (retouched) / Wikimedia Commons.",
    width: 7479, height: 11146, aspectNote: "77 × 53 cm; file px ratio ≈ 0.671",
  },
  overlays: [
    { id: "faceRect", type: "goldenRect", x: 0.345, y: 0.095, w: 0.2395, h: 0.26, rotation: 90, subdivisions: 4 },
    { id: "spiral", type: "spiral", x: 0.2033, y: 0.0109, w: 0.7371, h: 0.8, rotation: 270, flipX: true, eye: { x: 0.407, y: 0.232 } },
    { id: "phi", type: "phiGrid", axes: "h" },
    { id: "pyrL", type: "line", x1: 0.04, y1: 1.0, x2: 0.46, y2: 0.09 },
    { id: "pyrR", type: "line", x1: 0.46, y1: 0.09, x2: 0.96, y2: 1.0 },
    { id: "horizonL", type: "line", x1: 0.0, y1: 0.295, x2: 0.3, y2: 0.295, dashed: true, labelZh: "左側地平線", labelEn: "left horizon" },
    { id: "horizonR", type: "line", x1: 0.7, y1: 0.26, x2: 1.0, y2: 0.26, dashed: true, labelZh: "右側地平線", labelEn: "right horizon" },
  ],
  focalPoints: [
    { x: 0.407, y: 0.232, labelZh: "左眼", labelEn: "eye" },
    { x: 0.508, y: 0.232, labelZh: "右眼", labelEn: "eye" },
    { x: 0.455, y: 0.31, labelZh: "微笑", labelEn: "the smile" },
    { x: 0.47, y: 0.83, labelZh: "交疊的手", labelEn: "folded hands" },
  ],
  steps: [
    { titleZh: "穩如金字塔", titleEn: "Stable as a pyramid",
      bodyZh: "頭是頂點，雙手和手臂是底座——人物被收在一個三角形裡。這種「金字塔構圖」是文藝復興肖像的新發明。",
      bodyEn: "Head at the apex, arms and hands as the base: the sitter is held inside a triangle — the pyramidal composition that Renaissance portraiture made new.",
      show: ["pyrL", "pyrR"] },
    { titleZh: "臉上的黃金矩形", titleEn: "The golden rectangle on her face",
      bodyZh: "最常見的分析：從頭頂到下巴框一個黃金矩形，切出的正方形邊界剛好落在眼睛附近。注意，框線畫在哪裡，結論就跟著變。",
      bodyEn: "The best-known overlay frames the face from crown to chin with a golden rectangle; the square inside it ends near the eyes. Note how much the result depends on where you draw the frame.",
      show: ["faceRect"], focus: { x: 0.465, y: 0.225, zoom: 2.2 } },
    { titleZh: "螺線收在眼睛", titleEn: "A spiral into the eye",
      bodyZh: "把螺線的眼放在她的左眼（畫面左側那隻）上，外圈會沿著頭紗、肩線一路往下。",
      bodyEn: "Put the spiral's eye on her eye (viewer's left) and the outer turns run along the veil and shoulder.",
      show: ["spiral"] },
    { titleZh: "對不上的兩條地平線", titleEn: "Two horizons that don't match",
      bodyZh: "比黃金比例更有趣的是：她身後左邊的地平線比右邊低。視線從左移到右，她的高度彷彿也跟著改變——這可能是「神秘感」的來源之一。",
      bodyEn: "More interesting than φ: the landscape horizon on the left is lower than on the right. As your eye moves across, she seems to change height — one source of her elusiveness.",
      show: ["horizonL", "horizonR", "phi"] },
  ],
  skepticNote: {
    zh: "達文西確實為帕喬利的《神聖比例》畫過多面體插圖，但沒有任何筆記顯示他用 φ 構圖蒙娜麗莎。Markowsky（1992）指出，臉部的黃金矩形可以畫得很寬鬆，幾乎任何臉都能套。",
    en: "Leonardo did illustrate Pacioli's De Divina Proportione, but no note shows he used φ for the Mona Lisa. Markowsky (1992) shows the face rectangle can be drawn loosely enough to fit almost any face.",
  },
  tags: ["文藝復興", "portrait", "Louvre", "contested"],
  sources: ["Markowsky (1992)", "Livio (2002), ch. 7", "Louvre collection record (INV 779)"],
  verify: ["Calibrate eyes/face rect/horizons (authored from memory)"],
};

const creationOfAdam: Work = {
  id: "michelangelo-creation-of-adam",
  titleZh: "創造亞當", titleEn: "The Creation of Adam",
  artistZh: "米開朗基羅", artistEn: "Michelangelo",
  year: "c. 1508–1512",
  category: "painting", region: "world",
  image: {
    sourcePage: FILE + "Michelangelo_-_Creation_of_Adam_(cropped).jpg",
    fileUrl: FP + "Michelangelo_-_Creation_of_Adam_(cropped).jpg",
    license: "Public domain (PD-Art)",
    credit: "Michelangelo, The Creation of Adam, c. 1512. Sistine Chapel ceiling, Vatican.",
    width: 3524, height: 1599, aspectNote: "fresco ≈ 280 × 570 cm; this (cropped) file is 2.204",
  },
  overlays: [
    { id: "spiral", type: "spiral", x: 0.0388, y: 0, w: 0.7342, h: 1, rotation: 180, flipX: true, eye: { x: 0.57, y: 0.276 } },
    { id: "gr", type: "goldenRect", x: 0, y: 0, w: 0.7342, h: 1, rotation: 0, subdivisions: 5 },
    { id: "phi", type: "phiGrid", axes: "v" },
    { id: "thirds", type: "thirdsGrid", axes: "v" },
    { id: "gap", type: "circle", cx: 0.38, cy: 0.452, r: 0.014, labelZh: "兩指之間", labelEn: "the gap" },
    { id: "arms", type: "line", x1: 0.17, y1: 0.52, x2: 0.62, y2: 0.37, dashed: true },
    { id: "brain", type: "circle", cx: 0.74, cy: 0.42, r: 0.19, labelZh: "「大腦」輪廓", labelEn: "'brain' outline" },
  ],
  focalPoints: [
    { x: 0.38, y: 0.452, labelZh: "幾乎碰到的手指", labelEn: "the almost-touching fingers" },
    { x: 0.12, y: 0.4, labelZh: "亞當", labelEn: "Adam" },
    { x: 0.57, y: 0.27, labelZh: "上帝", labelEn: "God" },
  ],
  steps: [
    { titleZh: "藝術史上最有名的空白", titleEn: "The most famous gap in art",
      bodyZh: "兩根手指之間只差幾公分，所有的張力都集中在這裡。",
      bodyEn: "A few centimetres between two fingers — and all the tension of the image lives there.",
      show: ["gap"], focus: { x: 0.38, y: 0.45, zoom: 3 } },
    { titleZh: "黃金矩形從左邊靠", titleEn: "A golden rectangle from the left",
      bodyZh: "把黃金矩形貼齊左邊與上下緣，裡面正方形的邊界落在 0.45；手指卻在 0.38，差了一段。網路上那張「剛好對齊」的分析圖，用的是接近 3:2 的裁切——這張檔案是 2.2:1。",
      bodyEn: "Anchor a golden rectangle to the left edge, top and bottom: its inner square ends at 0.45, while the fingers are at 0.38. The viral overlay that 'fits' uses a crop near 3:2 — this file is 2.2:1.",
      show: ["gr", "gap"] },
    { titleZh: "螺線收在上帝的臉", titleEn: "A spiral into God's face",
      bodyZh: "同一個黃金矩形左右翻轉，讓螺線的眼落在上帝的臉上：外圈從亞當的手臂掃過那道空隙，再捲進上帝與天使群。這是另一種常見的讀法——視線確實是沿著這條路走的。",
      bodyEn: "Flip the same golden rectangle so the spiral's eye lands on God's face: the outer turn sweeps from Adam's arm across the gap and curls into God and the angels. Another common reading — and it is the path the eye really takes.",
      show: ["spiral", "gap"] },
    { titleZh: "換個裁切試試", titleEn: "Now try another crop",
      bodyZh: "但「畫面」的邊界在哪裡？這幅壁畫是天花板的一部分，不同照片的裁切差很多。把 φ 線和三分線一起打開，你會看到結論有多依賴裁切。",
      bodyEn: "But where does 'the picture' end? This is one panel of a ceiling, and photos crop it very differently. Show φ lines and thirds together and see how much the conclusion depends on the crop.",
      show: ["phi", "thirds", "gap"] },
    { titleZh: "另一種讀法：大腦", titleEn: "Another reading: a brain",
      bodyZh: "1990 年，醫師 Meshberger 在《JAMA》提出：上帝與天使所在的紅色披風，輪廓很像人腦的剖面。可見同一張圖，可以被讀出很多種「隱藏結構」。",
      bodyEn: "In 1990 physician Frank Meshberger argued in JAMA that the red cloak around God has the outline of a human brain. One image, many 'hidden structures'.",
      show: ["brain"] },
  ],
  skepticNote: {
    zh: "這張圖的「黃金比例」完全取決於你用哪一張裁切過的照片。另外據記載，亞當的手指部分曾在 16 世紀因壁面裂損而由後人修補。",
    en: "Any φ here depends entirely on which cropped photo you use. Reportedly, part of Adam's hand was also repainted in the 16th century after the plaster cracked.",
  },
  tags: ["文藝復興", "fresco", "Sistine", "crop-dependent"],
  sources: ["Meshberger, F. L. (1990). An interpretation of Michelangelo's Creation of Adam based on neuroanatomy. JAMA 264(14): 1837–1841.", "Markowsky (1992)"],
  verify: ["Measure the cropped file's real ratio and recompute gr.w = 1.618 / A", "Gap position is a guess — calibrate", "Verify the repainting claim (Domenico Carnevali, 1560s) before publishing; delete the sentence if unsure"],
};

const seurat: Work = {
  id: "seurat-parade-de-cirque",
  titleZh: "馬戲團巡演", titleEn: "Circus Sideshow (Parade de cirque)",
  artistZh: "秀拉", artistEn: "Georges Seurat",
  year: "1887–88",
  category: "painting", region: "world",
  image: {
    sourcePage: FILE + "Georges_Seurat,_Circus_Sideshow,_1887–88.jpg",
    matchTitle: "Circus Sideshow|Parade de cirque",
    fileUrl: FP + "Georges_Seurat,_Circus_Sideshow,_1887–88.jpg",
    license: "Public domain — Wikimedia Commons (original: The Met, Open Access CC0)",
    credit: "Georges Seurat, Circus Sideshow (Parade de cirque), 1887–88. The Metropolitan Museum of Art, Bequest of Stephen C. Clark, 1960. Image: Wikimedia Commons (public domain).",
    width: 3875, height: 2592, aspectNote: "99.7 × 149.9 cm; A ≈ 1.50",
  },
  overlays: [
    { id: "stageEdge", type: "line", x1: 0.6, y1: 0.1, x2: 0.6, y2: 0.86, dashed: true, labelZh: "舞台邊框", labelEn: "stage edge" },
    { id: "phi", type: "phiGrid", axes: "both" },
    { id: "thirds", type: "thirdsGrid", axes: "both" },
    { id: "rail", type: "line", x1: 0, y1: 0.595, x2: 1, y2: 0.595, dashed: true, labelZh: "欄杆", labelEn: "balustrade" },
    { id: "trombone", type: "point", x: 0.5, y: 0.33, labelZh: "長號手", labelEn: "trombonist" },
  ],
  focalPoints: [
    { x: 0.5, y: 0.33, labelZh: "長號手", labelEn: "trombonist" },
    { x: 0.5, y: 0.04, labelZh: "一排煤氣燈", labelEn: "row of gas lamps" },
  ],
  steps: [
    { titleZh: "點出來的夜", titleEn: "A night made of dots",
      bodyZh: "秀拉用點描法畫煤氣燈下的馬戲團招攬表演。人物僵硬、正面、像埃及浮雕，整幅畫刻意「很幾何」。",
      bodyEn: "Seurat painted a gaslit circus come-on in tiny dots. The figures are stiff and frontal, almost Egyptian — the whole picture is deliberately geometric.",
      show: [] },
    { titleZh: "傳說中的黃金比例畫", titleEn: "The legendary 'φ painting'",
      bodyZh: "20 世紀初，Matila Ghyka 等作者宣稱這幅畫是以黃金分割精心構成的。疊上 φ 線，有些線條確實對得上：欄杆在 0.595、舞台邊框在 0.60，都靠近 0.618。",
      bodyEn: "Early 20th-century writers such as Matila Ghyka claimed this painting was built on the golden section. Lay φ lines on it and some edges do line up: the balustrade at 0.595 and the stage edge at 0.60, both near 0.618.",
      show: ["phi", "rail", "stageEdge", "trombone"] },
    { titleZh: "三分線也對得上", titleEn: "Thirds line up too",
      bodyZh: "現在打開三分線。一幅充滿垂直、水平線條的畫，幾乎任何網格都能找到「剛好對齊」的地方。",
      bodyEn: "Now switch on thirds. In a picture full of verticals and horizontals, almost any grid finds something to align with.",
      show: ["phi", "thirds"] },
    { titleZh: "數學家去查了", titleEn: "A mathematician checked",
      bodyZh: "1983 年 Roger Herz-Fischler 檢視了相關說法與秀拉的資料，結論是：沒有證據顯示秀拉使用黃金比例。這是一個「傳說被檢驗」的好例子。",
      bodyEn: "In 1983 Roger Herz-Fischler examined the claims and Seurat's records and found no evidence that Seurat used the golden number. A good example of a legend meeting a fact-check.",
      show: [] },
  ],
  skepticNote: {
    zh: "秀拉確實熱衷於色彩與線條的「科學」理論（例如 Charles Henry 的美學），但「秀拉用 φ」是後人附會。",
    en: "Seurat did embrace 'scientific' theories of colour and line (e.g. Charles Henry), but 'Seurat used φ' is a later attribution.",
  },
  tags: ["點描", "pointillism", "debunked"],
  sources: ["Herz-Fischler, R. (1983). An examination of claims concerning Seurat and the golden number. Gazette des Beaux-Arts 101: 109–112.", "Ghyka, M. (1931). Le Nombre d'or.", "The Met, Circus Sideshow"],
  verify: ["Confirm Met object id (437658?) and an existing Commons file name; or download directly from Met Open Access", "Calibrate rail/trombonist"],
};

// ===========================================================================
// WORLD — architecture / nature (generative, no image needed)
// ===========================================================================
const parthenon: Work = {
  id: "parthenon-facade",
  titleZh: "帕德嫩神殿立面", titleEn: "The Parthenon Façade",
  artistZh: "伊克蒂諾斯、卡利克拉特", artistEn: "Iktinos & Kallikrates",
  year: "447–432 BCE",
  category: "architecture", region: "world",
  generative: {
    kind: "parthenon",
    params: {
      // approximate east façade, metres (verify): stylobate width 30.88, column height 10.43,
      // entablature ≈ 3.3, pediment apex ≈ 13.7 above stylobate; 8 Doric columns; 3 steps ≈ 1.6 m total
      stylobateWidth: 30.88, columnHeight: 10.43, entablature: 3.3, apexAboveStylobate: 13.7, columns: 8, steps: 3, stepsHeight: 1.6,
      overlays: ["popularGoldenRect", "honestBoundingBox"],
    },
  },
  overlays: [
    // Fitted to the schematic drawing (src/generative/Parthenon.svelte): façade 0.8 of the canvas wide,
    // steps bottom at y = 0.95, stylobate top at 0.876. The popular rect includes the steps.
    { id: "popular", type: "goldenRect", x: 0.1, y: 0.95 - 0.8 * (16 / 9) / PHI, w: 0.8, h: 0.8 * (16 / 9) / PHI, rotation: 0, subdivisions: 3 },
    { id: "honest", type: "rect", x: 0.1, y: 0.876 - 0.8 * (16 / 9) * (13.7 / 30.88), w: 0.8, h: 0.8 * (16 / 9) * (13.7 / 30.88), labelZh: "實際外框（台基到山牆頂）", labelEn: "actual bounding box (stylobate to apex)" },
  ],
  focalPoints: [],
  steps: [
    { titleZh: "最常被引用的例子", titleEn: "The most-cited example",
      bodyZh: "幾乎每本介紹黃金比例的書，都會放一張帕德嫩神殿疊著黃金矩形的圖。我們先照著畫一次。",
      bodyEn: "Almost every popular book on φ shows the Parthenon with a golden rectangle on top. Let's draw it their way first.",
      show: ["popular"] },
    { titleZh: "用真實尺寸重畫", titleEn: "Redraw with real dimensions",
      bodyZh: "依實測：台基寬約 30.9 公尺，山牆頂到台基約 13.7 公尺，寬高比約 2.25，不是 1.618。",
      bodyEn: "Using survey figures — stylobate about 30.9 m wide, apex about 13.7 m above it — the ratio is about 2.25, not 1.618.",
      show: ["honest"] },
    { titleZh: "那張圖怎麼做到的？", titleEn: "So how does the famous picture work?",
      bodyZh: "常見的黃金矩形會把台階算進去、或讓矩形超出山牆頂端、或裁掉一部分。換句話說，是先有結論，再調整框線。",
      bodyEn: "The usual rectangle includes the steps, overshoots the apex, or crops part of the building. In other words, the frame is adjusted to fit the conclusion.",
      show: ["popular", "honest"] },
    { titleZh: "希臘人真正在意的", titleEn: "What the Greeks actually cared about",
      bodyZh: "帕德嫩真正驚人的是「視覺矯正」：台基中間微微隆起、柱子微微內傾、柱身中段微微鼓起（entasis）。讓人看起來「直」，其實全是曲線。",
      bodyEn: "The real marvel is optical refinement: a gently domed stylobate, columns leaning slightly inward, shafts with a subtle swell (entasis). It looks straight because nothing is.",
      show: [] },
  ],
  skepticNote: {
    zh: "Markowsky（1992）專文指出：帕德嫩的各部分尺寸並不一致，也沒有古希臘文獻說它是依 φ 設計的。用「Φ」這個符號紀念菲迪亞斯（Phidias）是 20 世紀初才有的事。",
    en: "Markowsky (1992) shows the Parthenon's dimensions don't consistently give φ, and no ancient source says it was designed that way. Naming the ratio Φ after Phidias dates only from the early 20th century.",
  },
  tags: ["古希臘", "architecture", "contested", "debunked"],
  sources: ["Markowsky (1992)", "Livio (2002), ch. 4", "Barr, M. (c. 1909) — naming of Φ, via Cook, T. A. (1914) The Curves of Life"],
  verify: ["Double-check façade dimensions (stylobate 30.88 m; apex height) against an authoritative survey before showing numbers", "Overlay h formulas assume a 16:9 drawing canvas", "columnHeight + entablature (13.73 m) already reaches the 13.7 m 'apex' — the schematic squeezes columns/entablature to fit a pediment under 13.7 m; confirm whether 13.7 m is the apex or the top of the entablature"],
};

const sunflower: Work = {
  id: "sunflower-phyllotaxis",
  titleZh: "向日葵的種子", titleEn: "Sunflower Seeds",
  artistZh: "自然", artistEn: "Nature",
  year: "—",
  category: "nature", region: "world",
  generative: { kind: "phyllotaxis", params: { model: "vogel", n: 1000, c: 1, divergenceDeg: GOLDEN_ANGLE_DEG, slider: { min: 135, max: 140, step: 0.01 }, highlightParastichies: [21, 34, 55] } },
  overlays: [],
  focalPoints: [],
  steps: [
    { titleZh: "一次只放一顆", titleEn: "One seed at a time",
      bodyZh: "從中心開始，每放一顆種子就轉 137.5°，再往外移一點（距離 ∝ √n）。這是 1979 年 Vogel 提出的簡單模型。",
      bodyEn: "From the centre, rotate 137.5° for each new seed and step outward (distance ∝ √n). That's Vogel's simple 1979 model.",
      show: [] },
    { titleZh: "34 與 55", titleEn: "34 and 55",
      bodyZh: "放滿一千顆後，你會看到兩組方向相反的螺旋，數起來常是 34 和 55，或 55 和 89——相鄰的費波那契數。",
      bodyEn: "After a thousand seeds, two opposing families of spirals appear — typically 34 and 55, or 55 and 89: neighbouring Fibonacci numbers.",
      show: [] },
    { titleZh: "差一度就不行", titleEn: "One degree off breaks it",
      bodyZh: "把角度改成 137° 或 138°，種子會排成一條條分開的旋臂，臂與臂之間出現明顯空隙（拉到 360×3/8 這類有理數角度，就會變成筆直的放射線）。黃金角是「最無理」的角度，所以最不會重疊、最省空間。",
      bodyEn: "Change the angle to 137° or 138° and seeds separate into distinct arms with visible gaps between them (try a rational angle like 360×3/8 and they become straight spokes). The golden angle is the 'most irrational' angle, so it packs best.",
      show: [] },
  ],
  skepticNote: {
    zh: "這是 φ 在自然界最站得住腳的例子之一。不過 2016 年一個公民科學計畫數了 657 朵向日葵，發現約五分之一並不符合費波那契數。自然是「傾向」φ，不是「遵守」φ。",
    en: "One of the strongest real cases of φ in nature. Still, a 2016 citizen-science study of 657 sunflowers found about one in five didn't fit Fibonacci counts. Nature tends toward φ; it doesn't obey it.",
  },
  tags: ["自然", "phyllotaxis", "interactive"],
  sources: ["Vogel, H. (1979). A better way to construct the sunflower head. Mathematical Biosciences 44: 179–189.", "Swinton, J., Ochu, E. et al. (2016). Novel Fibonacci and non-Fibonacci structure in the sunflower. Royal Society Open Science 3: 160091."],
};

const nautilus: Work = {
  id: "nautilus-shell",
  titleZh: "鸚鵡螺", titleEn: "The Nautilus Shell",
  artistZh: "自然", artistEn: "Nature",
  year: "—",
  category: "nature", region: "world",
  generative: {
    kind: "nautilus",
    params: {
      // r = a·e^(bθ). Golden spiral: growth φ per quarter turn → b = ln(φ)/(π/2) ≈ 0.3063.
      // Nautilus (typical): growth ≈ 3 per full turn → b = ln(3)/(2π) ≈ 0.175 (verify vs Falbo 2005).
      golden: { b: Math.log(PHI) / (Math.PI / 2) },
      nautilus: { b: Math.log(3) / (2 * Math.PI) },
      turns: 3, compare: true,
    },
  },
  overlays: [],
  focalPoints: [],
  steps: [
    { titleZh: "最美的「錯誤」", titleEn: "The most beautiful mistake",
      bodyZh: "鸚鵡螺切面幾乎是所有黃金比例海報的主角。它確實是一條對數螺線：每轉一圈，都以固定倍率放大。",
      bodyEn: "The cut nautilus is the poster child of φ. It truly is a logarithmic spiral: each turn grows by a constant factor.",
      show: [] },
    { titleZh: "把兩條螺線疊起來", titleEn: "Overlay the two spirals",
      bodyZh: "黃金螺線每轉 90° 放大 1.618 倍，一整圈就放大約 6.9 倍。真實的鸚鵡螺一圈大約只放大 3 倍。疊在一起，差異一眼就看得出來。",
      bodyEn: "A golden spiral grows by 1.618 every quarter turn — about 6.9× per full turn. A real nautilus grows roughly 3× per turn. Overlaid, the difference is obvious.",
      show: [] },
    { titleZh: "所以哪裡美？", titleEn: "So where's the beauty?",
      bodyZh: "鸚鵡螺的美在於「自相似」：它長大時形狀不變，每個新腔室都是舊腔室的放大版。這和 φ 無關，卻一樣是數學。",
      bodyEn: "Its beauty is self-similarity: it grows without changing shape, each chamber a scaled copy of the last. That's maths — just not φ.",
      show: [] },
  ],
  skepticNote: {
    zh: "Falbo（2005）實際量測了許多鸚鵡螺殼，得到的比值平均約 1.33，與 1.618 相差甚遠。這件作品就是整個展覽的「誠實宣言」。",
    en: "Falbo (2005) measured many nautilus shells and found ratios averaging about 1.33 — far from 1.618. This piece is the gallery's honesty manifesto.",
  },
  tags: ["自然", "spiral", "debunked"],
  sources: ["Falbo, C. (2005). The golden ratio: a contrary viewpoint. College Mathematics Journal 36(2): 123–134.", "Markowsky (1992)"],
  verify: ["Confirm exactly what ratio Falbo's 1.33 measures (per which angle) and set nautilus.b accordingly; the ≈3× per turn figure is commonly quoted"],
};

// ===========================================================================
// WORLD — music (structure only; no audio, no lyrics)
// ===========================================================================
const bartok: Work = {
  id: "bartok-music-for-strings-percussion-celesta",
  titleZh: "為弦樂、打擊樂與鋼片琴的音樂．第一樂章", titleEn: "Music for Strings, Percussion and Celesta, I",
  artistZh: "巴爾托克", artistEn: "Béla Bartók",
  year: "1936",
  category: "music", region: "world",
  generative: { kind: "timeline", params: { dynamicsCurve: [[1, "pp"], [34, "p→"], [56, "fff"], [88, "ppp"]], showFibonacci: [21, 34, 55, 89] } },
  overlays: [],
  focalPoints: [],
  music: {
    unit: "bar", total: 88, meter: "changing (8/8, 12/8, 7/8 …)",
    sections: [
      { labelZh: "賦格主題逐一進入（加弱音器，很弱）", labelEn: "Fugue entries, muted, pp", start: 1, end: 33 },
      { labelZh: "拿掉弱音器，聲部加厚、漸強", labelEn: "Mutes off, texture thickens, crescendo", start: 34, end: 55 },
      { labelZh: "高潮（fff）", labelEn: "Climax (fff)", start: 56, end: 56 },
      { labelZh: "主題倒影、逐漸消散，鋼片琴出現", labelEn: "Inversion, dissolving, celesta enters", start: 57, end: 88 },
    ],
    markers: [
      { at: 21, labelZh: "21", labelEn: "21" },
      { at: 34, labelZh: "34：弱音器拿掉", labelEn: "34: mutes removed" },
      { at: 55.5, labelZh: "55/56：高潮", labelEn: "55/56: climax" },
      { at: 89 * 0.618, labelZh: "φ 點", labelEn: "φ point" },
    ],
    goldenPoint: 55,
    sourceNote: "Lendvai counts 89 bars with the climax at 55 (Fibonacci numbers). The printed score has 88 bars; critics note the counting choices. Section bar numbers are approximate — verify against the score (Universal Edition, 1937; PD status of the score image irrelevant since we show only facts).",
  },
  steps: [
    { titleZh: "從最弱開始", titleEn: "It begins almost inaudibly",
      bodyZh: "加了弱音器的中提琴，很弱地吹出一個半音擠在一起的賦格主題。其他聲部一個一個加入，像扇子慢慢打開。",
      bodyEn: "Muted violas whisper a chromatic fugue subject. Other voices enter one by one, like a fan slowly opening.",
      show: [] },
    { titleZh: "Lendvai 的發現", titleEn: "Lendvai's discovery",
      bodyZh: "匈牙利音樂學者 Ernő Lendvai 指出：全曲 89 小節，高潮在第 55 小節，弱音器在第 34 小節拿掉——89、55、34 全是費波那契數，55/89 ≈ 0.618。",
      bodyEn: "Hungarian theorist Ernő Lendvai observed: 89 bars, climax at bar 55, mutes removed at bar 34 — all Fibonacci numbers, and 55/89 ≈ 0.618.",
      show: [] },
    { titleZh: "把它畫成一座山", titleEn: "Draw it as a mountain",
      bodyZh: "把力度畫成曲線：緩慢爬升到 φ 點附近登頂，再用剩下約 38% 的時間慢慢退回寂靜。",
      bodyEn: "Plot the dynamics as a curve: a slow climb to a summit near the φ point, then the remaining ~38% sinking back into silence.",
      show: [] },
    { titleZh: "但總譜只有 88 小節", titleEn: "But the score has 88 bars",
      bodyZh: "總譜實際印了 88 小節，89 是 Lendvai 的算法；高潮在 55 還是 56 也看你怎麼數。巴爾托克本人從未談過費波那契。Roy Howat（1983）就仔細討論過這種「比例分析」的方法問題。",
      bodyEn: "The printed score has 88 bars; 89 is Lendvai's count, and whether the climax is 55 or 56 depends on how you count. Bartók never mentioned Fibonacci. Roy Howat (1983) examined the method critically.",
      show: [] },
  ],
  skepticNote: {
    zh: "高潮落在約 62% 的位置是事實，而且很有說服力；但「巴爾托克刻意使用費波那契數」至今沒有作曲家本人的證據。",
    en: "A climax at ~62% is real and striking; that Bartók deliberately used Fibonacci numbers has no evidence from the composer himself.",
  },
  tags: ["音樂", "music", "20世紀", "Fibonacci"],
  sources: ["Lendvai, E. (1971). Béla Bartók: An Analysis of His Music. Kahn & Averill.", "Howat, R. (1983). Bartók, Lendvai and the principles of proportional analysis. Music Analysis 2(1): 69–95."],
  verify: ["Verify bar numbers for mute removal (34) and the climax (55 vs 56) against the score", "Verify where mutes return / celesta enters before adding markers"],
};

const debussy: Work = {
  id: "debussy-reflets-dans-leau",
  titleZh: "水中倒影（《映像》第一集）", titleEn: "Reflets dans l'eau (Images, Book I)",
  artistZh: "德布西", artistEn: "Claude Debussy",
  year: "1905",
  category: "music", region: "world",
  generative: { kind: "timeline", params: { showPhi: true, showHalf: true } },
  overlays: [],
  focalPoints: [],
  music: {
    unit: "bar", total: 94,
    sections: [
      { labelZh: "水面：三音動機與漣漪", labelEn: "Surface: three-note motif, ripples", start: 1, end: 34 },
      { labelZh: "漸漸湧動", labelEn: "Gathering motion", start: 35, end: 57 },
      { labelZh: "主要高潮", labelEn: "Main climax", start: 58, end: 58 },
      { labelZh: "退潮與倒影", labelEn: "Ebb and reflection", start: 59, end: 94 },
    ],
    markers: [
      { at: 58, labelZh: "58：高潮", labelEn: "58: climax" },
      { at: 94 * 0.618, labelZh: "φ 點 ≈ 58.1", labelEn: "φ point ≈ 58.1" },
    ],
    goldenPoint: 58,
    sourceNote: "After Roy Howat, Debussy in Proportion (1983): 94 bars, principal climax at bar 58 (58/94 ≈ 0.617). Intermediate section boundaries above are placeholders — verify against Howat / the score.",
  },
  steps: [
    { titleZh: "用耳朵看水", titleEn: "Seeing water with your ears",
      bodyZh: "一個三音的小動機（降A–降F–降E）像丟進水裡的石子，之後整首曲子都在處理它的漣漪。",
      bodyEn: "A three-note cell (A♭–F–E♭) drops like a pebble into water; the whole piece works out its ripples.",
      show: [] },
    { titleZh: "94 小節裡的 58", titleEn: "Bar 58 of 94",
      bodyZh: "鋼琴家兼學者 Roy Howat 指出，全曲 94 小節，最大的高潮在第 58 小節：58 ÷ 94 ≈ 0.617。",
      bodyEn: "Pianist-scholar Roy Howat showed that in 94 bars the main climax arrives at bar 58: 58 ÷ 94 ≈ 0.617.",
      show: [] },
    { titleZh: "比例裡還有比例", titleEn: "Proportions within proportions",
      bodyZh: "Howat 進一步發現，高潮前後的段落也可以再切出接近 φ 的分段，像俄羅斯娃娃一樣層層嵌套。",
      bodyEn: "Howat finds further near-φ divisions on either side of the climax, nested like Russian dolls.",
      show: [] },
  ],
  skepticNote: {
    zh: "德布西喜愛數學與自然形式，也曾在信中提到「數字」，但沒有直接寫下他使用 φ。Howat 本人的態度也相當審慎：他談的是「比例感」，而非數學密碼。",
    en: "Debussy loved mathematical and natural form and mentioned 'numbers' in letters, but never wrote that he used φ. Howat himself is careful: he speaks of proportional sense, not a code.",
  },
  tags: ["音樂", "music", "印象派", "piano"],
  sources: ["Howat, R. (1983). Debussy in Proportion: A Musical Analysis. Cambridge University Press."],
  verify: ["Confirm 94 bars / climax at 58 and the three-note motif spelling in Howat or the score", "Replace placeholder section boundaries 34/35 with Howat's figures"],
};

const mozart: Work = {
  id: "mozart-sonata-k279",
  titleZh: "C 大調鋼琴奏鳴曲 K.279．第一樂章", titleEn: "Piano Sonata in C, K. 279, I",
  artistZh: "莫札特", artistEn: "Wolfgang Amadeus Mozart",
  year: "1775",
  category: "music", region: "world",
  generative: { kind: "timeline", params: { showPhi: true, compareSonatas: true } },
  overlays: [],
  focalPoints: [],
  music: {
    unit: "bar", total: 100,
    sections: [
      { labelZh: "呈示部", labelEn: "Exposition", start: 1, end: 38 },
      { labelZh: "發展部", labelEn: "Development", start: 39, end: 58 },
      { labelZh: "再現部", labelEn: "Recapitulation", start: 59, end: 100 },
    ],
    markers: [
      { at: 38, labelZh: "38 / 100", labelEn: "38 / 100" },
      { at: 61.8, labelZh: "φ 點", labelEn: "φ point" },
    ],
    goldenPoint: 38,
    sourceNote: "Putz (1995): exposition a = 38 bars, development + recapitulation b = 62 bars; b/a ≈ 1.63, (a+b)/b ≈ 1.61. Note the 'golden point' here is a section boundary measured from the END (38 = 100 × 0.382). Development/recap boundary at 58/59 is approximate — verify. Putz's overall statistics across sonatas were inconclusive.",
  },
  steps: [
    { titleZh: "奏鳴曲式的兩大塊", titleEn: "Sonata form in two blocks",
      bodyZh: "古典奏鳴曲的第一樂章可分成兩大塊：先「呈示」主題，再「發展＋再現」。兩塊各自通常會反覆。",
      bodyEn: "A classical first movement splits in two: the exposition presents the themes, then development + recapitulation. Each half is usually repeated.",
      show: [] },
    { titleZh: "38 與 62", titleEn: "38 and 62",
      bodyZh: "這個樂章總共 100 小節：呈示部 38 小節，後半 62 小節。62 ÷ 38 ≈ 1.63，100 ÷ 62 ≈ 1.61。漂亮得像是設計過。",
      bodyEn: "This movement is exactly 100 bars: a 38-bar exposition and a 62-bar second half. 62 ÷ 38 ≈ 1.63; 100 ÷ 62 ≈ 1.61. Almost too neat.",
      show: [] },
    { titleZh: "把所有奏鳴曲都量一遍", titleEn: "Measure all the sonatas",
      bodyZh: "數學家 John Putz 在 1995 年量了莫札特所有鋼琴奏鳴曲的樂章。K.279 是最漂亮的一個，但整體來看，比例分散得多，統計上不足以證明莫札特刻意使用 φ。",
      bodyEn: "Mathematician John Putz measured every movement of Mozart's piano sonatas in 1995. K. 279 is the showpiece, but overall the ratios scatter too widely to show deliberate φ.",
      show: [] },
    { titleZh: "挑櫻桃的風險", titleEn: "The cherry-picking trap",
      bodyZh: "只展示最漂亮的例子，就會讓人以為處處是 φ。這也是我們在每件作品後都附「懷疑者筆記」的原因。",
      bodyEn: "Show only the prettiest example and φ seems everywhere. That's exactly why every work here carries a skeptic's note.",
      show: [] },
  ],
  skepticNote: {
    zh: "Putz 自己的結論就是保守的：奏鳴曲式的前後兩段本來就傾向「前短後長」，接近 0.6 並不意外。",
    en: "Putz's own conclusion was cautious: sonata form naturally makes the second half longer, so ratios near 0.6 aren't surprising.",
  },
  tags: ["音樂", "music", "古典", "statistics", "contested"],
  sources: ["Putz, J. F. (1995). The golden section and the piano sonatas of Mozart. Mathematics Magazine 68(4): 275–282.", "Livio (2002), ch. 8"],
  verify: ["Confirm development/recap boundary bar in K.279/I", "Optional: chart Putz's full table (needs the paper's data)"],
};

// ===========================================================================
// TAIWAN — added after Gary's "open data only" rule (NPM Open Data, CC BY 4.0)
// ===========================================================================
const NPM_OPEN = "https://open.npm.gov.tw/"; // 國立故宮博物院 開放資料平台; CC BY 4.0
const NPM_CREDIT = "國立故宮博物院 National Palace Museum, CC BY 4.0 (open.npm.gov.tw)";

const guoXi: Work = {
  id: "guo-xi-early-spring",
  titleZh: "早春圖", titleEn: "Early Spring",
  artistZh: "郭熙（北宋）", artistEn: "Guo Xi (Northern Song)",
  year: "1072",
  category: "painting", region: "taiwan",
  image: {
    sourcePage: FILE + "Guo_Xi_-_Early_Spring_(large).jpg",
    fileUrl: FP + "Guo_Xi_-_Early_Spring_(large).jpg",
    license: "Public domain (PD-Art) — Wikimedia Commons",
    credit: "郭熙《早春圖》，1072，國立故宮博物院藏 / Guo Xi, Early Spring, 1072. Collection of the National Palace Museum, Taipei. Image: Wikimedia Commons (public domain).",
    width: 1952, height: 2839, aspectNote: "hanging scroll 158.3 × 108.1 cm; this file A ≈ 0.688",
  },
  overlays: [
    { id: "scurve4", type: "line", x1: 0.4, y1: 0.27, x2: 0.52, y2: 0.08, dashed: true, labelZh: "S 形山勢", labelEn: "S-shaped massif" },
    { id: "massRect", type: "goldenRect", x: 0.15, y: 0.05, w: 0.70, h: 0.774, rotation: 90, subdivisions: 4 },
    { id: "scurve1", type: "line", x1: 0.5, y1: 0.92, x2: 0.45, y2: 0.65, dashed: true },
    { id: "scurve2", type: "line", x1: 0.45, y1: 0.65, x2: 0.63, y2: 0.45, dashed: true },
    { id: "scurve3", type: "line", x1: 0.63, y1: 0.45, x2: 0.4, y2: 0.27, dashed: true },
    { id: "phi", type: "phiGrid", axes: "both" },
    { id: "thirds", type: "thirdsGrid", axes: "h" },
    { id: "inscription", type: "point", x: 0.036, y: 0.43, labelZh: "「早春 壬子年郭熙畫」款", labelEn: "dated inscription" },
  ],
  focalPoints: [
    { x: 0.52, y: 0.1, labelZh: "主峰", labelEn: "main peak" },
    { x: 0.2, y: 0.53, labelZh: "左側平遠", labelEn: "level distance, left" },
    { x: 0.78, y: 0.55, labelZh: "右側深遠", labelEn: "deep distance, right" },
  ],
  steps: [
    { titleZh: "一幅畫裡的三遠", titleEn: "All three distances in one",
      bodyZh: "郭熙在《林泉高致》裡提出「高遠、深遠、平遠」。這幅《早春圖》把三種看山的方式放在同一張絹上：中間仰望、右邊探入、左邊放眼遠眺。",
      bodyEn: "In his treatise Guo Xi defined 'high, deep and level distance'. Early Spring puts all three on one silk: look up in the centre, into the depths at right, out to the horizon at left.",
      show: [] },
    { titleZh: "像龍一樣的 S 形", titleEn: "A dragon-like S",
      bodyZh: "山體由下往上扭成一個大 S，像一條正在甦醒的龍。這是畫面的骨架——不是直線格子，而是一股往上的「勢」。",
      bodyEn: "The massif twists upward in a great S, like a dragon waking in spring. That's the skeleton: not a grid, but an upward surge of momentum.",
      show: ["scurve1", "scurve2", "scurve3", "scurve4"] },
    { titleZh: "把格子疊上去", titleEn: "Lay a grid over it",
      bodyZh: "疊上 φ 線與三分線，看主峰、雲霧、溪谷的轉折各自靠近哪一條。你會發現 S 曲線在 φ 線附近改變方向——也可能只是巧合。",
      bodyEn: "Add φ lines and thirds and see which lines the peak, mists and valleys approach. The S seems to turn near the φ lines — or that may be coincidence.",
      show: ["phi", "thirds", "massRect"] },
    { titleZh: "有年代的簽名", titleEn: "A dated signature",
      bodyZh: "畫面左側有「早春 壬子年郭熙畫」的款，壬子年就是 1072 年。這讓它成為少數能確定年代與作者的北宋巨作。",
      bodyEn: "At left an inscription reads 'Early Spring, painted by Guo Xi in the renzi year' — 1072 — making it one of the few securely dated Northern Song masterpieces.",
      show: ["inscription"], focus: { x: 0.12, y: 0.43, zoom: 3 } },
  ],
  skepticNote: {
    zh: "郭熙寫了一整本畫論，談的是四季、三遠、遠近與「可行、可望、可遊、可居」，從沒有提過固定的比例數字。這幅畫的結構是「勢」，不是 φ。",
    en: "Guo Xi wrote a whole treatise on seasons, distances and landscapes one can 'walk, view, roam and dwell in' — never a fixed ratio. The structure here is momentum, not φ.",
  },
  tags: ["故宮", "山水", "宋畫", "NPM", "open-data"],
  sources: ["郭熙《林泉高致》", "國立故宮博物院 典藏資料"],
  verify: ["Locate the NPM Open Data item page and record its URL + image size; prefer it over Commons", "Confirm inscription position (left side, mid-height?) and S-curve path"],
};

const jadeiteCabbage: Work = {
  id: "npm-jadeite-cabbage",
  titleZh: "翠玉白菜", titleEn: "Jadeite Cabbage",
  artistZh: "清代宮廷工匠（佚名）", artistEn: "Anonymous Qing court craftsman",
  year: "late 19th century (Qing)",
  category: "sculpture", region: "taiwan",
  image: {
    sourcePage: NPM_OPEN + " (search 翠玉白菜; record the item page URL)",
    fileUrl: "TODO_NPM_OPEN_DATA_DIRECT_FILE_URL",
    license: "NPM Open Data: CC BY 4.0 (official museum photograph). Do NOT use third-party visitor photos unless CC-licensed.",
    credit: "翠玉白菜，清，" + NPM_CREDIT,
    width: 2000, height: 3000, aspectNote: "object 18.7 × 9.1 × 5.07 cm; photo aspect unknown — placeholder 2:3",
  },
  overlays: [
    { id: "phiH", type: "phiGrid", axes: "h" },
    { id: "bbox", type: "rect", x: 0.30, y: 0.05, w: 0.40, h: 0.90, labelZh: "高 : 寬 ≈ 2 : 1", labelEn: "height : width ≈ 2 : 1" },
    { id: "colorSplit", type: "line", x1: 0.25, y1: 0.50, x2: 0.75, y2: 0.50, dashed: true, labelZh: "白→綠的交界", labelEn: "white-to-green boundary" },
    { id: "katydid", type: "point", x: 0.55, y: 0.12, labelZh: "螽斯", labelEn: "katydid" },
    { id: "locust", type: "point", x: 0.45, y: 0.22, labelZh: "蝗蟲", labelEn: "locust" },
  ],
  focalPoints: [
    { x: 0.55, y: 0.12, labelZh: "葉尖的螽斯", labelEn: "katydid on the leaf tip" },
    { x: 0.5, y: 0.75, labelZh: "白色菜梗", labelEn: "white stalk" },
  ],
  steps: [
    { titleZh: "台灣最有名的「蔬菜」", titleEn: "Taiwan's most famous vegetable",
      bodyZh: "一塊一半白、一半綠的翡翠，被雕成一棵白菜。葉尖上還停著兩隻小蟲：螽斯和蝗蟲。",
      bodyEn: "A piece of jadeite, half white and half green, carved into a cabbage — with two insects, a katydid and a locust, resting on the leaves.",
      show: ["katydid", "locust"], focus: { x: 0.5, y: 0.16, zoom: 2.5 } },
    { titleZh: "比例由石頭決定", titleEn: "The stone set the proportions",
      bodyZh: "玉匠沒辦法選擇比例：石頭的形狀與顏色分布已經決定了一切。白的做菜梗，綠的做菜葉，這叫「俏色」。",
      bodyEn: "The carver couldn't choose the proportions: the stone's shape and colour did. White became stalk, green became leaf — a technique called qiaose, 'using the colour'.",
      show: ["colorSplit"] },
    { titleZh: "它不是黃金比例", titleEn: "It isn't golden",
      bodyZh: "高 18.7 公分、寬 9.1 公分，比例約 2 : 1，離 1.618 很遠。而它依然是故宮最受喜愛的作品之一。",
      bodyEn: "18.7 cm tall, 9.1 cm wide — about 2 : 1, nowhere near 1.618. And it is still one of the museum's best-loved objects.",
      show: ["bbox", "phiH"] },
  ],
  skepticNote: {
    zh: "放這件作品是故意的：一個「不是 φ」的對照組。美感可以來自材料、巧思與故事，不一定來自比例。",
    en: "Included on purpose as a control: a masterpiece that is not φ. Beauty can come from material, wit and story, not just proportion.",
  },
  tags: ["故宮", "玉器", "NPM", "open-data", "control"],
  sources: ["國立故宮博物院 典藏資料（翠玉白菜）"],
  verify: ["Get the NPM Open Data item + direct image URL; confirm the official photo is included in open data", "Calibrate insect positions and colour boundary to the photo; confirm dimensions 18.7 × 9.1 × 5.07 cm"],
};

// ===========================================================================
// MAIN LIST — only works with a named open license / open-data source.
// ===========================================================================
export const works: Work[] = [
  fibonacci,
  // Taiwan (chenChengPo is GATED: publish only once a PD Commons/open-data file is pinned)
  fanKuan, guoXi, jadeiteCabbage, chenChengPo, tengYuHsien, pineapple,
  // World — images
  greatWave, pearlEarring, birthOfVenus, vitruvian, monaLisa, creationOfAdam, seurat,
  // World — generative
  parthenon, sunflower, nautilus,
  // Music
  bartok, debussy, mozart,
];

// RESERVE — removed from the main list under the "open data only" rule because the
// PHOTO license is not yet known (the works themselves are PD). Re-add only after a
// CC0 / CC BY / CC BY-SA photo or an open-data record (e.g. 國家文化記憶庫 with explicit
// license) is pinned. Fallback: render as a line-drawing schematic (no photo).
export const reserveWorks: Work[] = [huangTuShui, presidentialOffice];
