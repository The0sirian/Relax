import { BlurMask, Canvas, Circle, Path } from '@shopify/react-native-skia';
import { useEffect, useRef, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { type SharedValue, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { useClock, useLamps } from '@/shell/hooks';
import { Screen } from '@/shell/ui';
import { loopOf } from '@/sound';

const RIBBONS = [
  { color: '#24dfb2', level: 0.26, tall: 90, pace: 0.23 },
  { color: '#5a7bff', level: 0.34, tall: 70, pace: -0.17 },
  { color: '#a455e8', level: 0.42, tall: 80, pace: 0.13 },
  { color: '#43f08a', level: 0.2, tall: 50, pace: -0.29 },
];
const COLOURS: [number, number, number][] = [[36, 223, 178], [90, 123, 255], [164, 85, 232], [67, 240, 138]];

function Ribbon({ t, fx, fy, i, width, height }: {
  t: SharedValue<number>; fx: SharedValue<number>; fy: SharedValue<number>; i: number; width: number; height: number;
}) {
  const r = RIBBONS[i];
  // a wavy line that bends towards the finger
  const path = useDerivedValue(() => {
    let d = '';
    for (let x = -20; x <= width + 20; x += 16) {
      const pull = Math.exp(-(((x - fx.value) / 110) ** 2));
      const base = height * r.level + 34 * Math.sin(x / 90 + t.value * r.pace * 3 + i)
        + 18 * Math.sin(x / 37 - t.value * r.pace * 5);
      const y = base + (fy.value - base) * pull * 0.7;
      d += `${d ? ' L' : 'M'} ${x} ${y}`;
    }
    return d;
  });
  const breathe = useDerivedValue(() => 0.35 + 0.2 * Math.sin(t.value * r.pace * 4 + i * 2));
  return (
    <Path path={path} color={r.color} style="stroke" strokeWidth={r.tall} strokeCap="round" opacity={breathe}>
      <BlurMask blur={34} style="normal" />
    </Path>
  );
}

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
  const sky = (
    <Canvas style={{ width, height }}>
      {Array.from({ length: 40 }, (_, i) => (
        <Circle key={i} cx={(i * 97.3) % width} cy={(i * 53.9) % (height * 0.55)} r={i % 3 ? 0.8 : 1.4} color="#ffffff" opacity={0.5} />
      ))}
      {RIBBONS.map((_, i) => <Ribbon key={i} t={t} fx={fx} fy={fy} i={i} width={width} height={height} />)}
    </Canvas>
  );

  return (
    <View style={{ flex: 1 }} onTouchStart={begin} onTouchMove={touch}
      onTouchEnd={() => fy.set(withTiming(-400, { duration: 2500 }))}>
      <Screen title="Aurora" hint={running ? 'Draw through the lights' : 'Touch the sky to begin'} art={sky}
        running={running} onToggle={() => { if (!drew.current) setRunning((v) => !v); }} lamps={lamps} />
    </View>
  );
}
