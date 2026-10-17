/** Generated image manifest (src/gen/images.json via scripts/build-images.mjs). May be empty. */
import { BASE } from "../router.svelte";
import type { Work } from "../data/catalog";

export interface ImageEntry {
  width: number;
  height: number;
  widths: number[];
  lqip: string;
  dominant: string;
}

const files = import.meta.glob<Record<string, ImageEntry>>("../gen/images.json", { eager: true, import: "default" });
export const MANIFEST: Record<string, ImageEntry> = Object.values(files)[0] ?? {};

export const imageOf = (id: string): ImageEntry | undefined => MANIFEST[id];

/** Aspect (w/h) of a work's stage: real image if present, else the authored size, else the canvas. */
export function aspectOf(w: Work): number {
  const m = imageOf(w.id);
  if (m) return m.width / m.height;
  if (w.image) return w.image.width / w.image.height;
  return w.canvasAspect;
}

export function srcset(id: string, ext: "avif" | "webp"): string {
  const m = imageOf(id);
  if (!m) return "";
  return m.widths.map((w) => `${BASE}art/${id}-${w}.${ext} ${w}w`).join(", ");
}

export function fallbackSrc(id: string): string {
  const m = imageOf(id);
  if (!m) return "";
  const w = m.widths.find((x) => x >= 960) ?? m.widths[m.widths.length - 1];
  return `${BASE}art/${id}-${w}.webp`;
}
