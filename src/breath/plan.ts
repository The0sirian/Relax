export type BreathType = 'regular' | 'relax' | 'box' | '478';
export type Phases = { inMs: number; holdInMs: number; outMs: number; holdOutMs: number };

export const TYPES: BreathType[] = ['regular', 'relax', 'box', '478'];

// in : hold : out : hold
const RATIO: Record<BreathType, [number, number, number, number]> = {
  regular: [1, 0, 1, 0],
  relax: [4, 0, 6, 0],
  box: [1, 1, 1, 1],
  '478': [4, 7, 8, 0],
};

const LABEL: Record<BreathType, string> = { regular: 'Regular', relax: 'Relax', box: 'Box', '478': '4-7-8' };
const DEFAULT_BPM: Record<BreathType, number> = { regular: 6, relax: 5, box: 4, '478': 60 / 19 };

export const labelOf = (t: BreathType) => LABEL[t];
export const defaultBpm = (t: BreathType) => DEFAULT_BPM[t];

export function phasesOf(t: BreathType, bpm: number): Phases {
  const [a, b, c, d] = RATIO[t];
  const cycle = 60000 / bpm;
  // 4-7-8 gets 2 s on top of its counts, so the end of the out-breath is clear.
  // Regular and Relax get a short rest after each breath (up to 1.5 s, at most 15% of the cycle).
  const rest = t === 'regular' || t === 'relax' ? Math.min(1500, cycle * 0.15) : 0;
  const unit = (cycle - 2 * rest) / (a + b + c + d);
  return { inMs: a * unit, holdInMs: b * unit + rest, outMs: c * unit, holdOutMs: d * unit + rest + (t === '478' ? 2000 : 0) };
}

export function cyclesFor(minutes: number, cycleMs: number): number {
  return Math.max(1, Math.round((minutes * 60000) / cycleMs));
}
