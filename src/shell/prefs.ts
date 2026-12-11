import Storage from 'expo-sqlite/kv-store';
import { useCallback, useEffect, useState } from 'react';

// The remembered choices of one sub-app. A stored value is only used if it has the type of its default.
// `{ on: true }` is a boolean that starts true, not the type `true`.
type Wide<T> = { [K in keyof T]: T[K] extends boolean ? boolean : T[K] extends number ? number : string };

export function usePrefs<D extends Record<string, string | number | boolean>>(key: string, defaults: D) {
  type T = Wide<D>;
  const [prefs, setPrefs] = useState(defaults as unknown as T);
  useEffect(() => {
    Storage.getItemAsync(key).then((raw) => {
      const saved = JSON.parse(raw ?? '{}');
      setPrefs((now) => Object.fromEntries(Object.entries(now).map(([k, v]) => [k, typeof saved[k] === typeof v ? saved[k] : v])) as unknown as T);
    }).catch(() => {});
  }, [key]);
  const change = useCallback((patch: Partial<T>) => setPrefs((now) => {
    const next = { ...now, ...patch };
    Storage.setItemAsync(key, JSON.stringify(next)).catch(() => {});
    return next;
  }), [key]);
  return [prefs, change] as const;
}
