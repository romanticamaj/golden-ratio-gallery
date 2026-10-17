import { describe, expect, it } from "vitest";
import { WORKS, ROUTES, getWork } from "../../src/data/catalog";
import { works as source, reserveWorks } from "../../src/data/works";
import { buildGroups } from "../../src/lib/overlay/shapes";

const inUnit = (v: number, slack = 0.12) => v >= -slack && v <= 1 + slack;

describe("catalog data", () => {
  it("publishes 19 works with unique ids, excluding gated + reserve", () => {
    const ids = WORKS.map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain("chen-cheng-po-summer-street-scene");
    for (const r of reserveWorks) expect(ids).not.toContain(r.id);
    expect(WORKS.length).toBe(source.filter((w) => !w.gated).length);
    expect(ROUTES).toContain("/w/hokusai-great-wave");
  });

  it("every image work names a licence, credit and source", () => {
    for (const w of WORKS.filter((x) => x.image)) {
      expect(w.image!.license.length, w.id).toBeGreaterThan(5);
      expect(w.image!.license, w.id).not.toMatch(/unknown/i);
      expect(w.image!.credit.length, w.id).toBeGreaterThan(5);
      expect(w.image!.sourcePage, w.id).toMatch(/^https:\/\//);
    }
  });

  it("every step references existing layers; verdict step is last", () => {
    for (const w of WORKS) {
      for (const s of w.steps) for (const id of s.show) expect(w.layerIds, `${w.id}: ${id}`).toContain(id);
      expect(w.steps[w.steps.length - 1].verdict, w.id).toBe(true);
      expect(w.steps.every((s) => s.titleZh && s.titleEn), w.id).toBe(true);
    }
  });

  it("overlay coordinates are normalized and render to valid paths", () => {
    for (const w of WORKS) {
      for (const o of w.overlays) {
        const nums = Object.entries(o).filter(([k, v]) => typeof v === "number" && !["rotation", "subdivisions", "r"].includes(k));
        for (const [k, v] of nums) expect(inUnit(v as number), `${w.id}.${o.id}.${k}=${v}`).toBe(true);
      }
      for (const f of w.focalPoints) expect(inUnit(f.x, 0) && inUnit(f.y, 0), w.id).toBe(true);
      const A = w.image ? w.image.width / w.image.height : w.canvasAspect;
      for (const g of buildGroups(w.overlays, w.focalPoints, A)) for (const p of g.prims) expect(p.d, `${w.id}.${g.id}`).toMatch(/^M[-0-9.]/);
    }
  });

  it("music works carry no lyrics or recordings, and cite an analysis", () => {
    for (const w of WORKS.filter((x) => x.music)) {
      expect(w.music!.sourceNote.length, w.id).toBeGreaterThan(20);
      expect(JSON.stringify(w), w.id).not.toMatch(/\.(mp3|wav|ogg|m4a)\b/i);
    }
    expect(getWork("teng-yu-hsien-bang-chhun-hong")!.music!.sourceNote).toMatch(/DO NOT quote/);
  });
});
