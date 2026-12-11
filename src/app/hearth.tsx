import { BlurMask, Canvas, Circle, Group, Oval } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { type SharedValue, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { useClock, useCountdown, useLamps } from '@/shell/hooks';
import { usePrefs } from '@/shell/prefs';
import { Pills, Round, Screen } from '@/shell/ui';
import { loopOf } from '@/sound';

// Tongues of flame: where, how wide, how tall (shares of the fire's size), colour and pace.
const TONGUES = [
  { x: -0.22, w: 0.34, h: 0.7, color: '#a82a08', speed: 1.7 },
  { x: 0.22, w: 0.34, h: 0.76, color: '#b83a08', speed: 2.1 },
  { x: 0, w: 0.5, h: 1, color: '#e0640c', speed: 1.4 },
  { x: -0.1, w: 0.28, h: 0.68, color: '#ff9a1f', speed: 2.6 },
  { x: 0.1, w: 0.26, h: 0.56, color: '#ffb63a', speed: 3.1 },
  { x: 0, w: 0.2, h: 0.36, color: '#ffe3a0', speed: 3.7 },
];

const EMBERS = 0.28;

function Tongue({ t, burn, i, cx, base, size }: {
  t: SharedValue<number>; burn: SharedValue<number>; i: number; cx: number; base: number; size: number;
}) {
  const f = TONGUES[i];
  const rect = useDerivedValue(() => {
    const a = t.value * f.speed + i * 2;
    const h = size * f.h * burn.value * (1 + 0.14 * Math.sin(a * 2.3) + 0.09 * Math.sin(a * 5.1 + 1) + 0.06 * Math.sin(a * 8.9 + 2) + 0.05 * Math.sin(a * 0.7));
    const w = size * f.w * (0.6 + 0.4 * burn.value) * (1 + 0.1 * Math.sin(a * 3.7));
    const x = cx + size * f.x + size * 0.04 * Math.sin(a * 1.9) - w / 2;
    return { x, y: base - h, width: w, height: h };
  });
  return <Oval rect={rect} color={f.color}><BlurMask blur={size / 14} style="normal" /></Oval>;
}

function Ember({ t, burn, i, cx, base, size }: {
  t: SharedValue<number>; burn: SharedValue<number>; i: number; cx: number; base: number; size: number;
}) {
  const life = useDerivedValue(() => (t.value * (0.16 + (i % 5) * 0.03) + i * 0.137) % 1);
  const x = useDerivedValue(() => cx + size * 0.35 * Math.sin(i * 7.3) + size * 0.08 * Math.sin(t.value * 2 + i));
  const y = useDerivedValue(() => base - size * 0.3 - size * 1.3 * life.value);
  const opacity = useDerivedValue(() => Math.min(1, life.value * 6) * (1 - life.value) * burn.value);
  return <Circle cx={x} cy={y} r={1.6 + (i % 3)} color="#ffb259" opacity={opacity} />;
}

export default function Hearth() {
  const { width, height } = useWindowDimensions();
  const [running, setRunning] = useState(false);
  const [{ minutes, rain }, change] = usePrefs('hearth', { minutes: 30, rain: false });
  const t = useClock();
  const burn = useSharedValue(EMBERS);
  const lamps = useLamps(running, 'hearth');
  const left = useCountdown(running, minutes, () => setRunning(false));

  // the fire slowly burns down to embers
  // Not lit, it is only embers.
  useEffect(() => {
    const size = running ? 1 - (1 - EMBERS) * (1 - left / (minutes * 60000)) : EMBERS;
    burn.set(withTiming(size, { duration: running ? 1000 : 3000 }));
  }, [running, left, minutes, burn]);

  useEffect(() => {
    if (!running) return;
    const fire = loopOf(require('../../assets/sounds/hearth.m4a'));
    fire.start();
    return () => fire.stop();
  }, [running]);
  useEffect(() => {
    if (!(running && rain)) return;
    const shower = loopOf(require('../../assets/sounds/rain.m4a'));
    shower.start(0.45);
    return () => shower.stop();
  }, [running, rain]);

  const { set, ids } = lamps;
  useEffect(() => {
    if (!running) return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    // every lamp has its own endless flicker, so no two move together
    const flick = (lamp: string) => {
      set({ bright: (10 + Math.random() * 50) * burn.get(), rgb: [255, 70 + Math.round(Math.random() * 90), 10], fade: 0.3 + Math.random() * 0.7 }, [lamp]);
      timers.add(setTimeout(() => flick(lamp), 300 + Math.random() * 700));
    };
    ids.forEach((lamp) => timers.add(setTimeout(() => flick(lamp), 1500 + Math.random() * 800))); // after the lamps are remembered
    return () => timers.forEach(clearTimeout);
  }, [running, set, burn, ids]);

  const cx = width / 2, base = height * 0.52, size = width * 0.62;
  const glow = useDerivedValue(() => (0.2 + 0.04 * Math.sin(t.value * 3.1) + 0.03 * Math.sin(t.value * 7.7)) * burn.value);
  const art = (
    <Canvas style={{ width, height }}>
      <Circle cx={cx} cy={base - size * 0.3} r={size * 0.85} color="#ff6a00" opacity={glow}>
        <BlurMask blur={size / 2.5} style="normal" />
      </Circle>
      <Group>{TONGUES.map((_, i) => <Tongue key={i} t={t} burn={burn} i={i} cx={cx} base={base} size={size} />)}</Group>
      <Oval x={cx - size * 0.42} y={base - 14} width={size * 0.84} height={24} color="#ff5a10" opacity={0.65}>
        <BlurMask blur={9} style="normal" />
      </Oval>
      {Array.from({ length: 16 }, (_, i) => <Ember key={i} t={t} burn={burn} i={i} cx={cx} base={base} size={size} />)}
    </Canvas>
  );

  return (
    <Screen title="Hearth" hint={running ? `${Math.ceil(left / 60000)} min left` : 'Touch the fire to light it'} art={art}
      running={running} onToggle={() => setRunning((v) => !v)} lamps={lamps}
      controls={<Pills value={minutes} onPick={(v) => change({ minutes: v })}
        options={[15, 30, 60].map((v) => ({ value: v, label: `${v} min` }))} />}
      buttons={<Round icon="cloud.rain.fill" label="Rain outside" on={rain} onPress={() => change({ rain: !rain })} />} />
  );
}
