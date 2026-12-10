import { Blur, Circle, Group, Path, RadialGradient, Skia, rect, vec } from '@shopify/react-native-skia';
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

// Silk: translucent curved bands that unfurl around the centre.
function ribbon(p: number, a: number, c: number, size: number) {
  'worklet';
  const len = size * (0.07 + 0.39 * p);
  const bend = 0.35 + 0.75 * p;
  const b = Skia.PathBuilder.Make();
  b.moveTo(c, c);
  b.cubicTo(
    c + Math.cos(a + bend) * len * 0.6, c + Math.sin(a + bend) * len * 0.6,
    c + Math.cos(a + bend * 0.8) * len, c + Math.sin(a + bend * 0.8) * len,
    c + Math.cos(a) * len, c + Math.sin(a) * len,
  );
  return b.detach();
}

function Ribbon({ progress, size, i }: { progress: SharedValue<number>; size: number; i: number }) {
  const path = useDerivedValue(() => ribbon(progress.value, (i / 6) * TAU, size / 2, size));
  const width = useDerivedValue(() => size * (0.03 + 0.08 * progress.value));
  return (
    <Path path={path} style="stroke" strokeWidth={width} strokeCap="round" color={mix(MINT, CYAN, (i % 3) / 2)}
      opacity={0.42} blendMode="screen" />
  );
}

export function SilkFlower({ progress, twist, size }: FlowerProps) {
  const turn = useTurn(progress, twist);
  return (
    <FlowerCanvas size={size}>
      <Group transform={turn} origin={vec(size / 2, size / 2)}>
        <Blur blur={size / 70} />
        {Array.from({ length: 6 }, (_, i) => (
          <Ribbon key={i} progress={progress} size={size} i={i} />
        ))}
      </Group>
    </FlowerCanvas>
  );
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
        <Blur blur={size / 14} />
        {PATCHES.map((_, i) => (
          <Patch key={i} progress={progress} size={size} i={i} />
        ))}
      </Group>
    </FlowerCanvas>
  );
}

// Dandelion: fine lines with small tips that open outward from the centre.
const SEEDS = 48;

function seeds(p: number, c: number, size: number, tips: boolean) {
  'worklet';
  const b = Skia.PathBuilder.Make();
  for (let i = 0; i < SEEDS; i++) {
    const a = (i / SEEDS) * TAU;
    // three lengths in turn, so the head looks full instead of one flat circle
    const len = size * (0.04 + 0.42 * p) * [1, 0.72, 0.86][i % 3];
    const x = c + Math.cos(a) * len;
    const y = c + Math.sin(a) * len;
    if (tips) {
      b.addCircle(x, y, size * (0.004 + 0.006 * p));
    } else {
      b.moveTo(c, c);
      b.lineTo(x, y);
    }
  }
  return b.detach();
}

export function DandelionFlower({ progress, twist, size }: FlowerProps) {
  const c = size / 2;
  const turn = useTurn(progress, twist);
  const lines = useDerivedValue(() => seeds(progress.value, c, size, false));
  const tips = useDerivedValue(() => seeds(progress.value, c, size, true));
  return (
    <FlowerCanvas size={size}>
      <Group transform={turn} origin={vec(c, c)}>
        <Path path={lines} style="stroke" strokeWidth={size / 320} color={MINT} opacity={0.4} />
        <Path path={tips} color={CYAN} opacity={0.6}>
          <Blur blur={size / 60} />
        </Path>
        <Path path={tips} color="#d8fff6" />
      </Group>
      <Circle cx={c} cy={c} r={size * 0.025} color="#d8fff6" />
    </FlowerCanvas>
  );
}

// Horizon: a soft sun that rises on the inhale and sets on the exhale.
export function HorizonFlower({ progress, size }: FlowerProps) {
  const c = size / 2;
  const line = c + size * 0.2;
  const R = size * 0.2;
  const sun = useDerivedValue(() => vec(c, line + R * 0.5 - size * 0.45 * progress.value));
  const glow = useDerivedValue(() => 0.2 + 0.35 * progress.value);
  const shine = useDerivedValue(() => 0.1 + 0.3 * progress.value);
  return (
    <FlowerCanvas size={size}>
      <Group clip={rect(-size, -size, 3 * size, line + size)}>
        <Circle c={sun} r={R * 1.7} color={MINT} opacity={glow}>
          <Blur blur={size / 9} />
        </Circle>
        <Circle c={sun} r={R}>
          <RadialGradient c={sun} r={R} colors={['#f2fffb', MINT, '#00c8e8aa']} positions={[0, 0.6, 1]} />
          <Blur blur={size / 90} />
        </Circle>
      </Group>
      <Circle cx={c} cy={line} r={size * 0.1} color={CYAN} opacity={shine}
        transform={[{ scaleY: 0.12 }]} origin={vec(c, line)}>
        <Blur blur={size / 40} />
      </Circle>
      <Path path={`M ${c - size * 0.45} ${line} L ${c + size * 0.45} ${line}`} style="stroke" strokeWidth={1}
        color={MINT} opacity={0.35} />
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
