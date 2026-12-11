import { Accelerometer } from 'expo-sensors';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAnimatedStyle, useFrameCallback, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import { type HaSettings, loadHa } from '@/ha';
import { type Look, ambient } from '@/haCore';
import { type Lamps, loadLamps, saveLamps } from '@/lampPrefs';
import { isShake } from '@/storm';


// Seconds since the screen opened, for drawings that move on their own.
export function useClock() {
  const t = useSharedValue(0);
  // adds up the time of each frame (the first-frame time seemed to restart every 2 s on the phone)
  useFrameCallback((f) => { t.set(t.get() + (f.timeSincePreviousFrame ?? 16) / 1000); });
  return t;
}

// While running, the controls fade away completely. A real shake brings them back for a while.
export function useFade(running: boolean) {
  const dim = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ opacity: dim.value }));
  const [woke, setWoke] = useState(0); // 0 = not asked for since the start
  const awake = useRef(0); // until when the controls are showing
  const wake = useCallback(() => { awake.current = Date.now() + 8000; setWoke((n) => n + 1); }, []);
  const isAwake = useCallback(() => Date.now() < awake.current, []);
  const [was, setWas] = useState(running);
  if (was !== running) { setWas(running); setWoke(0); }
  useEffect(() => {
    const fade = withTiming(0, { duration: 2000 });
    if (!running) dim.set(withTiming(1, { duration: 300 }));
    else if (!woke) dim.set(fade);
    else dim.set(withSequence(withTiming(1, { duration: 300 }), withDelay(6000, fade)));
  }, [running, woke, dim]);
  useEffect(() => {
    if (!running) return;
    Accelerometer.setUpdateInterval(100);
    const sensor = Accelerometer.addListener((a) => { if (isShake(a)) wake(); });
    return () => sensor.remove();
  }, [running, wake]);
  return { style, wake, isAwake };
}

// The room lamps picked for Home Assistant. While running they follow `set`, and they are put back after.
// `app` names the sub-app and its own choice of lamps, set on its lights screen.
export function useLamps(running: boolean, app: string) {
  const [ha, setHa] = useState<HaSettings | null>(null);
  const [mine, setMine] = useState<Lamps>({ on: true, picks: [] });
  useFocusEffect(useCallback(() => { loadHa().then(setHa); loadLamps(app).then(setMine); }, [app]));
  const { on, picks } = mine;
  const linked = !!(ha?.url && ha.token && picks.length);
  const session = useRef<ReturnType<typeof ambient> | null>(null);
  const key = linked && on && running ? JSON.stringify([ha.url, ha.token, picks]) : '';
  useEffect(() => {
    if (!key) return;
    const [url, token, ids] = JSON.parse(key) as [string, string, string[]];
    const now = ambient({ url, token }, ids);
    session.current = now;
    return () => { session.current = null; now.stop(); };
  }, [key]);
  const set = useCallback((look: Look, lamps?: string[]) => session.current?.set(look, lamps), []);
  const toggle = () => { const next = { ...mine, on: !on }; setMine(next); saveLamps(app, next); };
  return { app, linked, on: linked && on, toggle, ids: key ? picks : [], set };
}

// Time left of a session of `minutes`, counted from the clock, so a sleeping phone does not slow it down.
export function useCountdown(running: boolean, minutes: number, onEnd: () => void) {
  const [left, setLeft] = useState(minutes * 60000);
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; }, [onEnd]);
  useEffect(() => {
    if (!running) return;
    const until = Date.now() + minutes * 60000;
    const tick = () => {
      const ms = Math.max(0, until - Date.now());
      setLeft(ms);
      if (!ms) end.current();
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [running, minutes]);
  return running ? left : minutes * 60000;
}
