import { describe, expect, it } from "vitest";
import {
  ALL_ORIENTATIONS,
  EYE_UNIT,
  INV_PHI,
  PHI,
  GOLDEN_ANGLE_DEG,
  arcSpiral,
  compose,
  fib,
  fibRatios,
  fromAspect,
  fromPixel,
  goldenRooms,
  goldenSubdivide,
  goldenTriangles,
  lockPhi,
  lockPhiByHeight,
  logSpiralPoints,
  mapUnit,
  orientationKey,
  phiGrid,
  rectAspect,
  spiralEye,
  thirdsGrid,
  toAspect,
  toPixel,
  tokenize,
  unmapUnit,
  type Orientation,
  type Rect,
} from "../../src/lib/geometry";

const EPS = 1e-9;
const golden = (o: Orientation, scale = 1, x = 0, y = 0): Rect =>
  o.rotation === 90 || o.rotation === 270 ? { x, y, w: scale, h: scale * PHI } : { x, y, w: scale * PHI, h: scale };

describe("phi", () => {
  it("satisfies φ² = φ + 1 and 1/φ = φ − 1", () => {
    expect(PHI * PHI).toBeCloseTo(PHI + 1, 12);
    expect(1 / PHI).toBeCloseTo(PHI - 1, 12);
    expect(INV_PHI).toBeCloseTo(0.6180339887, 10);
  });
  it("Fibonacci ratios converge to φ", () => {
    expect(fib(10)).toBe(55);
    const r = fibRatios(25);
    expect(Math.abs(r[24].value - PHI)).toBeLessThan(1e-9);
    // alternating over/under
    expect(r[1].value).toBeGreaterThan(PHI);
    expect(r[2].value).toBeLessThan(PHI);
  });
  it("golden angle is 360/φ²", () => {
    expect(GOLDEN_ANGLE_DEG).toBeCloseTo(137.50776405, 7);
  });
});

describe("orientations (D4)", () => {
  it("has 8 distinct orientations", () => {
    const p = { x: 0.1, y: 0.3 };
    const keys = new Set(ALL_ORIENTATIONS.map((o) => { const q = mapUnit(p, o); return `${q.x.toFixed(6)},${q.y.toFixed(6)}`; }));
    expect(keys.size).toBe(8);
  });
  it("unmap ∘ map = identity for all 8", () => {
    for (const o of ALL_ORIENTATIONS) {
      const p = { x: 0.237, y: 0.811 };
      const q = unmapUnit(mapUnit(p, o), o);
      expect(q.x).toBeCloseTo(p.x, 12);
      expect(q.y).toBeCloseTo(p.y, 12);
    }
  });
  it("flip∘flip = identity and rotate⁴ = identity", () => {
    const flip: Orientation = { rotation: 0, flipX: true };
    expect(orientationKey(compose(flip, flip))).toBe("0");
    const r90: Orientation = { rotation: 90, flipX: false };
    let acc: Orientation = { rotation: 0, flipX: false };
    for (let i = 0; i < 4; i++) acc = compose(acc, r90);
    expect(orientationKey(acc)).toBe("0");
  });
});

describe("goldenSubdivide", () => {
  for (const o of ALL_ORIENTATIONS) {
    const rect = golden(o, 2, 0.3, 0.1);
    const depth = 9;
    const { squares, rest } = goldenSubdivide(rect, o, depth);
    it(`[${orientationKey(o)}] gives ${depth} squares that are square, geometric, inside and disjoint`, () => {
      expect(squares).toHaveLength(depth);
      for (let i = 0; i < squares.length; i++) {
        const s = squares[i];
        expect(s.x).toBeGreaterThanOrEqual(rect.x - EPS);
        expect(s.y).toBeGreaterThanOrEqual(rect.y - EPS);
        expect(s.x + s.size).toBeLessThanOrEqual(rect.x + rect.w + EPS);
        expect(s.y + s.size).toBeLessThanOrEqual(rect.y + rect.h + EPS);
        if (i > 0) expect(s.size / squares[i - 1].size).toBeCloseTo(1 / PHI, 9);
        for (let j = 0; j < i; j++) {
          const t = squares[j];
          const ox = Math.min(s.x + s.size, t.x + t.size) - Math.max(s.x, t.x);
          const oy = Math.min(s.y + s.size, t.y + t.size) - Math.max(s.y, t.y);
          expect(ox <= EPS || oy <= EPS).toBe(true);
        }
      }
    });
    it(`[${orientationKey(o)}] squares + remainder tile the rectangle exactly`, () => {
      const area = squares.reduce((a, s) => a + s.size * s.size, 0) + rest.w * rest.h;
      expect(area).toBeCloseTo(rect.w * rect.h, 9);
      // the remainder is again golden
      expect(Math.max(rest.w, rest.h) / Math.min(rest.w, rest.h)).toBeCloseTo(PHI, 6);
    });
  }
  it("canonical first square is on the left, then top", () => {
    const { squares } = goldenSubdivide({ x: 0, y: 0, w: PHI, h: 1 }, { rotation: 0, flipX: false }, 2);
    expect(squares[0]).toMatchObject({ x: 0, y: 0, size: 1 });
    expect(squares[1].x).toBeCloseTo(1, 12);
    expect(squares[1].y).toBeCloseTo(0, 12);
  });
  it("largest square goes to the side named by rotation", () => {
    const sideOf = (o: Orientation) => {
      const r = golden(o);
      const s = goldenSubdivide(r, o, 1).squares[0];
      if (s.x < EPS && s.y < EPS && s.size === r.w && r.h > r.w) return "top";
      if (Math.abs(s.y + s.size - r.h) < EPS && r.h > r.w) return "bottom";
      if (s.x < EPS && r.w > r.h) return "left";
      return "right";
    };
    expect(sideOf({ rotation: 0, flipX: false })).toBe("left");
    expect(sideOf({ rotation: 90, flipX: false })).toBe("top");
    expect(sideOf({ rotation: 180, flipX: false })).toBe("right");
    expect(sideOf({ rotation: 270, flipX: false })).toBe("bottom");
    expect(sideOf({ rotation: 0, flipX: true })).toBe("right");
  });
});

describe("spiral", () => {
  for (const o of ALL_ORIENTATIONS) {
    const rect = golden(o, 1.3, 0.05, 0.02);
    const { segs, d } = arcSpiral(rect, o, 10);
    it(`[${orientationKey(o)}] arcs are C0 and C1 continuous`, () => {
      for (let i = 1; i < segs.length; i++) {
        const a = segs[i - 1];
        const b = segs[i];
        expect(Math.hypot(a.p3.x - b.p0.x, a.p3.y - b.p0.y)).toBeLessThan(1e-9);
        const t1 = { x: a.p3.x - a.p2.x, y: a.p3.y - a.p2.y };
        const t2 = { x: b.p1.x - b.p0.x, y: b.p1.y - b.p0.y };
        const cross = t1.x * t2.y - t1.y * t2.x;
        const dot = t1.x * t2.x + t1.y * t2.y;
        expect(Math.abs(cross) / (Math.hypot(t1.x, t1.y) * Math.hypot(t2.x, t2.y))).toBeLessThan(1e-9);
        expect(dot).toBeGreaterThan(0);
      }
    });
    it(`[${orientationKey(o)}] converges to the eye`, () => {
      const eye = spiralEye(rect, o);
      const last = segs[segs.length - 1].p3;
      const lastSide = rect.w > rect.h ? rect.h * PHI ** -9 : rect.w * PHI ** -9;
      expect(Math.hypot(last.x - eye.x, last.y - eye.y)).toBeLessThan(lastSide * 1.5);
      expect(tokenize(d)[0][0]).toBe("M");
    });
  }
  it("eye sits on the main diagonal and the remainder diagonal (analytic 0.7236)", () => {
    const o: Orientation = { rotation: 0, flipX: false };
    const eye = spiralEye({ x: 0, y: 0, w: PHI, h: 1 }, o);
    expect(eye.x / PHI).toBeCloseTo(EYE_UNIT, 9);
    expect(eye.y).toBeCloseTo(EYE_UNIT, 9);
    // on TL→BR diagonal
    expect(eye.y / (eye.x / PHI)).toBeCloseTo(1, 9);
    // on (φ,0)→(1,1) diagonal of the first remainder
    const s = eye.y;
    expect(eye.x).toBeCloseTo(PHI + s * (1 - PHI), 9);
  });
  it("matches the authored eye conventions for all 4 rotations", () => {
    const k = EYE_UNIT;
    const cases: [Orientation, number, number][] = [
      [{ rotation: 0, flipX: false }, k, k],
      [{ rotation: 180, flipX: false }, 1 - k, 1 - k],
      [{ rotation: 90, flipX: false }, 1 - k, k],
      [{ rotation: 270, flipX: false }, k, 1 - k],
      [{ rotation: 270, flipX: true }, 1 - k, 1 - k],
    ];
    for (const [o, ex, ey] of cases) {
      const r = golden(o);
      const e = spiralEye(r, o);
      expect(e.x / r.w).toBeCloseTo(ex, 9);
      expect(e.y / r.h).toBeCloseTo(ey, 9);
    }
  });
  it("log spiral shrinks by φ per quarter turn", () => {
    const c = { x: 0, y: 0 };
    const pts = logSpiralPoints(c, { x: 1, y: 0 }, 1, PHI, 64);
    const q = pts[16];
    expect(Math.hypot(q.x, q.y)).toBeCloseTo(1 / PHI, 9);
  });
});

describe("spaces", () => {
  it("normalized ⇄ aspect ⇄ pixel round-trips", () => {
    const A = 1.475;
    const p = { x: 0.3141, y: 0.5926 };
    const a = fromAspect(toAspect(p, A), A);
    expect(a.x).toBeCloseTo(p.x, 12);
    const px = fromPixel(toPixel(p, 3790, 2570), 3790, 2570);
    expect(px.x).toBeCloseTo(p.x, 12);
    expect(px.y).toBeCloseTo(p.y, 12);
  });
  it("lockPhi derives golden rects for landscape and portrait", () => {
    const A = 0.671;
    const land = lockPhi({ x: 0, y: 0, w: 0.5, h: 0 }, A, false);
    expect(rectAspect(land, A)).toBeCloseTo(PHI, 12);
    const port = lockPhi({ x: 0, y: 0, w: 0.3, h: 0 }, A, true);
    expect(1 / rectAspect(port, A)).toBeCloseTo(PHI, 12);
    const back = lockPhiByHeight(port, A, true);
    expect(back.w).toBeCloseTo(0.3, 12);
  });
});

describe("grids", () => {
  const r = { x: 0, y: 0, w: 1, h: 1 };
  it("φ grid lines at 0.381966… / 0.618034…", () => {
    const g = phiGrid(r, "v");
    expect(g[0][0].x).toBeCloseTo(0.3819660113, 9);
    expect(g[1][0].x).toBeCloseTo(0.6180339887, 9);
  });
  it("thirds at 1/3, 2/3", () => {
    const g = thirdsGrid(r, "h");
    expect(g[0][0].y).toBeCloseTo(1 / 3, 12);
    expect(g[1][0].y).toBeCloseTo(2 / 3, 12);
  });
  it("golden triangle legs are perpendicular to the diagonal", () => {
    const [[a, b], [c, d]] = goldenTriangles({ x: 0, y: 0, w: PHI, h: 1 });
    const dot = (b.x - a.x) * (d.x - c.x) + (b.y - a.y) * (d.y - c.y);
    expect(Math.abs(dot)).toBeLessThan(1e-12);
  });
});

describe("mosaic", () => {
  it("tiles cover each room exactly with no overlap, sizes decreasing in spiral order", () => {
    const rooms = goldenRooms(19, 5, 2);
    expect(rooms).toHaveLength(4);
    const items = rooms.flat().filter((t) => t.item >= 0).map((t) => t.item);
    expect(items).toEqual(Array.from({ length: 19 }, (_, i) => i));
    for (const tiles of rooms) {
      const area = tiles.reduce((a, t) => a + t.w * t.h, 0);
      expect(area).toBeCloseTo(1, 9);
      for (let i = 1; i < tiles.length - 1; i++) expect(tiles[i].w).toBeLessThan(tiles[i - 1].w);
      for (let i = 0; i < tiles.length; i++)
        for (let j = 0; j < i; j++) {
          const s = tiles[i];
          const t = tiles[j];
          const ox = Math.min(s.x + s.w, t.x + t.w) - Math.max(s.x, t.x);
          const oy = Math.min(s.y + s.h, t.y + t.h) - Math.max(s.y, t.y);
          expect(ox <= 1e-9 || oy <= 1e-9).toBe(true);
        }
    }
  });
});

describe("svgpath", () => {
  it("rounds to 4 dp and tokenizes", () => {
    const { d } = arcSpiral({ x: 0, y: 0, w: PHI, h: 1 }, { rotation: 0, flipX: false }, 3);
    const toks = tokenize(d);
    expect(toks.map((t) => t[0]).join("")).toBe("MCCC");
    for (const [, nums] of toks) for (const n of nums) expect(Math.round(n * 1e4) / 1e4).toBe(n);
  });
});
