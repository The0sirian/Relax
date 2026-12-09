import { Blur, Canvas, Circle, Group, LinearGradient, vec } from '@shopify/react-native-skia';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';

import { PETAL_RADIUS, PETALS } from './petals';

const LIGHT = '#24dfb2';
const DARK = '#289f9f';
const GLOW = '#6ff0d6';
const CLOSED = 0.18; // petal size when closed, as a share of open: a small bright dot

// progress 0 = small closed dot, 1 = fully open. The petals twist 60 degrees on the way,
// like the Apple Watch Breathe flower.
function usePetal(progress: SharedValue<number>, size: number, i: number) {
  const k = size / 1000;
  const cx = useDerivedValue(() => 500 * k + PETALS[i].x * k * progress.value);
  const cy = useDerivedValue(() => 500 * k + PETALS[i].y * k * progress.value);
  const r = useDerivedValue(() => PETAL_RADIUS * k * (CLOSED + (1 - CLOSED) * progress.value));
  const start = useDerivedValue(() => vec(cx.value, cy.value - r.value));
  const end = useDerivedValue(() => vec(cx.value, cy.value + r.value));
  return { cx, cy, r, start, end };
}

function Petal({ progress, size, i }: { progress: SharedValue<number>; size: number; i: number }) {
  const { cx, cy, r, start, end } = usePetal(progress, size, i);
  return (
    <Circle cx={cx} cy={cy} r={r} opacity={0.7} blendMode="screen">
      <LinearGradient start={start} end={end} colors={[LIGHT, DARK]} />
    </Circle>
  );
}

function GlowPetal({ progress, size, i }: { progress: SharedValue<number>; size: number; i: number }) {
  const { cx, cy, r } = usePetal(progress, size, i);
  return <Circle cx={cx} cy={cy} r={r} color={GLOW} />;
}

export function Flower({ progress, size }: { progress: SharedValue<number>; size: number }) {
  const c = size / 2;
  const twist = useDerivedValue(() => [{ rotate: ((1 - progress.value) * Math.PI) / 3 }]);
  const glow = useDerivedValue(() => 0.25 + 0.3 * progress.value);
  return (
    <Canvas style={{ width: size, height: size }}>
      <Group transform={twist} origin={vec(c, c)}>
        <Group opacity={glow} blendMode="screen">
          <Blur blur={size / 12} />
          {PETALS.map((_, i) => (
            <GlowPetal key={i} progress={progress} size={size} i={i} />
          ))}
        </Group>
        <Group>
          <Blur blur={size / 220} />
          {PETALS.map((_, i) => (
            <Petal key={i} progress={progress} size={size} i={i} />
          ))}
        </Group>
      </Group>
    </Canvas>
  );
}
