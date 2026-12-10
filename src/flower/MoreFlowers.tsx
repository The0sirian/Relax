import { Blur, Circle, Group, Path, Skia, vec } from '@shopify/react-native-skia';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';

import { mix } from './colors';
import type { FlowerProps } from './Flower';
import { FlowerCanvas } from './FlowerCanvas';

const MINT = '#24dfb2';
const CYAN = '#00c8e8';
const BLUE = '#6f8cff';
const TAU = Math.PI * 2;

// The worklets below take plain numbers: reading progress.value inside useDerivedValue is what makes them update.

function useTurn(progress: SharedValue<number>, twist: SharedValue<number>) {
  return useDerivedValue(() => [{ rotate: (1 - progress.value) * twist.value * (Math.PI / 6) }]);
}

// Bloom light: soft patches of light that drift apart and merge, with no hard edges.
const PATCHES = [MINT, CYAN, BLUE, '#6dffd4', '#5ad8ff'];

function Patch({ progress, size, i }: { progress: SharedValue<number>; size: number; i: number }) {
  const a = (i / PATCHES.length) * TAU - Math.PI / 2;
  const cx = useDerivedValue(() => size / 2 + Math.cos(a) * size * 0.22 * progress.value);
  const cy = useDerivedValue(() => size / 2 + Math.sin(a) * size * 0.22 * progress.value);
  const r = useDerivedValue(() => size * (0.09 + 0.1 * progress.value));
  return <Circle cx={cx} cy={cy} r={r} color={PATCHES[i]} opacity={0.65} blendMode="screen" />;
}

export function BloomFlower({ progress, twist, size }: FlowerProps) {
  const turn = useTurn(progress, twist);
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

// Cloud: one irregular soft shape that slowly changes its outline as it swells.
function blob(p: number, shift: number, c: number, size: number) {
  'worklet';
  const R = size * (0.09 + 0.27 * p);
  const b = Skia.PathBuilder.Make();
  for (let s = 0; s < 72; s++) {
    const a = (s / 72) * TAU;
    const r = R * (1 + 0.13 * Math.sin(3 * a + p * 3 + shift) + 0.08 * Math.sin(5 * a - p * 4 + shift * 2));
    const x = c + Math.cos(a) * r;
    const y = c + Math.sin(a) * r;
    if (s === 0) b.moveTo(x, y);
    else b.lineTo(x, y);
  }
  b.close();
  return b.detach();
}

export function CloudFlower({ progress, twist, size }: FlowerProps) {
  const c = size / 2;
  const turn = useTurn(progress, twist);
  const outer = useDerivedValue(() => blob(progress.value, 0, c, size));
  const inner = useDerivedValue(() => blob(progress.value * 0.8, 2.5, c, size));
  return (
    <FlowerCanvas size={size}>
      <Group transform={turn} origin={vec(c, c)}>
        <Path path={outer} color={CYAN} opacity={0.55}>
          <Blur blur={size / 18} />
        </Path>
        <Path path={inner} color={MINT} opacity={0.7} blendMode="screen">
          <Blur blur={size / 30} />
        </Path>
      </Group>
    </FlowerCanvas>
  );
}
