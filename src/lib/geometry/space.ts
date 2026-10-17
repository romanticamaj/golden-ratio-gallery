/**
 * Coordinate spaces.
 * - normalized: x, y ∈ [0, 1] of the image (origin top-left). All authored data.
 * - aspect:     u = x · A, v = y, where A = width / height. Squares are square here.
 *               The overlay SVG uses viewBox "0 0 A 1", so it renders aspect space.
 * - pixel:      px = x · W, py = y · H.
 */
import { PHI } from "./phi";
import type { Vec } from "./orient";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const toAspect = (p: Vec, A: number): Vec => ({ x: p.x * A, y: p.y });
export const fromAspect = (p: Vec, A: number): Vec => ({ x: p.x / A, y: p.y });
export const toPixel = (p: Vec, W: number, H: number): Vec => ({ x: p.x * W, y: p.y * H });
export const fromPixel = (p: Vec, W: number, H: number): Vec => ({ x: p.x / W, y: p.y / H });

export const rectToAspect = (r: Rect, A: number): Rect => ({ x: r.x * A, y: r.y, w: r.w * A, h: r.h });
export const rectFromAspect = (r: Rect, A: number): Rect => ({ x: r.x / A, y: r.y, w: r.w / A, h: r.h });
export const rectToPixel = (r: Rect, W: number, H: number): Rect => ({ x: r.x * W, y: r.y * H, w: r.w * W, h: r.h * H });

/**
 * Lock a normalized rect to the golden ratio by deriving h from w.
 * landscape: w_px / h_px = φ  →  h = (w · A) / φ
 * portrait:  h_px / w_px = φ  →  h = w · A · φ
 */
export function lockPhi(r: Rect, A: number, portrait: boolean): Rect {
  const h = portrait ? r.w * A * PHI : (r.w * A) / PHI;
  return { ...r, h };
}

/** Inverse of lockPhi: derive w from h. */
export function lockPhiByHeight(r: Rect, A: number, portrait: boolean): Rect {
  const w = portrait ? r.h / (A * PHI) : (r.h * PHI) / A;
  return { ...r, w };
}

/** Pixel aspect of a normalized rect inside an image of aspect A. */
export function rectAspect(r: Rect, A: number): number {
  return (r.w * A) / r.h;
}

/** Largest golden rect (either orientation) centred inside a W×H box (pixel units). */
export function fitGolden(W: number, H: number, portrait: boolean): Rect {
  const target = portrait ? 1 / PHI : PHI; // w/h
  let w = W;
  let h = W / target;
  if (h > H) {
    h = H;
    w = H * target;
  }
  return { x: (W - w) / 2, y: (H - h) / 2, w, h };
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
