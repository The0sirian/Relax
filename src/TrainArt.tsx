import { Wrap } from '@/Wrap';
import { Blur, BlurMask, Circle, Group, LinearGradient, Path, Rect, vec } from '@shopify/react-native-skia';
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
  let d = `M 0 ${h + 60} L 0 ${base}`;
  for (let k = 0; k < 3; k++) {
    for (const { c, h: th } of trees) {
      const x = c + k * w, half = th * 0.24;
      d += ` L ${x - half} ${base} L ${x - half * 0.6} ${base - th * 0.45} L ${x - half * 0.8} ${base - th * 0.45}`
        + ` L ${x} ${base - th} L ${x + half * 0.8} ${base - th * 0.45} L ${x + half * 0.6} ${base - th * 0.45} L ${x + half} ${base}`;
    }
  }
  return `${d} L ${3 * w} ${base} L ${3 * w} ${h + 60} Z`;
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

// One lamp post passes every 20 s, a little faster than the nearest trees (320 px/s at full speed): a post every 1.1 * 320 * 20 px.
export const POST_FACTOR = 1.1;
export const POST_GAP = 1.1 * 320 * 20;
export const TRAIN_SOFT = 2.5; // how soft the scene is when it is not a tile

function Post({ pos, width, height }: { pos: SharedValue<number>; width: number; height: number }) {
  const slide = useDerivedValue(() => [{ translateX: width + 40 - ((pos.value * POST_FACTOR) % POST_GAP) }]);
  const top = height * 0.55, ground = height * 0.96;
  return (
    <Group transform={slide}>
      <Blur blur={1.5} />
      <Rect x={-2} y={top} width={4} height={ground - top} color="#0b0d14" />
      <Rect x={-9} y={top - 6} width={18} height={8} color="#0b0d14" />
      <Circle cx={0} cy={top + 6} r={7} color="#ffd9a0" />
      <Circle cx={0} cy={top + 6} r={40} color="#ffc987" opacity={0.35}><BlurMask blur={30} style="normal" /></Circle>
    </Group>
  );
}

// The night outside the train, full screen: stars, moon, three rows of trees, and lamp posts going by.
export function TrainArt({ t, speed, pos, blur, width, height, flat }: {
  t: SharedValue<number>; speed: SharedValue<number>; pos: SharedValue<number>; blur: SharedValue<number>;
  width: number; height: number; flat?: boolean;
}) {
  const paths = useMemo(() => LAYERS.map((l, i) => row(l, width, height, 7 + i * 13)), [width, height]);
  const sway = useDerivedValue(() => [{ translateY: (Math.sin(t.value * 4.2) * 1.2 + Math.sin(t.value * 2.7) * 0.8) * (0.2 + 0.8 * speed.value) }]);
  const star0 = useDerivedValue(() => 0.55 + 0.35 * Math.sin(t.value * 0.9));
  const star1 = useDerivedValue(() => 0.55 + 0.35 * Math.sin(t.value * 1.4 + 2));
  const star2 = useDerivedValue(() => 0.55 + 0.35 * Math.sin(t.value * 1.9 + 4));
  const twinkle = [star0, star1, star2];
  const drift = useDerivedValue(() => [{ translateX: -((pos.value * 0.02) % width) }]); // the stars only drift a little
  return (
    <Wrap flat={flat} width={width} height={height}>
      <Rect x={0} y={0} width={width} height={height}>
        <LinearGradient start={vec(0, 0)} end={vec(0, height * 0.8)} colors={['#02040c', '#0a1430', '#1a2a55']} />
      </Rect>
      <Group transform={drift}>
        {[0, width].map((shift) => twinkle.map((o, g) => (
          <Group key={`${shift}-${g}`} opacity={o}>
            {STARS.filter((s) => s.g === g && s.y < 0.62).map((s, i) => <Circle key={i} cx={s.x * width + shift} cy={s.y * height} r={s.r} color="#dfe8ff" />)}
          </Group>
        )))}
      </Group>
      <Circle cx={width * 0.76} cy={height * 0.17} r={22} color="#e9f0ff" opacity={0.85}>
        <BlurMask blur={7} style="solid" />
      </Circle>
      <Group transform={sway}>
        <Blur blur={blur} />
        {LAYERS.map((l, i) => <Row key={i} d={paths[i]} color={l.color} factor={l.speed} pos={pos} w={width} />)}
        <Post pos={pos} width={width} height={height} />
      </Group>
    </Wrap>
  );
}
