import { Blur, Circle, Group, LinearGradient, Path, Skia, vec } from '@shopify/react-native-skia';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';

import { mix } from './colors';
import type { FlowerProps } from './Flower';
import { FlowerCanvas } from './FlowerCanvas';

const MINT = '#24dfb2';
const CYAN = '#00c8e8';

// Ripples: rings travel outward from the centre as you inhale and back in as you exhale,
// fading near the centre and the edge. The breath itself is the travel, so it always reverses with it.
const RINGS = 5;
const TRAVEL = 1.6; // how many ring spacings a full breath moves the rings

function Ring({ progress, size, k }: { progress: SharedValue<number>; size: number; k: number }) {
  const life = useDerivedValue(() => (((progress.value * TRAVEL + k / RINGS) % 1) + 1) % 1);
  const r = useDerivedValue(() => size * 0.02 + size * 0.46 * life.value);
  const opacity = useDerivedValue(() => {
    const t = life.value;
    return Math.min(t * 6, 1) * (1 - t) * (0.3 + 0.7 * progress.value) * 0.9;
  });
  const width = useDerivedValue(() => (size / 50) * (0.4 + 0.6 * progress.value) * (1 + life.value));
  return (
    <Circle
      cx={size / 2}
      cy={size / 2}
      r={r}
      style="stroke"
      strokeWidth={width}
      color={mix(MINT, CYAN, k / RINGS)}
      opacity={opacity}
    />
  );
}

export function RippleFlower({ progress, size }: FlowerProps) {
  return (
    <FlowerCanvas size={size}>
      <Group>
        <Blur blur={size / 150} />
        {Array.from({ length: RINGS }, (_, k) => (
          <Ring key={k} progress={progress} size={size} k={k} />
        ))}
      </Group>
    </FlowerCanvas>
  );
}

// Tide: water across the whole canvas (more than the screen), the level is the breath.
// Plain worklet taking numbers: reading progress.value inside the derived value is what makes it update.
const HALF = 1.35; // canvas extent from the centre, in flower sizes: wider and taller than a phone screen

function wave(p: number, shift: number, amp: number, c: number, size: number) {
  'worklet';
  const b = Skia.PathBuilder.Make();
  const left = c - HALF * size;
  const bottom = c + HALF * size;
  const level = bottom - 2 * HALF * size * (0.04 + 0.92 * p);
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
  const c = size / 2;
  const back = useDerivedValue(() => wave(progress.value, 2, 0.03, c, size));
  const front = useDerivedValue(() => wave(progress.value, 0, 0.025, c, size));
  const colors = [mix(MINT, CYAN, 0.1), mix(MINT, CYAN, 0.9)];
  const start = vec(c, c - HALF * size);
  const end = vec(c, c + HALF * size);
  return (
    <FlowerCanvas size={size}>
      <Path path={back} opacity={0.4}>
        <LinearGradient start={start} end={end} colors={colors} />
      </Path>
      <Path path={front} opacity={0.65}>
        <LinearGradient start={start} end={end} colors={colors} />
      </Path>
    </FlowerCanvas>
  );
}
