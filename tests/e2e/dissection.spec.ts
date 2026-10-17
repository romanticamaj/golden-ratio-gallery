import { test, expect } from "@playwright/test";
import { stepIndex, watchErrors } from "./helpers";

test("keyboard steps, ?step deep link, layers toggle, Esc back", async ({ page }) => {
  const w = watchErrors(page);
  await page.goto("./w/hokusai-great-wave");
  await expect(page.locator(".stage")).toBeVisible();
  await page.waitForTimeout(1800);
  const n = await page.locator(".dots button").count();
  expect(n).toBe(5);
  for (let i = 0; i < n - 1; i++) {
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(900);
  }
  await expect.poll(() => stepIndex(page)).toBe(n - 1);
  await expect.poll(() => new URL(page.url()).searchParams.get("step")).toBe(String(n - 1));
  await expect(page.getByText("懷疑者筆記").first()).toBeVisible();

  await page.goto("./w/hokusai-great-wave?step=2");
  await expect.poll(() => stepIndex(page)).toBe(2);
  // the φ grid is visible at step 2
  await expect(page.locator('.stage g[data-ov="phi"]')).toBeVisible();

  // layers: cycle the φ grid to "on" then "off"
  await page.keyboard.press("l");
  const row = page.getByRole("button", { name: /φ 網格/ });
  await row.click();
  await row.click();
  await expect(page.locator(".stage")).toHaveClass(/off-phi/);
  await expect(page.locator('.stage g[data-ov="phi"]')).toBeHidden();
  await page.keyboard.press("Escape"); // close panel
  await page.keyboard.press("Escape"); // back to index
  await expect(page).toHaveURL(/\/golden\/works$/);
  w.assertClean();
});

test("music work: structure timeline + synth button (off by default)", async ({ page }) => {
  const w = watchErrors(page);
  await page.goto("./w/bartok-music-for-strings-percussion-celesta?step=1");
  await expect(page.locator('.stage span[data-ov="phi"]').first()).toBeVisible();
  await expect(page.getByRole("button", { name: /合成試聽/ })).toBeVisible();
  // no <audio> elements, ever
  expect(await page.locator("audio").count()).toBe(0);
  w.assertClean();
});

test("phyllotaxis: golden-angle slider changes the readout", async ({ page }) => {
  const w = watchErrors(page);
  await page.goto("./w/sunflower-phyllotaxis?step=2");
  const slider = page.locator('[data-ov="slider"] input[type="range"]');
  await expect(slider).toBeVisible();
  await page.getByRole("button", { name: "138.0°" }).click();
  await expect(page.locator(".readout .big")).toHaveText("138.000°");
  await page.getByRole("button", { name: /137.5° φ/ }).click();
  await expect(page.locator(".readout .big")).toHaveText("137.508°");
  w.assertClean();
});

test("edit mode: drag a rect handle, Copy JSON reflects the change", async ({ page, context, browserName }, info) => {
  test.skip(info.project.name !== "desktop", "pointer drag test runs on desktop");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const w = watchErrors(page);
  await page.goto("./w/hokusai-great-wave?edit=1");
  await expect(page.getByText("校準模式 Calibration")).toBeVisible();
  const body = page.locator("svg.handles rect.body.sel");
  const box = (await body.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2 + 10, { steps: 6 });
  await page.mouse.up();
  await page.getByRole("button", { name: /複製 JSON/ }).click();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain("overlays: [");
  const m = text.match(/id: "gr", type: "goldenRect", x: ([0-9.-]+)/);
  expect(m).not.toBeNull();
  expect(Number(m![1])).toBeGreaterThan(0.01);
  void browserName;
  w.assertClean();
});
