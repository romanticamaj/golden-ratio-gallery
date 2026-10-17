/** Tiny path builder. Output works for SVG `d` and `new Path2D(d)`. */
import type { Vec } from "./orient";

const f = (v: number) => {
  const r = Math.round(v * 10000) / 10000;
  return Object.is(r, -0) ? "0" : String(r);
};

export class PathBuilder {
  private parts: string[] = [];
  M(p: Vec) {
    this.parts.push(`M${f(p.x)} ${f(p.y)}`);
    return this;
  }
  L(p: Vec) {
    this.parts.push(`L${f(p.x)} ${f(p.y)}`);
    return this;
  }
  C(p1: Vec, p2: Vec, p3: Vec) {
    this.parts.push(`C${f(p1.x)} ${f(p1.y)} ${f(p2.x)} ${f(p2.y)} ${f(p3.x)} ${f(p3.y)}`);
    return this;
  }
  Z() {
    this.parts.push("Z");
    return this;
  }
  toString() {
    return this.parts.join("");
  }
}

export const path = () => new PathBuilder();

export function polyline(points: Vec[], closed = false): string {
  if (!points.length) return "";
  const b = path().M(points[0]);
  for (let i = 1; i < points.length; i++) b.L(points[i]);
  if (closed) b.Z();
  return b.toString();
}

export function rectPath(r: { x: number; y: number; w: number; h: number }): string {
  return polyline(
    [
      { x: r.x, y: r.y },
      { x: r.x + r.w, y: r.y },
      { x: r.x + r.w, y: r.y + r.h },
      { x: r.x, y: r.y + r.h },
    ],
    true,
  );
}

/** Parse a path string into [command, numbers[]] tokens (used by tests and the PNG exporter). */
export function tokenize(d: string): [string, number[]][] {
  const out: [string, number[]][] = [];
  const re = /([MLCZ])([^MLCZ]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) {
    const nums = m[2].trim() ? m[2].trim().split(/[\s,]+/).map(Number) : [];
    out.push([m[1], nums]);
  }
  return out;
}
