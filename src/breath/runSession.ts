import type { SessionEvent } from './timeline.ts';

export type Env = {
  now: () => number;
  set: (fn: () => void, ms: number) => unknown;
  clear: (id: unknown) => void;
};

const realEnv: Env = { now: Date.now, set: (fn, ms) => setTimeout(fn, ms), clear: (id) => clearTimeout(id as never) };

// Fires each event at start + leadMs + e.t. One timer at a time, always aimed at the next event
// from the same start moment, so timing does not drift. Returns a cancel function.
export function runSession(
  events: SessionEvent[],
  onEvent: (e: SessionEvent) => void,
  leadMs = 0,
  env: Env = realEnv,
): () => void {
  const start = env.now() + leadMs;
  let i = 0;
  let id: unknown = null;
  let stopped = false;

  const next = () => {
    if (stopped || i >= events.length) return;
    id = env.set(() => {
      const now = env.now() - start;
      while (!stopped && i < events.length && events[i].t <= now) onEvent(events[i++]);
      next();
    }, Math.max(0, start + events[i].t - env.now()));
  };
  next();

  return () => {
    stopped = true;
    if (id !== null) env.clear(id);
  };
}
