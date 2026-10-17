import { test, expect } from "@playwright/test";
import { stepIndex } from "./helpers";

test("reduced motion: no smooth scroll, steps jump with no running tweens", async ({ page }) => {
  await page.goto("./w/botticelli-birth-of-venus");
  await page.waitForTimeout(300);
  const mm = await page.evaluate(() => [matchMedia("(prefers-reduced-motion: reduce)").matches, document.documentElement.className]);
  expect(mm).toEqual([true, "reduce-motion"]);
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(250);
  await expect.poll(() => stepIndex(page)).toBe(1);
  const active = await page.evaluate(() => window.__gsapActive?.() ?? 0);
  expect(active).toBe(0);
  // the opening shows its end state immediately
  await page.goto("./");
  await expect(page.locator(".digits .d")).toHaveText("1.6180339887498948482");
});
