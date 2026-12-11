import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { Easing, useFrameCallback, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import type { Look } from '@/haCore';
import { TrainArt } from '@/TrainArt';
import { useClock, useCountdown, useLamps } from '@/shell/hooks';
import { usePrefs } from '@/shell/prefs';
import { Pills, Screen } from '@/shell/ui';
import { loopOf, ping, ramp, setVolume } from '@/sound';

// Chosen with the gear: the modern train hums and sounds a horn, the steam train chuffs and has a steam whistle.
const SOUNDS = {
  modern: { rails: require('../../assets/sounds/train.m4a'), brake: require('../../assets/sounds/brake.m4a'), whistle: require('../../assets/sounds/whistle.m4a') },
  steam: { rails: require('../../assets/sounds/steam.m4a'), brake: require('../../assets/sounds/steambrake.m4a'), whistle: require('../../assets/sounds/steamwhistle.m4a') },
};
export type Kind = keyof typeof SOUNDS;

const NIGHT: Look = { bright: 6, rgb: [60, 80, 160], fade: 2 };
const WARM: Look = { bright: 55, rgb: [255, 190, 110], fade: 2 };
const BRAKE_MS = 9000;
const STOP_MS = 10000;
const START_MS = 10000;

type Phase = 'cruise' | 'brake' | 'stop' | 'depart';

export default function NightTrain() {
  const { width, height } = useWindowDimensions();
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<Phase>('cruise');
  const [{ minutes, kind: chosen }, change] = usePrefs('train', { minutes: 30, kind: 'modern' });
  const kind: Kind = chosen === 'steam' ? 'steam' : 'modern';
  const sound = SOUNDS[kind];
  const t = useClock();
  const speed = useSharedValue(0); // 0 standing, 1 full speed
  const pos = useSharedValue(0);
  const station = useSharedValue(0); // 0..1: the platform is there
  const lamps = useLamps(running, 'train');
  const left = useCountdown(running, minutes, () => setRunning(false));
  useFrameCallback((f) => { pos.set(pos.get() + speed.get() * 80 * (f.timeSincePreviousFrame ?? 16) / 1000); });

  useEffect(() => {
    if (!running) return;
    const rails = loopOf(sound.rails);
    rails.start();
    return () => rails.stop();
  }, [running, sound]);

  const { set, ids } = lamps;
  const lampKey = ids.join();
  // The lamps are in the order they were chosen, as if along the line: they follow the train, they are warm in the station.
  useEffect(() => {
    if (!running) {
      speed.set(withTiming(0, { duration: 3000 }));
      station.set(withTiming(0, { duration: 2000 }));
      return;
    }
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (ms: number, fn: () => void) => { timers.add(setTimeout(fn, ms)); };
    const rooms = lampKey ? lampKey.split(',') : [];
    const spread = (ms: number, look: Look) => rooms.forEach((id, i) => later((i * ms) / rooms.length, () => set(look, [id])));
    const rails = loopOf(sound.rails).player;
    const volume = (to: number, ms: number) => {
      const from = rails.volume;
      timers.add(ramp(ms, (x) => setVolume(rails, from + (to - from) * x)) as never);
    };

    const cruise = () => {
      setPhase('cruise');
      const stay = 45000 + Math.random() * 30000;
      // now and then the lights of the train itself go by the lamps
      for (let at = 14000; at < stay - 12000; at += 16000 + Math.random() * 8000) {
        rooms.forEach((id, i) => {
          later(at + i * 900, () => set({ ...WARM, bright: 35, fade: 0.6 }, [id]));
          later(at + i * 900 + 900, () => set(NIGHT, [id]));
        });
      }
      later(stay, brake);
    };
    const brake = () => {
      setPhase('brake');
      ping(sound.brake, 0.5, 1);
      speed.set(withTiming(0, { duration: BRAKE_MS, easing: Easing.out(Easing.quad) }));
      volume(0.12, BRAKE_MS);
      station.set(withDelay(BRAKE_MS / 2, withTiming(1, { duration: BRAKE_MS / 2 })));
      spread(BRAKE_MS - 1000, WARM);
      later(BRAKE_MS, wait);
    };
    const wait = () => {
      setPhase('stop');
      later(1000, () => set(WARM)); // once more for any lamp that missed it
      later(STOP_MS, depart);
    };
    const depart = () => {
      ping(sound.whistle, 0.4, 1);
      later(2500, () => {
        setPhase('depart');
        speed.set(withTiming(1, { duration: START_MS, easing: Easing.in(Easing.quad) }));
        volume(1, START_MS);
        station.set(withTiming(0, { duration: START_MS / 2 }));
        spread(START_MS - 1000, NIGHT);
        later(START_MS, cruise);
      });
    };

    speed.set(withTiming(1, { duration: 4000 }));
    later(1500, () => set(NIGHT));
    cruise();
    return () => timers.forEach((id) => { clearTimeout(id); clearInterval(id); });
  }, [running, set, lampKey, speed, station, sound]);

  const art = <TrainArt t={t} speed={speed} pos={pos} station={station} steam={kind === 'steam'} width={width} height={height} />;

  const hint = !running ? 'Touch the night to leave'
    : phase === 'brake' ? 'Arriving at the station'
    : phase === 'stop' ? 'At the station' : `${Math.ceil(left / 60000)} min to your stop`;
  return (
    <Screen title="Night Train" hint={hint} art={art}
      running={running} onToggle={() => setRunning((v) => !v)} lamps={lamps}
      controls={<Pills value={minutes} onPick={(v) => change({ minutes: v })}
        options={[15, 30, 60].map((v) => ({ value: v, label: `${v} min` }))} />} />
  );
}
