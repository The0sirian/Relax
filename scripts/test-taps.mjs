import assert from 'node:assert';
import { tapTimes } from '../src/breath/taps.ts';

const gaps = (t) => t.slice(1).map((v, i) => v - t[i]);

for (const L of [6000, 7000, 8000, 12000, 30000]) {
  const t = tapTimes(L);
  const g = gaps(t);
  assert.equal(t[0], 0, `${L} starts at 0`);
  assert.equal(t[t.length - 1], L, `${L} ends on the phase end`);
  assert.ok(g[0] >= 40 && g[0] <= 90, `${L} first gap is a flutter: ${g[0]}`);
  assert.ok(g[g.length - 1] > 700 && g[g.length - 1] <= 1600, `${L} last gap ${g[g.length - 1]}`);
  g.slice(1).forEach((v, i) => assert.ok(v >= g[i] - 1e-6, `${L} gaps never shrink`));
  // Dense start: well over half the taps fall in the first half of the phase.
  const early = t.filter((v) => v < L / 2).length;
  assert.ok(early / t.length > 0.6, `${L} dense start: ${early}/${t.length}`);
}
// Far more taps than the old 5-per-second curve gave (about 12 for a 10 s phase).
assert.ok(tapTimes(10000).length >= 40, `10 s phase has ${tapTimes(10000).length} taps`);

for (const L of [1500, 800, 10]) { // too short for the rule: even gaps
  const t = tapTimes(L);
  assert.equal(t[0], 0);
  assert.equal(t[t.length - 1], L);
  gaps(t).forEach((v) => assert.ok(v >= 5, `${L} gap ${v}`));
}
assert.deepEqual(tapTimes(0), []);
assert.deepEqual(tapTimes(-5), []);
assert.deepEqual(tapTimes(3), [0]);
console.log('taps ok', [5000, 6000, 10000].map((L) => `${L}ms:${tapTimes(L).length}`).join(' '));
