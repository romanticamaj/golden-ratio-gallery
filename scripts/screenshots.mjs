// Capture the reference screenshots into docs/screenshots/ (desktop 1440×900, mobile 390×844).
// Needs a built site served under /golden/:  npm run build && node scripts/serve-dist.mjs 4173
//   node scripts/screenshots.mjs [outDir] [port]
import { chromium } from "@playwright/test";
import { existsSync, mkdirSync } from "node:fs";

const out = process.argv[2] ?? "docs/screenshots";
const port = process.argv[3] ?? "4173";
mkdirSync(out, { recursive: true });
const exe = process.env.PW_CHROMIUM ?? "/opt/pw-browsers/chromium";
const browser = await chromium.launch(existsSync(exe) ? { executablePath: exe } : {});
const SHOTS = [
  { name: "landing", path: "/", wait: 5200 },
  { name: "index", path: "/works", wait: 1500, scroll: 520 },
  { name: "painting-step1", path: "/w/botticelli-birth-of-venus?step=0", wait: 2600 },
  { name: "painting-step3", path: "/w/botticelli-birth-of-venus?step=2", wait: 2600 },
  { name: "music", path: "/w/bartok-music-for-strings-percussion-celesta?step=2", wait: 2600 },
  { name: "phyllotaxis", path: "/w/sunflower-phyllotaxis?step=1", wait: 2600 },
  { name: "lab", path: "/lab", wait: 1200, click: "範例" },
];
const VIEWPORTS = [
  { tag: "desktop", width: 1440, height: 900, mobile: false },
  { tag: "mobile", width: 390, height: 844, mobile: true },
];
let failures = 0;
for (const vp of VIEWPORTS) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: vp.mobile ? 2 : 1,
    isMobile: vp.mobile,
    hasTouch: vp.mobile,
  });
  for (const s of SHOTS) {
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`http://localhost:${port}/golden${s.path}`, { waitUntil: "networkidle" });
    if (s.click) await page.getByRole("button", { name: new RegExp(s.click) }).first().click();
    if (s.scroll) await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), vp.mobile ? s.scroll * 1.25 : s.scroll);
    await page.waitForTimeout(s.wait);
    const file = `${out}/${s.name}-${vp.tag}.png`;
    await page.screenshot({ path: file });
    if (errors.length) failures++;
    console.log(`${errors.length ? "✗" : "✓"} ${file}${errors.length ? "  " + errors.join(" | ") : ""}`);
    await page.close();
  }
  await ctx.close();
}
await browser.close();
process.exit(failures ? 1 : 0);
