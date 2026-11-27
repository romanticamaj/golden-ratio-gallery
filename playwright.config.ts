import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";

// Chromium is pre-installed at /opt/pw-browsers (PLAYWRIGHT_BROWSERS_PATH); never `playwright install` there.
const CHROME = process.env.PW_CHROMIUM ?? "/opt/pw-browsers/chromium";
const launchOptions = existsSync(CHROME) ? { executablePath: CHROME } : {};
const PORT = Number(process.env.E2E_PORT ?? 4174);

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  fullyParallel: false,
  workers: 2,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}/golden/`,
    trace: "off",
  },
  projects: [
    { name: "desktop", testIgnore: /reduced-motion/, use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, launchOptions } },
    {
      name: "mobile",
      testIgnore: /reduced-motion/,
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, launchOptions },
    },
    {
      name: "reduced",
      testMatch: /reduced-motion\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, contextOptions: { reducedMotion: "reduce" }, launchOptions },
    },
  ],
  // The built site is served under /golden/ exactly like the main site mounts it.
  webServer: {
    command: `npm run build && node scripts/serve-dist.mjs ${PORT}`,
    url: `http://localhost:${PORT}/golden/`,
    env: { GOLDEN_BASE: "/golden/" },
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
