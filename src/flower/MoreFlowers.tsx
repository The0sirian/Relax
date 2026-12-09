import { Blur, Circle, Group, LinearGradient, Path, Points, RadialGradient, Skia, vec } from '@shopify/react-native-skia';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';

import { mix } from './colors';
import type { FlowerProps } from './Flower';
import { FlowerCanvas } from './FlowerCanvas';

const MINT = '#24dfb2';
const CYAN = '#00c8e8';
const CLOSED = 0.18;

// Orb: one soft glowing sphere with a haze that swells with the breath.
export function OrbFlower({ progress, size }: FlowerProps) {
  const c = size / 2;
  const r = useDerivedValue(() => size * (0.07 + 0.3 * progress.value));
  const halo = useDerivedValue(() => size * (0.12 + 0.36 * progress.value));
  const haloOpacity = useDerivedValue(() => 0.18 + 0.22 * progress.value);
  return (
    <FlowerCanvas size={size}>
      <Circle cx={c} cy={c} r={halo} color={MINT} opacity={haloOpacity}>
        <Blur blur={size / 9} />
      </Circle>
      <Circle cx={c} cy={c} r={r}>
        <RadialGradient c={vec(c, c)} r={r} colors={['#f2fffb', '#24dfb2e6', '#00c8e800']} positions={[0, 0.55, 1]} />
      </Circle>
    </FlowerCanvas>
  );
}

// Ripples: soft rings spread out from the centre like water, and gather back on the exhale.
function Ring({ progress, size, k }: { progress: SharedValue<number>; size: number; k: number }) {
  const N = 6;
  const r = useDerivedValue(() => size * 0.46 * (k / N) * (0.15 + 0.85 * progress.value));
  return (
    <Circle
      cx={size / 2}
      cy={size / 2}
      r={r}
      style="stroke"
      strokeWidth={size / 60}
      color={mix(MINT, CYAN, k / N)}
      opacity={0.6 - 0.07 * k}
    />
  );
}

export function RippleFlower({ progress, size }: FlowerProps) {
  return (
    <FlowerCanvas size={size}>
      <Group>
        <Blur blur={size / 150} />
        {[1, 2, 3, 4, 5, 6].map((k) => (
          <Ring key={k} progress={progress} size={size} k={k} />
        ))}
      </Group>
    </FlowerCanvas>
  );
}

// Stardust: a few hundred specks drift out into a loose bloom and back in again.
const COUNT = 180;
const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const SPECKS = Array.from({ length: COUNT }, (_, i) => ({
  a: rand(i) * Math.PI * 2,
  f: Math.sqrt(rand(i + 500)),
}));

export function StardustFlower({ progress, twist, size }: FlowerProps) {
  const c = size / 2;
  const R = size * 0.46;
  const points = useDerivedValue(() =>
    SPECKS.map(({ a, f }) => {
      const open = CLOSED + (1 - CLOSED) * progress.value;
      const aa = a + (1 - progress.value) * twist.value * (Math.PI / 6);
      return vec(c + Math.cos(aa) * R * f * open, c + Math.sin(aa) * R * f * open);
    }),
  );
  return (
    <FlowerCanvas size={size}>
      <Points points={points} mode="points" color={MINT} strokeWidth={size / 28} strokeCap="round" opacity={0.25}>
        <Blur blur={size / 60} />
      </Points>
      <Points points={points} mode="points" color="#d8fff6" strokeWidth={size / 110} strokeCap="round" opacity={0.85} />
    </FlowerCanvas>
  );
}

// Tide: a circle filling with a gently swaying wave, the water level is the breath.
export function TideFlower({ progress, size }: FlowerProps) {
  const c = size / 2;
  const R = size * 0.4;
  const clip = Skia.PathBuilder.Make().addCircle(c, c, R).detach();
  const wave = (shift: number, amp: number) => {
    'worklet';
    const b = Skia.PathBuilder.Make();
    const level = c + R - 2 * R * (0.06 + 0.88 * progress.value);
    b.moveTo(c - R, c + R + 4);
    for (let s = 0; s <= 24; s++) {
      const t = s / 24;
      b.lineTo(c - R + 2 * R * t, level + Math.sin(t * Math.PI * 3 + progress.value * 9 + shift) * R * amp);
    }
    b.lineTo(c + R, c + R + 4);
    b.close();
    return b.detach();
  };
  const back = useDerivedValue(() => wave(2, 0.05));
  const front = useDerivedValue(() => wave(0, 0.04));
  const colors = [mix(MINT, CYAN, 0.2), mix(MINT, CYAN, 0.9)];
  return (
    <FlowerCanvas size={size}>
      <Circle cx={c} cy={c} r={R} style="stroke" strokeWidth={size / 200} color={MINT} opacity={0.35} />
      <Group clip={clip}>
        <Path path={back} opacity={0.4}>
          <LinearGradient start={vec(c, c - R)} end={vec(c, c + R)} colors={colors} />
        </Path>
        <Path path={front} opacity={0.65}>
          <LinearGradient start={vec(c, c - R)} end={vec(c, c + R)} colors={colors} />
        </Path>
      </Group>
    </FlowerCanvas>
  );
}

// Lotus: three layers of petals, turning against each other for depth.
function Dot({ progress, size, i, n, R, half, color }: {
  progress: SharedValue<number>; size: number; i: number; n: number; R: number; half: number; color: string;
}) {
  const a = ((i + half) / n) * Math.PI * 2;
  const cx = useDerivedValue(() => size / 2 + Math.cos(a) * R * 0.9 * progress.value);
  const cy = useDerivedValue(() => size / 2 + Math.sin(a) * R * 0.9 * progress.value);
  const r = useDerivedValue(() => R * (CLOSED + (1 - CLOSED) * progress.value));
  return <Circle cx={cx} cy={cy} r={r} color={color} opacity={0.34} blendMode="screen" />;
}

function Layer({ progress, twist, size, n, R, dir, half, color }: FlowerProps & {
  n: number; R: number; dir: number; half: number; color: string;
}) {
  const c = size / 2;
  const turn = useDerivedValue(() => [{ rotate: dir * (1 - progress.value) * twist.value * (Math.PI / 6) }]);
  return (
    <Group transform={turn} origin={vec(c, c)}>
      {Array.from({ length: n }, (_, i) => (
        <Dot key={i} progress={progress} size={size} i={i} n={n} R={R} half={half} color={color} />
      ))}
    </Group>
  );
}

export function LotusFlower({ progress, twist, size }: FlowerProps) {
  const p = { progress, twist, size };
  return (
    <FlowerCanvas size={size}>
      <Layer {...p} n={8} R={size * 0.21} dir={1} half={0} color={mix(MINT, CYAN, 0.7)} />
      <Layer {...p} n={8} R={size * 0.15} dir={-1} half={0.5} color={mix(MINT, CYAN, 0.4)} />
      <Layer {...p} n={6} R={size * 0.09} dir={1} half={0} color={MINT} />
    </FlowerCanvas>
  );
}
