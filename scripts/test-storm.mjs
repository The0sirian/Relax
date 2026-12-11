import assert from 'node:assert';
import { burst, lightLag, timing } from '../src/storm.ts';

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
console.log('storm ok');