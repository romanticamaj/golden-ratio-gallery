import { test, expect } from "@playwright/test";
import { watchErrors } from "./helpers";

test("landing: opening is skippable, title + gallery + link home", async ({ page }) => {
  const w = watchErrors(page);
  const res = await page.goto("./");
  expect(res?.status()).toBe(200);
  await page.keyboard.press("Escape"); // any input skips the opening
  await expect(page.locator("#op-title")).toHaveText("黃金比例");
  await expect(page.locator(".digits .d")).toHaveText("1.6180339887498948482");
  // link back to the main site (header on desktop, footer everywhere)
  await expect(page.locator('footer a[href="https://www.garyhsieh.com/"]')).toBeAttached();
  await expect(page.locator(".tile").first()).toBeAttached();
  w.assertClean();
});

test("every route from routes.json is served and renders", async ({ page, request }) => {
  const routes: string[] = await (await request.get("routes.json")).json();
  expect(routes.length).toBeGreaterThan(15);
  expect(routes).not.toContain("/w/chen-cheng-po-summer-street-scene"); // gated
  for (const r of routes) {
    const res = await request.get(`.${r === "/" ? "/" : r}`);
    expect(res.status(), r).toBe(200);
    const html = await res.text();
    expect(html, r).toContain(`<meta name="golden:route" content="${r}"`);
  }
  const w = watchErrors(page);
  for (const r of routes.filter((x) => x.startsWith("/w/"))) {
    await page.goto(`.${r}`);
    await expect(page.locator(".stage"), r).toBeVisible();
    const marks = await page.locator(".stage svg path, .stage canvas").count();
    expect(marks, r).toBeGreaterThan(0);
  }
  w.assertClean();
});

test("works index, about, lab and 404 render without errors", async ({ page }) => {
  const w = watchErrors(page);
  await page.goto("./works");
  await expect(page.locator(".tile")).toHaveCount(19);
  await page.getByRole("button", { name: /音樂/ }).click();
  await expect(page.locator(".tile")).toHaveCount(4);
  await page.goto("./about");
  await expect(page.locator("#credits")).toBeAttached();
  await page.goto("./lab");
  await expect(page.getByText("不會上傳").first()).toBeVisible();
  w.assertClean();
  // the 404 document itself logs one expected "404" resource error
  const res = await page.goto("./nope/nothing");
  expect(res?.status()).toBe(404);
  await expect(page.getByText("這裡沒有作品")).toBeVisible();
});

test("no horizontal overflow on key routes", async ({ page }) => {
  for (const r of ["./", "./works", "./about", "./lab", "./w/leonardo-mona-lisa", "./w/debussy-reflets-dans-leau"]) {
    await page.goto(r);
    await page.waitForTimeout(400);
    const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    expect(sw, r).toBeLessThanOrEqual(iw);
  }
});
