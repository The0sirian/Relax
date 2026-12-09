import { Blur, Canvas, Circle, Group, LinearGradient, vec } from '@shopify/react-native-skia';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';

import { PETAL_RADIUS, PETALS } from './petals';

const LIGHT = '#24dfb2';
const DARK = '#289f9f';
const GLOW = '#6ff0d6';

// progress 0 = small closed ball, 1 = fully open.
function usePetal(progress: SharedValue<number>, size: number, i: number) {
  const k = size / 1000;
  const cx = useDerivedValue(() => {
    const t = progress.value;
    return 500 * k + PETALS[i].x * k * (0.42 + 0.58 * t) * (0.55 + 0.45 * t);
  });
  const cy = useDerivedValue(() => {
    const t = progress.value;
    return 500 * k + PETALS[i].y * k * (0.42 + 0.58 * t) * (0.55 + 0.45 * t);
  });
  const r = useDerivedValue(() => PETAL_RADIUS * k * (0.42 + 0.58 * progress.value));
  const start = useDerivedValue(() => vec(cx.value, cy.value - r.value));
  const end = useDerivedValue(() => vec(cx.value, cy.value + r.value));
  return { cx, cy, r, start, end };
}

function Petal({ progress, size, i }: { progress: SharedValue<number>; size: number; i: number }) {
  const { cx, cy, r, start, end } = usePetal(progress, size, i);
  const rim = useDerivedValue(() => 0.3 * progress.value);
  return (
    <>
      <Circle cx={cx} cy={cy} r={r} opacity={0.62} blendMode="screen">
        <LinearGradient start={start} end={end} colors={[LIGHT, DARK]} />
      </Circle>
      <Circle cx={cx} cy={cy} r={r} style="stroke" strokeWidth={size / 180} color={LIGHT} opacity={rim} />
    </>
  );
}

function GlowPetal({ progress, size, i }: { progress: SharedValue<number>; size: number; i: number }) {
  const { cx, cy, r } = usePetal(progress, size, i);
  return <Circle cx={cx} cy={cy} r={r} color={GLOW} />;
}

export function Flower({ progress, size }: { progress: SharedValue<number>; size: number }) {
  const glow = useDerivedValue(() => 0.12 + 0.3 * progress.value);
  return (
    <Canvas style={{ width: size, height: size }}>
      <Group opacity={glow} blendMode="screen">
        <Blur blur={size / 22} />
        {PETALS.map((_, i) => (
          <GlowPetal key={i} progress={progress} size={size} i={i} />
        ))}
      </Group>
      {PETALS.map((_, i) => (
        <Petal key={i} progress={progress} size={size} i={i} />
      ))}
    </Canvas>
  );
}
