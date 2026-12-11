// Pure storm timing, so it can be tested.
export type Pulse = { on: number; off: number };

// Seconds between claps for each step of the "how often" slider.
export const OFTEN = [
  { name: 'Very rare', gap: [45, 90] },
  { name: 'Rare', gap: [25, 55] },
  { name: 'Now and then', gap: [12, 35] },
  { name: 'Often', gap: [8, 20] },
  { name: 'Storm', gap: [5, 12] },
] as const;

// Lightning arrives before its thunder: a loud (near) clap follows quickly, a quiet (far) one later.
// `hit` is where the clap sits inside its recording; `volume` runs from 0.5 to 1.
export function timing(volume: number, hit: number): { flash: number; sound: number } {
  const delay = 400 + (1 - volume) * 4800;
  const flash = Math.max(300, hit - delay); // 300 ms head start for the real lights
  return { flash, sound: flash + delay - hit };
}

// How long to hold the light back for a speaker that plays late. 	rim is the user's correction in seconds.
export const lightLag = (speakerMs: number, trim: number) => Math.max(0, speakerMs + Math.round(trim * 1000));

// One to three quick flickers. Never more than three in a second, which keeps clear of seizure limits.
export function burst(volume: number, random: () => number = Math.random): Pulse[] {
  const count = 1 + Math.round(random() * (volume > 0.75 ? 2 : 1));
  return Array.from({ length: count }, () => ({ on: 120, off: 220 + Math.round(random() * 90) }));
}

// Accelerometer reading in g; lying still it measures 1. Only a real shake gets this far from it.
export const isShake = (a: { x: number; y: number; z: number }) => Math.abs(Math.hypot(a.x, a.y, a.z) - 1) > 0.7;
