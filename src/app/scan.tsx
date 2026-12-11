import * as Haptics from 'expo-haptics';
import { createAudioPlayer } from 'expo-audio';
import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';

import { BodyArt } from '@/scenes';
import { SCAN, scanBright, scanStep } from '@/scan';
import { type Guide, VOICE } from '@/scanVoice';
import { useLamps } from '@/shell/hooks';
import { usePrefs } from '@/shell/prefs';
import { Pills, Screen } from '@/shell/ui';
import { playInSilentMode } from '@/sound';

export default function BodyScan() {
  const { width, height } = useWindowDimensions();
  const [running, setRunning] = useState(false);
  const [{ secs, guide }, change] = usePrefs<{ secs: number; guide: Guide }>('scan', { secs: 20, guide: 'names' });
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
    if (!(running && guide !== 'off')) return;
    const player = createAudioPlayer(VOICE[guide as Exclude<Guide, 'off'>][SCAN[step].spot]);
    playInSilentMode().then(() => player.play());
    return () => player.remove();
  }, [running, guide, step]);

  const { set, on } = lamps;
  useEffect(() => {
    if (!(running && on)) return;
    // asked again after a moment: the first command is dropped while the lamps are still being remembered
    const look = () => set({ bright: scanBright(step), rgb: [255, 150, 80], fade: 4 });
    look();
    const again = setTimeout(look, 1500);
    return () => clearTimeout(again);
  }, [running, on, step, set]);

  const art = <BodyArt width={width} height={height} lit={running ? SCAN[step].spot : undefined} />;

  return (
    <Screen title="Body Scan" hint={running ? SCAN[step].name : 'Lie down and touch the body to begin'} art={art}
      running={running} onToggle={() => { setStep(0); setRunning((v) => !v); }} lamps={lamps}
      controls={(
        <>
          <Pills value={secs} onPick={(v) => change({ secs: v })}
            options={[10, 20, 30].map((v) => ({ value: v, label: `${v} s each` }))} />
          <Pills value={guide} onPick={(v) => change({ guide: v })}
            options={[{ value: 'off', label: 'Silent' }, { value: 'names', label: 'Names' }, { value: 'short', label: 'Guide' }, { value: 'guided', label: 'Guided' }]} />
        </>
      )} />
  );
}
