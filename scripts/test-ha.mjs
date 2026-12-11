import assert from 'node:assert';
import { cleanUrl, flash, getLights, pickLights } from '../src/haCore.ts';

assert.equal(cleanUrl(' homeassistant.local:8123/ '), 'http://homeassistant.local:8123');
assert.equal(cleanUrl('https://x.example'), 'https://x.example');
assert.equal(cleanUrl('  '), '');

const ids = ['a', 'b', 'c', 'd'];
assert.deepEqual(pickLights([], 1), []);
assert.equal(pickLights(ids, 0.5, () => 0.99).length, 1); // a quiet clap: one light
const loud = pickLights(ids, 1, () => 0.99);
assert.equal(loud.length, 4);
assert.equal(new Set(loud).size, 4);

const ha = { url: 'http://h', token: 't' };
const fake = (log, fail) => async (url, init) => {
  log.push(url.replace('http://h/api/', ''));
  assert.equal(init.headers.Authorization, 'Bearer t');
  const ok = !(fail && url.endsWith(fail));
  return { ok, status: ok ? 200 : 500, json: async () => url.endsWith('template') ? [['light.b', 'Bedroom']] : [
    { entity_id: 'light.b', attributes: { friendly_name: 'Bed' } },
    { entity_id: 'switch.x' },
    { entity_id: 'light.all', attributes: { entity_id: ['light.a'] } },
    { entity_id: 'light.a' },
  ] };
};

// groups are hidden, rooms come from the template
assert.deepEqual(await getLights(ha, fake([])), [
  { id: 'light.b', name: 'Bed', room: 'Bedroom' },
  { id: 'light.a', name: 'light.a', room: 'No room' },
]);
// no rights for templates: still all lights
assert.equal((await getLights(ha, fake([], 'template'))).length, 2);
let log = [];
await flash(ha, ['light.a'], fake(log), [{ on: 0, off: 0 }]);
assert.deepEqual(log, ['services/scene/create', 'services/light/turn_on', 'services/scene/turn_on']);

// no snapshot, no flash
log = [];
await assert.rejects(flash(ha, ['light.a'], fake(log, 'scene/create')));
assert.deepEqual(log, ['services/scene/create']);

// lights are put back even when the flash itself fails
log = [];
await assert.rejects(flash(ha, ['light.a'], fake(log, 'light/turn_on')));
assert.equal(log.at(-1), 'services/scene/turn_on');
log = [];
await flash(ha, ['light.a'], fake(log), [{ on: 0, off: 0 }, { on: 0, off: 0 }]);
assert.equal(log.filter((p) => p === 'services/light/turn_on').length, 3); // on, dim, on
assert.equal(log.at(-1), 'services/scene/turn_on');
console.log('ha ok');