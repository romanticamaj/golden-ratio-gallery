import { expect, type Page } from "@playwright/test";

/** Collect console errors + page errors; call `assertClean()` at the end. */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));
  return {
    errors,
    assertClean: () => expect(errors, errors.join("\n")).toEqual([]),
  };
}

export const stepIndex = (page: Page) =>
  page.locator('.dots [aria-current="step"]').evaluate((el) => [...el.closest("ol")!.querySelectorAll("button")].indexOf(el as HTMLButtonElement));
