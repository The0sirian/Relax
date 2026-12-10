import { BlurMask, Canvas, Group, LinearGradient, Path, vec } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { useDerivedValue, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

const SHAPE = 'M14 1 L4 14 L11 14 L9 23 L20 9 L13 9 Z';
const COLORS = ['#6ff0d6', '#24dfb2', '#24c8ea', '#2890bc']; // the flower's mint to cyan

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
          <LinearGradient start={vec(4, 1)} end={vec(20, 23)} colors={COLORS} />
          <BlurMask blur={2.8} style="normal" />
        </Path>
        {/* a second, shifted layer screened over the body gives the petal-like depth */}
        <Group opacity={body}>
          <Path path={SHAPE}>
            <LinearGradient start={vec(4, 1)} end={vec(20, 23)} colors={COLORS} />
          </Path>
          <Path path={SHAPE} opacity={0.45} blendMode="screen" transform={[{ translateX: 1 }, { translateY: -0.6 }]}>
            <LinearGradient start={vec(20, 1)} end={vec(6, 23)} colors={['#24c8ea', '#289f9f']} />
          </Path>
        </Group>
      </Group>
    </Canvas>
  );
}