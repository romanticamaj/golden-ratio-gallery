import type { Kind } from "./shapes";
export type LayerMode = "auto" | "on" | "off";
export interface LayerPrefs {
  modes: Partial<Record<Kind, LayerMode>>;
  opacity: number; // 0..1
  color: string; // --ov-accent; "" = auto (gold on dark art, deep ochre on light art)
  weight: number;
}
export const defaultLayerPrefs = (): LayerPrefs => ({ modes: {}, opacity: 1, color: "", weight: 1.25 });

export function stageClasses(p: LayerPrefs): string {
  return Object.entries(p.modes)
    .filter(([, m]) => m && m !== "auto")
    .map(([k, m]) => `${m}-${k}`)
    .join(" ");
}
export function stageVars(p: LayerPrefs): string {
  return `--ov-opacity:${p.opacity};${p.color ? `--ov-accent:${p.color};` : ""}--ov-weight-n:${p.weight};`;
}
