import Storage from 'expo-sqlite/kv-store';

// The room lamps one sub-app may use, kept apart per sub-app so they never interfere.
export type Lamps = { on: boolean; picks: string[] };
const NONE: Lamps = { on: true, picks: [] };

export async function loadLamps(app: string): Promise<Lamps> {
  try {
    const raw = JSON.parse((await Storage.getItemAsync(`lamps-${app}`)) ?? '{}');
    return { on: raw.on !== false, picks: Array.isArray(raw.picks) ? raw.picks.filter((p: unknown) => typeof p === 'string') : [] };
  } catch {
    return NONE;
  }
}

export async function saveLamps(app: string, lamps: Lamps): Promise<void> {
  try {
    await Storage.setItemAsync(`lamps-${app}`, JSON.stringify(lamps));
  } catch {
    // losing a remembered setting is not worth a crash
  }
}
