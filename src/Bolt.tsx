import { BlurMask, Canvas, Circle, Group, Path, vec } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import {
  Easing, type SharedValue, useDerivedValue, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';

// Corners of the bolt on a 24 x 24 grid. Scaled here, not with a transform, so blur sizes stay in real points.
const POINTS = [[14, 1], [4, 14], [11, 14], [9, 23], [20, 9], [13, 9]];

// Each patch swings from one point to another (in shares of the bolt's box): x on one rhythm, y on the other.
const PATCHES = [
  { color: '#b4f7da', from: [0.75, 0.15], to: [0.4, 0.55], r: 0.24 },
  { color: '#5fe3a8', from: [0.8, 0.55], to: [0.35, 0.3], r: 0.3 },
  { color: '#1d6f9e', from: [0.2, 0.55], to: [0.65, 0.85], r: 0.3 },
  { color: '#18b4d6', from: [0.45, 0.9], to: [0.55, 0.2], r: 0.26 },
];

function Patch({ color, from, to, r, flow, drift, pad, size }: (typeof PATCHES)[number] & {
  flow: SharedValue<number>; drift: SharedValue<number>; pad: number; size: number;
}) {
  const cx = useDerivedValue(() => pad + size * (from[0] + (to[0] - from[0]) * flow.value));
  const cy = useDerivedValue(() => pad + size * (from[1] + (to[1] - from[1]) * drift.value));
  return (
    <Circle cx={cx} cy={cy} r={size * r} color={color}>
      <BlurMask blur={size / 9} style="normal" />
    </Circle>
  );
}

// Two copies, like the flower and its glow: a sharp bolt in front with slowly flowing colour, and the same
// shape blurred behind it. Now and then both flash; the one behind brightens and grows the most.
export function Bolt({ size }: { size: number }) {
  const flash = useSharedValue(0);
  const flow = useSharedValue(0);
  const drift = useSharedValue(0); // a second, slower rhythm so the pattern does not visibly repeat
  useEffect(() => {
    flash.set(withRepeat(withSequence(
      withDelay(3500, withTiming(1, { duration: 240 })),
      withTiming(0.25, { duration: 240 }),
      withTiming(0.7, { duration: 200 }),
      withTiming(0, { duration: 1100 }),
    ), -1));
    flow.set(withRepeat(withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.sin) }), -1, true));
    drift.set(withRepeat(withTiming(1, { duration: 4300, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [flash, flow, drift]);

  const pad = size * 0.8;
  const path = `M ${POINTS.map(([x, y]) => `${pad + (x * size) / 24} ${pad + (y * size) / 24}`).join(' L ')} Z`;
  const centre = vec(pad + size / 2, pad + size / 2);
  const glow = useDerivedValue(() => 0.3 + 0.7 * flash.value);
  const grow = useDerivedValue(() => [{ scale: 1 + 0.2 * flash.value }]);
  const shine = useDerivedValue(() => 0.65 * flash.value);
  return (
    <Canvas style={{ width: size + 2 * pad, height: size + 2 * pad, margin: -pad }} pointerEvents="none">
      <Group transform={grow} origin={centre}>
        <Path path={path} color="#4ff0cc" opacity={glow}>
          <BlurMask blur={size / 7} style="normal" />
        </Path>
      </Group>
      {/* soft patches of colour wandering inside the sharp outline, like the light behind the tiles */}
      <Group clip={path}>
        <Path path={path} color="#35c4c0" />
        {PATCHES.map((p) => (
          <Patch key={p.color} {...p} flow={flow} drift={drift} pad={pad} size={size} />
        ))}
      </Group>
      <Path path={path} color="#e4fffa" opacity={shine} />
    </Canvas>
  );
}