import { Canvas, Circle, Group, vec } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';

import type { FlowerProps } from './Flower';

const N = 12;
const CLOSED = 0.18;

// Apple Watch style: twelve cyan petals in a ring, screen-blended so the overlap glows.
function RingPetal({ progress, size, i }: Pick<FlowerProps, 'progress' | 'size'> & { i: number }) {
  const R = size * 0.2;
  const a = (i / N) * Math.PI * 2;
  const cx = useDerivedValue(() => size / 2 + Math.cos(a) * R * 0.9 * progress.value);
  const cy = useDerivedValue(() => size / 2 + Math.sin(a) * R * 0.9 * progress.value);
  const r = useDerivedValue(() => R * (CLOSED + (1 - CLOSED) * progress.value));
  return <Circle cx={cx} cy={cy} r={r} color="#00c8d8" opacity={0.42} blendMode="screen" />;
}

export function RingFlower({ progress, twist, size }: FlowerProps) {
  const c = size / 2;
  const turn = useDerivedValue(() => [{ rotate: (1 - progress.value) * twist.value * (Math.PI / 6) }]);
  return (
    <Canvas style={{ width: size, height: size }}>
      <Group transform={turn} origin={vec(c, c)}>
        {Array.from({ length: N }, (_, i) => (
          <RingPetal key={i} progress={progress} size={size} i={i} />
        ))}
      </Group>
    </Canvas>
  );
}
