import * as SecureStore from 'expo-secure-store';
import Storage from 'expo-sqlite/kv-store';

import type { Ha } from './haCore';

const KEY = 'ha';
const TOKEN = 'haToken';

export type HaSettings = Ha & { lights: string[]; flashes: boolean; screen: boolean; trim: number; storm: string; cloud: boolean };
export const NO_HA: HaSettings = { url: '', token: '', lights: [], flashes: true, screen: false, trim: 0, storm: 'home', cloud: false };

// The token goes in the iPhone's keychain, everything else with the other settings.
export async function loadHa(): Promise<HaSettings> {
  try {
    const raw = JSON.parse((await Storage.getItemAsync(KEY)) ?? '{}');
    return {
      url: typeof raw.url === 'string' ? raw.url : '',
      lights: Array.isArray(raw.lights) ? raw.lights.filter((l: unknown) => typeof l === 'string') : [],
      flashes: raw.flashes !== false,
      screen: raw.screen === true,
      cloud: raw.cloud === true,
      // the id of a recording
      storm: typeof raw.storm === 'string' && raw.storm ? raw.storm : NO_HA.storm,
      trim: Number.isFinite(raw.trim) ? Math.min(Math.max(raw.trim, -2), 3) : 0,
      token: (await SecureStore.getItemAsync(TOKEN)) ?? '',
    };
  } catch {
    return NO_HA;
  }
}

export async function saveHa({ token, ...rest }: HaSettings): Promise<void> {
  try {
    await Storage.setItemAsync(KEY, JSON.stringify(rest));
    if (token) await SecureStore.setItemAsync(TOKEN, token);
    else await SecureStore.deleteItemAsync(TOKEN);
  } catch {
    // losing a remembered setting is not worth a crash
  }
}