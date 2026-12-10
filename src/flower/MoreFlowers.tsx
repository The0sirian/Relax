import { Blur, Group, Path, Skia, vec } from '@shopify/react-native-skia';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';

import type { FlowerProps } from './Flower';
import { FlowerCanvas } from './FlowerCanvas';

const TAU = Math.PI * 2;
const PATCHES = ['#24dfb2', '#00c8e8', '#6f8cff', '#6dffd4', '#5ad8ff'];

// Cloud: soft irregular patches of light that drift apart, change outline and merge back.
// A plain worklet taking numbers: reading progress.value inside useDerivedValue is what makes it update.
function blob(p: number, i: number, size: number) {
  'worklet';
  const at = (i / PATCHES.length) * TAU - Math.PI / 2;
  const cx = size / 2 + Math.cos(at) * size * 0.2 * p;
  const cy = size / 2 + Math.sin(at) * size * 0.2 * p;
  const R = size * (0.08 + 0.12 * p);
  const shift = i * 2.1; // each patch wobbles differently
  const b = Skia.PathBuilder.Make();
  for (let s = 0; s < 48; s++) {
    const a = (s / 48) * TAU;
    const r = R * (1 + 0.16 * Math.sin(3 * a + p * 3 + shift) + 0.1 * Math.sin(5 * a - p * 4 + shift * 2));
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (s === 0) b.moveTo(x, y);
    else b.lineTo(x, y);
  }
  b.close();
  return b.detach();
}

function Patch({ progress, size, i }: { progress: SharedValue<number>; size: number; i: number }) {
  const path = useDerivedValue(() => blob(progress.value, i, size));
  return <Path path={path} color={PATCHES[i]} opacity={0.65} blendMode="screen" />;
}

export function CloudFlower({ progress, twist, size }: FlowerProps) {
  const turn = useDerivedValue(() => [{ rotate: (1 - progress.value) * twist.value * (Math.PI / 6) }]);
  return (
    <FlowerCanvas size={size}>
      <Group transform={turn} origin={vec(size / 2, size / 2)}>
        <Blur blur={size / 20} />
        {PATCHES.map((_, i) => (
          <Patch key={i} progress={progress} size={size} i={i} />
        ))}
      </Group>
    </FlowerCanvas>
  );
}
