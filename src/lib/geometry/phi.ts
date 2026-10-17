/** φ and friends. Pure, no DOM. */
export const PHI = (1 + Math.sqrt(5)) / 2; // 1.6180339887498948…
export const INV_PHI = PHI - 1; // 0.6180339887…  (= 1/φ)
export const INV_PHI2 = 1 - INV_PHI; // 0.3819660112…  (= 1/φ²)
/** 360° / φ² — the golden angle. */
export const GOLDEN_ANGLE_DEG = 360 * INV_PHI2; // 137.50776405…
export const GOLDEN_ANGLE_RAD = (GOLDEN_ANGLE_DEG * Math.PI) / 180;
/** The constant as a string, for typing it out digit by digit. */
export const PHI_DIGITS = "1.6180339887498948482";

/** fib(0)=0, fib(1)=1, fib(2)=1, fib(3)=2 … */
export function fib(n: number): number {
  let a = 0;
  let b = 1;
  for (let i = 0; i < n; i++) [a, b] = [b, a + b];
  return a;
}

/** First `count` Fibonacci numbers starting 1, 1, 2, 3 … */
export function fibSeq(count: number): number[] {
  return Array.from({ length: count }, (_, i) => fib(i + 1));
}

/** Ratios F(n+1)/F(n) for n = 1..count — converges to φ. */
export function fibRatios(count: number): { num: number; den: number; value: number }[] {
  return Array.from({ length: count }, (_, i) => {
    const den = fib(i + 1);
    const num = fib(i + 2);
    return { num, den, value: num / den };
  });
}

/** Relative deviation of a ratio from φ (sign-less). */
export function phiDeviation(ratio: number): number {
  const r = ratio < 1 ? 1 / ratio : ratio;
  return Math.abs(r - PHI) / PHI;
}

/** Round to `dp` decimals (default 4). */
export function round(v: number, dp = 4): number {
  const k = 10 ** dp;
  return Math.round(v * k) / k;
}
