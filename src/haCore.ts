// Pure Home Assistant calls: no app imports, so they can be tested with a fake fetch.
export type Ha = { url: string; token: string };
export type Light = { id: string; name: string };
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

export async function getLights(ha: Ha, send: Send = fetch): Promise<Light[]> {
  const states = (await call(ha, 'states', undefined, send)) as { entity_id: string; attributes?: { friendly_name?: string } }[];
  return states
    .filter((s) => s.entity_id.startsWith('light.'))
    .map((s) => ({ id: s.entity_id, name: s.attributes?.friendly_name ?? s.entity_id }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
let busy = false;

// Remember how the lights are, flash them white once, then put them back.
// If they cannot be remembered, nothing is flashed, so no light is ever left white.
export async function flash(ha: Ha, ids: string[], send: Send = fetch, holdMs = 250): Promise<void> {
  if (busy || !ids.length) return; // a second snapshot mid-flash would remember "white"
  busy = true;
  try {
    await call(ha, 'services/scene/create', { scene_id: SCENE, snapshot_entities: ids }, send);
    try {
      await call(ha, 'services/light/turn_on', { entity_id: ids, brightness_pct: 100, rgb_color: [255, 255, 255], transition: 0 }, send);
      await wait(holdMs);
    } finally {
      await call(ha, 'services/scene/turn_on', { entity_id: `scene.${SCENE}`, transition: 0 }, send);
    }
  } finally {
    busy = false;
  }
}