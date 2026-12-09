import { Blur, Circle, Group, LinearGradient, Path, Skia, vec } from '@shopify/react-native-skia';
import { useWindowDimensions } from 'react-native';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';

import { mix } from './colors';
import type { FlowerProps } from './Flower';
import { FlowerCanvas } from './FlowerCanvas';

const MINT = '#24dfb2';
const CYAN = '#00c8e8';

// Ripples: six separate rings leave the centre one after another, each stopping at its own edge
// (the first one goes furthest). On the exhale they return in reverse order. The breath is the travel.
const RINGS = 6;
const STAGGER = 0.1; // how much of the breath passes between one ring leaving and the next

function Ring({ progress, size, j }: { progress: SharedValue<number>; size: number; j: number }) {
  // j = 0 is the outermost ring, it leaves first.
  const t = useDerivedValue(() => {
    const x = Math.min(Math.max((progress.value - j * STAGGER) / (1 - (RINGS - 1) * STAGGER), 0), 1);
    return 0.5 - 0.5 * Math.cos(Math.PI * x); // soft start and stop
  });
  const edge = size * 0.46 * (RINGS - j) / RINGS;
  const r = useDerivedValue(() => size * 0.015 + edge * t.value);
  const opacity = useDerivedValue(() => Math.min(t.value * 5, 1) * (0.85 - 0.08 * j));
  return (
    <Circle
      cx={size / 2}
      cy={size / 2}
      r={r}
      style="stroke"
      strokeWidth={size / 70}
      color={mix(CYAN, MINT, j / (RINGS - 1))}
      opacity={opacity}
    />
  );
}

export function RippleFlower({ progress, size }: FlowerProps) {
  const c = size / 2;
  const rings = Array.from({ length: RINGS }, (_, j) => <Ring key={j} progress={progress} size={size} j={j} />);
  // The centre dot swells a little with the breath; a soft haze sits behind everything.
  const dot = useDerivedValue(() => size * 0.035 * (1 + 0.6 * progress.value));
  const haze = useDerivedValue(() => size * 0.46 * (0.2 + 0.8 * progress.value));
  const hazeOpacity = useDerivedValue(() => 0.08 + 0.14 * progress.value);
  return (
    <FlowerCanvas size={size}>
      <Circle cx={c} cy={c} r={haze} color={MINT} opacity={hazeOpacity}>
        <Blur blur={size / 8} />
      </Circle>
      <Group opacity={0.5}>
        <Blur blur={size / 25} />
        {rings}
      </Group>
      <Group>
        <Blur blur={size / 150} />
        {rings}
      </Group>
      <Circle cx={c} cy={c} r={dot} color="#e8fff9" opacity={0.3}>
        <Blur blur={size / 40} />
      </Circle>
      <Circle cx={c} cy={c} r={dot} color="#e8fff9" />
    </FlowerCanvas>
  );
}

// Tide: water across the whole screen width, rising to 90% of the screen height at full breath.
// Plain worklet taking numbers: reading progress.value inside the derived value is what makes it update.
const HALF = 1.35; // canvas extent from the centre, in flower sizes: wider and taller than a phone screen

function wave(p: number, shift: number, amp: number, c: number, size: number, H: number) {
  'worklet';
  const b = Skia.PathBuilder.Make();
  const left = c - HALF * size;
  const bottom = c + HALF * size;
  // Screen bottom sits 60% of the screen below the flower's centre (the flower is at 39.5% from the top).
  const level = c + 0.605 * H - 0.9 * H * (0.05 + 0.95 * p);
  b.moveTo(left, bottom);
  for (let s = 0; s <= 32; s++) {
    const t = s / 32;
    b.lineTo(left + 2 * HALF * size * t, level + Math.sin(t * Math.PI * 4 + p * 9 + shift) * size * amp);
  }
  b.lineTo(c + HALF * size, bottom);
  b.close();
  return b.detach();
}

export function TideFlower({ progress, size }: FlowerProps) {
  const { height: H } = useWindowDimensions();
  const c = size / 2;
  const back = useDerivedValue(() => wave(progress.value, 2, 0.03, c, size, H));
  const front = useDerivedValue(() => wave(progress.value, 0, 0.025, c, size, H));
  // Light surface, mint, cyan, then a deeper blue down in the water.
  const colors = ['#9ff8e6', MINT, '#14b8d6', '#2c6fc4'];
  const start = vec(c, c + 0.605 * H - 0.9 * H);
  const end = vec(c, c + 0.605 * H);
  const water = <LinearGradient start={start} end={end} colors={colors} />;
  return (
    <FlowerCanvas size={size}>
      <Group opacity={0.4}>
        <Blur blur={size / 50} />
        <Path path={back}>{water}</Path>
      </Group>
      <Group opacity={0.55} blendMode="screen">
        <Blur blur={size / 12} />
        <Path path={front}>{water}</Path>
      </Group>
      <Group opacity={0.65}>
        <Blur blur={size / 90} />
        <Path path={front}>{water}</Path>
      </Group>
    </FlowerCanvas>
  );
}
