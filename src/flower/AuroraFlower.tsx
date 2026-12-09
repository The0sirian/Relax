import { Blur, Circle, Group, vec } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';

import { AuroraBlobs, useShrinkGlow } from './Aurora';
import type { FlowerProps } from './Flower';
import { FlowerCanvas } from './FlowerCanvas';

const N = 12;
const CLOSED = 0.2;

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

// A soft blurred cloud of petals. The aurora colours glow around it only while it shrinks (the exhale).
export function AuroraFlower({ progress, twist, size }: FlowerProps) {
  const c = size / 2;
  const dir = useShrinkGlow(progress);
  const turn = useDerivedValue(() => [{ rotate: (1 - progress.value) * twist.value * (Math.PI / 6) }]);
  const idx = Array.from({ length: N }, (_, i) => i);
  return (
    <FlowerCanvas size={size}>
      <Group transform={turn} origin={vec(c, c)}>
        <AuroraBlobs progress={progress} size={size} dir={dir} />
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
    </FlowerCanvas>
  );
}
