import { BlurMask, Canvas, Group, LinearGradient, Path, vec } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { useDerivedValue, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

const SHAPE = 'M14 1 L4 14 L11 14 L9 23 L20 9 L13 9 Z';
// Like the flower's petals: see-through copies, mint on the left to blue on the right, pale where they overlap.
const LAYERS = [
  { x: -1.6, colors: ['#3fe0b4', '#24a98f'] },
  { x: 0, colors: ['#9ff8ec', '#2fb8c0'] },
  { x: 1.6, colors: ['#4fd0ea', '#2a7fae'] },
];
// Shaded and glowing like the flower, with two soft flickers every few seconds.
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
  const halo = useDerivedValue(() => 0.35 + 0.65 * flash.value);
  const body = useDerivedValue(() => 0.85 + 0.15 * flash.value);
  const pad = size * 0.6;
  const k = size / 24;
  return (
    <Canvas style={{ width: size + 2 * pad, height: size + 2 * pad, margin: -pad }} pointerEvents="none">
      <Group transform={[{ translateX: pad }, { translateY: pad }, { scale: k }]}>
        <Path path={SHAPE} opacity={halo}>
          <LinearGradient start={vec(4, 12)} end={vec(20, 12)} colors={['#6ff0d6', '#24c8ea']} />
          <BlurMask blur={2.8} style="normal" />
        </Path>
        <Group opacity={body}>
          {LAYERS.map((l) => (
            <Path key={l.x} path={SHAPE} opacity={0.62} blendMode="screen" transform={[{ translateX: l.x }]}>
              <LinearGradient start={vec(12, 1)} end={vec(12, 23)} colors={l.colors} />
            </Path>
          ))}
        </Group>
      </Group>
    </Canvas>
  );
}