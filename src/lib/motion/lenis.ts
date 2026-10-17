/** Lenis smooth scroll, desktop + fine pointer + motion allowed only, driven by gsap.ticker. */
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "./gsap";

let lenis: Lenis | null = null;
let tick: ((t: number) => void) | null = null;

export function wantsSmooth(reduced: boolean): boolean {
  return !reduced && matchMedia("(hover: hover) and (pointer: fine)").matches && innerWidth >= 1024;
}

export function startLenis(): Lenis {
  if (lenis) return lenis;
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  tick = (t: number) => lenis?.raf(t * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export function stopLenis() {
  if (!lenis) return;
  if (tick) gsap.ticker.remove(tick);
  lenis.destroy();
  lenis = null;
  tick = null;
  document.documentElement.classList.remove("lenis", "lenis-smooth");
}

export const getLenis = () => lenis;

/** Scroll to a y (or element) via Lenis when active, natively otherwise. */
export function scrollToY(y: number, immediate = false) {
  if (immediate) {
    window.scrollTo({ top: y, behavior: "instant" });
    lenis?.scrollTo(y, { immediate: true, force: true });
    return;
  }
  if (lenis) lenis.scrollTo(y, { duration: 0.987, easing: (t) => 1 - Math.pow(1 - t, 3), force: true });
  else window.scrollTo({ top: y, behavior: "smooth" });
}
