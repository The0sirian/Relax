import assert from 'node:assert';
import { readFileSync } from 'node:fs';

// The detection code lives inside the tool's page, so it stays one file to open.
const html = readFileSync(new URL('../tools/thunder-marker.html', import.meta.url), 'utf8');
const code = html.split('<script id="detect">')[1].split('</script>')[0];
const { rumble, above, smooth, claps } = new Function(`${code}; return { rumble, above, smooth, claps };`)();

// Two minutes of steady hiss ("rain"), a low boom at 40 s and a loud high hiss at 80 s.
const rate = 8000;
let seed = 1;
const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.02;
const sound = new Float32Array(rate * 120).map((_, i) => {
  const t = i / rate;
  const boom = t >= 40 && t < 43 ? 0.3 * Math.sin(2 * Math.PI * 60 * t) : 0;
  const hiss = t >= 80 && t < 83 ? 0.3 * Math.sin(2 * Math.PI * 2000 * t) : 0;
  return noise() + boom + hiss;
});
const found = claps(smooth(above(rumble(sound, rate))), 8);
assert.equal(found.length, 1, 'only the low boom counts');
assert.ok(Math.abs(found[0].t - 40) < 0.3, 'at the right time');
// one long rumble with two swells is two strokes; with no dip it stays one.
const level = (parts) => parts.flatMap(([seconds, db]) => Array(seconds * 10).fill(db));
assert.equal(claps(level([[5, 0], [4, 10], [5, 5.5], [4, 11], [5, 0]]), 5).length, 2);
assert.equal(claps(level([[5, 0], [20, 10], [5, 0]]), 5).length, 1);
assert.equal(claps(level([[5, 0], [4, 10], [5, 5.5], [4, 11], [5, 0]]), 12).length, 0, 'nothing above the line');
console.log('marker ok');
