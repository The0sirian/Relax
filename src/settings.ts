import Storage from 'expo-sqlite/kv-store';

import { DEFAULTS, type Settings, parseSettings } from './settingsCore.ts';

const KEY = 'settings';

export async function loadSettings(): Promise<Settings> {
  try {
    const raw = await Storage.getItemAsync(KEY);
    return parseSettings(raw ? JSON.parse(raw) : null);
  } catch {
    return DEFAULTS;
  }
}

export async function saveSettings(s: Settings): Promise<void> {
  try {
    await Storage.setItemAsync(KEY, JSON.stringify(s));
  } catch {
    // losing a remembered setting is not worth a crash
  }
}
