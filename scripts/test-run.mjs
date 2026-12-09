import assert from 'node:assert';
import { runSession } from '../src/breath/runSession.ts';

// fake clock: timers fire in time order when advance() moves it forward
function fake() {
  let now = 1000, id = 0;
  const timers = new Map();
  return {
    env: {
      now: () => now,
      set: (fn, ms) => { timers.set(++id, { at: now + ms, fn }); return id; },
      clear: (i) => timers.delete(i),
    },
    advance(ms) {
      const stop = now + ms;
      for (;;) {
        const next = [...timers.entries()].sort((a, b) => a[1].at - b[1].at)[0];
        if (!next || next[1].at > stop) break;
        timers.delete(next[0]); now = next[1].at; next[1].fn();
      }
      now = stop;
    },
    pending: () => timers.size,
  };
}

const events = [{ t: 0, kind: 'phase', phase: 'in' }, { t: 0, kind: 'tap' }, { t: 100, kind: 'tap' }, { t: 250, kind: 'tap' }, { t: 300, kind: 'end' }];

let f = fake(), got = [];
runSession(events, (e) => got.push(e.t + e.kind), 50, f.env);
f.advance(40); assert.deepEqual(got, [], 'lead-in not over');
f.advance(10); assert.deepEqual(got, ['0phase', '0tap']);
f.advance(1000); assert.deepEqual(got, ['0phase', '0tap', '100tap', '250tap', '300end']);
assert.equal(f.pending(), 0);

f = fake(); got = [];
const cancel = runSession(events, (e) => got.push(e.t + e.kind), 0, f.env);
f.advance(120); cancel(); f.advance(1000);
assert.deepEqual(got, ['0phase', '0tap', '100tap'], 'nothing after cancel');
assert.equal(f.pending(), 0);
cancel(); // twice is fine
console.log('run ok');
