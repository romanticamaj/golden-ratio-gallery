// Screenshot helper: node scripts/shoot.mjs <outDir> <path> [w h] [waitMs] [--keys=ArrowRight,ArrowRight] [--name=x]
import { chromium } from "@playwright/test";
import { existsSync } from "node:fs";
const [outDir, path, w = "1440", h = "900", wait = "3500", ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.filter((a) => a.startsWith("--")).map((a) => a.slice(2).split("=")));
const exe = process.env.PW_CHROMIUM ?? "/opt/pw-browsers/chromium";
const browser = await chromium.launch(existsSync(exe) ? { executablePath: exe } : {});
const mobile = Number(w) < 720;
const ctx = await browser.newContext({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: mobile ? 2 : 1, hasTouch: mobile, isMobile: mobile, reducedMotion: opt.reduced ? "reduce" : "no-preference" });
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(`http://localhost:${process.env.PORT ?? 4173}/golden${path}`, { waitUntil: "networkidle" });
await page.waitForTimeout(Number(wait));
for (const k of (opt.keys ?? "").split(",").filter(Boolean)) {
  await page.keyboard.press(k);
  await page.waitForTimeout(Number(opt.keywait ?? 2200));
}
if (opt.scroll) { await page.mouse.wheel(0, Number(opt.scroll)); await page.waitForTimeout(2500); }
const name = opt.name ?? (path.replace(/[/?=&]+/g, "_") || "home") + `-${w}`;
await page.screenshot({ path: `${outDir}/${name}.png`, fullPage: !!opt.full });
console.log(name, errors.length ? "ERRORS: " + errors.join(" | ") : "ok");
await browser.close();
