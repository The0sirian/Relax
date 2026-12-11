import assert from 'node:assert';
import { clock, focusAt } from '../src/focus.ts';
import { SCAN, scanBright, scanStep } from '../src/scan.ts';

assert.equal(scanStep(0, 20), 0);
assert.equal(scanStep(19999, 20), 0);
assert.equal(scanStep(20000, 20), 1);
assert.equal(scanStep(1e9, 20), SCAN.length);
assert.equal(scanBright(0), 55);
assert.equal(scanBright(SCAN.length - 1), 3);

assert.deepEqual(focusAt(0, 25, 5), { working: true, left: 1500000, done: 0, rounds: 0 });
assert.equal(focusAt(25 * 60000, 25, 5).working, false);
assert.equal(focusAt(25 * 60000, 25, 5).left, 300000);
assert.equal(focusAt(30 * 60000, 25, 5).rounds, 1);
assert.equal(focusAt(30 * 60000, 25, 5).working, true);
assert.equal(clock(1500000), '25:00');
assert.equal(clock(59001), '1:00');
console.log('apps ok');
