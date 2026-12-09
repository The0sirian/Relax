import { Blur, Circle, Group, LinearGradient, vec } from '@shopify/react-native-skia';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';

import { mix } from './colors';
import { FlowerCanvas } from './FlowerCanvas';
import { PETAL_RADIUS, PETALS } from './petals';

const LIGHT = '#24dfb2';
const DARK = '#289f9f';
const GLOW = '#6ff0d6';
const CLOSED = 0.18; // petal size when closed, as a share of open: a small bright dot

// progress 0 = small closed dot, 1 = fully open. The petals twist 60 degrees on the way,
// like the Apple Watch Breathe flower.
function usePetal(progress: SharedValue<number>, size: number, i: number) {
  const k = size / 700; // the open flower (about 590 wide) fills most of the box
  const cx = useDerivedValue(() => size / 2 + PETALS[i].x * k * progress.value);
  const cy = useDerivedValue(() => size / 2 + PETALS[i].y * k * progress.value);
  const r = useDerivedValue(() => PETAL_RADIUS * k * (CLOSED + (1 - CLOSED) * progress.value));
  const start = useDerivedValue(() => vec(cx.value, cy.value - r.value));
  const end = useDerivedValue(() => vec(cx.value, cy.value + r.value));
  return { cx, cy, r, start, end };
}

function Petal({ progress, size, i }: { progress: SharedValue<number>; size: number; i: number }) {
  const { cx, cy, r, start, end } = usePetal(progress, size, i);
  // Each petal leans a little toward cyan the further right it sits, so the colours vary mint to cyan.
  const t = (PETALS[i].x + 150) / 300;
  const colors = [mix(LIGHT, '#24c8ea', t), mix(DARK, '#2890bc', t)];
  return (
    <Circle cx={cx} cy={cy} r={r} opacity={0.7} blendMode="screen">
      <LinearGradient start={start} end={end} colors={colors} />
    </Circle>
  );
}

function GlowPetal({ progress, size, i }: { progress: SharedValue<number>; size: number; i: number }) {
  const { cx, cy, r } = usePetal(progress, size, i);
  return <Circle cx={cx} cy={cy} r={r} color={GLOW} />;
}

// Every flower style takes these: progress 0 = closed dot, 1 = open; twist 0 or 1 turns the rotation off or on.
export type FlowerProps = { progress: SharedValue<number>; twist: SharedValue<number>; size: number };

export function Flower({ progress, twist, size }: FlowerProps) {
  const c = size / 2;
  // `twist` is 0 while idle (a pure grow and shrink) and 1 in a session (30 degrees over the full breath, as gentle as Rings).
  const turn = useDerivedValue(() => [{ rotate: (1 - progress.value) * twist.value * (Math.PI / 6) }]);
  const glow = useDerivedValue(() => 0.1 + 0.2 * progress.value);
  return (
    <FlowerCanvas size={size}>
      <Group transform={turn} origin={vec(c, c)}>
        <Group opacity={glow} blendMode="screen">
          <Blur blur={size / 30} />
          {PETALS.map((_, i) => (
            <GlowPetal key={i} progress={progress} size={size} i={i} />
          ))}
        </Group>
        {PETALS.map((_, i) => (
          <Petal key={i} progress={progress} size={size} i={i} />
        ))}
      </Group>
    </FlowerCanvas>
  );
}
