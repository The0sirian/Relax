import { BlurMask, Canvas, Circle, Group, Path, vec } from '@shopify/react-native-skia';
import { useEffect } from 'react';

import { live, strike } from './art';
import {
  useDerivedValue, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';

// Corners of the bolt on a 24 x 24 grid. Scaled here, not with a transform, so blur sizes stay in real points.
const POINTS = [[14, 1], [4, 14], [11, 14], [9, 23], [20, 9], [13, 9]];

// Uneven patches of colour at fixed spots (in shares of the bolt's box), so the fill flows without a direction.
export const PATCHES = [
  { color: '#b4f7da', x: 0.7, y: 0.14, r: 0.17 },
  { color: '#2790b0', x: 0.38, y: 0.34, r: 0.24 },
  { color: '#5fe3a8', x: 0.78, y: 0.44, r: 0.22 },
  { color: '#18b4d6', x: 0.2, y: 0.62, r: 0.2 },
  { color: '#b4f7da', x: 0.5, y: 0.55, r: 0.13 },
  { color: '#2790b0', x: 0.62, y: 0.7, r: 0.18 },
  { color: '#5fe3a8', x: 0.4, y: 0.9, r: 0.2 },
];
// Two copies, like the flower and its glow: a sharp bolt in front with soft patches of colour, and the same
// shape blurred behind it. Now and then both flash; the one behind brightens and grows the most.
export function Bolt({ size }: { size: number }) {
  const flash = useSharedValue(0);
  useEffect(() => {
    flash.set(withRepeat(withSequence(
      withDelay(3500, withTiming(1, { duration: 240 })),
      withTiming(0.25, { duration: 240 }),
      withTiming(0.7, { duration: 200 }),
      withTiming(0, { duration: 1100 }),
    ), -1));
  }, [flash]);

  const pad = size * 0.8;
  const path = `M ${POINTS.map(([x, y]) => `${pad + (x * size) / 24} ${pad + (y * size) / 24}`).join(' L ')} Z`;
  const centre = vec(pad + size / 2, pad + size / 2);
  // Resting, it flickers by itself; while a storm plays it only answers the real lightning.
  const bright = useDerivedValue(() => Math.max(flash.value * (1 - live.value), strike.value));
  const glow = useDerivedValue(() => 0.3 + 0.7 * bright.value);
  const grow = useDerivedValue(() => [{ scale: 1 + 0.2 * bright.value }]);
  const shine = useDerivedValue(() => 0.65 * bright.value);
  return (
    <Canvas style={{ width: size + 2 * pad, height: size + 2 * pad, margin: -pad }} pointerEvents="none">
      <Group transform={grow} origin={centre}>
        <Path path={path} color="#4ff0cc" opacity={glow}>
          <BlurMask blur={size / 7} style="normal" />
        </Path>
      </Group>
      {/* soft patches of colour inside the sharp outline */}
      <Group clip={path}>
        <Path path={path} color="#35c4c0" />
        {PATCHES.map((p, i) => (
          <Circle key={i} cx={pad + size * p.x} cy={pad + size * p.y} r={size * p.r} color={p.color}>
            <BlurMask blur={size / 6} style="normal" />
          </Circle>
        ))}
      </Group>
      <Path path={path} color="#e4fffa" opacity={shine} />
    </Canvas>
  );
}