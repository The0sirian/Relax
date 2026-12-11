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

// A recording with rain and thunder in one: two players overlap so it never stops.
export const FADE = 3; // seconds
// Volumes of the old and new player, x = 0..1 through the overlap. Rain keeps the same loudness.
export const crossfade = (x: number) => {
  const a = (Math.min(Math.max(x, 0), 1) * Math.PI) / 2;
  return { out: Math.cos(a), in: Math.sin(a) };
};

// Claps whose light is due after `from` and up to `to`, in seconds since the first play started.
// A new round starts every `period` seconds. The light leads its thunder like in `timing`, then waits for the speaker.
export function dueClaps<T extends { t: number; strength: number }>(claps: T[], from: number, to: number, period: number, lag = 0): T[] {
  const due: T[] = [];
  const first = Math.max(0, Math.floor(from / period) - 1);
  for (let k = first; k <= Math.floor(to / period) + 1; k++) {
    for (const c of claps) {
      if (c.t >= period) continue; // never reached: the next round has taken over
      const at = k * period + c.t - (0.4 + (1 - loudness(c.strength)) * 4.8) + lag;
      if (at > from && at <= to) due.push(c);
    }
  }
  return due;
}
// The marker's strength (0..1) on the 0.5..1 scale the lights use.
export const loudness = (strength: number) => 0.5 + 0.5 * Math.min(Math.max(strength, 0), 1);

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
