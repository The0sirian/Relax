import assert from 'node:assert';
import { DOUBLE_MS, buildTimeline } from '../src/breath/timeline.ts';
import { defaultBpm } from '../src/breath/plan.ts';

// A tap exactly on a boundary belongs to both neighbouring phases.
const phaseAt = (events, t, inclusive) => {
  let cur = 'in';
  for (const e of events) if (e.kind === 'phase' && (inclusive ? e.t <= t : e.t < t)) cur = e.phase;
  return cur;
};
const inAny = (events, t) => ['in', 'out'].includes(phaseAt(events, t, false)) || ['in', 'out'].includes(phaseAt(events, t, true));
const count = (ev, ph) => ev.filter((e) => e.kind === 'phase' && e.phase === ph).length;

for (const [type, bpm, min] of [['regular', 6, 1], ['box', 4, 1], ['relax', 5, 1], ['478', defaultBpm('478'), 1], ['box', 10, 1]]) {
  const { events, totalMs } = buildTimeline(type, bpm, min);
  const taps = events.filter((e) => e.kind === 'tap').map((e) => e.t);
  assert.ok(taps.length > 0, `${type} has taps`);
  taps.slice(1).forEach((t, i) => assert.ok(t - taps[i] >= 5, `${type} taps ${taps[i]} ${t}`));
  // the only taps inside a hold are the second one of a double tap
  const double = (t) => taps.some((u) => Math.abs(t - u - DOUBLE_MS) < 1e-6);
  taps.forEach((t) => assert.ok(inAny(events, t) || double(t), `${type} tap ${t} inside a hold`));
  assert.deepEqual(events.map((e) => e.t), [...events.map((e) => e.t)].sort((a, b) => a - b), `${type} sorted`);
  const last = events[events.length - 1];
  assert.equal(last.kind, 'end');
  assert.equal(last.t, totalMs);
}

let r = buildTimeline('regular', 6, 1);
assert.equal(r.totalMs, 60000);
assert.equal(count(r.events, 'in'), 6);
assert.equal(count(r.events, 'out'), 6);
assert.equal(count(r.events, 'holdIn'), 6); // the rest after each in-breath
assert.equal(count(r.events, 'holdOut'), 6);

r = buildTimeline('box', 4, 1);
assert.equal(count(r.events, 'holdIn'), 4);
assert.equal(count(r.events, 'holdOut'), 4);

r = buildTimeline('478', defaultBpm('478'), 1);
assert.equal(count(r.events, 'in'), 3);
assert.equal(count(r.events, 'holdOut'), 0);
assert.ok(Math.abs(r.totalMs - 57000) < 1e-6);

r = buildTimeline('relax', 3, 1); // one 20 s cycle fits 3 times
assert.equal(count(r.events, 'in'), 3);
// box: every in and out is followed by a hold, so each ends on a double tap
const after = (ev) => { const t = ev.filter((e) => e.kind === 'tap').map((e) => e.t);
  return ev.filter((e) => e.kind === 'phase' && e.phase.startsWith('hold'))
    .filter((h) => t.some((u) => Math.abs(u - h.t - DOUBLE_MS) < 1e-6)).length; };
assert.equal(after(buildTimeline('box', 4, 1).events), 8);
assert.equal(after(buildTimeline('478', defaultBpm('478'), 1).events), 3); // no pause after the out-breath
console.log('timeline ok');
