import { Blur, Canvas, Circle, Group } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Easing, makeMutable, useDerivedValue, withRepeat, withTiming } from 'react-native-reanimated';

// One shared drift for every glow, so a screen change never makes the light jump.
const t = makeMutable(0);
let started = false;

// Two very faint mint lights wandering slowly behind a tile or a screen. `flip` mirrors them.
// Pass `size` for a fixed area; without it the glow measures the space it fills.
export function TileGlow({ flip, size }: { flip?: boolean; size?: { w: number; h: number } }) {
  const [own, setOwn] = useState({ w: 0, h: 0 });
  useEffect(() => {
    if (started) return;
    started = true;
    t.set(withRepeat(withTiming(1, { duration: 10000, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, []);
  const { w, h } = size ?? own;
  const x1 = useDerivedValue(() => w * (flip ? 0.85 - 0.6 * t.value : 0.15 + 0.6 * t.value));
  const y1 = useDerivedValue(() => h * (0.15 + 0.25 * t.value));
  const x2 = useDerivedValue(() => w * (flip ? 0.1 + 0.55 * t.value : 0.9 - 0.55 * t.value));
  const y2 = useDerivedValue(() => h * (0.9 - 0.3 * t.value));
  return (
    <View style={size ? { width: w, height: h } : StyleSheet.absoluteFill} pointerEvents="none"
      onLayout={size ? undefined : (e) => setOwn({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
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