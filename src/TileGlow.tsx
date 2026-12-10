import { Blur, Canvas, Circle, Group } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Easing, makeMutable, useDerivedValue, withRepeat, withTiming } from 'react-native-reanimated';

// One shared drift for every glow, so a screen change never makes the light jump.
const t = makeMutable(0);
let started = false;

// Two very faint mint lights wandering slowly across the screen. Tiles show a window onto this same light.
// Pass `size` for a fixed area; without it the glow measures the space it fills.
export function TileGlow({ size }: { size: { w: number; h: number } }) {
  useEffect(() => {
    if (started) return;
    started = true;
    t.set(withRepeat(withTiming(1, { duration: 10000, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, []);
  const { w, h } = size;
  const x1 = useDerivedValue(() => w * (0.15 + 0.6 * t.value));
  const y1 = useDerivedValue(() => h * (0.15 + 0.25 * t.value));
  const x2 = useDerivedValue(() => w * (0.9 - 0.55 * t.value));
  const y2 = useDerivedValue(() => h * (0.9 - 0.3 * t.value));
  return (
    <View style={{ width: w, height: h }} pointerEvents="none">
      <Canvas style={StyleSheet.absoluteFill}>
        <Group opacity={0.13}>
          <Blur blur={50} />
          <Circle cx={x1} cy={y1} r={w * 0.35} color="#24dfb2" />
          <Circle cx={x2} cy={y2} r={w * 0.3} color="#1aa8c8" />
        </Group>
      </Canvas>
    </View>
  );
}