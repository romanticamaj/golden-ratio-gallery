/** Composition grids: φ grid, thirds, diagonals, golden triangles, armature. */
import { INV_PHI, INV_PHI2, PHI } from "./phi";
import type { Vec } from "./orient";
import type { Rect } from "./space";

export type Seg = [Vec, Vec];
export type Axes = "both" | "v" | "h";

function gridLines(r: Rect, fr: number[], axes: Axes): Seg[] {
  const out: Seg[] = [];
  if (axes !== "h")
    for (const t of fr) out.push([{ x: r.x + r.w * t, y: r.y }, { x: r.x + r.w * t, y: r.y + r.h }]);
  if (axes !== "v")
    for (const t of fr) out.push([{ x: r.x, y: r.y + r.h * t }, { x: r.x + r.w, y: r.y + r.h * t }]);
  return out;
}

export const PHI_FRACTIONS = [INV_PHI2, INV_PHI]; // 0.381966…, 0.618033…
export const THIRD_FRACTIONS = [1 / 3, 2 / 3];

export const phiGrid = (r: Rect, axes: Axes = "both") => gridLines(r, PHI_FRACTIONS, axes);
export const thirdsGrid = (r: Rect, axes: Axes = "both") => gridLines(r, THIRD_FRACTIONS, axes);

/** Interpolate between thirds (t=0) and φ (t=1) — for the "slide from thirds" animation. */
export const blendedGrid = (r: Rect, t: number, axes: Axes = "both") =>
  gridLines(
    r,
    THIRD_FRACTIONS.map((a, i) => a + (PHI_FRACTIONS[i] - a) * t),
    axes,
  );

/** Main diagonals. baroque = bottom-left → top-right; sinister = top-left → bottom-right. */
export function diagonals(r: Rect, kind: "baroque" | "sinister" | "both"): Seg[] {
  const tl = { x: r.x, y: r.y };
  const tr = { x: r.x + r.w, y: r.y };
  const bl = { x: r.x, y: r.y + r.h };
  const br = { x: r.x + r.w, y: r.y + r.h };
  const out: Seg[] = [];
  if (kind !== "sinister") out.push([bl, tr]);
  if (kind !== "baroque") out.push([tl, br]);
  return out;
}

/** Foot of the perpendicular from p onto segment a-b. */
export function foot(p: Vec, a: Vec, b: Vec): Vec {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy);
  return { x: a.x + t * dx, y: a.y + t * dy };
}

/** Golden triangles: one diagonal plus perpendiculars from the two other corners. */
export function goldenTriangles(r: Rect, flip = false): Seg[] {
  const tl = { x: r.x, y: r.y };
  const tr = { x: r.x + r.w, y: r.y };
  const bl = { x: r.x, y: r.y + r.h };
  const br = { x: r.x + r.w, y: r.y + r.h };
  if (!flip) return [[bl, tr], [tl, foot(tl, bl, tr)], [br, foot(br, bl, tr)]];
  return [[tl, br], [tr, foot(tr, tl, br)], [bl, foot(bl, tl, br)]];
}

/** The 14-line "harmonic armature" (diagonals + reciprocal diagonals + mid-lines). */
export function armature(r: Rect): Seg[] {
  const p = (x: number, y: number) => ({ x: r.x + r.w * x, y: r.y + r.h * y });
  return [
    [p(0, 0), p(1, 1)],
    [p(0, 1), p(1, 0)],
    [p(0, 0), p(0.5, 1)],
    [p(0.5, 1), p(1, 0)],
    [p(0, 1), p(0.5, 0)],
    [p(0.5, 0), p(1, 1)],
    [p(0, 0), p(1, 0.5)],
    [p(1, 0.5), p(0, 1)],
    [p(1, 0), p(0, 0.5)],
    [p(0, 0.5), p(1, 1)],
    [p(0.5, 0), p(0.5, 1)],
    [p(0, 0.5), p(1, 0.5)],
    [p(0, 0), p(1, 0.5)],
    [p(0, 1), p(1, 0.5)],
  ];
}

/** Regular pentagram vertices (star order) around (cx, cy), radius r, rotation in degrees. */
export function pentagram(cx: number, cy: number, r: number, rotationDeg = -90): Vec[] {
  const pts: Vec[] = [];
  for (let i = 0; i < 5; i++) {
    const a = ((rotationDeg + i * 144) * Math.PI) / 180;
    pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  }
  return pts;
}

/** In a regular pentagram, diagonal / side of the inner pentagon chain is φ. */
export const PENTAGRAM_RATIO = PHI;
