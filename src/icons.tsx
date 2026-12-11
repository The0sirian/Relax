import { Blur, BlurMask, Canvas, Circle, Group, LinearGradient, Path, Rect, vec } from '@shopify/react-native-skia';
import type { ReactNode } from 'react';
import { useDerivedValue } from 'react-native-reanimated';

import { PATCHES } from './Bolt';
import { useClock } from './shell/hooks';

// The icons of the start screen, on a 24 x 24 grid, all in mint. A one-piece icon is filled with soft patches of
// colour like the bolt; an icon of several layers blends them like the flower does.
const A = '#1fe0b0';
const B = '#00c8e8';
const C = '#b4f7da';

// `bleed`: how far the drawing may reach beyond the icon (in icon sizes). The icon keeps its own size in the layout,
// so a glow can fill the whole tile it sits in.
function IconCanvas({ size, bleed = 0, children }: { size: number; bleed?: number; children: ReactNode }) {
  const pad = size * bleed;
  return (
    <Canvas style={{ width: size + 2 * pad, height: size + 2 * pad, margin: -pad }} pointerEvents="none">
      <Group transform={[{ translateX: pad }, { translateY: pad }, { scale: size / 24 }]}>{children}</Group>
    </Canvas>
  );
}

// One piece: a soft glow behind it, and patches of colour inside the outline.
function Flat({ d }: { d: string }) {
  return (
    <>
      <Path path={d} color="#4ff0cc" opacity={0.3}><BlurMask blur={1.6} style="normal" /></Path>
      <Group clip={d}>
        <Path path={d} color="#35c4c0" />
        {PATCHES.map((p, i) => (
          <Circle key={i} cx={p.x * 24} cy={p.y * 24} r={p.r * 24} color={p.color}><BlurMask blur={3.5} style="normal" /></Circle>
        ))}
      </Group>
    </>
  );
}

// One layer of several: a stroke that adds to the ones under it.
function Line({ d, color, width = 1.8, opacity = 0.65 }: { d: string; color: string; width?: number; opacity?: number }) {
  return (
    <Path path={d} color={color} style="stroke" strokeWidth={width} strokeCap="round" opacity={opacity} blendMode="screen">
      <BlurMask blur={0.35} style="normal" />
    </Path>
  );
}
const circle = (x: number, y: number, r: number) => `M ${x - r} ${y} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z`;

// The outline of the standing person, on a 24 x 24 grid. The Body Scan screen draws the same one.
export const PERSON = 'M11.00 2.05 L11.00 2.43 C11.00 2.43 10.90 2.35 10.87 2.43 C10.85 2.52 10.99 3.04 11.10 3.05 C11.10 3.05 11.19 3.37 11.32 3.53 L11.32 3.99 C11.32 3.99 11.30 4.13 11.06 4.24 C10.82 4.35 9.72 4.62 9.43 4.88 C9.12 5.16 8.96 5.46 8.98 5.97 C8.98 5.97 8.99 6.47 8.92 6.65 C8.86 6.82 8.65 7.97 8.72 8.37 C8.72 8.37 8.74 8.54 8.65 8.84 C8.55 9.15 8.52 11.05 8.59 11.47 C8.65 11.89 8.56 12.48 8.55 12.72 C8.54 12.97 8.53 13.29 8.61 13.45 C8.69 13.60 8.89 13.76 9.00 13.83 C9.00 13.83 9.12 13.87 9.22 13.83 C9.22 13.83 9.44 13.93 9.54 13.86 C9.54 13.86 9.55 13.78 9.41 13.76 C9.41 13.76 9.45 13.68 9.49 13.63 C9.49 13.63 9.59 13.64 9.55 13.40 C9.49 13.14 9.48 13.00 9.47 12.77 C9.46 12.54 9.42 12.45 9.27 12.33 C9.12 12.20 9.17 11.85 9.29 11.23 C9.42 10.60 9.69 10.10 9.64 9.14 C9.64 9.14 9.58 8.82 9.75 8.35 C9.91 7.88 10.01 7.49 10.00 7.32 C10.00 7.32 10.08 8.34 10.20 8.64 C10.32 8.92 10.30 9.67 10.27 10.03 C10.24 10.39 9.58 12.19 9.70 13.74 C9.83 15.28 9.95 16.71 9.84 17.27 C9.73 17.83 9.60 18.95 9.82 20.21 L10.05 21.36 C10.05 21.36 10.18 21.87 10.05 22.05 C9.92 22.24 9.83 22.48 9.71 22.61 C9.60 22.74 9.42 22.88 9.36 22.94 C9.31 22.99 9.29 23.11 9.36 23.17 C9.44 23.21 9.49 23.29 9.58 23.32 C9.66 23.36 9.71 23.37 9.84 23.38 C9.91 23.40 9.95 23.40 9.99 23.38 C10.03 23.38 10.06 23.37 10.11 23.38 C10.18 23.42 10.31 23.40 10.39 23.28 C10.48 23.17 10.42 22.84 10.51 22.73 C10.61 22.62 10.77 22.62 10.84 22.47 C10.90 22.31 10.77 22.21 10.77 22.03 C10.77 21.84 10.80 21.71 10.75 21.50 C10.71 21.30 10.71 20.97 10.71 20.97 C10.71 20.97 10.76 20.34 10.94 19.79 C11.12 19.22 11.21 18.41 11.09 17.76 C10.97 17.10 11.29 16.58 11.38 16.03 C11.45 15.50 11.71 13.18 11.97 13.18 C12.28 13.18 12.55 15.50 12.62 16.03 C12.71 16.58 13.03 17.10 12.91 17.76 C12.79 18.41 12.87 19.22 13.06 19.79 C13.24 20.34 13.29 20.97 13.29 20.97 C13.29 20.97 13.29 21.30 13.25 21.50 C13.20 21.71 13.22 21.84 13.22 22.03 C13.22 22.21 13.09 22.31 13.16 22.47 C13.22 22.62 13.39 22.62 13.49 22.73 C13.57 22.84 13.52 23.17 13.61 23.28 C13.68 23.40 13.82 23.42 13.89 23.38 C13.94 23.37 13.97 23.38 14.01 23.38 C14.04 23.40 14.09 23.40 14.15 23.38 C14.29 23.37 14.34 23.36 14.42 23.32 C14.50 23.29 14.56 23.21 14.64 23.17 C14.71 23.11 14.69 22.99 14.64 22.94 C14.58 22.88 14.39 22.74 14.29 22.61 C14.17 22.48 14.08 22.24 13.95 22.05 C13.82 21.87 13.95 21.36 13.95 21.36 L14.18 20.21 C14.39 18.95 14.26 17.83 14.15 17.27 C14.04 16.71 14.17 15.28 14.30 13.74 C14.42 12.19 13.76 10.39 13.73 10.03 C13.69 9.67 13.67 8.92 13.79 8.64 C13.91 8.34 14.00 7.32 14.00 7.32 C13.99 7.49 14.09 7.88 14.25 8.35 C14.42 8.82 14.36 9.14 14.36 9.14 C14.31 10.10 14.58 10.60 14.71 11.23 C14.83 11.85 14.88 12.20 14.72 12.33 C14.58 12.45 14.54 12.54 14.53 12.77 C14.52 13.00 14.50 13.14 14.45 13.40 C14.41 13.64 14.50 13.63 14.50 13.63 C14.55 13.68 14.59 13.76 14.59 13.76 C14.45 13.78 14.46 13.86 14.46 13.86 C14.56 13.93 14.78 13.83 14.78 13.83 C14.88 13.87 15.00 13.83 15.00 13.83 C15.11 13.76 15.30 13.60 15.39 13.45 C15.47 13.29 15.46 12.97 15.45 12.72 C15.43 12.48 15.35 11.89 15.41 11.47 C15.48 11.05 15.45 9.15 15.35 8.84 C15.26 8.54 15.28 8.37 15.28 8.37 C15.35 7.97 15.14 6.82 15.07 6.65 C15.01 6.47 15.02 5.97 15.02 5.97 C15.04 5.46 14.88 5.16 14.57 4.88 C14.27 4.62 13.18 4.35 12.94 4.24 C12.70 4.13 12.68 3.99 12.68 3.99 L12.68 3.53 C12.81 3.37 12.90 3.05 12.90 3.05 C13.01 3.04 13.15 2.52 13.13 2.43 C13.09 2.35 12.99 2.43 12.99 2.43 L12.99 2.05 C12.99 1.35 12.50 1.00 12.00 1.00 C11.50 1.00 11.00 1.35 11.00 2.05 Z M14.65 13.47 C14.65 13.47 14.66 13.42 14.69 13.22 C14.72 13.01 14.76 13.03 14.81 13.05 C14.87 13.06 14.90 13.17 14.84 13.25 C14.79 13.35 14.88 13.48 14.82 13.51 C14.81 13.52 14.79 13.53 14.77 13.53 C14.72 13.53 14.67 13.51 14.65 13.47 Z M9.18 13.51 C9.12 13.48 9.21 13.35 9.15 13.25 C9.10 13.17 9.13 13.06 9.19 13.05 C9.24 13.03 9.27 13.01 9.31 13.22 C9.34 13.42 9.35 13.47 9.35 13.47 C9.33 13.51 9.27 13.53 9.23 13.53 C9.21 13.53 9.19 13.52 9.18 13.51 Z';

// A person standing, with a glowing dot that drifts slowly down the body and back up.
export function ScanIcon({ size }: { size: number }) {
  const t = useClock();
  const d = PERSON;
  const y = useDerivedValue(() => 12.6 + 10 * Math.sin(t.value * 0.9));
  const at = useDerivedValue(() => [{ translateY: y.value }]);
  return (
    <IconCanvas size={size} bleed={0.2}>
      <Flat d={d} />
      <Group transform={at}>
        <Circle cx={12} cy={0} r={2.4} color={C} opacity={0.8} blendMode="screen"><BlurMask blur={1.8} style="normal" /></Circle>
        <Circle cx={12} cy={0} r={0.8} color="#ffffff" blendMode="screen"><BlurMask blur={0.4} style="normal" /></Circle>
      </Group>
    </IconCanvas>
  );
}

export function FocusIcon({ size }: { size: number }) {
  return (
    <IconCanvas size={size}>
      <Flat d="M6 2 H18 V6 L13 12 L18 18 V22 H6 V18 L11 12 L6 6 Z" />
    </IconCanvas>
  );
}

export function TidesIcon({ size }: { size: number }) {
  return (
    <IconCanvas size={size}>
      <Line d="M1 8 Q4.5 4.5 8 8 T15 8 T22 8" color={A} />
      <Line d="M3 12.5 Q6.5 9 10 12.5 T17 12.5 T24 12.5" color={B} />
      <Line d="M0 17 Q3.5 13.5 7 17 T14 17 T21 17" color={C} opacity={0.5} />
    </IconCanvas>
  );
}

export function AuroraIcon({ size }: { size: number }) {
  return (
    <IconCanvas size={size}>
      <Line d="M3 19 C7 5 11 21 15 8 S20 6 21 4" color={A} width={3.4} opacity={0.55} />
      <Line d="M6 21 C10 8 13 22 17 11 S21 9 22 8" color={B} width={3} opacity={0.5} />
      <Line d="M2 14 C6 4 9 16 13 6 S17 5 18 3" color={C} width={2.2} opacity={0.45} />
    </IconCanvas>
  );
}

export function UnloadIcon({ size }: { size: number }) {
  return (
    <IconCanvas size={size}>
      <Line d="M3 9 H14 a3 3 0 1 0 -3 -3" color={A} />
      <Line d="M3 13 H19 a3 3 0 1 1 -3 3" color={B} />
      <Line d="M3 17 H10" color={C} opacity={0.55} />
    </IconCanvas>
  );
}

export function RipplesIcon({ size }: { size: number }) {
  return (
    <IconCanvas size={size}>
      <Line d={circle(12, 12, 10)} color={B} width={1.5} opacity={0.5} />
      <Line d={circle(12, 12, 6.5)} color={A} width={1.8} opacity={0.65} />
      <Circle cx={12} cy={12} r={2.6} color={C} opacity={0.8} blendMode="screen"><BlurMask blur={0.5} style="normal" /></Circle>
    </IconCanvas>
  );
}

// A flame of three layers, with a glow that crackles.
export function HearthIcon({ size }: { size: number }) {
  const t = useClock();
  const glow = useDerivedValue(() => 0.28 + 0.06 * Math.sin(t.value * 9) * Math.sin(t.value * 3.3 + 1) + 0.025 * Math.sin(t.value * 17));
  const flame = 'M12 2 C14 6 19 9 19 15 A7 7 0 0 1 5 15 C5 11 8 9 9 6 C10 8 11 8.5 12 2 Z';
  const layer = (scale: number, color: string, opacity: number) => (
    <Group transform={[{ translateY: 22 * (1 - scale) }, { translateX: 12 * (1 - scale) }, { scale }]}>
      <Path path={flame} color={color} opacity={opacity} blendMode="screen"><BlurMask blur={0.5} style="normal" /></Path>
    </Group>
  );
  return (
    <IconCanvas size={size} bleed={0.9}>
      <Circle cx={12} cy={15} r={9} color={A} opacity={glow}><BlurMask blur={6} style="normal" /></Circle>
      {layer(1, A, 0.55)}
      {layer(0.78, B, 0.55)}
      {layer(0.5, C, 0.7)}
    </IconCanvas>
  );
}

// Rows of pines in the background, each in its own layer and moving left, and a train seen from the side in front.
// Every row repeats after 24 (the width of the icon), so it can go round without a jump.
function pines(spacing: number, phase: number, height: number, base: number) {
  let d = '';
  for (let x = phase - spacing; x < 48 + spacing; x += spacing) {
    d += `M ${x - height * 0.3} ${base} L ${x} ${base - height} L ${x + height * 0.3} ${base} Z `;
  }
  return d;
}
const ROWS = [
  { d: pines(4, 1, 8, 17), color: B, opacity: 0.3, speed: 1.2 },
  { d: pines(6, 2, 11, 18), color: A, opacity: 0.36, speed: 2.6 },
  { d: pines(8, 3, 14, 19), color: C, opacity: 0.4, speed: 4.6 },
];
// A steam locomotive facing right. The parts that overlap are all drawn the same way round so they merge into one shape;
// the wheels are separate, so they do not cut holes into it.
const ENGINE = 'M4 15.4 H21 V16.6 H4 Z M4 9.6 H9.2 V15.4 H4 Z M3.4 9 H9.8 V9.8 H3.4 Z '
  + 'M9.2 11.2 Q9.2 10.4 10 10.4 H19.2 Q20.4 10.4 20.4 11.6 V15.4 H9.2 Z M17 7.4 H19.6 L19 10.6 H17.6 Z M20.4 14.6 L22 16.8 H20.4 Z';

function Row({ d, color, opacity, speed, t }: (typeof ROWS)[number] & { t: ReturnType<typeof useClock> }) {
  const slide = useDerivedValue(() => [{ translateX: -((t.value * speed) % 24) }]);
  return (
    <Group transform={slide}>
      <Path path={d} color={color} opacity={opacity} blendMode="screen"><BlurMask blur={0.7} style="normal" /></Path>
    </Group>
  );
}

export function LocomotiveIcon({ size }: { size: number }) {
  const t = useClock();
  return (
    <IconCanvas size={size}>
      {/* the trees fade out on the left and in on the right: a gradient cuts them away */}
      <Group layer>
        {ROWS.map((r, i) => <Row key={i} {...r} t={t} />)}
        <Rect x={0} y={0} width={24} height={24} blendMode="dstIn">
          <LinearGradient start={vec(0, 0)} end={vec(24, 0)} colors={['rgba(0,0,0,0)', '#000', '#000', 'rgba(0,0,0,0)']} positions={[0, 0.3, 0.7, 1]} />
        </Rect>
      </Group>
      <Group transform={[{ translateX: 12 * 0.25 }, { translateY: 20.6 * 0.25 }, { scale: 0.75 }]}>
        <Blur blur={0.3} />
        <Flat d={ENGINE} />
        <Flat d={`${circle(7, 17.6, 2)} ${circle(11.6, 17.6, 2)} ${circle(16, 18.4, 1.2)} ${circle(19.2, 18.4, 1.2)} M11.2 10.6 a1.2 1.2 0 0 1 2.4 0 Z`} />
        <Path path="M5.2 11 h2.4 v2.4 h-2.4 Z" color="#e4fffa" opacity={0.75} />
      </Group>
      <Path path="M1 20.6 H23" color={C} style="stroke" strokeWidth={0.5} opacity={0.5} />
    </IconCanvas>
  );
}

// Just two wheels and the rod that joins them, turning.
export function WheelsIcon({ size }: { size: number }) {
  const t = useClock();
  const spin = useDerivedValue(() => [{ rotate: t.value * 3 }]);
  const rod = useDerivedValue(() => {
    const dx = 2.6 * Math.cos(t.value * 3), dy = 2.6 * Math.sin(t.value * 3);
    return `M ${7.2 + dx} ${12.5 + dy} L ${16.8 + dx} ${12.5 + dy}`;
  });
  const wheel = (cx: number) => (
    <>
      <Line d={circle(cx, 12.5, 4.6)} color={A} width={1.6} opacity={0.7} />
      <Group transform={spin} origin={vec(cx, 12.5)}>
        {[0, 1, 2].map((i) => {
          const a = (i * Math.PI) / 3;
          return <Line key={i} d={`M ${cx - 4.2 * Math.cos(a)} ${12.5 - 4.2 * Math.sin(a)} L ${cx + 4.2 * Math.cos(a)} ${12.5 + 4.2 * Math.sin(a)}`} color={B} width={1} opacity={0.6} />;
        })}
      </Group>
      <Circle cx={cx} cy={12.5} r={1.3} color={C} opacity={0.85} blendMode="screen" />
    </>
  );
  return (
    <IconCanvas size={size} bleed={0.1}>
      {wheel(7.2)}
      {wheel(16.8)}
      <Path path={rod} color={C} style="stroke" strokeWidth={1.6} strokeCap="round" opacity={0.85} blendMode="screen"><BlurMask blur={0.3} style="normal" /></Path>
      <Path path="M1 18.2 H23" color={C} style="stroke" strokeWidth={0.5} opacity={0.5} />
    </IconCanvas>
  );
}

// Which one the Night Train tile shows.
export const TrainIcon = LocomotiveIcon;
