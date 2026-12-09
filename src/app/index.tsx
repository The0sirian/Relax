import Slider from '@react-native-community/slider';
import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TYPES, defaultBpm, labelOf, phasesOf } from '@/breath/plan';
import { runSession } from '@/breath/runSession';
import { buildTimeline } from '@/breath/timeline';
import { Flower } from '@/flower/Flower';
import { loadSettings, saveSettings } from '@/settings';
import { BPM_MAX, BPM_MIN, DEFAULTS, MINUTES, STRENGTHS, type Settings, type Strength } from '@/settingsCore';

const MINT = '#24dfb2';
const KEEP = 'breathe';
const CLOSE_MS = 1500; // the flower closes to its dot while the settings fade away
const LEAD_MS = CLOSE_MS + 4000; // then 4 s of stillness before the first breath
const EASE = Easing.inOut(Easing.quad);
const STYLES: Record<Strength, Haptics.ImpactFeedbackStyle> = {
  soft: Haptics.ImpactFeedbackStyle.Light,
  medium: Haptics.ImpactFeedbackStyle.Medium,
  strong: Haptics.ImpactFeedbackStyle.Heavy,
};

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function Row({ title, value, children }: { title: string; value: string; children: React.ReactNode }) {
  return (
    <View style={s.rowBox}>
      <View style={s.rowHead}>
        <Text style={s.h}>{title}</Text>
        <Text style={s.v}>{value}</Text>
      </View>
      {children}
    </View>
  );
}

function Pick({ min, max, step, value, onChange }: {
  min: number; max: number; step: number; value: number; onChange: (v: number) => void;
}) {
  return (
    <Slider style={s.slider} minimumValue={min} maximumValue={max} step={step} value={value}
      minimumTrackTintColor={MINT} maximumTrackTintColor="#2c2c2e" thumbTintColor="#f5f5f7"
      onValueChange={(v) => { if (v !== value) { Haptics.selectionAsync(); onChange(v); } }} />
  );
}

export default function Home() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const player = useAudioPlayer(require('../../assets/sounds/chime.wav'));
  const progress = useSharedValue(1); // flower: 1 open, 0 dot
  const run = useSharedValue(0); // 0 settings showing, 1 session showing
  const [st, setSt] = useState<Settings>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [running, setRunning] = useState(false);
  const [label, setLabel] = useState('Get ready');
  const [left, setLeft] = useState('');
  const cancelRef = useRef<(() => void) | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const backRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { loadSettings().then((v) => { setSt(v); setReady(true); }); }, []);

  const change = (patch: Partial<Settings>) => {
    const next = { ...st, ...patch };
    setSt(next);
    saveSettings(next);
  };

  const finish = () => {
    cancelRef.current?.();
    cancelRef.current = null;
    if (tickRef.current) clearInterval(tickRef.current);
    if (backRef.current) clearTimeout(backRef.current);
    deactivateKeepAwake(KEEP);
    progress.value = withTiming(1, { duration: 1600, easing: EASE });
    run.value = withTiming(0, { duration: 1000 });
    setRunning(false);
  };

  const begin = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setAudioModeAsync({ playsInSilentMode: true });
    activateKeepAwakeAsync(KEEP);
    const { events, totalMs } = buildTimeline(st.type, st.bpm, st.minutes);
    const phases = phasesOf(st.type, st.bpm);
    const endAt = Date.now() + LEAD_MS + totalMs;
    setRunning(true);
    setLabel('Get ready');
    setLeft(clock(totalMs));
    run.value = withTiming(1, { duration: 1000 });
    progress.value = withTiming(0, { duration: CLOSE_MS, easing: EASE });
    tickRef.current = setInterval(() => setLeft(clock(endAt - Date.now())), 500);

    cancelRef.current = runSession(events, (e) => {
      if (e.kind === 'tap') {
        Haptics.impactAsync(STYLES[st.strength]);
      } else if (e.kind === 'phase') {
        if (e.phase === 'in') {
          setLabel('Breathe in');
          progress.value = withTiming(1, { duration: phases.inMs, easing: EASE });
        } else if (e.phase === 'out') {
          setLabel('Breathe out');
          progress.value = withTiming(0, { duration: phases.outMs, easing: EASE });
        } else {
          setLabel('');
        }
      } else {
        setLabel('Well done');
        setLeft('');
        player.seekTo(0);
        player.play();
        backRef.current = setTimeout(finish, 3200);
      }
    }, LEAD_MS);
  };

  // A locked or backgrounded phone would stall the taps, so end the session cleanly.
  const runningRef = useRef(false);
  useEffect(() => { runningRef.current = running; }, [running]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (a) => { if (a !== 'active' && runningRef.current) finish(); });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const settingsStyle = useAnimatedStyle(() => ({ opacity: 1 - run.value }));
  const sessionStyle = useAnimatedStyle(() => ({ opacity: run.value }));

  if (!ready) return <View style={s.screen} />;

  const size = Math.min(width * 0.92, height * 0.44);
  const flowerTop = height * 0.395 - size / 2;
  const textTop = flowerTop + size + 4;
  const pad = 24;

  return (
    <View style={s.screen}>
      <Pressable disabled={running} onPress={begin} accessibilityRole="button" accessibilityLabel="Start breathing"
        style={{ position: 'absolute', top: flowerTop, left: (width - size) / 2 }}>
        <Flower progress={progress} size={size} />
      </Pressable>

      <Animated.View pointerEvents="none" style={[s.center, { top: textTop }, settingsStyle]}>
        <Text style={s.hint}>Tap the flower to begin</Text>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[s.center, { top: textTop }, sessionStyle]}>
        <Text style={s.label}>{label || ' '}</Text>
        <Text style={s.left}>{left || ' '}</Text>
      </Animated.View>

      <Animated.View pointerEvents={running ? 'none' : 'auto'}
        style={[s.panel, { left: pad, right: pad, bottom: insets.bottom + 16 }, settingsStyle]}>
        <View style={s.pair}>
          <Row title="DURATION" value={`${st.minutes} min`}>
            <Pick min={0} max={MINUTES.length - 1} step={1} value={MINUTES.indexOf(st.minutes)}
              onChange={(i) => change({ minutes: MINUTES[i] })} />
          </Row>
          <Row title="BREATHS / MIN" value={st.bpm.toFixed(1)}>
            <Pick min={BPM_MIN} max={BPM_MAX} step={0.5} value={st.bpm} onChange={(bpm) => change({ bpm })} />
          </Row>
        </View>
        <View style={s.pair}>
          <Row title="TYPE" value={labelOf(st.type)}>
            <Pick min={0} max={TYPES.length - 1} step={1} value={TYPES.indexOf(st.type)}
              onChange={(i) => change({ type: TYPES[i], bpm: defaultBpm(TYPES[i]) })} />
          </Row>
          <Row title="TAPS" value={st.strength[0].toUpperCase() + st.strength.slice(1)}>
            <Pick min={0} max={STRENGTHS.length - 1} step={1} value={STRENGTHS.indexOf(st.strength)}
              onChange={(i) => { change({ strength: STRENGTHS[i] }); Haptics.impactAsync(STYLES[STRENGTHS[i]]); }} />
          </Row>
        </View>
      </Animated.View>

      <Animated.View pointerEvents={running ? 'auto' : 'none'}
        style={[s.center, { bottom: insets.bottom + 28 }, sessionStyle]}>
        <Pressable onPress={finish} style={s.end} accessibilityRole="button" accessibilityLabel="End session">
          <Text style={s.endText}>End</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  center: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  hint: { color: '#8e8e93', fontSize: 14 },
  label: { color: '#f5f5f7', fontSize: 24, fontWeight: '600' },
  left: { color: '#8e8e93', fontSize: 15, marginTop: 4, fontVariant: ['tabular-nums'] },
  panel: { position: 'absolute' },
  pair: { flexDirection: 'row', gap: 22 },
  rowBox: { flex: 1, marginTop: 10 },
  rowHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  h: { color: '#8e8e93', fontSize: 11, fontWeight: '600', letterSpacing: 0.6 },
  v: { color: '#f5f5f7', fontSize: 14, fontWeight: '600' },
  slider: { width: '100%', height: 32 },
  end: { paddingVertical: 10, paddingHorizontal: 30, borderRadius: 14, backgroundColor: '#1c1c1e' },
  endText: { color: '#f5f5f7', fontSize: 15, fontWeight: '600' },
});
