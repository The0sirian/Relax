import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { AuroraArt } from '@/scenes';
import { useClock, useLamps } from '@/shell/hooks';
import { Screen } from '@/shell/ui';
import { loopOf } from '@/sound';

const COLOURS: [number, number, number][] = [[36, 223, 178], [90, 123, 255], [164, 85, 232], [67, 240, 138]];

export default function Aurora() {
  const { width, height } = useWindowDimensions();
  const [running, setRunning] = useState(false);
  const t = useClock();
  const fx = useSharedValue(width / 2);
  const fy = useSharedValue(-400); // nothing pulls the lights: they drift by themselves
  const lamps = useLamps(running, 'aurora');
  const { set, ids } = lamps;
  const lampKey = ids.join();

  useEffect(() => {
    if (!running) return;
    const hum = loopOf(require('../../assets/sounds/aurora.m4a'));
    hum.start(0.8);
    return () => hum.stop();
  }, [running]);

  // each lamp has its own colour, and they slowly move on
  useEffect(() => {
    if (!running || !lampKey) return;
    const rooms = lampKey.split(',');
    let turn = 0;
    const timer = setInterval(() => {
      const i = turn % rooms.length;
      set({ bright: 25 + Math.random() * 25, rgb: COLOURS[(i + Math.floor(turn / rooms.length)) % COLOURS.length], fade: 3 }, [rooms[i]]);
      turn++;
    }, 1200);
    return () => clearInterval(timer);
  }, [running, set, lampKey]);

  const sky = <AuroraArt t={t} fx={fx} fy={fy} width={width} height={height} />;

  return (
    <Screen title="Aurora" hint={running ? 'Watch the lights drift' : 'Touch the sky to begin'} art={sky}
      running={running} onToggle={() => setRunning((v) => !v)} lamps={lamps} />
  );
}
