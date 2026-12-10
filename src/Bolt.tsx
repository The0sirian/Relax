import { BlurMask, Canvas, Group, LinearGradient, Path, vec } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import {
  Easing, useDerivedValue, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';

// Corners of the bolt on a 24 x 24 grid. Scaled here, not with a transform, so blur sizes stay in real points.
const POINTS = [[14, 1], [4, 14], [11, 14], [9, 23], [20, 9], [13, 9]];

// Two copies, like the flower and its glow: a sharp bolt in front with slowly flowing colour, and the same
// shape blurred behind it. Now and then both flash; the one behind brightens and grows the most.
export function Bolt({ size }: { size: number }) {
  const flash = useSharedValue(0);
  const flow = useSharedValue(0);
  useEffect(() => {
    flash.set(withRepeat(withSequence(
      withDelay(1500, withTiming(1, { duration: 240 })),
      withTiming(0.25, { duration: 240 }),
      withTiming(0.7, { duration: 200 }),
      withTiming(0, { duration: 1100 }),
    ), -1));
    flow.set(withRepeat(withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [flash, flow]);

  const pad = size * 0.8;
  const path = `M ${POINTS.map(([x, y]) => `${pad + (x * size) / 24} ${pad + (y * size) / 24}`).join(' L ')} Z`;
  const centre = vec(pad + size / 2, pad + size / 2);
  const glow = useDerivedValue(() => 0.3 + 0.7 * flash.value);
  const grow = useDerivedValue(() => [{ scale: 1 + 0.2 * flash.value }]);
  const shine = useDerivedValue(() => 0.65 * flash.value);
  const start = useDerivedValue(() => vec(pad + size * (0.1 + 0.6 * flow.value), pad));
  const end = useDerivedValue(() => vec(pad + size * (0.9 - 0.6 * flow.value), pad + size));
  return (
    <Canvas style={{ width: size + 2 * pad, height: size + 2 * pad, margin: -pad }} pointerEvents="none">
      <Group transform={grow} origin={centre}>
        <Path path={path} color="#4ff0cc" opacity={glow}>
          <BlurMask blur={size / 9} style="normal" />
        </Path>
      </Group>
      <Path path={path}>
        <LinearGradient start={start} end={end} colors={['#5fe3bd', '#35c4c0', '#3398c4']} />
      </Path>
      <Path path={path} color="#e4fffa" opacity={shine} />
    </Canvas>
  );
}