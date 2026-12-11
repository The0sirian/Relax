import { useEffect, useRef, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useSharedValue, withTiming } from 'react-native-reanimated';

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
  const fy = useSharedValue(-400); // far away: no pull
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

  // A finger that drew through the sky must not also count as a tap that starts or stops.
  const from = useRef({ x: 0, y: 0 });
  const drew = useRef(false);
  const begin = (e: { nativeEvent: { pageX: number; pageY: number } }) => {
    from.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    drew.current = false;
    touch(e);
  };
  const touch = (e: { nativeEvent: { pageX: number; pageY: number } }) => {
    if (Math.hypot(e.nativeEvent.pageX - from.current.x, e.nativeEvent.pageY - from.current.y) > 12) drew.current = true;
    fx.set(withTiming(e.nativeEvent.pageX, { duration: 250 }));
    fy.set(withTiming(e.nativeEvent.pageY, { duration: 250 }));
  };
  const sky = <AuroraArt t={t} fx={fx} fy={fy} width={width} height={height} />;

  return (
    <View style={{ flex: 1 }} onTouchStart={begin} onTouchMove={touch}
      onTouchEnd={() => fy.set(withTiming(-400, { duration: 2500 }))}>
      <Screen title="Aurora" hint={running ? 'Draw through the lights' : 'Touch the sky to begin'} art={sky}
        running={running} onToggle={() => { if (!drew.current) setRunning((v) => !v); }} lamps={lamps} />
    </View>
  );
}
