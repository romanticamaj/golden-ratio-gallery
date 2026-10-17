/**
 * "φ-cut 黃金切" page transition: the viewport is subdivided into golden squares;
 * ink panels sweep in along the spiral order, the route swaps underneath, and
 * the panels sweep out toward the eye. Reduced motion → a short cross-fade.
 */
import { gsap, phiStagger } from "./gsap";
import { goldenSubdivide } from "../geometry/subdivide";
import type { Orientation } from "../geometry/orient";

let layer: HTMLDivElement | null = null;

function ensureLayer(): HTMLDivElement {
  if (layer) return layer;
  layer = document.createElement("div");
  layer.className = "phicut";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);
  return layer;
}

export async function phiCut(swap: () => Promise<void>, reduced: boolean, forward = true): Promise<void> {
  const el = ensureLayer();
  const main = document.getElementById("main");
  if (reduced) {
    if (main) await gsap.to(main, { opacity: 0, duration: 0.144, ease: "none" });
    await swap();
    if (main) await gsap.fromTo(main, { opacity: 0 }, { opacity: 1, duration: 0.144, ease: "none" });
    return;
  }
  const W = innerWidth;
  const H = innerHeight;
  const portrait = H > W;
  const o: Orientation = { rotation: portrait ? 90 : 0, flipX: !forward };
  // golden rect that covers the viewport (overscan), then subdivide
  const PHI = 1.618033988749895;
  let rw = W;
  let rh = W / PHI;
  if (portrait) {
    rh = H;
    rw = H / PHI;
    if (rw < W) { rw = W; rh = W * PHI; }
  } else if (rh < H) {
    rh = H;
    rw = H * PHI;
  }
  const rect = { x: (W - rw) / 2, y: (H - rh) / 2, w: rw, h: rh };
  const { squares, rest } = goldenSubdivide(rect, o, 7);
  el.innerHTML = "";
  const panels = [...squares, { x: rest.x, y: rest.y, size: Math.max(rest.w, rest.h) }].map((s) => {
    const d = document.createElement("div");
    d.className = "phicut-panel";
    Object.assign(d.style, {
      left: `${s.x - 0.5}px`,
      top: `${s.y - 0.5}px`,
      width: `${s.size + 1}px`,
      height: `${s.size + 1}px`,
    });
    el.appendChild(d);
    return d;
  });
  el.style.display = "block";
  const offs = phiStagger(panels.length, 0.11);
  const tlIn = gsap.timeline();
  panels.forEach((p, i) =>
    tlIn.fromTo(p, { clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0 0 0 0%)", duration: 0.3, ease: "phi.inOut" }, offs[i]),
  );
  await tlIn;
  await swap();
  const tlOut = gsap.timeline();
  [...panels].reverse().forEach((p, i) =>
    tlOut.to(p, { clipPath: "inset(0 100% 0 0)", duration: 0.3, ease: "phi.inOut" }, offs[i]),
  );
  await tlOut;
  el.style.display = "none";
  el.innerHTML = "";
}
