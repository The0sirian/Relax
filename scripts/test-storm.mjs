import assert from 'node:assert';
import { burst, crossfade, dueClaps, isShake, lightLag, timing } from '../src/storm.ts';

for (const hit of [800, 1350, 1200]) {
  for (const volume of [0.5, 0.75, 1]) {
    const t = timing(volume, hit);
    assert.ok(t.sound >= 0 && t.flash >= 300);
    assert.ok(t.sound + hit - t.flash >= 399, 'light comes first');
  }
}
const gap = (v) => timing(v, 800).sound + 800 - timing(v, 800).flash;
assert.ok(gap(0.5) > gap(1), 'far thunder takes longer');
assert.equal(burst(1, () => 0.999).length, 3);
assert.equal(burst(0.5, () => 0).length, 1);
for (const p of burst(1, () => 0)) assert.ok(p.on + p.off >= 333, 'at most three per second');
assert.equal(lightLag(2000, 0), 2000);
assert.equal(lightLag(2000, 0.5), 2500);
assert.equal(lightLag(10, -2), 0); // never before the strike was planned
assert.ok(!isShake({ x: 0, y: 0, z: -1 }), 'lying still');
assert.ok(!isShake({ x: 0.3, y: 0.2, z: -1.1 }), 'gentle handling');
assert.ok(isShake({ x: 1.6, y: 0.4, z: -1 }), 'a shake');
const marks = [{ t: 10, strength: 1 }, { t: 99, strength: 1 }];
const due = (from, to, lag) => dueClaps(marks, from, to, 50, lag).map((c) => c.t);
assert.deepEqual(due(0, 9.5), []);
assert.deepEqual(due(9.5, 9.7), [10], '0.4 s before a loud clap');
assert.deepEqual(due(9.7, 20), [], 'only once');
assert.deepEqual(due(59.5, 59.7), [10], 'again in the next round');
assert.deepEqual(due(9.5, 9.7, 2), [], 'a late speaker delays the light');
assert.deepEqual(due(11.5, 11.7, 2), [10]);
assert.ok(Math.abs(crossfade(0.5).in ** 2 + crossfade(0.5).out ** 2 - 1) < 1e-9, 'same loudness');
console.log('storm ok');