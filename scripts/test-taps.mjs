import assert from 'node:assert';
import { tapTimes } from '../src/breath/taps.ts';

const gaps = (t) => t.slice(1).map((v, i) => v - t[i]);

for (const L of [6000, 7000, 8000, 12000, 30000]) {
  const t = tapTimes(L);
  const g = gaps(t);
  assert.equal(t[0], 0, `${L} starts at 0`);
  assert.equal(t[t.length - 1], L, `${L} ends on the phase end`);
  assert.ok(Math.abs(g[0] - 200) < 1, `${L} first gap ${g[0]}`);
  assert.ok(Math.abs(g[g.length - 1] / 2000 - 1) < 0.2, `${L} last gap ${g[g.length - 1]}`);
  g.slice(1).forEach((v, i) => assert.ok(v >= g[i] - 1e-6, `${L} gaps never shrink`));
}

for (const L of [1500, 800, 10]) { // too short for the rule: even gaps
  const t = tapTimes(L);
  assert.equal(t[0], 0);
  assert.equal(t[t.length - 1], L);
  gaps(t).forEach((v) => assert.ok(v >= 5, `${L} gap ${v}`));
}
assert.deepEqual(tapTimes(0), []);
assert.deepEqual(tapTimes(-5), []);
assert.deepEqual(tapTimes(3), [0]);
console.log('taps ok');
