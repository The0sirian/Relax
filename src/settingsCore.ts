import { type BreathType, TYPES, defaultBpm } from './breath/plan.ts';

export type Strength = 'soft' | 'light' | 'medium' | 'heavy' | 'rigid';
export type FlowerStyle = 'petals' | 'rings' | 'aurora' | 'cloud';
export type Settings = { minutes: number; bpm: number; type: BreathType; strength: Strength; flower: FlowerStyle; notify: boolean; times: number[] };

export const STRENGTHS: Strength[] = ['soft', 'light', 'medium', 'heavy', 'rigid'];
export const FLOWERS: FlowerStyle[] = ['petals', 'rings', 'aurora', 'cloud'];
// 'petals' and 'aurora' are the saved ids; people see them as Flower and Glow.
const NAMES: Partial<Record<FlowerStyle, string>> = { petals: 'flower', aurora: 'glow' };
export const flowerName = (f: FlowerStyle) => NAMES[f] ?? f;
export const MINUTES = [1, 2, 3, 5, 10, 15, 20];
export const BPM_MIN = 2;
export const BPM_MAX = 12;

export const DEFAULTS: Settings = { minutes: 5, bpm: defaultBpm('regular'), type: 'regular', strength: 'medium', flower: 'petals', notify: false, times: [20 * 60] };

// Anything missing or out of range falls back to the default for that field.
export function parseSettings(raw: unknown): Settings {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const type = TYPES.includes(o.type as BreathType) ? (o.type as BreathType) : DEFAULTS.type;
  const minutes = MINUTES.includes(o.minutes as number) ? (o.minutes as number) : DEFAULTS.minutes;
  const bpm =
    typeof o.bpm === 'number' && Number.isFinite(o.bpm) && o.bpm >= BPM_MIN && o.bpm <= BPM_MAX
      // whole numbers only, except 4-7-8's own default (3.16) which keeps its exact counts
      ? o.bpm === defaultBpm(type) ? o.bpm : Math.round(o.bpm)
      : defaultBpm(type);
  const saved = o.strength === 'strong' ? 'heavy' : o.strength; // 'strong' was the old name for heavy
  const strength = STRENGTHS.includes(saved as Strength) ? (saved as Strength) : DEFAULTS.strength;
  const style = o.flower === 'bloom' ? 'cloud' : o.flower; // Bloom was merged into Cloud
  const flower = FLOWERS.includes(style as FlowerStyle) ? (style as FlowerStyle) : DEFAULTS.flower;
  const notify = o.notify === true;
  // reminder times, in minutes after midnight
  const times = Array.isArray(o.times)
    ? o.times.filter((t): t is number => Number.isInteger(t) && t >= 0 && t < 1440)
    : DEFAULTS.times;
  return { minutes, bpm, type, strength, flower, notify, times };
}
