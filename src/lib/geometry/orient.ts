/**
 * The 8 placements of a golden spiral = the dihedral group D4 acting on the
 * canonical construction.
 *
 * CANONICAL: landscape golden rectangle, first (largest) square on the LEFT,
 * squares peeled clockwise (left → top → right → bottom …), so the eye sits at
 * (0.7236, 0.7236) of the rectangle.
 *
 * `rotation` = which side the first square ends up on after rotating the
 * canonical figure clockwise: 0 = left, 90 = top, 180 = right, 270 = bottom.
 * `flipX` then mirrors the result horizontally (x → 1 − x).
 * 0/180 produce landscape rectangles, 90/270 portrait ones.
 */
export type Rotation = 0 | 90 | 180 | 270;
export interface Orientation {
  rotation: Rotation;
  flipX: boolean;
}
export interface Vec {
  x: number;
  y: number;
}

export const ROTATIONS: Rotation[] = [0, 90, 180, 270];
export const ALL_ORIENTATIONS: Orientation[] = ROTATIONS.flatMap((rotation) => [
  { rotation, flipX: false },
  { rotation, flipX: true },
]);

/** Map a point of the unit square (canonical frame) to the oriented frame. */
export function mapUnit(p: Vec, o: Orientation): Vec {
  let x: number;
  let y: number;
  switch (o.rotation) {
    case 90:
      x = 1 - p.y;
      y = p.x;
      break;
    case 180:
      x = 1 - p.x;
      y = 1 - p.y;
      break;
    case 270:
      x = p.y;
      y = 1 - p.x;
      break;
    default:
      x = p.x;
      y = p.y;
  }
  return { x: o.flipX ? 1 - x : x, y };
}

/** Inverse of mapUnit. */
export function unmapUnit(p: Vec, o: Orientation): Vec {
  const x = o.flipX ? 1 - p.x : p.x;
  const y = p.y;
  switch (o.rotation) {
    case 90:
      return { x: y, y: 1 - x };
    case 180:
      return { x: 1 - x, y: 1 - y };
    case 270:
      return { x: 1 - y, y: x };
    default:
      return { x, y };
  }
}

/** Compose: apply `a`, then `b`. Returns the single equivalent orientation. */
export function compose(a: Orientation, b: Orientation): Orientation {
  const probe = [
    { x: 0.1, y: 0.2 },
    { x: 0.7, y: 0.3 },
  ];
  const target = probe.map((p) => mapUnit(mapUnit(p, a), b));
  const hit = ALL_ORIENTATIONS.find((o) =>
    probe.every((p, i) => {
      const q = mapUnit(p, o);
      return Math.abs(q.x - target[i].x) < 1e-12 && Math.abs(q.y - target[i].y) < 1e-12;
    }),
  );
  if (!hit) throw new Error("compose: not in D4");
  return hit;
}

/** Is the canonical (landscape) frame turned to portrait by this orientation? */
export function isPortrait(o: Orientation): boolean {
  return o.rotation === 90 || o.rotation === 270;
}

/** Next orientation in a fixed cycle through all 8 (for "cycle" buttons). */
export function nextOrientation(o: Orientation): Orientation {
  const i = ALL_ORIENTATIONS.findIndex((q) => q.rotation === o.rotation && q.flipX === o.flipX);
  return ALL_ORIENTATIONS[(i + 1) % ALL_ORIENTATIONS.length];
}

export function orientationKey(o: Orientation): string {
  return `${o.rotation}${o.flipX ? "f" : ""}`;
}
