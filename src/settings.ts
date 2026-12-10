import Storage from 'expo-sqlite/kv-store';

import { DEFAULTS, type Settings, parseSettings } from './settingsCore.ts';

const KEY = 'settings';

// The last values seen, so a screen can draw its first frame without waiting for storage.
export let cached: Settings | null = null;

// The start screen draws the flower under Breathe, so it has to hear about a new style right away.
const listeners = new Set<(s: Settings) => void>();
export function onSettings(fn: (s: Settings) => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export async function loadSettings(): Promise<Settings> {
  try {
    const raw = await Storage.getItemAsync(KEY);
    return (cached = parseSettings(raw ? JSON.parse(raw) : null));
  } catch {
    return DEFAULTS;
  }
}

export async function saveSettings(s: Settings): Promise<void> {
  cached = s;
  listeners.forEach((fn) => fn(s));
  try {
    await Storage.setItemAsync(KEY, JSON.stringify(s));
  } catch {
    // losing a remembered setting is not worth a crash
  }
}
