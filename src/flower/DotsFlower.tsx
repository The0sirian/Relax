import { Blur, Group, Path, Skia, vec } from '@shopify/react-native-skia';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';

import { AuroraBlobs, useShrinkGlow } from './Aurora';
import type { FlowerProps } from './Flower';
import { FlowerCanvas } from './FlowerCanvas';

const N = 130;
const GOLDEN = 2.399963; // radians, the angle that packs sunflower seeds evenly
const CLOSED = 0.12;

// Dots laid out like a sunflower. Small crisp ones in the middle, big blurred bokeh ones at the rim.
function useDots(progress: SharedValue<number>, size: number, from: number, to: number, dotMin: number, dotMax: number) {
  return useDerivedValue(() => {
    const path = Skia.PathBuilder.Make();
    const p = progress.value;
    const spread = CLOSED + (1 - CLOSED) * p;
    for (let i = from; i < to; i++) {
      const t = Math.sqrt(i / N);
      const a = i * GOLDEN;
      const d = t * size * 0.36 * spread;
      const r = size * (dotMin + (dotMax - dotMin) * t) * (0.3 + 0.7 * p);
      path.addCircle(size / 2 + Math.cos(a) * d, size / 2 + Math.sin(a) * d, r);
    }
    return path.detach();
  });
}

export function DotsFlower({ progress, twist, size }: FlowerProps) {
  const c = size / 2;
  const turn = useDerivedValue(() => [{ rotate: (1 - progress.value) * twist.value * (Math.PI / 3) }]);
  const inner = useDots(progress, size, 0, 50, 0.007, 0.014);
  const middle = useDots(progress, size, 50, 90, 0.016, 0.022);
  const outer = useDots(progress, size, 90, N, 0.026, 0.04);
  const dir = useShrinkGlow(progress);
  return (
    <FlowerCanvas size={size}>
      <Group transform={turn} origin={vec(c, c)}>
        <AuroraBlobs progress={progress} size={size} dir={dir} />
        <Group opacity={0.45}>
          <Blur blur={size / 16} />
          <Path path={middle} color="#4fb8ff" />
          <Path path={outer} color="#35a2ff" />
        </Group>
        <Group opacity={0.5}>
          <Blur blur={size / 38} />
          <Path path={outer} color="#35a2ff" />
        </Group>
        <Group opacity={0.75}>
          <Blur blur={size / 100} />
          <Path path={middle} color="#7fd6ff" />
        </Group>
        <Group opacity={0.9}>
          <Blur blur={size / 220} />
          <Path path={inner} color="#bdeeff" />
        </Group>
      </Group>
    </FlowerCanvas>
  );
}
