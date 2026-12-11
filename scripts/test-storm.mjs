import assert from 'node:assert';
import { burst, cloud, cloudLamps, crossfade, dueClaps, isShake, lightLag } from '../src/storm.ts';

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
const lamps = ['a', 'b', 'c', 'd'];
for (const volume of [0.5, 1]) {
  for (const r of [0, 0.5, 0.999]) {
    const jumps = cloud(lamps, volume, () => r);
    assert.ok(jumps.length >= 3 && jumps.length <= 7);
    jumps.forEach((p, i) => {
      assert.ok(p.on + p.off >= 333, 'at most three per second');
      assert.ok(p.ids.length >= 1 && p.ids.length <= 2 && p.ids.every((id) => lamps.includes(id)));
      assert.ok(p.bright >= 30 && p.bright <= 100);
      if (i) assert.ok(!p.ids.some((id) => jumps[i - 1].ids.includes(id)), 'jumps somewhere else');
    });
  }
}
assert.deepEqual(cloud(['a'], 1, () => 0.999)[1].ids, ['a'], 'one lamp keeps flickering');
assert.deepEqual(cloud([], 1), []);
assert.equal(cloudLamps(lamps, () => 0).length, 2);
assert.equal(cloudLamps(lamps, () => 0.999).length, 3);
assert.equal(new Set(cloudLamps(lamps, () => 0.999)).size, 3, 'no lamp twice');
assert.deepEqual(cloudLamps(['a'], () => 0.999), ['a']);
console.log('storm ok');