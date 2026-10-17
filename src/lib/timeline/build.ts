/**
 * Data → one master GSAP timeline per work, with a label per step
 * ("step-0" … "step-N" = END state of each step). Every input method
 * (scroll scrub, tap/swipe, keyboard, scrubber, ?step deep link) only moves
 * this timeline.
 *
 * Elements are found by `[data-ov="<layer id>"]` inside `root` (SVG groups and
 * their HTML labels share the id). Inside a group, `[data-enter]` prims decide
 * how they enter: draw (DrawSVG), pop (scale), fade.
 */
import { gsap, phiStagger } from "../motion/gsap";

export const SEG = 1.6; // seconds of timeline per step

export interface TLStep {
  show: string[];
  focus?: { x: number; y: number; zoom: number };
  params?: Record<string, number>;
}

export interface BuildOptions {
  root: HTMLElement;
  steps: TLStep[];
  camera?: HTMLElement | null;
  params?: { state: Record<string, number>; initial: Record<string, number> };
}

export interface Built {
  tl: gsap.core.Timeline;
  labels: string[];
  labelTime: (k: number) => number;
  /** continuous step position f (k + fraction) → the timeline time */
  timeAt: (f: number) => number;
}

const MAX_ZOOM = 2.6;

function cameraFor(f?: { x: number; y: number; zoom: number }) {
  if (!f) return { s: 1, tx: 0, ty: 0 };
  const s = Math.min(MAX_ZOOM, Math.max(1, f.zoom));
  const lim = ((s - 1) / 2) * 100;
  const tx = Math.max(-lim, Math.min(lim, (0.5 - f.x) * s * 100));
  const ty = Math.max(-lim, Math.min(lim, (0.5 - f.y) * s * 100));
  return { s, tx, ty };
}

export function buildDissection(opts: BuildOptions): Built {
  const { root, steps, camera, params } = opts;
  const byId = new Map<string, Element[]>();
  root.querySelectorAll<Element>("[data-ov]").forEach((el) => {
    const id = el.getAttribute("data-ov")!;
    if (!byId.has(id)) byId.set(id, []);
    byId.get(id)!.push(el);
  });
  const all = [...byId.values()].flat();
  gsap.set(all, { autoAlpha: 0 });
  const drawEls = root.querySelectorAll("[data-ov] [data-enter='draw']:not(.dashed) .draw");
  if (drawEls.length) gsap.set(drawEls, { drawSVG: "0%" });
  const popEls = root.querySelectorAll("[data-ov] [data-enter='pop']");
  if (popEls.length) gsap.set(popEls, { scale: 0, autoAlpha: 0, transformOrigin: "50% 50%" });
  const fadeEls = root.querySelectorAll("[data-ov] [data-enter='fade'], [data-ov] [data-enter='draw'].dashed");
  if (fadeEls.length) gsap.set(fadeEls, { autoAlpha: 0 });

  const tl = gsap.timeline({ paused: true, defaults: { ease: "phi.out", immediateRender: false } });
  const labels: string[] = [];
  const cam = { s: 1, tx: 0, ty: 0 };
  const applyCam = () => {
    if (!camera) return;
    camera.style.transform = `translate(${cam.tx}%, ${cam.ty}%) scale(${cam.s})`;
    camera.style.setProperty("--cam", String(cam.s)); // strokes + labels counter-scale
  };
  applyCam();
  const pState = params ? { ...params.initial } : null;
  if (params) Object.assign(params.state, params.initial);

  let prev = new Set<string>();
  steps.forEach((step, k) => {
    const pos = k * SEG;
    const cur = new Set(step.show.filter((id) => byId.has(id)));
    const exits = [...prev].filter((id) => !cur.has(id));
    const enters = [...cur].filter((id) => !prev.has(id));

    if (exits.length) tl.to(exits.flatMap((id) => byId.get(id)!), { autoAlpha: 0, duration: 0.377, ease: "phi.in" }, pos);

    enters.forEach((id, gi) => {
      const els = byId.get(id)!;
      const groups = els.filter((e) => e instanceof SVGElement);
      const labelsEls = els.filter((e) => !(e instanceof SVGElement));
      const t0 = pos + 0.2 + gi * 0.144;
      if (groups.length) tl.fromTo(groups, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.233 }, t0);
      const prims = groups.flatMap((g) => [...g.querySelectorAll<SVGGElement>("[data-enter]")]);
      const kind = groups[0]?.getAttribute("data-kind");
      // sequence order
      const seqs = [...new Set(prims.map((p) => Number(p.dataset.seq ?? 0)))].sort((a, b) => a - b);
      const offs = phiStagger(seqs.length, kind === "squares" ? 0.233 : 0.144);
      prims.forEach((p) => {
        const si = seqs.indexOf(Number(p.dataset.seq ?? 0));
        const at = t0 + (offs[si] ?? 0);
        const enter = p.dataset.enter;
        const isSpiral = kind === "spiral" && !p.classList.contains("faint");
        if (enter === "draw" && !p.classList.contains("dashed")) {
          const dur = isSpiral ? 1.2 : kind === "squares" ? 0.377 : 0.61;
          tl.fromTo(p.querySelectorAll(".draw"), { drawSVG: "0%" }, { drawSVG: "100%", duration: dur, ease: isSpiral ? "phi.inOut" : "phi.out" }, at);
        } else if (enter === "pop") {
          tl.fromTo(p, { scale: 0, autoAlpha: 0, transformOrigin: "50% 50%" }, { scale: 1, autoAlpha: 1, transformOrigin: "50% 50%", duration: 0.377, ease: "ink" }, at + (isSpiral || kind === "spiral" ? 1.1 : 0.3));
        } else {
          tl.fromTo(p, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.377 }, at);
        }
      });
      if (labelsEls.length)
        tl.fromTo(labelsEls, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.377, stagger: 0.055 }, t0 + (kind === "spiral" ? 1 : 0.45));
      // HTML-only layers (e.g. generative controls)
      if (!groups.length && !labelsEls.length) tl.fromTo(els, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.377 }, t0);
    });

    if (camera) {
      const c = cameraFor(step.focus);
      tl.to(cam, { ...c, duration: 0.987, ease: "phi.inOut", onUpdate: applyCam }, pos);
    }
    if (params && pState && step.params) {
      tl.to(pState, {
        ...step.params,
        duration: SEG * 0.9,
        ease: "phi.inOut",
        onUpdate: () => Object.assign(params.state, pState),
      }, pos);
    }
    // keep the segment length constant
    tl.to({}, { duration: SEG }, pos);
    const label = `step-${k}`;
    tl.addLabel(label, pos + SEG);
    labels.push(label);
    prev = cur;
  });

  const labelTime = (k: number) => tl.labels[`step-${Math.max(0, Math.min(steps.length - 1, k))}`] ?? 0;
  const timeAt = (f: number) => Math.max(0, Math.min(tl.duration(), f * SEG));
  return { tl, labels, labelTime, timeAt };
}
