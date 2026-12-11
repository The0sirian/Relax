import { BlurMask, Canvas, Circle, Group, LinearGradient, Rect, RoundedRect, rect, rrect, vec } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { type SharedValue, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { useClock, useCountdown, useLamps } from '@/shell/hooks';
import { usePrefs } from '@/shell/prefs';
import { Pills, Screen } from '@/shell/ui';
import { loopOf, ping } from '@/sound';

type Frame = { x: number; y: number; w: number; h: number };

// A light outside the window. Far ones are small and slow.
function Passing({ t, i, frame }: { t: SharedValue<number>; i: number; frame: Frame }) {
  const near = (i % 3) / 2;
  const x = useDerivedValue(() => {
    const span = frame.w + 80;
    return frame.x + frame.w + 40 - ((t.value * (14 + near * 90) + i * 211) % span);
  });
  const y = frame.y + frame.h * (0.42 + 0.4 * ((i * 0.618) % 1));
  return (
    <Circle cx={x} cy={y} r={1.5 + near * 3} color={i % 4 ? '#ffd79a' : '#9fd8ff'} opacity={0.45 + near * 0.4}>
      <BlurMask blur={2 + near * 3} style="solid" />
    </Circle>
  );
}

export default function NightTrain() {
  const { width, height } = useWindowDimensions();
  const [running, setRunning] = useState(false);
  const [{ minutes }, change] = usePrefs('train', { minutes: 30 });
  const t = useClock();
  const station = useSharedValue(0); // 0..1 while a station goes by
  const lamps = useLamps(running, 'train');
  const left = useCountdown(running, minutes, () => setRunning(false));

  useEffect(() => {
    if (!running) return;
    const rails = loopOf(require('../../assets/sounds/train.m4a'));
    rails.start();
    return () => rails.stop();
  }, [running]);

  const { set, ids } = lamps;
  const lampKey = ids.join();
  // Now and then a station: the crossing bell, a bar of light across the window, and the lamps light one after another.
  useEffect(() => {
    if (!running) return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (ms: number, fn: () => void) => { timers.add(setTimeout(fn, ms)); };
    const rooms = lampKey ? lampKey.split(',') : [];
    const night = () => set({ bright: 8, rgb: [60, 80, 160], fade: 2 });
    const pass = () => {
      ping(require('../../assets/sounds/bell.m4a'), 0.35, 1);
      later(3000, () => {
        station.set(0);
        station.set(withTiming(1, { duration: 6000 }));
        rooms.forEach((id, i) => {
          later(i * 1300, () => set({ bright: 55, rgb: [255, 190, 110], fade: 0.8 }, [id]));
          later(i * 1300 + 1100, () => set({ bright: 8, rgb: [60, 80, 160], fade: 1.5 }, [id]));
        });
      });
      later(40000 + Math.random() * 50000, pass);
    };
    later(1500, night);
    later(12000, pass);
    return () => timers.forEach(clearTimeout);
  }, [running, set, lampKey, station]);

  const frame = { x: 28, y: height * 0.17, w: width - 56, h: height * 0.38 };
  const clip = rrect(rect(frame.x, frame.y, frame.w, frame.h), 36, 36);
  const barX = useDerivedValue(() => frame.x + frame.w - station.value * (frame.w + 160));
  const barOpacity = useDerivedValue(() => Math.sin(Math.PI * station.value) * 0.8);
  const sway = useDerivedValue(() => [{ translateY: Math.sin(t.value * 4.2) * 1.2 + Math.sin(t.value * 2.7) * 0.8 }]);
  const art = (
    <Canvas style={{ width, height }}>
      <Group transform={sway}>
        <Group clip={clip}>
          <Rect x={frame.x} y={frame.y} width={frame.w} height={frame.h}>
            <LinearGradient start={vec(0, frame.y)} end={vec(0, frame.y + frame.h)} colors={['#050a1a', '#0d1830', '#03060d']} />
          </Rect>
          <Circle cx={frame.x + frame.w * 0.76} cy={frame.y + frame.h * 0.18} r={18} color="#e9f0ff" opacity={0.85}>
            <BlurMask blur={6} style="solid" />
          </Circle>
          {Array.from({ length: 22 }, (_, i) => <Passing key={i} t={t} i={i} frame={frame} />)}
          <Rect x={barX} y={frame.y} width={70} height={frame.h} color="#ffc987" opacity={barOpacity}>
            <BlurMask blur={30} style="normal" />
          </Rect>
        </Group>
        <RoundedRect x={frame.x} y={frame.y} width={frame.w} height={frame.h} r={36} color="#2c2c2e" style="stroke" strokeWidth={3} />
      </Group>
    </Canvas>
  );

  return (
    <Screen title="Night Train" hint={running ? `${Math.ceil(left / 60000)} min to your stop` : 'Touch the window to leave'} art={art}
      running={running} onToggle={() => setRunning((v) => !v)} lamps={lamps}
      controls={<Pills value={minutes} onPick={(v) => change({ minutes: v })}
        options={[15, 30, 60].map((v) => ({ value: v, label: `${v} min` }))} />} />
  );
}
