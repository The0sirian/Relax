import assert from 'node:assert';
import { SCAN, scanBright, scanStep } from '../src/scan.ts';

assert.equal(scanStep(0, 20), 0);
assert.equal(scanStep(19999, 20), 0);
assert.equal(scanStep(20000, 20), 1);
assert.equal(scanStep(1e9, 20), SCAN.length);
assert.equal(scanBright(0), 55);
assert.equal(scanBright(SCAN.length - 1), 3);

console.log('apps ok');
