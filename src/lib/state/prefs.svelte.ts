/** User preferences (per-viewer conveniences only; storage may be unavailable). */
const KEY = "golden:prefs";

type MotionPref = "auto" | "reduce";
interface Stored {
  motion: MotionPref;
  sound: boolean;
}

function load(): Stored {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { motion: "auto", sound: false, ...JSON.parse(raw) };
  } catch {
    /* storage blocked */
  }
  return { motion: "auto", sound: false };
}

const mq = typeof matchMedia !== "undefined" ? matchMedia("(prefers-reduced-motion: reduce)") : null;

class Prefs {
  motion = $state<MotionPref>("auto");
  sound = $state(false);
  systemReduced = $state(mq?.matches ?? false);
  reduced = $derived(this.motion === "reduce" || this.systemReduced);

  constructor() {
    const s = load();
    this.motion = s.motion;
    this.sound = false; // sound is always off on a fresh load (user gesture required)
    mq?.addEventListener("change", (e) => (this.systemReduced = e.matches));
  }
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ motion: this.motion, sound: false }));
    } catch {
      /* ignore */
    }
  }
  toggleMotion() {
    this.motion = this.motion === "reduce" ? "auto" : "reduce";
    this.save();
  }
  toggleSound() {
    this.sound = !this.sound;
  }
}

export const prefs = new Prefs();
