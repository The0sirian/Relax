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

// The figure, with a soft band of light that scans slowly from head to toe and back.
export function ScanIcon({ size }: { size: number }) {
  const t = useClock();
  // a person standing, arms a little away from the body
  const d = `${circle(12, 3.1, 2.1)} M12 5.2 L13 5.2 L13.1 6.6 C15 6.9 16.4 7 17.4 7.7 C18.6 8.6 18.9 10 19.3 12 C19.7 14 20.3 15.8 20.9 17.6 L19.5 18 C18.9 16.2 18.4 14.4 17.7 12.8 C17.5 14.2 17.2 15.4 17 16.4 C17 17.6 16.6 18.6 16.3 19.6 C16 21 15.9 22.2 15.8 23.2 L16.2 23.9 L13.7 23.9 L13.5 23.2 C13.4 21 13.2 19 12.6 17.2 L12 16.8 Z M12 5.2 L11 5.2 L10.9 6.6 C9 6.9 7.6 7 6.6 7.7 C5.4 8.6 5.1 10 4.7 12 C4.3 14 3.7 15.8 3.1 17.6 L4.5 18 C5.1 16.2 5.6 14.4 6.3 12.8 C6.5 14.2 6.8 15.4 7 16.4 C7 17.6 7.4 18.6 7.7 19.6 C8 21 8.1 22.2 8.2 23.2 L7.8 23.9 L10.3 23.9 L10.5 23.2 C10.6 21 10.8 19 11.4 17.2 L12 16.8 Z`;
  const y = useDerivedValue(() => 12 + 11 * Math.sin(t.value * 1.2));
  const band = useDerivedValue(() => [{ translateY: y.value }]);
  return (
    <IconCanvas size={size}>
      <Path path={d} color={B} opacity={0.35} />
      <Group clip={d}>
        <Group transform={band}>
          <Rect x={0} y={-3} width={24} height={6} color={C} opacity={0.85}><BlurMask blur={2.2} style="normal" /></Rect>
        </Group>
      </Group>
      <Path path={d} color={A} opacity={0.35} blendMode="screen" />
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
