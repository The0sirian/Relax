import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSharedValue, withTiming } from 'react-native-reanimated';

import { EMBERS, HearthArt } from '@/HearthArt';
import { useClock, useCountdown, useLamps } from '@/shell/hooks';
import { usePrefs } from '@/shell/prefs';
import { Pills, Screen } from '@/shell/ui';
import { loopOf } from '@/sound';

export default function Hearth() {
  const { width, height } = useWindowDimensions();
  const [running, setRunning] = useState(false);
  const [{ minutes }, change] = usePrefs('hearth', { minutes: 30 });
  const t = useClock();
  const burn = useSharedValue(EMBERS);
  const lamps = useLamps(running, 'hearth');
  const left = useCountdown(running, minutes, () => setRunning(false));

  // the fire slowly burns down to embers
  // Not lit, it is only embers.
  useEffect(() => {
    const size = running ? 1 - (1 - EMBERS) * (1 - left / (minutes * 60000)) : EMBERS;
    burn.set(withTiming(size, { duration: running ? 1000 : 3000 }));
  }, [running, left, minutes, burn]);

  useEffect(() => {
    if (!running) return;
    const fire = loopOf(require('../../assets/sounds/hearth.m4a'));
    fire.start();
    return () => fire.stop();
  }, [running]);

  const { set, ids } = lamps;
  useEffect(() => {
    if (!running) return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    // every lamp has its own endless flicker, so no two move together
    const flick = (lamp: string) => {
      set({ bright: (34 + Math.random() * 20) * burn.get(), rgb: [255, 125 + Math.round(Math.random() * 40), 25], fade: 0.5 + Math.random() * 0.8 }, [lamp]);
      timers.add(setTimeout(() => flick(lamp), 300 + Math.random() * 700));
    };
    ids.forEach((lamp) => timers.add(setTimeout(() => flick(lamp), 1500 + Math.random() * 800))); // after the lamps are remembered
    return () => timers.forEach(clearTimeout);
  }, [running, set, burn, ids]);

  const art = <HearthArt t={t} burn={burn} width={width} height={height} />;

  return (
    <Screen title="Hearth" hint={running ? `${Math.ceil(left / 60000)} min left` : 'Touch the fire to light it'} art={art}
      running={running} onToggle={() => setRunning((v) => !v)} lamps={lamps}
      controls={<Pills value={minutes} onPick={(v) => change({ minutes: v })}
        options={[15, 30, 60].map((v) => ({ value: v, label: `${v} min` }))} />} />
  );
}
