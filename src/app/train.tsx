import { BlurMask, Canvas, Circle, Group, LinearGradient, Path, Rect, vec } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { type SharedValue, Easing, useDerivedValue, useFrameCallback, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import type { Look } from '@/haCore';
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

// Three rows of pine trees at different distances; far ones are dark blue and slow, near ones black and fast.
const LAYERS = [
  { base: 0.62, min: 0.05, max: 0.1, count: 30, color: '#0c1830', speed: 0.2 },
  { base: 0.72, min: 0.08, max: 0.15, count: 18, color: '#070f1f', speed: 0.45 },
  { base: 0.88, min: 0.12, max: 0.24, count: 10, color: '#03060d', speed: 1 },
];

// One row as a path, three screens wide: the same pattern every `w`, so it can scroll round without a seam.
function row(layer: (typeof LAYERS)[number], w: number, h: number, seed: number) {
  let r = seed;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const base = layer.base * h;
  const trees = Array.from({ length: layer.count }, (_, i) => ({
    c: ((i + 0.2 + 0.6 * rnd()) / layer.count) * w, h: (layer.min + rnd() * (layer.max - layer.min)) * h,
  }));
  let d = `M 0 ${h} L 0 ${base}`;
  for (let k = 0; k < 3; k++) {
    for (const { c, h: th } of trees) {
      const x = c + k * w, half = th * 0.24;
      d += ` L ${x - half} ${base} L ${x - half * 0.6} ${base - th * 0.45} L ${x - half * 0.8} ${base - th * 0.45}`
        + ` L ${x} ${base - th} L ${x + half * 0.8} ${base - th * 0.45} L ${x + half * 0.6} ${base - th * 0.45} L ${x + half} ${base}`;
    }
  }
  return `${d} L ${3 * w} ${base} L ${3 * w} ${h} Z`;
}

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

  const paths = useMemo(() => LAYERS.map((l, i) => row(l, width, height, 7 + i * 13)), [width, height]);
  const sway = useDerivedValue(() => [{ translateY: (Math.sin(t.value * 4.2) * 1.2 + Math.sin(t.value * 2.7) * 0.8) * (0.2 + 0.8 * speed.value) }]);
  const platform = useDerivedValue(() => station.value);
  const glow = useDerivedValue(() => station.value * 0.85);
  const art = (
    <Canvas style={{ width, height }}>
      <Rect x={0} y={0} width={width} height={height}>
        <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={['#03060f', '#0b1530', '#101c3a']} />
      </Rect>
      <Circle cx={width * 0.76} cy={height * 0.17} r={22} color="#e9f0ff" opacity={0.85}>
        <BlurMask blur={7} style="solid" />
      </Circle>
      <Group transform={sway}>
        {LAYERS.map((l, i) => <Row key={i} d={paths[i]} color={l.color} factor={l.speed} pos={pos} w={width} />)}
        {kind === 'steam' && Array.from({ length: 7 }, (_, i) => <Smoke key={i} i={i} t={t} speed={speed} width={width} height={height} />)}
        <Rect x={0} y={height * 0.9} width={width} height={height * 0.1} color="#14141a" opacity={platform} />
        {[0.18, 0.5, 0.82].map((x) => (
          <Group key={x} opacity={glow}>
            <Rect x={width * x - 1.5} y={height * 0.7} width={3} height={height * 0.2} color="#2a2a30" />
            <Circle cx={width * x} cy={height * 0.7} r={14} color="#ffc987"><BlurMask blur={14} style="normal" /></Circle>
          </Group>
        ))}
      </Group>
    </Canvas>
  );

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

// Smoke from the engine: puffs rise and drift back, faster when the train is.
function Smoke({ i, t, speed, width, height }: { i: number; t: SharedValue<number>; speed: SharedValue<number>; width: number; height: number }) {
  const life = useDerivedValue(() => (t.value * 0.12 + i / 7) % 1);
  const x = useDerivedValue(() => width * (0.82 - 0.7 * life.value * (0.3 + 0.7 * speed.value)));
  const y = useDerivedValue(() => height * (0.5 - 0.22 * life.value));
  const r = useDerivedValue(() => 10 + 46 * life.value);
  const opacity = useDerivedValue(() => 0.22 * Math.sin(Math.PI * life.value) * (0.3 + 0.7 * speed.value));
  return <Circle cx={x} cy={y} r={r} color="#8d95a8" opacity={opacity}><BlurMask blur={18} style="normal" /></Circle>;
}

function Row({ d, color, factor, pos, w }: { d: string; color: string; factor: number; pos: ReturnType<typeof useSharedValue<number>>; w: number }) {
  const move = useDerivedValue(() => [{ translateX: -((pos.value * factor) % w) }]);
  return <Path path={d} color={color} transform={move} />;
}
