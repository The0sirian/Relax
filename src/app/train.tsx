import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useFrameCallback, useSharedValue, withTiming } from 'react-native-reanimated';

import type { Look } from '@/haCore';
import { POST_FACTOR, POST_GAP, TRAIN_SOFT, TrainArt, trainPos } from '@/TrainArt';
import { useClock, useCountdown, useLamps } from '@/shell/hooks';
import { usePrefs } from '@/shell/prefs';
import { Pills, Screen } from '@/shell/ui';
import { loopOf, ping } from '@/sound';

// Chosen with the gear: the modern train hums, the steam train chuffs and whistles now and then.
const SOUNDS = {
  modern: { rails: require('../../assets/sounds/train.m4a'), whistle: require('../../assets/sounds/whistle.m4a') },
  steam: { rails: require('../../assets/sounds/steam.m4a'), whistle: require('../../assets/sounds/steamwhistle.m4a') },
};
export type Kind = keyof typeof SOUNDS;
const WHOOSH = require('../../assets/sounds/whoosh.m4a');

const NIGHT: Look = { bright: 1, rgb: [30, 40, 90], fade: 2 }; // the lamps are dark until a lamp post goes by
const PASS: Look = { bright: 50, rgb: [255, 190, 110], fade: 0.8 };

export default function NightTrain() {
  const { width, height } = useWindowDimensions();
  const [running, setRunning] = useState(false);
  const [{ minutes, kind: chosen }, change] = usePrefs('train', { minutes: 30, kind: 'modern' });
  const kind: Kind = chosen === 'steam' ? 'steam' : 'modern';
  const sound = SOUNDS[kind];
  const t = useClock();
  const speed = useSharedValue(0); // 0 standing, 1 full speed
  const pos = trainPos;
  const soft = useSharedValue(TRAIN_SOFT);
  const lamps = useLamps(running, 'train');
  const left = useCountdown(running, minutes, () => setRunning(false));
  useFrameCallback((f) => { pos.set(pos.get() + speed.get() * 320 * (f.timeSincePreviousFrame ?? 16) / 1000); });

  useEffect(() => {
    if (!running) return;
    const rails = loopOf(sound.rails);
    rails.start();
    return () => rails.stop();
  }, [running, sound]);

  const { set, ids } = lamps;
  const lampKey = ids.join();
  // The lamps are in the order they were chosen, like a row along the line: each lamp post that goes by sweeps light across them.
  useEffect(() => {
    if (!running) {
      speed.set(withTiming(0, { duration: 3000 }));
      return;
    }
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (ms: number, fn: () => void) => { timers.add(setTimeout(fn, ms)); };
    const rooms = lampKey ? lampKey.split(',') : [];
    speed.set(withTiming(1, { duration: 4000 }));
    later(1500, () => set(NIGHT));

    // where a post is when it is in the middle of the screen, minus what it travels in the 0.6 s the lamps need to answer
    const middle = width / 2 + 40 - POST_FACTOR * 320 * 0.6;
    let was = (pos.get() * POST_FACTOR) % POST_GAP;
    const watch = setInterval(() => {
      const now = (pos.get() * POST_FACTOR) % POST_GAP;
      if (was < middle && now >= middle) {
        later(600, () => ping(WHOOSH, 0.5, 2)); // 0.6 s later the post is in the middle of the screen
        // the light comes from the right: the last lamp in the list (the rightmost) lights first
        [...rooms].reverse().forEach((id, i) => later(i * 700, () => { set(PASS, [id]); later(2600, () => set(NIGHT, [id])); }));
      }
      was = now;
    }, 80);
    timers.add(watch as never);

    // a steam engine whistles now and then
    if (kind === 'steam') {
      const whistle = () => { ping(sound.whistle, 0.4, 1); later(120000 + Math.random() * 60000, whistle); };
      later(40000 + Math.random() * 60000, whistle);
    }
    return () => timers.forEach((id) => { clearTimeout(id); clearInterval(id); });
  }, [running, set, lampKey, speed, sound, kind, pos, width]);

  const art = <TrainArt t={t} speed={speed} pos={pos} blur={soft} width={width} height={height} />;

  const hint = running ? `${Math.ceil(left / 60000)} min to your stop` : 'Touch the night to leave';
  return (
    <Screen title="Night Train" hint={hint} art={art}
      running={running} onToggle={() => setRunning((v) => !v)} lamps={lamps}
      controls={<Pills value={minutes} onPick={(v) => change({ minutes: v })}
        options={[15, 30, 60].map((v) => ({ value: v, label: `${v} min` }))} />} />
  );
}
