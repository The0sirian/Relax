import { BlurMask, Canvas, Circle, Group, RoundedRect } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';

import { SCAN, scanBright, scanStep } from '@/scan';
import { useLamps } from '@/shell/hooks';
import { usePrefs } from '@/shell/prefs';
import { Pills, Round, Screen } from '@/shell/ui';
import { playInSilentMode } from '@/sound';

// A simple body on a 100 x 220 grid. Circles are [x, y, r]; boxes are [x, y, width, height].
const BODY: Record<string, number[][]> = {
  crown: [[50, 8, 8]],
  face: [[50, 21, 13]],
  neck: [[45, 35, 10, 9]],
  shoulders: [[26, 44, 48, 12]],
  chest: [[33, 57, 34, 27]],
  belly: [[35, 85, 30, 25]],
  hips: [[34, 111, 32, 16]],
  arms: [[18, 47, 10, 62], [72, 47, 10, 62]],
  hands: [[23, 116, 6], [77, 116, 6]],
  thighs: [[35, 128, 13, 34], [52, 128, 13, 34]],
  knees: [[41.5, 167, 6.5], [58.5, 167, 6.5]],
  shins: [[36, 174, 11, 34], [53, 174, 11, 34]],
  feet: [[31, 209, 17, 8], [52, 209, 17, 8]],
};

export default function BodyScan() {
  const { width, height } = useWindowDimensions();
  const [running, setRunning] = useState(false);
  const [{ secs, voice }, change] = usePrefs('scan', { secs: 20, voice: true });
  const [step, setStep] = useState(0);
  const lamps = useLamps(running, 'scan');

  useEffect(() => {
    if (!running) return;
    const start = Date.now();
    let shown = -1;
    const tick = () => {
      const now = scanStep(Date.now() - start, secs);
      if (now === shown) return;
      shown = now;
      if (now >= SCAN.length) { setRunning(false); return; }
      setStep(now);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
      setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft), 160);
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [running, secs]);

  // the name of the part, out loud, so you can keep your eyes closed
  useEffect(() => {
    if (!(running && voice)) return;
    playInSilentMode().then(() => Speech.speak(`${SCAN[step].name}.`, { language: 'en-US', rate: 0.8, pitch: 0.95 }));
    return () => { Speech.stop(); };
  }, [running, voice, step]);

  const { set, on } = lamps;
  useEffect(() => {
    if (!(running && on)) return;
    // asked again after a moment: the first command is dropped while the lamps are still being remembered
    const look = () => set({ bright: scanBright(step), rgb: [255, 150, 80], fade: 4 });
    look();
    const again = setTimeout(look, 1500);
    return () => clearTimeout(again);
  }, [running, on, step, set]);

  const k = Math.min(width / 130, (height * 0.46) / 222);
  const ox = width / 2 - 50 * k, oy = height * 0.13;
  const shape = (p: number[], key: string, color: string) => p.length === 3
    ? <Circle key={key} cx={ox + p[0] * k} cy={oy + p[1] * k} r={p[2] * k} color={color} />
    : <RoundedRect key={key} x={ox + p[0] * k} y={oy + p[1] * k} width={p[2] * k} height={p[3] * k} r={5 * k} color={color} />;
  const lit = SCAN[step].spot;
  const art = (
    <Canvas style={{ width, height }}>
      {Object.entries(BODY).flatMap(([name, shapes]) => shapes.map((p, i) => shape(p, name + i, '#15231f')))}
      {running && (
        <>
          <Group opacity={0.8}>
            <BlurMask blur={14} style="normal" />
            {BODY[lit].map((p, i) => shape(p, `glow${i}`, '#24dfb2'))}
          </Group>
          {BODY[lit].map((p, i) => shape(p, `lit${i}`, '#9ff2da'))}
        </>
      )}
    </Canvas>
  );

  return (
    <Screen title="Body Scan" hint={running ? SCAN[step].name : 'Lie down and touch the body to begin'} art={art}
      running={running} onToggle={() => { setStep(0); setRunning((v) => !v); }} lamps={lamps}
      controls={<Pills value={secs} onPick={(v) => change({ secs: v })}
        options={[10, 20, 30].map((v) => ({ value: v, label: `${v} s each` }))} />}
      buttons={<Round icon={voice ? 'speaker.wave.2.fill' : 'speaker.slash.fill'} label="Say the body parts out loud" on={voice}
        onPress={() => change({ voice: !voice })} />} />
  );
}
