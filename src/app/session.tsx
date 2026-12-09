import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';

import { phasesOf } from '@/breath/plan';
import { runSession } from '@/breath/runSession';
import { buildTimeline } from '@/breath/timeline';
import { Flower } from '@/flower/Flower';
import { parseSettings, type Strength } from '@/settingsCore';

const LEAD_MS = 1200; // quiet moment before the first breath
const STYLES: Record<Strength, Haptics.ImpactFeedbackStyle> = {
  soft: Haptics.ImpactFeedbackStyle.Light,
  medium: Haptics.ImpactFeedbackStyle.Medium,
  strong: Haptics.ImpactFeedbackStyle.Heavy,
};

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export default function Session() {
  useKeepAwake();
  const params = useLocalSearchParams<{ minutes: string; bpm: string; type: string; strength: string }>();
  const st = useMemo(
    () => parseSettings({ minutes: Number(params.minutes), bpm: Number(params.bpm), type: params.type, strength: params.strength }),
    [params.minutes, params.bpm, params.type, params.strength],
  );
  const { events, totalMs } = useMemo(() => buildTimeline(st.type, st.bpm, st.minutes), [st]);
  const phases = useMemo(() => phasesOf(st.type, st.bpm), [st]);

  const { width } = useWindowDimensions();
  const progress = useSharedValue(0);
  const player = useAudioPlayer(require('../../assets/sounds/chime.wav'));
  const [label, setLabel] = useState('Get ready');
  const [left, setLeft] = useState(clock(totalMs));
  const [done, setDone] = useState(false);
  const backTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true });
    const endAt = Date.now() + LEAD_MS + totalMs;
    const ease = Easing.inOut(Easing.quad);

    const cancel = runSession(events, (e) => {
      if (e.kind === 'tap') {
        Haptics.impactAsync(STYLES[st.strength]);
      } else if (e.kind === 'phase') {
        if (e.phase === 'in') {
          setLabel('Breathe in');
          progress.value = withTiming(1, { duration: phases.inMs, easing: ease });
        } else if (e.phase === 'out') {
          setLabel('Breathe out');
          progress.value = withTiming(0, { duration: phases.outMs, easing: ease });
        } else {
          setLabel('Hold');
        }
      } else {
        setLabel('Well done');
        setDone(true);
        player.seekTo(0);
        player.play();
        backTimer.current = setTimeout(() => router.back(), 3200);
      }
    }, LEAD_MS);

    const tick = setInterval(() => setLeft(clock(endAt - Date.now())), 500);
    // A locked or backgrounded phone would stall the taps, so end the session cleanly.
    const sub = AppState.addEventListener('change', (s) => { if (s !== 'active') router.back(); });

    return () => {
      cancel();
      clearInterval(tick);
      sub.remove();
      if (backTimer.current) clearTimeout(backTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={s.screen}>
      <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="End session">
        <Flower progress={progress} size={Math.min(width * 0.92, 400)} />
      </Pressable>
      <Text style={s.label}>{label}</Text>
      <Text style={s.left}>{done ? ' ' : left}</Text>
      <Pressable onPress={() => router.back()} style={s.end} accessibilityRole="button">
        <Text style={s.endText}>{done ? 'Back' : 'End'}</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  label: { color: '#f5f5f7', fontSize: 26, fontWeight: '600', marginTop: 8 },
  left: { color: '#8e8e93', fontSize: 15, marginTop: 6, fontVariant: ['tabular-nums'] },
  end: { marginTop: 36, paddingVertical: 12, paddingHorizontal: 34, borderRadius: 14, backgroundColor: '#1c1c1e' },
  endText: { color: '#f5f5f7', fontSize: 16, fontWeight: '600' },
});
