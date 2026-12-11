import assert from 'node:assert';
import { readFileSync } from 'node:fs';

// The detection code lives inside the tool's page, so it stays one file to open.
const html = readFileSync(new URL('../tools/thunder-marker.html', import.meta.url), 'utf8');
const code = html.split('<script id="detect">')[1].split('</script>')[0];
const { rumble, above, claps } = new Function(`${code}; return { rumble, above, claps };`)();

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
const found = claps(above(rumble(sound, rate)), 8);
assert.equal(found.length, 1, 'only the low boom counts');
assert.ok(Math.abs(found[0].t - 40) < 0.3, 'at the right time');
console.log('marker ok');
