import { useEffect, useRef, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { Easing, useFrameCallback, useSharedValue, withTiming } from 'react-native-reanimated';

import type { Look } from '@/haCore';
import { TRAIN_SOFT, TrainArt, trainPos } from '@/TrainArt';
import { useClock, useCountdown, useLamps } from '@/shell/hooks';
import { usePrefs } from '@/shell/prefs';
import { Pills, Round, Screen } from '@/shell/ui';
import { loopOf, ping, ramp, setVolume } from '@/sound';

// Chosen with the gear: the modern train hums and sounds a horn, the steam train chuffs and has a steam whistle.
const SOUNDS = {
  modern: { rails: require('../../assets/sounds/train.m4a'), brake: require('../../assets/sounds/brake.m4a'), whistle: require('../../assets/sounds/whistle.m4a') },
  steam: { rails: require('../../assets/sounds/steam.m4a'), brake: require('../../assets/sounds/steambrake.m4a'), whistle: require('../../assets/sounds/steamwhistle.m4a') },
};
export type Kind = keyof typeof SOUNDS;

const NIGHT: Look = { bright: 1, rgb: [30, 40, 90], fade: 2 }; // the lamps are dark until a station comes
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
  const pos = trainPos;
  const soft = useSharedValue(TRAIN_SOFT);
  const station = useSharedValue(0); // 0..1: the platform is there
  const lamps = useLamps(running, 'train');
  const left = useCountdown(running, minutes, () => setRunning(false));
  const next = useRef<() => void>(undefined); // brings the next station now
  useFrameCallback((f) => { pos.set(pos.get() + speed.get() * 320 * (f.timeSincePreviousFrame ?? 16) / 1000); });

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
      station.set(0);
      // a station comes after 45 to 75 s, or at once when asked for
      const coming = setTimeout(brake, 45000 + Math.random() * 30000);
      timers.add(coming);
      next.current = () => { clearTimeout(coming); brake(); };
    };
    const brake = () => {
      next.current = undefined;
      setPhase('brake');
      ping(sound.brake, 0.5, 1);
      speed.set(withTiming(0, { duration: BRAKE_MS, easing: Easing.out(Easing.quad) }));
      volume(0.12, BRAKE_MS);
      // the building slides in from the right as fast as the trees slow down, the lamps come on one by one, the first one first
      station.set(withTiming(1, { duration: BRAKE_MS, easing: Easing.out(Easing.cubic) }));
      later(1500, () => spread(BRAKE_MS - 3000, WARM));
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
        station.set(withTiming(2, { duration: START_MS, easing: Easing.in(Easing.cubic) })); // out to the left
        spread(START_MS - 1000, NIGHT);
        later(START_MS, cruise);
      });
    };

    speed.set(withTiming(1, { duration: 4000 }));
    station.set(0);
    later(1500, () => set(NIGHT));
    cruise();
    return () => { next.current = undefined; timers.forEach((id) => { clearTimeout(id); clearInterval(id); }); };
  }, [running, set, lampKey, speed, station, sound]);

  const art = <TrainArt t={t} speed={speed} pos={pos} station={station} blur={soft} width={width} height={height} />;

  const hint = !running ? 'Touch the night to leave'
    : phase === 'brake' ? 'Arriving at the station'
    : phase === 'stop' ? 'At the station' : `${Math.ceil(left / 60000)} min to your stop`;
  return (
    <Screen title="Night Train" hint={hint} art={art}
      running={running} onToggle={() => setRunning((v) => !v)} lamps={lamps}
      buttons={<Round icon="tram.fill" label="Next station now" on={false} onPress={() => next.current?.()} />}
      controls={<Pills value={minutes} onPick={(v) => change({ minutes: v })}
        options={[15, 30, 60].map((v) => ({ value: v, label: `${v} min` }))} />} />
  );
}
