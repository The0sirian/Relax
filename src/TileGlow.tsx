import { Blur, Canvas, Circle, Group } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Easing, useDerivedValue, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

// Two very faint mint lights wandering slowly behind a tile.
export function TileGlow({ ms }: { ms: number }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withRepeat(withTiming(1, { duration: ms, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [t, ms]);
  const { w, h } = box;
  const x1 = useDerivedValue(() => w * (0.15 + 0.6 * t.value));
  const y1 = useDerivedValue(() => h * (0.15 + 0.25 * t.value));
  const x2 = useDerivedValue(() => w * (0.9 - 0.55 * t.value));
  const y2 = useDerivedValue(() => h * (0.9 - 0.3 * t.value));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none"
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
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