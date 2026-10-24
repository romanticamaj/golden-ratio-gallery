/**
 * Turn authored overlays (normalized image coords) into drawable primitives in
 * ASPECT space (viewBox 0 0 A 1). Shared by the stage SVG, edit mode and the
 * Lab / edit PNG exporters (via Path2D).
 */
import type { Overlay } from "../../data/catalog";
import { arcSpiral, goldenSubdivide, phiGrid, rectAspect, rectPath, path, polyline, spiralEye, thirdsGrid, pentagram, PHI, type Orientation, type Rect, type Vec } from "../geometry";

export type Kind = "frame" | "squares" | "spiral" | "phi" | "thirds" | "lines" | "marks" | "focal";
export type Enter = "draw" | "pop" | "fade";

export interface Prim {
  d: string;
  kind: Kind;
  enter: Enter;
  seq?: number;
  dashed?: boolean;
  faint?: boolean;
  /** circles/points: centre (aspect) for transform-origin */
  c?: Vec;
}
export interface Label {
  x: number; // normalized 0..1 of the stage width
  y: number;
  zh?: string;
  en?: string;
  tick?: boolean;
  align?: "left" | "right" | "center";
  below?: boolean;
}
export interface Group {
  id: string;
  kind: Kind;
  prims: Prim[];
  labels: Label[];
  eye?: Vec;
}

export interface FocalPoint {
  x: number;
  y: number;
  labelZh: string;
  labelEn: string;
}

const circlePath = (c: Vec, rx: number, ry = rx) =>
  `M${(c.x - rx).toFixed(4)} ${c.y.toFixed(4)}a${rx.toFixed(4)} ${ry.toFixed(4)} 0 1 0 ${(2 * rx).toFixed(4)} 0a${rx.toFixed(4)} ${ry.toFixed(4)} 0 1 0 ${(-2 * rx).toFixed(4)} 0`;

const fullRect = { x: 0, y: 0, w: 1, h: 1 };

function aspectRect(o: { x?: number; y?: number; w?: number; h?: number }, A: number): Rect {
  return { x: (o.x ?? 0) * A, y: o.y ?? 0, w: (o.w ?? 1) * A, h: o.h ?? 1 };
}

function orientOf(o: { rotation?: number; flipX?: boolean }): Orientation {
  const r = (o.rotation ?? 0) as Orientation["rotation"];
  return { rotation: r, flipX: !!o.flipX };
}

function labelFor(x: number, y: number, zh?: string, en?: string, below = false): Label {
  return { x, y, zh, en, align: x > 0.72 ? "right" : x < 0.12 ? "left" : "center", below };
}

export function overlayGroup(ov: Overlay, A: number): Group {
  switch (ov.type) {
    case "goldenRect": {
      const r = aspectRect(ov, A);
      const o = orientOf(ov);
      const { squares } = goldenSubdivide(r, o, ov.subdivisions ?? 5);
      const ratio = rectAspect({ x: ov.x, y: ov.y, w: ov.w, h: ov.h }, A);
      const rr = ratio < 1 ? 1 / ratio : ratio;
      return {
        id: ov.id,
        kind: "squares",
        prims: [
          { d: rectPath(r), kind: "frame", enter: "draw" },
          ...squares.map((s, i) => ({
            d: rectPath({ x: s.x, y: s.y, w: s.size, h: s.size }),
            kind: "squares" as Kind,
            enter: "draw" as Enter,
            seq: i,
          })),
        ],
        labels: [{ x: (r.x + 0.01) / A, y: r.y + 0.012, zh: `1 : ${rr.toFixed(3)}`, tick: true, align: "left", below: true }],
      };
    }
    case "spiral": {
      const r = aspectRect(ov, A);
      const o = orientOf(ov);
      const { d } = arcSpiral(r, o, 10);
      const eye = spiralEye(r, o);
      const { squares } = goldenSubdivide(r, o, 6);
      return {
        id: ov.id,
        kind: "spiral",
        eye,
        prims: [
          ...squares.map((s, i) => ({ d: rectPath({ x: s.x, y: s.y, w: s.size, h: s.size }), kind: "spiral" as Kind, enter: "fade" as Enter, faint: true, seq: i })),
          { d, kind: "spiral", enter: "draw" },
          { d: circlePath(eye, 0.008), kind: "spiral", enter: "pop", c: eye },
        ],
        labels: [],
      };
    }
    case "phiGrid":
    case "thirdsGrid": {
      const r = aspectRect(ov, A);
      const axes = ov.axes ?? "both";
      const segs = ov.type === "phiGrid" ? phiGrid(r, axes) : thirdsGrid(r, axes);
      const kind: Kind = ov.type === "phiGrid" ? "phi" : "thirds";
      const fr = ov.type === "phiGrid" ? ["0.382", "0.618"] : ["⅓", "⅔"];
      const labels: Label[] = [];
      segs.forEach(([a, b], i) => {
        const vertical = Math.abs(a.x - b.x) < 1e-9;
        const t = fr[i % 2];
        if (vertical) labels.push({ x: a.x / A, y: kind === "phi" ? b.y - 0.02 : a.y + 0.02, zh: t, tick: true, align: "center" });
        else labels.push({ x: kind === "phi" ? b.x / A - 0.012 : a.x / A + 0.012, y: a.y, zh: t, tick: true, align: kind === "phi" ? "right" : "left" });
      });
      return {
        id: ov.id,
        kind,
        prims: segs.map(([a, b], i) => ({ d: polyline([a, b]), kind, enter: "draw" as Enter, seq: i, dashed: kind === "thirds" })),
        labels,
      };
    }
    case "rect": {
      const r = aspectRect(ov, A);
      return {
        id: ov.id,
        kind: "frame",
        prims: [{ d: rectPath(r), kind: "frame", enter: "draw" }],
        labels: ov.labelZh || ov.labelEn ? [{ x: (r.x + r.w / 2) / A, y: r.y + r.h + 0.012, zh: ov.labelZh, en: ov.labelEn, align: "center", below: true }] : [],
      };
    }
    case "line": {
      const a = { x: ov.x1 * A, y: ov.y1 };
      const b = { x: ov.x2 * A, y: ov.y2 };
      const prims: Prim[] = [{ d: polyline([a, b]), kind: "lines", enter: "draw", dashed: ov.dashed }];
      const labels: Label[] = [];
      if (ov.phiMarks) {
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const n = { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
        const tk = 0.018;
        [0.381966, 0.618034].forEach((t, i) => {
          const p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
          prims.push({ d: polyline([{ x: p.x - n.x * tk, y: p.y - n.y * tk }, { x: p.x + n.x * tk, y: p.y + n.y * tk }]), kind: "lines", enter: "draw", seq: i + 1 });
          labels.push({ x: (p.x + n.x * tk * 2.2) / A, y: p.y + n.y * tk * 2.2, zh: i ? "0.618" : "0.382", tick: true, align: p.x / A > 0.5 ? "right" : "left" });
        });
        // end caps
        for (const p of [a, b]) prims.push({ d: polyline([{ x: p.x - n.x * tk * 0.6, y: p.y - n.y * tk * 0.6 }, { x: p.x + n.x * tk * 0.6, y: p.y + n.y * tk * 0.6 }]), kind: "lines", enter: "draw" });
      }
      if (ov.labelZh || ov.labelEn) {
        const horizontal = Math.abs(a.y - b.y) < Math.abs(a.x - b.x);
        const lx = horizontal ? Math.min(Math.max(a.x, b.x), A) / A - 0.015 : (a.x + b.x) / 2 / A;
        const ly = horizontal ? a.y - 0.012 : Math.min(a.y, b.y) + 0.02;
        labels.push({ x: horizontal ? Math.min(lx, 0.98) : lx, y: ly, zh: ov.labelZh, en: ov.labelEn, align: horizontal ? "right" : lx > 0.7 ? "right" : "left" });
      }
      return { id: ov.id, kind: "lines", prims, labels };
    }
    case "circle": {
      const c = { x: ov.cx * A, y: ov.cy };
      const r = ov.r * A;
      return {
        id: ov.id,
        kind: "marks",
        prims: [{ d: circlePath(c, r), kind: "marks", enter: "draw", c }],
        labels: ov.labelZh || ov.labelEn ? [labelFor(ov.cx, ov.cy + r + 0.014, ov.labelZh, ov.labelEn, true)] : [],
      };
    }
    case "point": {
      const c = { x: ov.x * A, y: ov.y };
      return {
        id: ov.id,
        kind: "marks",
        prims: [
          { d: circlePath(c, 0.016), kind: "marks", enter: "draw", c },
          { d: circlePath(c, 0.0035), kind: "marks", enter: "pop", c },
        ],
        labels: ov.labelZh || ov.labelEn ? [labelFor(ov.x, ov.y + 0.03, ov.labelZh, ov.labelEn, true)] : [],
      };
    }
    case "pentagram": {
      const pts = pentagram(ov.cx * A, ov.cy, ov.r, ov.rotation ?? -90);
      return { id: ov.id, kind: "marks", prims: [{ d: polyline(pts, true), kind: "marks", enter: "draw" }], labels: [] };
    }
  }
}

export function focalGroup(points: FocalPoint[], A: number): Group {
  const prims: Prim[] = [];
  const labels: Label[] = [];
  points.forEach((p, i) => {
    const c = { x: p.x * A, y: p.y };
    prims.push({ d: circlePath(c, 0.024), kind: "focal", enter: "draw", c, seq: i });
    const k = 0.012;
    prims.push({
      d: path().M({ x: c.x - k, y: c.y }).L({ x: c.x + k, y: c.y }).M({ x: c.x, y: c.y - k }).L({ x: c.x, y: c.y + k }).toString(),
      kind: "focal",
      enter: "pop",
      c,
      seq: i,
    });
    labels.push(labelFor(p.x, p.y - 0.034, p.labelZh, p.labelEn));
  });
  return { id: "focal", kind: "focal", prims, labels };
}

export function buildGroups(overlays: Overlay[], focal: FocalPoint[], A: number): Group[] {
  const gs = overlays.map((o) => overlayGroup(o, A));
  // A focal point sitting on a labelled point/circle overlay would draw the same label twice.
  const marked = overlays.flatMap((o) => (o.type === "point" ? [{ x: o.x, y: o.y }] : o.type === "circle" ? [{ x: o.cx, y: o.cy }] : []));
  const rest = focal.filter((f) => !marked.some((m) => Math.abs(m.x - f.x) < 0.02 && Math.abs(m.y - f.y) < 0.02));
  if (rest.length) gs.push(focalGroup(rest, A));
  return gs;
}

export const KIND_LABEL: Record<Kind, { zh: string; en: string }> = {
  frame: { zh: "畫框", en: "Frame" },
  squares: { zh: "切分", en: "Squares" },
  spiral: { zh: "螺旋", en: "Spiral" },
  phi: { zh: "φ 網格", en: "φ grid" },
  thirds: { zh: "三分法", en: "Thirds" },
  lines: { zh: "線", en: "Lines" },
  marks: { zh: "標記", en: "Marks" },
  focal: { zh: "焦點", en: "Focal points" },
};

export { PHI, fullRect };
