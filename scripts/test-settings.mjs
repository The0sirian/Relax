import assert from 'node:assert';
import { parseSettings, DEFAULTS, BPM_MIN, BPM_MAX, MINUTES } from '../src/settingsCore.ts';
import { defaultBpm } from '../src/breath/plan.ts';

for (const bad of [undefined, null, 'x', 5, [], {}]) assert.deepEqual(parseSettings(bad), DEFAULTS, String(bad));

const r = parseSettings({ minutes: -3, bpm: 999, type: 'foo', strength: 'loud' });
assert.deepEqual(r, DEFAULTS);
assert.ok(MINUTES.includes(r.minutes) && r.bpm >= BPM_MIN && r.bpm <= BPM_MAX);
assert.equal(parseSettings({ bpm: NaN }).bpm, DEFAULTS.bpm);
assert.equal(parseSettings({ type: 'box', bpm: 'fast' }).bpm, defaultBpm('box'));

for (const strength of ['soft', 'light', 'medium', 'heavy', 'rigid']) {
  const ok = { minutes: 10, bpm: 5, type: 'relax', strength, flower: 'rings', notify: true, times: [480, 1290] };
  assert.deepEqual(parseSettings(ok), ok);
}
assert.equal(parseSettings({ strength: 'strong' }).strength, 'heavy'); // saved by an earlier version
assert.equal(parseSettings({ flower: 'tide' }).flower, DEFAULTS.flower);
assert.equal(parseSettings({ flower: 'bloom' }).flower, 'cloud');
assert.equal(parseSettings({ type: 'relax', bpm: 5.5 }).bpm, 6);
assert.equal(parseSettings({ type: '478', bpm: defaultBpm('478') }).bpm, defaultBpm('478'));
assert.deepEqual(parseSettings({ times: [1290, -1, 1440, 8.5, 'x', 480] }).times, [1290, 480]);
assert.equal(parseSettings({ notify: 'yes' }).notify, false);
console.log('settings ok');
