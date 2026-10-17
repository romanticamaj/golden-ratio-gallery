/**
 * A tiny WebAudio synth — generated tones only. No samples, no recordings, no lyrics.
 * Created lazily on a user gesture; everything stops on route change / tab hide.
 */
const PHI = 1.618033988749895;
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let live: AudioScheduledSourceNode[] = [];
let raf = 0;

function audio(): { ctx: AudioContext; out: GainNode } {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.6;
    // a small feedback-delay "room"
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.233;
    const fb = ctx.createGain();
    fb.gain.value = 0.28;
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    master.connect(ctx.destination);
    master.connect(delay);
    delay.connect(fb).connect(delay);
    delay.connect(wet).connect(ctx.destination);
    document.addEventListener("visibilitychange", () => document.hidden && stopAllSound());
  }
  if (ctx.state === "suspended") void ctx.resume();
  return { ctx, out: master! };
}

function tone(freq: number, at: number, dur: number, gain: number, type: OscillatorType = "sine", attack = 0.02) {
  const { ctx, out } = audio();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(gain, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + dur + 0.05);
  live.push(o);
  o.onended = () => (live = live.filter((n) => n !== o));
}

/** A struck "bell": fundamental + inharmonic partials at φ ratios. */
export function bell(freq: number, at?: number, gain = 0.18) {
  const { ctx } = audio();
  const t = at ?? ctx.currentTime;
  tone(freq, t, 2.6, gain, "sine", 0.005);
  tone(freq * PHI, t, 1.8, gain * 0.45, "sine", 0.005);
  tone(freq * PHI * PHI, t, 1.1, gain * 0.2, "sine", 0.005);
}

/** UI tick: a 618 Hz blip (−24 dB). */
export function uiTick(eye = false) {
  try {
    const { ctx } = audio();
    tone(eye ? 1000 / PHI * 2 : 618, ctx.currentTime, eye ? 0.9 : 0.09, 0.063, "sine", 0.002);
  } catch {
    /* audio unavailable */
  }
}

export interface SonifySection {
  start: number;
  end: number;
}

/**
 * Structure playback: compress the piece to `seconds`, a soft pad per section
 * (different pitch each), a bell at each golden point. `onProgress(0..1)` is
 * driven by audioCtx.currentTime. Returns a stop function.
 */
export function playStructure(
  total: number,
  sections: SonifySection[],
  goldenBars: number[],
  onProgress: (p: number) => void,
  seconds = 21,
): () => void {
  stopAllSound();
  const { ctx } = audio();
  const t0 = ctx.currentTime + 0.08;
  const scale = seconds / total;
  // pentatonic-ish pad roots per section
  const roots = [220, 246.94, 293.66, 329.63, 196, 261.63];
  sections.forEach((s, i) => {
    const at = t0 + (s.start - 1) * scale;
    const dur = Math.max(0.6, (s.end - s.start + 1) * scale);
    const f = roots[i % roots.length];
    tone(f, at, dur + 0.6, 0.07, "triangle", Math.min(0.8, dur / 3));
    tone(f * 1.5, at, dur + 0.6, 0.035, "sine", Math.min(0.8, dur / 3));
  });
  goldenBars.forEach((b) => bell(659.25, t0 + b * scale, 0.2));
  const end = t0 + seconds;
  const loop = () => {
    const p = Math.min(1, Math.max(0, (ctx.currentTime - t0) / seconds));
    onProgress(p);
    if (ctx.currentTime < end) raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return stopAllSound;
}

/** φ-interval demo: f, f·φ (folded into the octave) vs a just fifth (3:2). */
export function phiChord(base = 261.63) {
  const { ctx } = audio();
  const t = ctx.currentTime + 0.05;
  for (const r of [1, PHI, PHI * PHI / 2]) tone(base * r, t, 2.4, 0.08, "sine", 0.05);
  for (const r of [1, 1.5]) tone(base * r, t + 2.8, 2.4, 0.08, "sine", 0.05);
}

/** Fibonacci rhythm: clicks grouped 2-3-5-8. */
export function fibRhythm() {
  const { ctx } = audio();
  let t = ctx.currentTime + 0.05;
  for (const g of [2, 3, 5, 8]) {
    for (let i = 0; i < g; i++) {
      tone(i === 0 ? 880 : 440, t, 0.08, i === 0 ? 0.16 : 0.07, "square", 0.002);
      t += 0.144;
    }
    t += 0.144;
  }
}

export function stopAllSound() {
  cancelAnimationFrame(raf);
  for (const n of live) {
    try {
      n.stop();
    } catch {
      /* already stopped */
    }
  }
  live = [];
}
