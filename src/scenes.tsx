import { PERSON } from '@/icons';
import { Wrap } from '@/Wrap';
import { BlurMask, Circle, Group, Path, Skia } from '@shopify/react-native-skia';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';

// The pictures of the sub-apps when nothing has started. Each sub-app draws its own with these, and the start
// screen shows the same one small in its tile and grows it when you open the sub-app.

// ---- Body Scan: the standing person of the start screen icon (24 x 24 grid), with a glowing dot on the part to relax.
// Each spot is a list of [x, y] dots on that grid.
export const BODY: Record<string, number[][]> = {
  crown: [[12, 1.5]],
  face: [[12, 2.4]],
  neck: [[12, 4.2]],
  shoulders: [[14.6, 5.5], [9.4, 5.5]],
  chest: [[12, 7.4]],
  belly: [[12, 10.3]],
  hips: [[12, 12.9]],
  arms: [[15.2, 9.9], [8.8, 9.9]],
  hands: [[16.5, 12.9], [7.5, 12.9]],
  thighs: [[13.5, 15.7], [10.6, 15.7]],
  knees: [[13.4, 18.3], [10.6, 18.3]],
  shins: [[13.4, 20.4], [10.6, 20.4]],
  feet: [[13.4, 22.7], [10.6, 22.7]],
};

export function BodyArt({ width, height, lit, flat }: { width: number; height: number; lit?: string; flat?: boolean }) {
  const k = Math.min(width / 16, (height * 0.5) / 24.4);
  return (
    <Wrap flat={flat} width={width} height={height}>
      <Group transform={[{ translateX: width / 2 - 12 * k }, { translateY: height * 0.13 }, { scale: k }]}>
        <Path path={PERSON} color="#1a2f29" />
        {lit && BODY[lit].map(([x, y], i) => (
          <Group key={i}>
            <Circle cx={x} cy={y} r={1.5} color="#24dfb2" opacity={0.85}><BlurMask blur={1.4} style="normal" /></Circle>
            <Circle cx={x} cy={y} r={0.55} color="#e4fffa" />
          </Group>
        ))}
      </Group>
    </Wrap>
  );
}

// ---- Tides: three layers of sea under a moon. `swell` (0..1) raises them with the real waves.
function Water({ t, swell, width, height, level, color, pace, size }: {
  t: SharedValue<number>; swell: SharedValue<number>; width: number; height: number;
  level: number; color: string; pace: number; size: number;
}) {
  const path = useDerivedValue(() => {
    const top = height * (level - 0.14 * swell.value);
    let d = `M 0 ${height}`;
    for (let x = 0; x <= width + 12; x += 12) {
      d += ` L ${x} ${top + size * Math.sin(x / 70 + t.value * pace) + size * 0.5 * Math.sin(x / 31 - t.value * pace * 1.6)}`;
    }
    return `${d} L ${width + 12} ${height} Z`;
  });
  return <Path path={path} color={color} />;
}

export function TidesArt({ t, swell, width, height, flat }: { t: SharedValue<number>; swell: SharedValue<number>; width: number; height: number; flat?: boolean }) {
  const sea = { t, swell, width, height };
  return (
    <Wrap flat={flat} width={width} height={height}>
      <Circle cx={width * 0.72} cy={height * 0.2} r={26} color="#cfe8ff" opacity={0.8}>
        <BlurMask blur={10} style="solid" />
      </Circle>
      <Water {...sea} level={0.46} color="#06243a" pace={0.5} size={9} />
      <Water {...sea} level={0.52} color="#073250" pace={-0.7} size={12} />
      <Water {...sea} level={0.59} color="#041a2c" pace={0.9} size={10} />
    </Wrap>
  );
}

// ---- Aurora: drifting ribbons that bend towards a finger at (fx, fy), far away when there is none.
export const RIBBONS = [
  { color: '#24dfb2', level: 0.26, tall: 90, pace: 0.23 },
  { color: '#5a7bff', level: 0.34, tall: 70, pace: -0.17 },
  { color: '#a455e8', level: 0.42, tall: 80, pace: 0.13 },
  { color: '#43f08a', level: 0.2, tall: 50, pace: -0.29 },
];

function Ribbon({ t, fx, fy, i, width, height }: {
  t: SharedValue<number>; fx: SharedValue<number>; fy: SharedValue<number>; i: number; width: number; height: number;
}) {
  const r = RIBBONS[i];
  const path = useDerivedValue(() => {
    let d = '';
    for (let x = -20; x <= width + 20; x += 16) {
      const pull = Math.exp(-(((x - fx.value) / 110) ** 2));
      const base = height * r.level + 34 * Math.sin(x / 90 + t.value * r.pace * 3 + i)
        + 18 * Math.sin(x / 37 - t.value * r.pace * 5);
      const y = base + (fy.value - base) * pull * 0.7;
      d += `${d ? ' L' : 'M'} ${x} ${y}`;
    }
    return d;
  });
  const breathe = useDerivedValue(() => 0.35 + 0.2 * Math.sin(t.value * r.pace * 4 + i * 2));
  return (
    <Path path={path} color={r.color} style="stroke" strokeWidth={r.tall} strokeCap="round" opacity={breathe}>
      <BlurMask blur={34} style="normal" />
    </Path>
  );
}

export function AuroraArt({ t, fx, fy, width, height, flat }: {
  t: SharedValue<number>; fx: SharedValue<number>; fy: SharedValue<number>; width: number; height: number; flat?: boolean;
}) {
  return (
    <Wrap flat={flat} width={width} height={height}>
      {Array.from({ length: 40 }, (_, i) => (
        <Circle key={i} cx={(i * 97.3) % width} cy={(i * 53.9) % (height * 0.55)} r={i % 3 ? 0.8 : 1.4} color="#ffffff" opacity={0.5} />
      ))}
      {RIBBONS.map((_, i) => <Ribbon key={i} t={t} fx={fx} fy={fy} i={i} width={width} height={height} />)}
    </Wrap>
  );
}

// ---- Focus: a ring that fills as the time goes (`fill` 0..1).
export const focusRing = (width: number, height: number) => {
  const r = width * 0.34, cx = width / 2, cy = height * 0.34;
  return { cx, cy, path: Skia.PathBuilder.Make().addArc({ x: cx - r, y: cy - r, width: r * 2, height: r * 2 }, -90, 359.9).detach() };
};

export function FocusArt({ fill, color, width, height, flat }: { fill: SharedValue<number>; color: string; width: number; height: number; flat?: boolean }) {
  const { path } = focusRing(width, height);
  return (
    <Wrap flat={flat} width={width} height={height}>
      <Path path={path} color="#1c1c1e" style="stroke" strokeWidth={14} />
      <Path path={path} color={color} style="stroke" strokeWidth={14} strokeCap="round" end={fill}>
        <BlurMask blur={5} style="solid" />
      </Path>
    </Wrap>
  );
}

// ---- Ripples: still dark water with a few faint rings from an old drop.
export function RippleRings({ width, height }: { width: number; height: number }) {
  return (
    <>
      {[0.1, 0.2, 0.31, 0.43].map((r, i) => (
        <Circle key={r} cx={width / 2} cy={height * 0.45} r={width * r} color="#35c4f0" style="stroke" strokeWidth={2} opacity={0.22 - i * 0.04}>
          <BlurMask blur={3} style="solid" />
        </Circle>
      ))}
    </>
  );
}
export const RipplesArt = ({ width, height, flat }: { width: number; height: number; flat?: boolean }) => (
  <Wrap flat={flat} width={width} height={height}><RippleRings width={width} height={height} /></Wrap>
);

// ---- Unload: a few specks of light drifting up and away.
function Mote({ t, i, width, height }: { t: SharedValue<number>; i: number; width: number; height: number }) {
  const life = useDerivedValue(() => (t.value * 0.04 + i * 0.0377) % 1);
  const x = useDerivedValue(() => width * (0.15 + 0.7 * ((i * 0.618) % 1)) + Math.sin(i * 5.1 + t.value * 0.4) * 24);
  const y = useDerivedValue(() => height * (0.62 - 0.5 * life.value));
  const opacity = useDerivedValue(() => Math.min(1, life.value * 6) * (1 - life.value) * 0.7);
  return (
    <Circle cx={x} cy={y} r={2 + (i % 3)} color={i % 3 ? '#24dfb2' : '#bfe9ff'} opacity={opacity}>
      <BlurMask blur={3} style="solid" />
    </Circle>
  );
}
export function UnloadArt({ t, width, height, flat }: { t: SharedValue<number>; width: number; height: number; flat?: boolean }) {
  return <Wrap flat={flat} width={width} height={height}>{Array.from({ length: 26 }, (_, i) => <Mote key={i} t={t} i={i} width={width} height={height} />)}</Wrap>;
}
