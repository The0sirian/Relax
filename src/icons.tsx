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
export const PERSON = 'M10.85 2.05 a1.15 1.1 0 1 0 2.3 0 a1.15 1.1 0 1 0 -2.3 0 Z M11.2 3 H12.8 V4.5 H11.2 Z M12 4.2 C12.13 4.22 12.57 4.24 12.8 4.3 C13.03 4.36 13.18 4.46 13.4 4.55 C13.62 4.64 13.88 4.71 14.1 4.85 C14.32 4.99 14.56 5.12 14.7 5.4 C14.84 5.68 14.91 6.07 14.95 6.5 C14.99 6.93 14.89 7.52 14.95 8 C15.01 8.48 15.14 8.93 15.3 9.4 C15.46 9.87 15.71 10.42 15.9 10.8 C16.09 11.18 16.28 11.43 16.45 11.7 C16.62 11.97 16.86 12.12 16.9 12.4 C16.94 12.68 16.82 13.20 16.7 13.4 C16.58 13.60 16.33 13.70 16.2 13.6 C16.07 13.50 16.02 13.07 15.9 12.8 C15.78 12.53 15.60 12.23 15.5 12 C15.40 11.77 15.40 11.73 15.3 11.4 C15.20 11.07 15.03 10.43 14.9 10 C14.78 9.57 14.68 9.10 14.55 8.8 C14.42 8.50 14.20 8.17 14.1 8.2 C14.00 8.23 13.96 8.65 13.95 9 C13.94 9.35 13.99 9.73 14.05 10.3 C14.11 10.87 14.28 11.68 14.3 12.4 C14.33 13.12 14.26 13.72 14.2 14.6 C14.14 15.48 13.97 16.88 13.95 17.7 C13.92 18.52 14.07 18.90 14.05 19.5 C14.03 20.10 13.84 20.82 13.85 21.3 C13.86 21.78 14.09 22.12 14.1 22.4 C14.11 22.68 14.12 22.90 13.9 23 C13.68 23.10 12.97 23.28 12.8 23 C12.63 22.72 12.93 21.97 12.9 21.3 C12.87 20.63 12.67 19.68 12.6 19 C12.53 18.32 12.56 18.07 12.5 17.2 C12.44 16.33 12.33 14.48 12.25 13.8 C12.17 13.12 12.04 13.22 12 13.1 Z M12 4.2 C11.87 4.22 11.43 4.24 11.2 4.3 C10.97 4.36 10.82 4.46 10.6 4.55 C10.38 4.64 10.12 4.71 9.9 4.85 C9.68 4.99 9.44 5.12 9.3 5.4 C9.16 5.68 9.09 6.07 9.05 6.5 C9.01 6.93 9.11 7.52 9.05 8 C8.99 8.48 8.86 8.93 8.7 9.4 C8.54 9.87 8.29 10.42 8.1 10.8 C7.91 11.18 7.72 11.43 7.55 11.7 C7.38 11.97 7.14 12.12 7.1 12.4 C7.06 12.68 7.18 13.20 7.3 13.4 C7.42 13.60 7.67 13.70 7.8 13.6 C7.93 13.50 7.98 13.07 8.1 12.8 C8.22 12.53 8.40 12.23 8.5 12 C8.60 11.77 8.60 11.73 8.7 11.4 C8.80 11.07 8.97 10.43 9.1 10 C9.22 9.57 9.32 9.10 9.45 8.8 C9.58 8.50 9.80 8.17 9.9 8.2 C10.00 8.23 10.04 8.65 10.05 9 C10.06 9.35 10.01 9.73 9.95 10.3 C9.89 10.87 9.72 11.68 9.7 12.4 C9.67 13.12 9.74 13.72 9.8 14.6 C9.86 15.48 10.03 16.88 10.05 17.7 C10.08 18.52 9.93 18.90 9.95 19.5 C9.97 20.10 10.16 20.82 10.15 21.3 C10.14 21.78 9.91 22.12 9.9 22.4 C9.89 22.68 9.88 22.90 10.1 23 C10.32 23.10 11.03 23.28 11.2 23 C11.37 22.72 11.07 21.97 11.1 21.3 C11.13 20.63 11.33 19.68 11.4 19 C11.47 18.32 11.44 18.07 11.5 17.2 C11.56 16.33 11.67 14.48 11.75 13.8 C11.83 13.12 11.96 13.22 12 13.1 Z';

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
