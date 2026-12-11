import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSharedValue, withTiming } from 'react-native-reanimated';

import { TidesArt } from '@/scenes';
import { useClock, useLamps } from '@/shell/hooks';
import { Screen } from '@/shell/ui';
import { loopOf } from '@/sound';
import loudness from '../../assets/sounds/waves.json';

export default function Tides() {
  const { width, height } = useWindowDimensions();
  const [running, setRunning] = useState(false);
  const t = useClock();
  const swell = useSharedValue(0.3);
  const lamps = useLamps(running, 'tides');
  const { set } = lamps;

  useEffect(() => {
    if (!running) return;
    const sea = loopOf(require('../../assets/sounds/waves.m4a'));
    sea.start();
    let beat = 0;
    // the drawing and the lamps follow the loudness of the recording (one value per half second)
    const timer = setInterval(() => {
      const now = loudness[Math.floor(sea.player.currentTime * 2) % loudness.length] ?? 0;
      swell.set(withTiming(now, { duration: 700 }));
      if (beat++ % 3 === 0) set({ bright: 8 + 50 * now, rgb: [20, 90 + Math.round(90 * now), 255], fade: 1.4 });
    }, 500);
    return () => {
      clearInterval(timer);
      swell.set(withTiming(0.3, { duration: 2000 }));
      sea.stop();
    };
  }, [running, set, swell]);

  const art = <TidesArt t={t} swell={swell} width={width} height={height} />;

  return (
    <Screen title="Tides" hint={running ? 'Breathe with the waves' : 'Touch the sea to listen'} art={art}
      running={running} onToggle={() => setRunning((v) => !v)} lamps={lamps} />
  );
}
