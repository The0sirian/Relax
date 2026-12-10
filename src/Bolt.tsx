import { Canvas, Path } from '@shopify/react-native-skia';

export function Bolt({ size }: { size: number }) {
  const k = size / 24;
  return (
    <Canvas style={{ width: size, height: size }} pointerEvents="none">
      <Path path="M14 1 L4 14 L11 14 L9 23 L20 9 L13 9 Z" color="#24dfb2" transform={[{ scale: k }]} />
    </Canvas>
  );
}