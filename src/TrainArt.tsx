import { BlurMask, Canvas, Circle, Group, LinearGradient, Path, Rect, vec } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { type SharedValue, useDerivedValue, type useSharedValue } from 'react-native-reanimated';

export // Three rows of pine trees at different distances; far ones are dark blue and slow, near ones black and fast.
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

// The night outside the train, full screen: moon, three rows of trees, and the platform when it stands in a station.
export function TrainArt({ t, speed, pos, station, steam, width, height }: {
  t: SharedValue<number>; speed: SharedValue<number>; pos: SharedValue<number>; station: SharedValue<number>;
  steam: boolean; width: number; height: number;
}) {
  const paths = useMemo(() => LAYERS.map((l, i) => row(l, width, height, 7 + i * 13)), [width, height]);
  const sway = useDerivedValue(() => [{ translateY: (Math.sin(t.value * 4.2) * 1.2 + Math.sin(t.value * 2.7) * 0.8) * (0.2 + 0.8 * speed.value) }]);
  const glow = useDerivedValue(() => station.value * 0.85);
  return (
    <Canvas style={{ width, height }}>
      <Rect x={0} y={0} width={width} height={height}>
        <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={['#03060f', '#0b1530', '#101c3a']} />
      </Rect>
      <Circle cx={width * 0.76} cy={height * 0.17} r={22} color="#e9f0ff" opacity={0.85}>
        <BlurMask blur={7} style="solid" />
      </Circle>
      <Group transform={sway}>
        {LAYERS.map((l, i) => <Row key={i} d={paths[i]} color={l.color} factor={l.speed} pos={pos} w={width} />)}
        {steam && Array.from({ length: 7 }, (_, i) => <Smoke key={i} i={i} t={t} speed={speed} width={width} height={height} />)}
        <Rect x={0} y={height * 0.9} width={width} height={height * 0.1} color="#14141a" opacity={station} />
        {[0.18, 0.5, 0.82].map((x) => (
          <Group key={x} opacity={glow}>
            <Rect x={width * x - 1.5} y={height * 0.7} width={3} height={height * 0.2} color="#2a2a30" />
            <Circle cx={width * x} cy={height * 0.7} r={14} color="#ffc987"><BlurMask blur={14} style="normal" /></Circle>
          </Group>
        ))}
      </Group>
    </Canvas>
  );
}
