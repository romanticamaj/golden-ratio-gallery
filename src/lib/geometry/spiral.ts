/** Golden spirals: quarter-arc (the classic overlay) and true logarithmic. */
import { PHI } from "./phi";
import type { Orientation, Vec } from "./orient";
import type { Rect } from "./space";
import { canonicalArc, canonicalDims, makeMapper, peelCanonical } from "./subdivide";
import { path, polyline } from "./svgpath";

/** Bézier constant for a quarter circle. */
export const KAPPA = 0.5522847498307936;

export interface ArcSeg {
  p0: Vec;
  p1: Vec;
  p2: Vec;
  p3: Vec;
  /** centre and radius in target space (radius valid when the map is isotropic) */
  c: Vec;
}

/** Quarter-arc spiral through `depth` squares of `rect` (aspect space). */
export function arcSpiral(rect: Rect, o: Orientation, depth: number): { segs: ArcSeg[]; d: string } {
  const { L, S } = canonicalDims(rect, o);
  const { squares } = peelCanonical(L, S, depth);
  const map = makeMapper(rect, o);
  const segs: ArcSeg[] = squares.map((sq) => {
    const { p0, p3, c } = canonicalArc(sq);
    const a = { x: p0.x - c.x, y: p0.y - c.y };
    const b = { x: p3.x - c.x, y: p3.y - c.y };
    const p1 = { x: p0.x + KAPPA * b.x, y: p0.y + KAPPA * b.y };
    const p2 = { x: p3.x + KAPPA * a.x, y: p3.y + KAPPA * a.y };
    return { p0: map(p0), p1: map(p1), p2: map(p2), p3: map(p3), c: map(c) };
  });
  const b = path();
  segs.forEach((s, i) => {
    if (i === 0) b.M(s.p0);
    b.C(s.p1, s.p2, s.p3);
  });
  return { segs, d: b.toString() };
}

/** The spiral's eye (limit point), canonical frame, computed by deep peeling. */
function canonicalEye(L: number, S: number): Vec {
  // Intersection of the main diagonal (0,0)→(L,S) with the first remainder's
  // diagonal (L,0)→(S,S). Exact for a golden rectangle; a stable estimate otherwise.
  // Solve t·(L,S) = (L,0) + s·(S−L, S)  →  t = s and t·L = L + t·(S−L)
  const t = L / (2 * L - S);
  return { x: t * L, y: t * S };
}

/** Eye of the spiral for a rect + orientation (same space as rect). */
export function spiralEye(rect: Rect, o: Orientation): Vec {
  const { L, S } = canonicalDims(rect, o);
  return makeMapper(rect, o)(canonicalEye(L, S));
}

/** Analytic eye of a perfect golden rectangle in rect-normalized coords. */
export const EYE_UNIT = PHI ** 2 / (PHI ** 2 + 1); // 0.7236…

/**
 * Sample a logarithmic spiral r(θ) = r0 · g^(−θ/(π/2)) around `center`, starting at
 * `start`, turning clockwise on screen (y down) and shrinking by `growthPerQuarter`
 * every quarter turn. Returns points from outside in.
 */
export function logSpiralPoints(center: Vec, start: Vec, turns: number, growthPerQuarter = PHI, steps = 64): Vec[] {
  const r0 = Math.hypot(start.x - center.x, start.y - center.y);
  const a0 = Math.atan2(start.y - center.y, start.x - center.x);
  const total = turns * 2 * Math.PI;
  const n = Math.max(2, Math.ceil(turns * steps));
  const pts: Vec[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * total;
    const r = r0 * growthPerQuarter ** (-t / (Math.PI / 2));
    pts.push({ x: center.x + r * Math.cos(a0 + t), y: center.y + r * Math.sin(a0 + t) });
  }
  return pts;
}

/** True golden log spiral for a rect: starts at the first square's outer corner, converges to the eye. */
export function logSpiral(rect: Rect, o: Orientation, turns = 4): { points: Vec[]; d: string } {
  const { L, S } = canonicalDims(rect, o);
  const eye = canonicalEye(L, S);
  const map = makeMapper(rect, o);
  // canonical: first arc starts at bottom-left corner (0, S) and turns clockwise
  const pts = logSpiralPoints(eye, { x: 0, y: S }, turns).map(map);
  return { points: pts, d: polyline(pts) };
}
