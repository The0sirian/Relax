import type { Pulse } from './storm.ts';

// Pure Home Assistant calls: no app imports, so they can be tested with a fake fetch.
export type Ha = { url: string; token: string };
export type Light = { id: string; name: string; room: string };
type Send = typeof fetch;

const SCENE = 'relax_flash';

// "homeassistant.local:8123/" and "http://homeassistant.local:8123" are the same address.
export function cleanUrl(raw: string): string {
  const u = raw.trim().replace(/\/+$/, '');
  if (!u) return '';
  return /^https?:\/\//i.test(u) ? u : `http://${u}`;
}

// A louder clap flashes more of the chosen lights; always at least one. `volume` runs from 0.5 to 1.
export function pickLights(ids: string[], volume: number, random: () => number = Math.random): string[] {
  const loud = Math.min(Math.max((volume - 0.5) * 2, 0), 1);
  const count = Math.min(ids.length, 1 + Math.round(random() * loud * (ids.length - 1)));
  const pool = [...ids];
  return Array.from({ length: count }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
}

async function call(ha: Ha, path: string, body: object | undefined, send: Send) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 6000);
  try {
    const res = await send(`${ha.url}/api/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${ha.token}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: stop.signal,
    });
    if (!res.ok) throw new Error(res.status === 401 ? 'The token was not accepted.' : `Home Assistant answered ${res.status}.`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// Rooms (areas) are only available through a template; it answers [[entity, room], ...].
const ROOMS = "{% set ns = namespace(o=[]) %}{% for a in areas() %}{% for e in area_entities(a) if e.startswith('light.') %}"
  + "{% set ns.o = ns.o + [[e, area_name(a)]] %}{% endfor %}{% endfor %}{{ ns.o | tojson }}";
export const NO_ROOM = 'No room';
// Attributes that mark a group of lights. Groups are left out: restoring one would give all its lamps one colour.
const GROUP = ['entity_id', 'group_entities', 'lights', 'is_hue_group'];

export async function getLights(ha: Ha, send: Send = fetch): Promise<Light[]> {
  const states = (await call(ha, 'states', undefined, send)) as { entity_id: string; attributes?: Record<string, unknown> }[];
  // templates need an admin token; without one the lights are still listed, just not by room
  const rooms = new Map<string, string>(await call(ha, 'template', { template: ROOMS }, send).catch(() => []));
  return states
    .filter((s) => s.entity_id.startsWith('light.') && !GROUP.some((g) => s.attributes?.[g]))
    .map((s) => ({
      id: s.entity_id,
      name: typeof s.attributes?.friendly_name === 'string' ? s.attributes.friendly_name : s.entity_id,
      room: rooms.get(s.entity_id) ?? NO_ROOM,
    }))
    .sort((a, b) => a.room.localeCompare(b.room) || a.name.localeCompare(b.name));
}
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
let busy = false;
// Lamps that were off before a flash. A lamp that misses its "off" would look on at the next flash and be
// remembered that way, so they are kept here until the storm ends.
const dark = new Set<string>();

const off = (ha: Ha, ids: string[], send: Send) =>
  ids.length ? call(ha, 'services/light/turn_off', { entity_id: ids }, send) : Promise.resolve();

// After the storm: one more "off" for everything that started dark.
export async function settle(ha: Ha, send: Send = fetch, waitMs = 1500): Promise<void> {
  await wait(waitMs); // let a flash that is still running finish
  const ids = [...dark];
  dark.clear();
  await off(ha, ids, send);
}

// Remember how the lights are, flicker them white, then put them back.
// If they cannot be remembered, nothing is flashed, so no light is ever left white.
export async function flash(ha: Ha, ids: string[], send: Send = fetch, pulses: Pulse[] = [{ on: 200, off: 0 }], settleMs = 700): Promise<void> {
  if (busy || !ids.length) return; // a second snapshot mid-flash would remember "white"
  busy = true;
  try {
    await Promise.all(ids.map((id) => call(ha, `states/${id}`, undefined, send)
      .then((s) => { if (s.state === 'off') dark.add(id); }, () => {})));
    await call(ha, 'services/scene/create', { scene_id: SCENE, snapshot_entities: ids }, send);
    try {
      const set = (lamps: string[], body: object) => call(ha, 'services/light/turn_on', { entity_id: lamps, transition: 0, ...body }, send);
      for (const [i, p] of pulses.entries()) {
        await set(p.ids ?? ids, { brightness_pct: p.bright ?? 100, rgb_color: [255, 255, 255] });
        await wait(p.on);
        if (i === pulses.length - 1) break;
        await set(p.ids ?? ids, { brightness_pct: 5 });
        await wait(p.off);
      }
    } finally {
      await call(ha, 'services/scene/turn_on', { entity_id: `scene.${SCENE}`, transition: 0 }, send);
      // bulbs drop commands that come this fast, so say "off" once more
      const stillDark = ids.filter((id) => dark.has(id));
      if (stillDark.length) {
        await wait(settleMs);
        await off(ha, stillDark, send);
      }
    }
  } finally {
    busy = false;
  }
}
// How a lamp should look: brightness in percent, a colour, and how many seconds the bulb takes to get there.
export type Look = { bright: number; rgb: [number, number, number]; fade: number };
const AMBIENT = 'relax_ambient';
let restoring: Promise<unknown> = Promise.resolve(); // the session before may still be putting lamps back

// Colour the lamps for as long as a sub-app runs. They are remembered first and put back by `stop`.
// One command at a time: a `set` that arrives while the last is still on its way is dropped.
export function ambient(ha: Ha, ids: string[], send: Send = fetch, settleMs = 700) {
  const off0: string[] = [];
  let stopped = false;
  const busy = new Set<string>();
  const ready = restoring.then(async () => {
    await Promise.all(ids.map((id) => call(ha, `states/${id}`, undefined, send)
      .then((s) => { if (s.state === 'off') off0.push(id); }, () => {})));
    await call(ha, 'services/scene/create', { scene_id: AMBIENT, snapshot_entities: ids }, send);
    return true;
  }).catch(() => false); // not remembered, so nothing is changed
  let tail: Promise<unknown> = ready;
  return {
    set({ bright, rgb, fade }: Look, lamps: string[] = ids) {
      const free = lamps.filter((id) => !busy.has(id)); // a lamp still being sent to drops the new look
      if (stopped || !free.length) return;
      free.forEach((id) => busy.add(id));
      const sent = ready.then((ok) => ok && call(ha, 'services/light/turn_on',
        { entity_id: free, brightness_pct: Math.max(1, Math.round(bright)), rgb_color: rgb, transition: fade }, send))
        .catch(() => {}).finally(() => free.forEach((id) => busy.delete(id)));
      tail = Promise.all([tail, sent]);
    },
    stop() {
      if (stopped) return restoring;
      stopped = true;
      return (restoring = tail.then(async () => {
        if (!(await ready)) return;
        await call(ha, 'services/scene/turn_on', { entity_id: `scene.${AMBIENT}`, transition: 1 }, send);
        if (off0.length) {
          await wait(settleMs); // bulbs drop commands that come too fast
          await off(ha, off0, send);
        }
      }).catch(() => {}));
    },
  };
}
