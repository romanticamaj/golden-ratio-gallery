import { test, expect } from "@playwright/test";
import { stepIndex, watchErrors } from "./helpers";

test("mobile: tap zones and buttons advance steps; no overflow", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "mobile only");
  const w = watchErrors(page);
  await page.goto("./w/leonardo-mona-lisa");
  await page.waitForTimeout(1800);
  const stage = page.locator(".stage");
  const b = (await stage.boundingBox())!;
  await page.touchscreen.tap(b.x + b.width * 0.85, b.y + b.height / 2);
  await expect.poll(() => stepIndex(page)).toBe(1);
  await page.getByRole("button", { name: "下一步 →" }).click();
  await expect.poll(() => stepIndex(page)).toBe(2);
  await page.touchscreen.tap(b.x + b.width * 0.1, b.y + b.height / 2);
  await expect.poll(() => stepIndex(page)).toBe(1);
  const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  expect(sw).toBeLessThanOrEqual(iw);
  w.assertClean();
});
