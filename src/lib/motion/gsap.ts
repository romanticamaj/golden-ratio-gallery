/** Register GSAP plugins + the φ eases once. */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { CustomEase } from "gsap/CustomEase";
import { SplitText } from "gsap/SplitText";
import { Flip } from "gsap/Flip";
import { Observer } from "gsap/Observer";

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, CustomEase, SplitText, Flip, Observer);

CustomEase.create("phi.out", "M0,0 C0.236,0.618 0.382,1 1,1");
CustomEase.create("phi.inOut", "M0,0 C0.618,0 0.382,1 1,1");
CustomEase.create("phi.in", "M0,0 C0.618,0 1,0.382 1,1");
CustomEase.create("ink", "M0,0 C0.16,0.84 0.3,1.015 0.55,1.012 0.75,1.008 0.9,1 1,1");

ScrollTrigger.config({ ignoreMobileResize: true });
gsap.defaults({ ease: "phi.out" });

/** Fibonacci durations, seconds. */
export const DUR = { 1: 0.089, 2: 0.144, 3: 0.233, 4: 0.377, 5: 0.61, 6: 0.987, 7: 1.597 } as const;

/** Accelerating stagger: each next delay = previous / φ. Returns cumulative offsets. */
export function phiStagger(n: number, first = 0.233): number[] {
  const out: number[] = [];
  let t = 0;
  let d = first;
  for (let i = 0; i < n; i++) {
    out.push(t);
    t += d;
    d /= 1.618033988749895;
  }
  return out;
}

export { gsap, ScrollTrigger, DrawSVGPlugin, CustomEase, SplitText, Flip, Observer };

declare global {
  interface Window {
    __gsapActive?: () => number;
  }
}
if (typeof window !== "undefined") {
  window.__gsapActive = () => gsap.globalTimeline.getChildren(true, true, false).filter((t) => t.isActive()).length;
}
