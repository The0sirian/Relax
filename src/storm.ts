// Pure storm timing, so it can be tested.
// `ids` and `bright` (percent) are for a flicker of only some lamps; without them all of them go full.
export type Pulse = { on: number; off: number; ids?: string[]; bright?: number };

// A recording with rain and thunder in one: two players overlap so it never stops.
export const FADE = 3; // seconds
// Volumes of the old and new player, x = 0..1 through the overlap. Rain keeps the same loudness.
export const crossfade = (x: number) => {
  const a = (Math.min(Math.max(x, 0), 1) * Math.PI) / 2;
  return { out: Math.cos(a), in: Math.sin(a) };
};

// Claps whose light is due after `from` and up to `to`, in seconds since the first play started.
// A new round starts every `period` seconds. The light leads its thunder (a loud, near clap by 0.4 s, a far one by more),
// then waits for the speaker.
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

// How long to hold the light back for a speaker that plays late. 	rim is the user's correction in seconds.
export const lightLag = (speakerMs: number, trim: number) => Math.max(0, speakerMs + Math.round(trim * 1000));

// One to three quick flickers. Never more than three in a second, which keeps clear of seizure limits.
export function burst(volume: number, random: () => number = Math.random): Pulse[] {
  const count = 1 + Math.round(random() * (volume > 0.75 ? 2 : 1));
  return Array.from({ length: count }, () => ({ on: 120, off: 220 + Math.round(random() * 90) }));
}

// Two or three of the chosen lamps (all of them if there are fewer), new ones for every clap.
export function cloudLamps(ids: string[], random: () => number = Math.random): string[] {
  const pool = [...ids];
  const count = Math.min(pool.length, 2 + Math.round(random()));
  return Array.from({ length: count }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
}

// Inside the cloud: the flicker jumps from lamp to lamp, near and far. A loud clap gives more jumps,
// and no more than three a second, like `burst`.
export function cloud(ids: string[], volume: number, random: () => number = Math.random): Pulse[] {
  if (!ids.length) return [];
  const loud = Math.min(Math.max((volume - 0.5) * 2, 0), 1);
  const jumps = 3 + Math.round(random() * (1 + loud * 3));
  let last: string[] = [];
  return Array.from({ length: jumps }, () => {
    const fresh = ids.filter((id) => !last.includes(id)); // somewhere else than just now
    const pool = fresh.length ? fresh : [...ids];
    const count = Math.min(pool.length, 1 + Math.round(random() * loud));
    last = Array.from({ length: count }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
    return { ids: last, bright: 30 + Math.round(random() * 70), on: 120, off: 220 + Math.round(random() * 130) };
  });
}

// Accelerometer reading in g; lying still it measures 1. Only a real shake gets this far from it.
export const isShake = (a: { x: number; y: number; z: number }) => Math.abs(Math.hypot(a.x, a.y, a.z) - 1) > 0.7;
