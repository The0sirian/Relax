import { Canvas } from '@shopify/react-native-skia';
import type { ReactNode } from 'react';

// A picture is a full-size canvas, or (flat) only its content, to be drawn inside a canvas of the caller.
export function Wrap({ flat, width, height, children }: { flat?: boolean; width: number; height: number; children: ReactNode }) {
  return flat ? <>{children}</> : <Canvas style={{ width, height }}>{children}</Canvas>;
}
