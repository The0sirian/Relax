import { Blur, Canvas, Circle, Group, vec } from '@shopify/react-native-skia';
import { useAnimatedReaction, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import type { FlowerProps } from './Flower';

const N = 12;
const CLOSED = 0.2;
const AURORA = [
  { color: '#7dffa0', angle: 3.4 }, // green, left
  { color: '#f4ff7a', angle: 5.6 }, // yellow, right
  { color: '#9a6bff', angle: 1.6 }, // violet, below
];

function CloudPetal({ progress, size, i, color, opacity }: Pick<FlowerProps, 'progress' | 'size'> & {
  i: number; color: string; opacity: number;
}) {
  const R = size * 0.19;
  const a = (i / N) * Math.PI * 2;
  const cx = useDerivedValue(() => size / 2 + Math.cos(a) * R * 0.75 * progress.value);
  const cy = useDerivedValue(() => size / 2 + Math.sin(a) * R * 0.75 * progress.value);
  const r = useDerivedValue(() => R * (CLOSED + (1 - CLOSED) * progress.value));
  return <Circle cx={cx} cy={cy} r={r} color={color} opacity={opacity} blendMode="screen" />;
}

function AuroraBlob({ progress, size, dir, color, angle }: Pick<FlowerProps, 'progress' | 'size'> & {
  dir: ReturnType<typeof useSharedValue<number>>; color: string; angle: number;
}) {
  const cx = useDerivedValue(() => size / 2 + Math.cos(angle) * size * 0.3 * (0.4 + 0.6 * progress.value));
  const cy = useDerivedValue(() => size / 2 + Math.sin(angle) * size * 0.3 * (0.4 + 0.6 * progress.value));
  const op = useDerivedValue(() => 0.65 * dir.value);
  return <Circle cx={cx} cy={cy} r={size * 0.2} color={color} opacity={op} />;
}

// A soft blurred cloud of petals. The aurora colours glow around it only while it shrinks (the exhale).
export function AuroraFlower({ progress, twist, size }: FlowerProps) {
  const c = size / 2;
  const dir = useSharedValue(0); // 0 growing, 1 shrinking, eased so the aurora fades in and out
  useAnimatedReaction(
    () => progress.value,
    (cur, prev) => {
      if (prev !== null && Math.abs(cur - prev) > 1e-5) dir.value = withTiming(cur < prev ? 1 : 0, { duration: 900 });
    },
  );
  const turn = useDerivedValue(() => [{ rotate: (1 - progress.value) * twist.value * (Math.PI / 6) }]);
  const idx = Array.from({ length: N }, (_, i) => i);
  return (
    <Canvas style={{ width: size, height: size }}>
      <Group transform={turn} origin={vec(c, c)}>
        <Group>
          <Blur blur={size / 8} />
          {AURORA.map((a) => (
            <AuroraBlob key={a.color} progress={progress} size={size} dir={dir} color={a.color} angle={a.angle} />
          ))}
        </Group>
        <Group>
          <Blur blur={size / 12} />
          {idx.map((i) => (
            <CloudPetal key={i} progress={progress} size={size} i={i} color="#2fd0ff" opacity={0.4} />
          ))}
        </Group>
        <Group>
          <Blur blur={size / 40} />
          {idx.map((i) => (
            <CloudPetal key={i} progress={progress} size={size} i={i} color="#6af0ff" opacity={0.3} />
          ))}
        </Group>
      </Group>
    </Canvas>
  );
}
