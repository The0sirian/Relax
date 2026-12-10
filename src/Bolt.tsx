import { BlurMask, Canvas, Group, LinearGradient, Path, vec } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { useDerivedValue, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

// Corners of the bolt on a 24 x 24 grid. Scaled here, not with a transform, so blur sizes stay in real points.
const POINTS = [[14, 1], [4, 14], [11, 14], [9, 23], [20, 9], [13, 9]];

// Soft and glowing like the flower, with two gentle flickers every few seconds.
export function Bolt({ size }: { size: number }) {
  const flash = useSharedValue(0);
  useEffect(() => {
    flash.set(withRepeat(withSequence(
      withDelay(1500, withTiming(1, { duration: 240 })),
      withTiming(0.25, { duration: 240 }),
      withTiming(0.7, { duration: 200 }),
      withTiming(0, { duration: 1100 }),
    ), -1));
  }, [flash]);
  const wide = useDerivedValue(() => 0.45 + 0.55 * flash.value);
  const body = useDerivedValue(() => 0.85 + 0.15 * flash.value);
  const pad = size * 0.6;
  const path = `M ${POINTS.map(([x, y]) => `${pad + (x * size) / 24} ${pad + (y * size) / 24}`).join(' L ')} Z`;
  return (
    <Canvas style={{ width: size + 2 * pad, height: size + 2 * pad, margin: -pad }} pointerEvents="none">
      <Group opacity={wide}>
        <Path path={path} color="#6ff0d6">
          <BlurMask blur={size / 7} style="normal" />
        </Path>
      </Group>
      <Path path={path} color="#6ff0d6" opacity={0.7}>
        <BlurMask blur={size / 22} style="normal" />
      </Path>
      <Group opacity={body}>
        <Path path={path}>
          <LinearGradient start={vec(pad, pad)} end={vec(pad + size, pad + size)} colors={['#7ae8d2', '#5cd0d4']} />
          <BlurMask blur={size / 120} style="normal" />
        </Path>
      </Group>
    </Canvas>
  );
}