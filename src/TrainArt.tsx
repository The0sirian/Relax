import { Blur, BlurMask, Canvas, Circle, Group, LinearGradient, Path, Rect, vec } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { type SharedValue, makeMutable, useDerivedValue, type useSharedValue } from 'react-native-reanimated';

// How far the scenery has moved. Shared, so the start screen and the Night Train screen continue where the other stopped.
export const trainPos = makeMutable(0);

// Three rows of pine trees at different distances; far ones are lighter and slow, near ones black and fast.
// The middle row reaches up to the middle of the screen.
export const LAYERS = [
  { base: 0.63, min: 0.12, max: 0.2, count: 30, color: '#18294f', speed: 0.2 },
  { base: 0.8, min: 0.2, max: 0.3, count: 16, color: '#0c1833', speed: 0.45 },
  { base: 0.92, min: 0.22, max: 0.38, count: 9, color: '#02040a', speed: 1 },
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

function Row({ d, color, factor, pos, w }: { d: string; color: string; factor: number; pos: ReturnType<typeof useSharedValue<number>>; w: number }) {
  const move = useDerivedValue(() => [{ translateX: -((pos.value * factor) % w) }]);
  return <Path path={d} color={color} transform={move} />;
}

// Stars: fixed in the sky, in three groups that twinkle at different times.
const STARS = Array.from({ length: 110 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453, b = Math.sin(i * 78.233) * 24634.6345;
  return { x: a - Math.floor(a), y: b - Math.floor(b), r: 0.6 + ((i * 7) % 5) * 0.3, g: i % 3 };
});

// The station: a building with lit windows and a roof, lamp posts and a platform. It slides in from the right
// as `station` goes 0 to 1, and out to the left as it goes on to 2.
function Station({ station, width, height }: { station: SharedValue<number>; width: number; height: number }) {
  const slide = useDerivedValue(() => [{ translateX: width * (1 - station.value) }]);
  const w = width * 0.9, x0 = width * 0.05, top = height * 0.6, floor = height * 0.9;
  return (
    <Group transform={slide}>
      <Rect x={x0} y={top} width={w} height={floor - top} color="#0e1424" />
      <Path path={`M ${x0 - 14} ${top} L ${x0 + w / 2} ${top - height * 0.07} L ${x0 + w + 14} ${top} Z`} color="#080c18" />
      {Array.from({ length: 12 }, (_, i) => (
        <Rect key={i} x={x0 + w * (0.07 + 0.145 * (i % 6))} y={top + (floor - top) * (i < 6 ? 0.18 : 0.52)} width={w * 0.08} height={(floor - top) * 0.22}
          color="#ffc987" opacity={0.55 + 0.15 * (i % 3)} />
      ))}
      <Rect x={-width * 0.1} y={floor} width={width * 1.2} height={height * 0.1} color="#14141a" />
      {[0.18, 0.5, 0.82].map((x) => (
        <Group key={x}>
          <Rect x={width * x - 1.5} y={height * 0.72} width={3} height={floor - height * 0.72} color="#2a2a30" />
          <Circle cx={width * x} cy={height * 0.72} r={14} color="#ffc987"><BlurMask blur={14} style="normal" /></Circle>
        </Group>
      ))}
    </Group>
  );
}

// The night outside the train, full screen: stars, moon, three rows of trees, and the station when it stands in one.
export function TrainArt({ t, speed, pos, station, blur, width, height }: {
  t: SharedValue<number>; speed: SharedValue<number>; pos: SharedValue<number>; station: SharedValue<number>; blur: SharedValue<number>;
  width: number; height: number;
}) {
  const paths = useMemo(() => LAYERS.map((l, i) => row(l, width, height, 7 + i * 13)), [width, height]);
  const sway = useDerivedValue(() => [{ translateY: (Math.sin(t.value * 4.2) * 1.2 + Math.sin(t.value * 2.7) * 0.8) * (0.2 + 0.8 * speed.value) }]);
  const star0 = useDerivedValue(() => 0.55 + 0.35 * Math.sin(t.value * 0.9));
  const star1 = useDerivedValue(() => 0.55 + 0.35 * Math.sin(t.value * 1.4 + 2));
  const star2 = useDerivedValue(() => 0.55 + 0.35 * Math.sin(t.value * 1.9 + 4));
  const twinkle = [star0, star1, star2];
  return (
    <Canvas style={{ width, height }}>
      <Rect x={0} y={0} width={width} height={height}>
        <LinearGradient start={vec(0, 0)} end={vec(0, height * 0.8)} colors={['#02040c', '#0a1430', '#1a2a55']} />
      </Rect>
      {twinkle.map((o, g) => (
        <Group key={g} opacity={o}>
          {STARS.filter((s) => s.g === g && s.y < 0.62).map((s, i) => <Circle key={i} cx={s.x * width} cy={s.y * height} r={s.r} color="#dfe8ff" />)}
        </Group>
      ))}
      <Circle cx={width * 0.76} cy={height * 0.17} r={22} color="#e9f0ff" opacity={0.85}>
        <BlurMask blur={7} style="solid" />
      </Circle>
      <Group transform={sway}>
        <Blur blur={blur} />
        {LAYERS.map((l, i) => <Row key={i} d={paths[i]} color={l.color} factor={l.speed} pos={pos} w={width} />)}
        <Station station={station} width={width} height={height} />
      </Group>
    </Canvas>
  );
}
