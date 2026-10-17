/**
 * Golden subdivision: peel squares off a (golden) rectangle in spiral order.
 * Works in ASPECT space (where squares are square). See orient.ts for the
 * canonical frame (first square left, then top, right, bottom …).
 */
import { mapUnit, isPortrait, type Orientation, type Vec } from "./orient";
import type { Rect } from "./space";

export type Side = "left" | "top" | "right" | "bottom";
const ORDER: Side[] = ["left", "top", "right", "bottom"];

export interface Square {
  index: number;
  x: number;
  y: number;
  size: number;
  /** side of the remaining rectangle the square was cut from (canonical frame) */
  side: Side;
}

interface CanonSquare {
  x: number;
  y: number;
  s: number;
  side: Side;
}

/** Peel `depth` squares in the canonical frame (0,0,L,S). Returns squares + remainder. */
export function peelCanonical(L: number, S: number, depth: number): { squares: CanonSquare[]; rest: Rect } {
  let r: Rect = { x: 0, y: 0, w: L, h: S };
  const squares: CanonSquare[] = [];
  for (let i = 0; i < depth; i++) {
    const side = ORDER[i % 4];
    const s = Math.min(r.w, r.h);
    if (s <= 0) break;
    switch (side) {
      case "left":
        squares.push({ x: r.x, y: r.y, s, side });
        r = { x: r.x + s, y: r.y, w: r.w - s, h: r.h };
        break;
      case "top":
        squares.push({ x: r.x, y: r.y, s, side });
        r = { x: r.x, y: r.y + s, w: r.w, h: r.h - s };
        break;
      case "right":
        squares.push({ x: r.x + r.w - s, y: r.y, s, side });
        r = { x: r.x, y: r.y, w: r.w - s, h: r.h };
        break;
      case "bottom":
        squares.push({ x: r.x, y: r.y + r.h - s, s, side });
        r = { x: r.x, y: r.y, w: r.w, h: r.h - s };
        break;
    }
  }
  return { squares, rest: r };
}

/** Canonical frame dimensions for a target rect + orientation. */
export function canonicalDims(rect: Rect, o: Orientation): { L: number; S: number } {
  return isPortrait(o) ? { L: rect.h, S: rect.w } : { L: rect.w, S: rect.h };
}

/** Build the point mapper canonical(L×S) → target rect (aspect space). */
export function makeMapper(rect: Rect, o: Orientation): (p: Vec) => Vec {
  const { L, S } = canonicalDims(rect, o);
  return (p: Vec) => {
    const u = mapUnit({ x: L ? p.x / L : 0, y: S ? p.y / S : 0 }, o);
    return { x: rect.x + u.x * rect.w, y: rect.y + u.y * rect.h };
  };
}

function mapSquare(sq: CanonSquare, map: (p: Vec) => Vec, index: number): Square {
  const a = map({ x: sq.x, y: sq.y });
  const b = map({ x: sq.x + sq.s, y: sq.y + sq.s });
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { index, x, y, size: Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)), side: sq.side };
}

/**
 * goldenSubdivide(rect, orientation, depth) → squares in spiral order (largest first),
 * in the same space as `rect` (use aspect space so squares are square).
 */
export function goldenSubdivide(rect: Rect, o: Orientation, depth: number): { squares: Square[]; rest: Rect } {
  const { L, S } = canonicalDims(rect, o);
  const { squares, rest } = peelCanonical(L, S, depth);
  const map = makeMapper(rect, o);
  const a = map({ x: rest.x, y: rest.y });
  const b = map({ x: rest.x + rest.w, y: rest.y + rest.h });
  return {
    squares: squares.map((sq, i) => mapSquare(sq, map, i)),
    rest: { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) },
  };
}

/** Quarter-arc data for each canonical square: start, end, centre (canonical frame). */
export function canonicalArc(sq: { x: number; y: number; s: number; side: Side }): { p0: Vec; p3: Vec; c: Vec } {
  const { x, y, s } = sq;
  switch (sq.side) {
    case "left":
      return { p0: { x, y: y + s }, p3: { x: x + s, y }, c: { x: x + s, y: y + s } };
    case "top":
      return { p0: { x, y }, p3: { x: x + s, y: y + s }, c: { x, y: y + s } };
    case "right":
      return { p0: { x: x + s, y }, p3: { x, y: y + s }, c: { x, y } };
    case "bottom":
      return { p0: { x: x + s, y: y + s }, p3: { x, y }, c: { x: x + s, y } };
  }
}
