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
export const PERSON = 'M11.66 1.00C11.49 1.03 11.43 1.06 11.32 1.15C11.21 1.24 11.06 1.40 10.98 1.53C10.91 1.66 10.88 1.80 10.87 1.94C10.86 2.09 10.92 2.30 10.91 2.40C10.89 2.49 10.81 2.41 10.79 2.51C10.78 2.61 10.79 2.87 10.83 3.00C10.87 3.13 11.01 3.21 11.06 3.30C11.10 3.39 11.06 3.44 11.09 3.53C11.13 3.61 11.22 3.67 11.25 3.79C11.27 3.91 11.29 4.12 11.25 4.24C11.20 4.36 11.11 4.42 10.98 4.51C10.85 4.60 10.68 4.69 10.45 4.77C10.23 4.85 9.83 4.89 9.62 5.00C9.42 5.10 9.33 5.17 9.21 5.41C9.09 5.65 8.96 6.14 8.91 6.43C8.86 6.72 8.93 6.88 8.91 7.15C8.88 7.41 8.78 7.81 8.76 8.01C8.73 8.22 8.83 8.11 8.76 8.35C8.68 8.60 8.40 9.13 8.30 9.48C8.20 9.84 8.22 10.16 8.15 10.50C8.08 10.85 8.04 11.28 7.89 11.56C7.74 11.84 7.41 12.01 7.25 12.20C7.09 12.39 7.00 12.62 6.95 12.73C6.90 12.83 6.91 12.82 6.95 12.84C6.98 12.86 7.10 12.87 7.17 12.84C7.24 12.81 7.32 12.68 7.36 12.65C7.40 12.63 7.44 12.53 7.40 12.69C7.36 12.85 7.17 13.46 7.14 13.63C7.10 13.81 7.17 13.75 7.21 13.75C7.25 13.75 7.36 13.60 7.40 13.63C7.44 13.67 7.44 13.92 7.47 13.97C7.51 14.03 7.55 14.00 7.59 13.97C7.63 13.94 7.67 13.80 7.70 13.78C7.73 13.77 7.74 13.88 7.78 13.90C7.81 13.92 7.88 13.97 7.93 13.90C7.98 13.83 8.03 13.51 8.08 13.48C8.12 13.45 8.15 13.68 8.19 13.71C8.23 13.73 8.24 13.83 8.30 13.63C8.37 13.44 8.52 12.83 8.57 12.54C8.62 12.24 8.56 12.09 8.61 11.86C8.66 11.63 8.73 11.50 8.87 11.18C9.01 10.87 9.34 10.29 9.47 9.98C9.61 9.66 9.62 9.50 9.66 9.30C9.70 9.10 9.66 8.97 9.70 8.77C9.74 8.57 9.88 8.19 9.93 8.09C9.98 7.99 9.96 8.02 10.00 8.16C10.04 8.31 10.13 8.72 10.15 8.96C10.18 9.19 10.16 9.42 10.15 9.56C10.14 9.70 10.10 9.62 10.08 9.82C10.05 10.03 10.03 10.58 10.00 10.80C9.97 11.02 9.94 10.87 9.89 11.14C9.83 11.42 9.71 12.01 9.66 12.46C9.62 12.92 9.61 13.46 9.62 13.90C9.64 14.33 9.69 14.73 9.74 15.07C9.79 15.41 9.90 15.55 9.93 15.93C9.95 16.32 9.92 17.01 9.89 17.37C9.86 17.72 9.76 17.84 9.74 18.08C9.71 18.32 9.67 18.35 9.74 18.80C9.81 19.25 10.07 20.33 10.15 20.76C10.23 21.19 10.22 21.18 10.23 21.40C10.23 21.63 10.25 21.86 10.19 22.12C10.13 22.38 9.92 22.78 9.89 22.95C9.86 23.12 9.90 23.07 10.00 23.14C10.10 23.20 10.32 23.29 10.49 23.32C10.67 23.36 10.94 23.39 11.06 23.36C11.18 23.33 11.18 23.23 11.21 23.14C11.23 23.04 11.23 22.99 11.21 22.80C11.18 22.61 11.08 22.22 11.06 22.00C11.03 21.78 11.08 21.63 11.06 21.48C11.04 21.32 10.96 21.28 10.94 21.06C10.93 20.84 10.94 20.46 10.98 20.16C11.02 19.85 11.14 19.52 11.17 19.21C11.20 18.91 11.18 18.55 11.17 18.31C11.16 18.06 11.06 18.05 11.09 17.74C11.13 17.44 11.33 16.92 11.40 16.50C11.47 16.08 11.45 15.62 11.51 15.22C11.57 14.81 11.72 14.40 11.77 14.09C11.83 13.77 11.82 13.48 11.85 13.33C11.87 13.19 11.89 13.24 11.92 13.22C11.96 13.20 11.95 12.86 12.04 13.22C12.13 13.58 12.37 14.84 12.45 15.37C12.53 15.90 12.47 16.02 12.53 16.39C12.59 16.76 12.79 17.18 12.83 17.59C12.87 18.00 12.72 18.30 12.75 18.84C12.79 19.37 13.00 20.34 13.02 20.80C13.04 21.26 12.89 21.35 12.87 21.59C12.84 21.83 12.89 21.99 12.87 22.23C12.84 22.48 12.71 22.87 12.72 23.06C12.72 23.25 12.83 23.31 12.91 23.36C12.98 23.41 13.03 23.38 13.17 23.36C13.31 23.34 13.59 23.30 13.73 23.25C13.88 23.20 14.00 23.17 14.04 23.06C14.07 22.95 14.00 22.71 13.96 22.57C13.92 22.43 13.81 22.38 13.77 22.19C13.73 22.01 13.73 21.70 13.73 21.48C13.73 21.26 13.71 21.20 13.77 20.87C13.84 20.55 14.04 19.86 14.11 19.52C14.19 19.17 14.21 19.02 14.22 18.80C14.24 18.58 14.26 18.46 14.22 18.20C14.19 17.93 14.07 17.61 14.04 17.22C14.00 16.83 13.99 16.32 14.04 15.86C14.08 15.39 14.26 14.97 14.30 14.42C14.34 13.88 14.32 13.06 14.30 12.61C14.28 12.17 14.25 12.07 14.19 11.75C14.12 11.43 13.97 10.99 13.92 10.69C13.87 10.39 13.90 10.11 13.89 9.94C13.87 9.77 13.82 9.84 13.81 9.67C13.80 9.50 13.78 9.19 13.81 8.92C13.84 8.65 13.94 8.12 14.00 8.05C14.06 7.98 14.14 8.29 14.19 8.50C14.24 8.72 14.26 9.10 14.30 9.33C14.34 9.57 14.28 9.50 14.45 9.90C14.62 10.30 15.17 11.33 15.32 11.75C15.47 12.17 15.30 12.11 15.36 12.43C15.41 12.74 15.59 13.42 15.66 13.63C15.73 13.85 15.73 13.72 15.77 13.71C15.81 13.70 15.84 13.53 15.88 13.56C15.93 13.59 15.99 13.84 16.04 13.90C16.08 13.95 16.12 13.92 16.15 13.90C16.18 13.88 16.19 13.77 16.22 13.78C16.26 13.80 16.34 13.94 16.37 13.97C16.41 14.00 16.42 13.98 16.45 13.97C16.47 13.96 16.51 13.95 16.53 13.90C16.54 13.84 16.54 13.66 16.56 13.63C16.59 13.61 16.64 13.73 16.68 13.75C16.71 13.76 16.77 13.76 16.79 13.71C16.81 13.66 16.83 13.61 16.79 13.44C16.75 13.27 16.59 12.82 16.56 12.69C16.53 12.56 16.56 12.63 16.60 12.65C16.64 12.68 16.72 12.81 16.79 12.84C16.86 12.87 16.98 12.86 17.02 12.84C17.05 12.82 17.09 12.87 17.02 12.73C16.94 12.59 16.71 12.18 16.56 12.01C16.42 11.84 16.25 11.84 16.15 11.71C16.05 11.58 16.05 11.60 15.96 11.22C15.87 10.84 15.73 9.84 15.62 9.41C15.51 8.98 15.36 8.86 15.28 8.66C15.21 8.45 15.21 8.47 15.17 8.16C15.12 7.86 15.04 7.18 15.02 6.85C15.00 6.51 15.07 6.32 15.05 6.13C15.04 5.93 15.00 5.82 14.94 5.68C14.88 5.53 14.80 5.37 14.72 5.26C14.63 5.15 14.55 5.10 14.45 5.04C14.35 4.97 14.26 4.93 14.11 4.88C13.97 4.84 13.79 4.86 13.58 4.77C13.38 4.68 13.00 4.44 12.87 4.36C12.74 4.27 12.80 4.34 12.79 4.24C12.78 4.15 12.76 3.95 12.79 3.79C12.82 3.63 12.92 3.42 12.98 3.30C13.04 3.18 13.13 3.16 13.17 3.07C13.21 2.99 13.23 2.90 13.24 2.81C13.26 2.72 13.26 2.62 13.24 2.55C13.23 2.48 13.16 2.54 13.13 2.40C13.11 2.25 13.13 1.85 13.09 1.68C13.06 1.51 13.03 1.48 12.94 1.38C12.85 1.28 12.67 1.14 12.57 1.08C12.47 1.01 12.49 1.01 12.34 1.00C12.19 0.99 11.83 0.97 11.66 1.00Z';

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
