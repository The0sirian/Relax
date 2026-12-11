import { BlurMask, Canvas, Circle, Path } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { type SharedValue, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { useClock, useLamps } from '@/shell/hooks';
import { Screen } from '@/shell/ui';
import { loopOf } from '@/sound';
import loudness from '../../assets/sounds/waves.json';

// One layer of sea: a wavy line, filled to the bottom. `swell` raises it with the real waves.
function Water({ t, swell, width, height, level, color, pace, size }: {
  t: SharedValue<number>; swell: SharedValue<number>; width: number; height: number;
  level: number; color: string; pace: number; size: number;
}) {
  const path = useDerivedValue(() => {
    const top = height * (level - 0.14 * swell.value);
    let d = `M 0 ${height}`;
    for (let x = 0; x <= width + 12; x += 12) {
      d += ` L ${x} ${top + size * Math.sin(x / 70 + t.value * pace) + size * 0.5 * Math.sin(x / 31 - t.value * pace * 1.6)}`;
    }
    return `${d} L ${width + 12} ${height} Z`;
  });
  return <Path path={path} color={color} />;
}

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

  const sea = { t, swell, width, height };
  const art = (
    <Canvas style={{ width, height }}>
      <Circle cx={width * 0.72} cy={height * 0.2} r={26} color="#cfe8ff" opacity={0.8}>
        <BlurMask blur={10} style="solid" />
      </Circle>
      <Water {...sea} level={0.46} color="#06243a" pace={0.5} size={9} />
      <Water {...sea} level={0.52} color="#073250" pace={-0.7} size={12} />
      <Water {...sea} level={0.59} color="#041a2c" pace={0.9} size={10} />
    </Canvas>
  );

  return (
    <Screen title="Tides" hint={running ? 'Breathe with the waves' : 'Touch the sea to listen'} art={art}
      running={running} onToggle={() => setRunning((v) => !v)} lamps={lamps} />
  );
}
