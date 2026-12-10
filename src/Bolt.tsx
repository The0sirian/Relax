import { BlurMask, Canvas, Path } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { useDerivedValue, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

const SHAPE = 'M14 1 L4 14 L11 14 L9 23 L20 9 L13 9 Z';

// The bolt rests dim and now and then flickers softly: two gentle flashes, then a long calm.
export function Bolt({ size }: { size: number }) {
  const flash = useSharedValue(0);
  useEffect(() => {
    flash.set(withRepeat(withSequence(
      withDelay(3200, withTiming(1, { duration: 260 })),
      withTiming(0.25, { duration: 260 }),
      withTiming(0.7, { duration: 220 }),
      withTiming(0, { duration: 1400 }),
    ), -1));
  }, [flash]);
  const halo = useDerivedValue(() => 0.2 + 0.7 * flash.value);
  const body = useDerivedValue(() => 0.75 + 0.25 * flash.value);
  const pad = size * 0.6;
  const k = size / 24;
  const place = [{ translateX: pad }, { translateY: pad }, { scale: k }];
  return (
    <Canvas style={{ width: size + 2 * pad, height: size + 2 * pad, margin: -pad }} pointerEvents="none">
      <Path path={SHAPE} color="#24dfb2" transform={place} opacity={halo}>
        <BlurMask blur={size / 7} style="normal" />
      </Path>
      <Path path={SHAPE} color="#2ff0c4" transform={place} opacity={body} />
    </Canvas>
  );
}