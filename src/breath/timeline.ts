import { type BreathType, cyclesFor, phasesOf } from './plan.ts';
import { tapTimes } from './taps.ts';

export type Phase = 'in' | 'holdIn' | 'out' | 'holdOut';
export type SessionEvent =
  | { t: number; kind: 'phase'; phase: Phase }
  | { t: number; kind: 'tap' }
  | { t: number; kind: 'end' };

const MIN_GAP = 5; // ms; taps closer than this are merged
export const DOUBLE_MS = 150; // a quick second tap after a breath: stop, a pause follows

export function buildTimeline(type: BreathType, bpm: number, minutes: number) {
  const p = phasesOf(type, bpm);
  const cycleMs = p.inMs + p.holdInMs + p.outMs + p.holdOutMs;
  const cycles = cyclesFor(minutes, cycleMs);
  const inTaps = tapTimes(p.inMs);
  const outTaps = tapTimes(p.outMs);
  const events: SessionEvent[] = [];
  let lastTap = -Infinity;
  const tap = (t: number) => {
    if (t - lastTap < MIN_GAP) return; // end of one phase meets start of the next
    lastTap = t;
    events.push({ t, kind: 'tap' });
  };

  for (let c = 0; c < cycles; c++) {
    let t = c * cycleMs;
    const steps: [Phase, number, number[]][] = [
      ['in', p.inMs, inTaps],
      ['holdIn', p.holdInMs, []],
      ['out', p.outMs, outTaps],
      ['holdOut', p.holdOutMs, []],
    ];
    for (const [i, [phase, len, taps]] of steps.entries()) {
      if (len > 0) {
        events.push({ t, kind: 'phase', phase });
        taps.forEach((o) => tap(t + o));
        const next = steps[i + 1];
        if (taps.length && next && next[1] > DOUBLE_MS) tap(t + len + DOUBLE_MS);
      }
      t += len;
    }
  }
  const totalMs = cycles * cycleMs;
  events.push({ t: totalMs, kind: 'end' });
  // Same moment: phase first, then tap, then end.
  const rank = { phase: 0, tap: 1, end: 2 };
  events.sort((a, b) => a.t - b.t || rank[a.kind] - rank[b.kind]);
  return { events, totalMs };
}
