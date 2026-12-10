import { Blur, Canvas, Group, LinearGradient, Path, vec } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { useDerivedValue, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

const SHAPE = 'M14 1 L4 14 L11 14 L9 23 L20 9 L13 9 Z';

// One bolt, shaded mint to blue and glowing like the flower, with two soft flickers every few seconds.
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
  const halo = useDerivedValue(() => 0.5 + 0.5 * flash.value);
  const body = useDerivedValue(() => 0.85 + 0.15 * flash.value);
  const pad = size * 0.6;
  const place = [{ translateX: pad }, { translateY: pad }, { scale: size / 24 }];
  return (
    <Canvas style={{ width: size + 2 * pad, height: size + 2 * pad, margin: -pad }} pointerEvents="none">
      {/* the glow: a blurred copy underneath, the same way the flower does it */}
      <Group opacity={halo}>
        <Blur blur={size / 9} />
        <Group transform={place}>
          <Path path={SHAPE}>
            <LinearGradient start={vec(4, 12)} end={vec(20, 12)} colors={['#6ff0d6', '#24c8ea']} />
          </Path>
        </Group>
      </Group>
      <Group transform={place} opacity={body}>
        <Path path={SHAPE}>
          <LinearGradient start={vec(4, 12)} end={vec(20, 12)} colors={['#3fd8ac', '#3394c0']} />
        </Path>
        {/* pale light in the middle, like where the petals overlap */}
        <Path path={SHAPE} blendMode="screen">
          <LinearGradient start={vec(12, 1)} end={vec(12, 23)} colors={['#00000000', '#7fd8d0', '#00000000']} />
        </Path>
      </Group>
    </Canvas>
  );
}
