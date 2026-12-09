import { Blur, Circle, Group, LinearGradient, Path, Skia, vec } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { Easing, type SharedValue, useDerivedValue, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { mix } from './colors';
import type { FlowerProps } from './Flower';
import { FlowerCanvas } from './FlowerCanvas';

const MINT = '#24dfb2';
const CYAN = '#00c8e8';

// Ripples: rings are born in the centre and travel outward, fading as they go, like a drop in water.
// The breath sets how bright and how thick they are; the travelling itself never reverses.
const RINGS = 5;
const PERIOD = 7000; // one ring's trip from centre to edge

function Ring({ clock, progress, size, k }: { clock: SharedValue<number>; progress: SharedValue<number>; size: number; k: number }) {
  const life = useDerivedValue(() => (clock.value + k / RINGS) % 1);
  const r = useDerivedValue(() => size * 0.02 + size * 0.46 * life.value);
  // Fades in from the centre, then out towards the edge; the breath lifts the whole thing.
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
  const clock = useSharedValue(0);
  useEffect(() => {
    clock.set(withRepeat(withTiming(1, { duration: PERIOD, easing: Easing.linear }), -1, false));
  }, [clock]);
  return (
    <FlowerCanvas size={size}>
      <Group>
        <Blur blur={size / 150} />
        {Array.from({ length: RINGS }, (_, k) => (
          <Ring key={k} clock={clock} progress={progress} size={size} k={k} />
        ))}
      </Group>
    </FlowerCanvas>
  );
}

// Tide: a circle filling with a gently swaying wave, the water level is the breath.
// Plain worklet taking numbers: reading progress.value inside the derived value is what makes it update.
function wave(p: number, shift: number, amp: number, c: number, R: number) {
  'worklet';
  const b = Skia.PathBuilder.Make();
  const level = c + R - 2 * R * (0.06 + 0.88 * p);
  b.moveTo(c - R, c + R + 4);
  for (let s = 0; s <= 24; s++) {
    const t = s / 24;
    b.lineTo(c - R + 2 * R * t, level + Math.sin(t * Math.PI * 3 + p * 9 + shift) * R * amp);
  }
  b.lineTo(c + R, c + R + 4);
  b.close();
  return b.detach();
}

export function TideFlower({ progress, size }: FlowerProps) {
  const c = size / 2;
  const R = size * 0.4;
  const clip = Skia.PathBuilder.Make().addCircle(c, c, R).detach();
  const back = useDerivedValue(() => wave(progress.value, 2, 0.05, c, R));
  const front = useDerivedValue(() => wave(progress.value, 0, 0.04, c, R));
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
