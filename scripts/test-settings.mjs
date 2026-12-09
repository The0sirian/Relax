import assert from 'node:assert';
import { parseSettings, DEFAULTS, BPM_MIN, BPM_MAX, MINUTES } from '../src/settingsCore.ts';
import { defaultBpm } from '../src/breath/plan.ts';

for (const bad of [undefined, null, 'x', 5, [], {}]) assert.deepEqual(parseSettings(bad), DEFAULTS, String(bad));

const r = parseSettings({ minutes: -3, bpm: 999, type: 'foo', strength: 'loud' });
assert.deepEqual(r, DEFAULTS);
assert.ok(MINUTES.includes(r.minutes) && r.bpm >= BPM_MIN && r.bpm <= BPM_MAX);
assert.equal(parseSettings({ bpm: NaN }).bpm, DEFAULTS.bpm);
assert.equal(parseSettings({ type: 'box', bpm: 'fast' }).bpm, defaultBpm('box'));

const ok = { minutes: 10, bpm: 5.5, type: 'relax', strength: 'strong' };
assert.deepEqual(parseSettings(ok), ok);
console.log('settings ok');
