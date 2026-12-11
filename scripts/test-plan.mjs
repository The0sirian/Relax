import assert from 'node:assert';
import { phasesOf, defaultBpm, cyclesFor, labelOf, TYPES } from '../src/breath/plan.ts';

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg}: ${a} vs ${b}`);
const sum = (p) => p.inMs + p.holdInMs + p.outMs + p.holdOutMs;

let p = phasesOf('478', defaultBpm('478'));
near(p.inMs, 4000, '478 in'); near(p.holdInMs, 7000, '478 hold'); near(p.outMs, 8000, '478 out'); near(p.holdOutMs, 2000, '478 pause');

p = phasesOf('box', 4);
for (const k of ['inMs', 'holdInMs', 'outMs', 'holdOutMs']) near(p[k], 3750, 'box ' + k);

p = phasesOf('regular', 6);
assert.deepEqual([p.inMs, p.holdInMs, p.outMs, p.holdOutMs], [3500, 1500, 3500, 1500]);

p = phasesOf('relax', 5); // cycle 12000, rest 1500 each, 9000 left split 4:6
near(p.inMs, 3600, 'relax in'); near(p.holdInMs, 1500, 'relax rest');
near(p.outMs, 5400, 'relax out'); near(p.holdOutMs, 1500, 'relax rest 2');

p = phasesOf('regular', 12); // fast: rest shrinks to 15% of the 5 s cycle
near(p.holdInMs, 750, 'regular fast rest');

for (const t of TYPES) for (const bpm of [3, 5, 6.5, 10]) near(sum(phasesOf(t, bpm)), 60000 / bpm + (t === '478' ? 2000 : 0), `${t} sum`);

assert.equal(cyclesFor(5, 10000), 30);
assert.equal(cyclesFor(1, 19000), 3);
assert.equal(cyclesFor(1, 120000), 1);
assert.equal(labelOf('478'), '4-7-8');
console.log('plan ok');
