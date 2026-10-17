import { test, expect } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { watchErrors } from "./helpers";

const photo = fileURLToPath(new URL("../fixtures/test-photo.jpg", import.meta.url));

test("lab: local photo, zero network after upload, keyboard rotate, PNG export", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "download flow tested on desktop");
  const w = watchErrors(page);
  await page.goto("./lab");
  await page.waitForLoadState("networkidle");
  const requests: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith("blob:") && !r.url().startsWith("data:")) requests.push(r.url());
  });
  await page.locator('[data-testid="lab-file"]').setInputFiles(photo);
  await expect(page.locator(".stage canvas")).toBeVisible();
  await expect(page.locator(".ovl path").first()).toBeAttached();
  await page.locator("body").click({ position: { x: 5, y: 300 } });
  await page.keyboard.press("]");
  await page.keyboard.press("]");
  await expect(page.locator(".row .mono").first()).toHaveText("2°");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.locator('[data-testid="lab-export"]').click()]);
  expect(dl.suggestedFilename()).toMatch(/^golden-.*\.png$/);
  const file = await dl.path();
  const { readFileSync } = await import("node:fs");
  const buf = readFileSync(file!);
  expect(buf.subarray(1, 4).toString()).toBe("PNG");
  expect(buf.readUInt32BE(16)).toBe(1200); // width
  expect(buf.readUInt32BE(20)).toBe(800); // height
  expect(requests, requests.join("\n")).toEqual([]);
  w.assertClean();
});
