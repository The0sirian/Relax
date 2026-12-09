import { Blur, Circle, Group } from '@shopify/react-native-skia';
import {
  Easing, type SharedValue, useAnimatedReaction, useDerivedValue, useSharedValue, withTiming,
} from 'react-native-reanimated';

const AURORA = [
  { color: '#7dffa0', angle: 3.4 }, // green, left
  { color: '#f4ff7a', angle: 5.6 }, // yellow, right
  { color: '#9a6bff', angle: 1.6 }, // violet, below
];
const FADE_MS = 3200; // slow in, slow out

// 0 while the flower grows, 1 while it shrinks. It only starts a fade when the direction flips,
// and the fade is slow, so the colours drift in and out instead of flashing.
export function useShrinkGlow(progress: SharedValue<number>) {
  const dir = useSharedValue(0);
  const shrinking = useSharedValue(0);
  useAnimatedReaction(
    () => progress.value,
    (cur, prev) => {
      if (prev === null || Math.abs(cur - prev) < 1e-5) return;
      const now = cur < prev ? 1 : 0;
      if (now !== shrinking.value) {
        shrinking.value = now;
        dir.value = withTiming(now, { duration: FADE_MS, easing: Easing.inOut(Easing.sin) });
      }
    },
  );
  return dir;
}

function Blob({ progress, size, dir, color, angle }: {
  progress: SharedValue<number>; size: number; dir: SharedValue<number>; color: string; angle: number;
}) {
  const cx = useDerivedValue(() => size / 2 + Math.cos(angle) * size * 0.3 * (0.4 + 0.6 * progress.value));
  const cy = useDerivedValue(() => size / 2 + Math.sin(angle) * size * 0.3 * (0.4 + 0.6 * progress.value));
  const op = useDerivedValue(() => 0.6 * dir.value);
  return <Circle cx={cx} cy={cy} r={size * 0.2} color={color} opacity={op} />;
}

export function AuroraBlobs({ progress, size, dir }: {
  progress: SharedValue<number>; size: number; dir: SharedValue<number>;
}) {
  return (
    <Group>
      <Blur blur={size / 8} />
      {AURORA.map((a) => (
        <Blob key={a.color} progress={progress} size={size} dir={dir} color={a.color} angle={a.angle} />
      ))}
    </Group>
  );
}
