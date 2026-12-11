import { BlurMask, Canvas, Path, Skia } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSharedValue, withTiming } from 'react-native-reanimated';

import { clock, focusAt } from '@/focus';
import { useLamps } from '@/shell/hooks';
import { usePrefs } from '@/shell/prefs';
import { MINT, Pills, Round, Screen } from '@/shell/ui';
import { loopOf, ping } from '@/sound';

const PLANS = [{ value: 15, rest: 3 }, { value: 25, rest: 5 }, { value: 50, rest: 10 }];
const WARM = '#ffb067';

export default function Focus() {
  const { width, height } = useWindowDimensions();
  const [running, setRunning] = useState(false);
  const [{ work, rain }, change] = usePrefs('focus', { work: 25, rain: false });
  const rest = PLANS.find((p) => p.value === work)?.rest ?? 5;
  const [now, setNow] = useState(() => focusAt(0, 25, 5));
  const fill = useSharedValue(0);
  const lamps = useLamps(running, 'focus');
  const shown = running ? now : focusAt(0, work, rest);

  useEffect(() => {
    if (!running) { fill.set(withTiming(0, { duration: 600 })); return; }
    const start = Date.now();
    let working = true;
    const tick = () => {
      const at = focusAt(Date.now() - start, work, rest);
      setNow(at);
      if (at.working !== working) {
        working = at.working;
        ping(require('../../assets/sounds/chime.wav'), 0.7, 1);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        fill.set(0);
      }
      fill.set(withTiming(at.done, { duration: 1000 }));
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [running, work, rest, fill]);

  useEffect(() => {
    if (!(running && rain)) return;
    const shower = loopOf(require('../../assets/sounds/rain.m4a'));
    shower.start(0.5);
    return () => shower.stop();
  }, [running, rain]);

  // cool and bright to work, warm to rest
  const { set, on } = lamps;
  const working = shown.working;
  useEffect(() => {
    if (!(running && on)) return;
    const look = () => set(working ? { bright: 80, rgb: [210, 230, 255], fade: 4 } : { bright: 35, rgb: [255, 160, 80], fade: 4 });
    look();
    const again = setTimeout(look, 1500); // the first command is dropped while the lamps are still being remembered
    return () => clearTimeout(again);
  }, [running, on, working, set]);

  const r = width * 0.34;
  const cx = width / 2, cy = height * 0.34;
  const ring = Skia.PathBuilder.Make().addArc({ x: cx - r, y: cy - r, width: r * 2, height: r * 2 }, -90, 359.9).detach();
  const color = working ? MINT : WARM;
  const art = (
    <>
      <Canvas style={{ width, height }}>
        <Path path={ring} color="#1c1c1e" style="stroke" strokeWidth={14} />
        <Path path={ring} color={color} style="stroke" strokeWidth={14} strokeCap="round" end={fill}>
          <BlurMask blur={5} style="solid" />
        </Path>
      </Canvas>
      <View style={[s.time, { top: cy - 44, width }]}>
        <Text style={s.digits}>{clock(shown.left)}</Text>
        <Text style={s.label}>{working ? 'Work' : 'Rest'}</Text>
      </View>
    </>
  );

  return (
    <Screen title="Focus" hint={running ? `${shown.rounds} ${shown.rounds === 1 ? 'round' : 'rounds'} done` : 'Touch the circle to start'}
      art={art} running={running} onToggle={() => setRunning((v) => !v)} lamps={lamps} fades={false}
      controls={<Pills value={work} onPick={(v) => { setRunning(false); change({ work: v }); }}
        options={PLANS.map((p) => ({ value: p.value, label: `${p.value} / ${p.rest}` }))} />}
      buttons={<Round icon="cloud.rain.fill" label="Rain while you work" on={rain} onPress={() => change({ rain: !rain })} />} />
  );
}

const s = StyleSheet.create({
  time: { position: 'absolute', alignItems: 'center' },
  digits: { color: '#f5f5f7', fontSize: 56, fontWeight: '200', fontVariant: ['tabular-nums'] },
  label: { color: '#8e8e93', fontSize: 16 },
});
