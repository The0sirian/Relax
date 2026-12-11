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

// How far the station is off to the side when it is not there: 1.1 times as fast as the nearest trees while
// they slow down (320 px/s at full speed, over the 9 s of braking, so 320 * 9 / 3 px), so it moves a little faster than they do.
export const STATION_TRAVEL = 1.1 * 320 * 3;
export const TRAIN_SOFT = 2.5; // how soft the scene is when it is not a tile

// A small cosy village station: brick, a gabled roof with a chimney and a clock, a lit door and windows, gas lamps, a platform.
// It slides in from the right as `station` goes 0 to 1, and out to the left as it goes on to 2.
function Station({ station, width, height }: { station: SharedValue<number>; width: number; height: number }) {
  const slide = useDerivedValue(() => [{ translateX: STATION_TRAVEL * (1 - station.value) }]);
  const w = width * 0.56, x0 = (width - w) / 2, h = height * 0.13, floor = height * 0.9, top = floor - h;
  const apex = top - height * 0.05;
  return (
    <Group transform={slide}>
      <Blur blur={1.5} />
      <Rect x={-width * 0.2} y={floor} width={width * 1.4} height={height * 0.2} color="#101018" />
      <Rect x={x0} y={top} width={w} height={h} color="#21161a" />
      <Path path={`M ${x0 - 12} ${top + 2} L ${x0 + w / 2} ${apex} L ${x0 + w + 12} ${top + 2} Z`} color="#140b0f" />
      <Rect x={x0 + w * 0.16} y={apex + height * 0.004} width={13} height={height * 0.045} color="#140b0f" />
      <Circle cx={x0 + w / 2} cy={top - height * 0.018} r={6} color="#ffe2b0" opacity={0.9} />
      <Rect x={x0 - 8} y={top + h * 0.16} width={w + 16} height={5} color="#140b0f" />
      <Rect x={x0 + w * 0.12} y={top + h * 0.3} width={w * 0.17} height={h * 0.36} color="#ffc987" opacity={0.85} />
      <Rect x={x0 + w * 0.71} y={top + h * 0.3} width={w * 0.17} height={h * 0.36} color="#ffc987" opacity={0.85} />
      <Rect x={x0 + w * 0.42} y={top + h * 0.4} width={w * 0.16} height={h * 0.6} color="#ffb464" opacity={0.9} />
      <Circle cx={x0 + w / 2} cy={top + h * 0.7} r={w * 0.22} color="#ffc987" opacity={0.18}><BlurMask blur={16} style="normal" /></Circle>
      {[x0 - 26, x0 + w + 26].map((x) => (
        <Group key={x}>
          <Rect x={x - 1.5} y={floor - height * 0.1} width={3} height={height * 0.1} color="#2a2a30" />
          <Circle cx={x} cy={floor - height * 0.1} r={11} color="#ffc987"><BlurMask blur={12} style="normal" /></Circle>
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
  const drift = useDerivedValue(() => [{ translateX: -((pos.value * 0.02) % width) }]); // the stars only drift a little
  return (
    <Canvas style={{ width, height }}>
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
        <Station station={station} width={width} height={height} />
      </Group>
    </Canvas>
  );
}
