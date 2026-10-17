import { defineConfig, type Plugin } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ROUTES, routeMeta } from "./src/data/catalog";

const base = process.env.GOLDEN_BASE ?? "/";
const siteUrl = (process.env.GOLDEN_SITE_URL ?? "").replace(/\/+$/, "");

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Emit one prerendered index.html per route (meta only) + routes.json. */
function routePages(): Plugin {
  let outDir = "dist";
  return {
    name: "golden-route-pages",
    apply: "build",
    configResolved(c) {
      outDir = c.build.outDir;
    },
    closeBundle() {
      const shell = readFileSync(join(outDir, "index.html"), "utf8");
      const ogImage = siteUrl ? `${siteUrl}${base}og.png` : `${base}og.png`;
      for (const route of ROUTES) {
        const { title, description } = routeMeta(route);
        const url = siteUrl ? `${siteUrl}${base}${route.replace(/^\//, "")}` : "";
        const html = shell
          .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
          .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(description)}$2`)
          .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(title)}$2`)
          .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(description)}$2`)
          .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${esc(title)}$2`)
          .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${esc(description)}$2`)
          .replace(/(<meta property="og:image" content=")[^"]*(")/, `$1${esc(ogImage)}$2`)
          .replace(/(<meta name="twitter:image" content=")[^"]*(")/, `$1${esc(ogImage)}$2`)
          .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${esc(url)}$2`)
          .replace(/(<meta name="golden:route" content=")[^"]*(")/, `$1${esc(route)}$2`);
        const file = join(outDir, route.replace(/^\//, ""), "index.html");
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, html);
      }
      writeFileSync(join(outDir, "routes.json"), JSON.stringify(ROUTES, null, 2) + "\n");
      // a 404 page for hosts that support it (the SPA renders its NotFound view)
      writeFileSync(join(outDir, "404.html"), shell.replace(/(<meta name="golden:route" content=")[^"]*(")/, "$1/404$2"));
      console.log(`[golden] ✓ ${ROUTES.length} route pages + routes.json (base ${base})`);
    },
  };
}

export default defineConfig({
  base,
  plugins: [svelte(), routePages()],
  build: {
    target: "es2022",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 400,
  },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
  },
});
