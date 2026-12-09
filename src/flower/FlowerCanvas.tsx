import { Canvas, Group } from '@shopify/react-native-skia';
import type { ReactNode } from 'react';

// A canvas much bigger than the flower's box, so blurs and the aurora are never cut off at a square edge.
// Negative margins keep the layout (and the tap area) at the flower's own size; children draw in box coordinates.
export function FlowerCanvas({ size, children }: { size: number; children: ReactNode }) {
  const pad = size * 0.9;
  return (
    <Canvas style={{ width: size + 2 * pad, height: size + 2 * pad, margin: -pad }} pointerEvents="none">
      <Group transform={[{ translateX: pad }, { translateY: pad }]}>{children}</Group>
    </Canvas>
  );
}
