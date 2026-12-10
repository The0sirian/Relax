import Slider from '@react-native-community/slider';
import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type BreathType, TYPES, defaultBpm, labelOf, phasesOf } from '@/breath/plan';
import { runSession } from '@/breath/runSession';
import { buildTimeline } from '@/breath/timeline';
import { FLOWER } from '@/flower/styles';
import { IMPACT } from '@/impact';
import { cached, loadSettings, saveSettings } from '@/settings';
import { handoff, useTakeOver } from '@/handoff';
import { TopBar } from '@/TopBar';
import { BPM_MAX, BPM_MIN, DEFAULTS, MINUTES, type Settings, flowerName } from '@/settingsCore';

const MINT = '#24dfb2';
const KEEP = 'breathe';
const CLOSE_MS = 4500; // the flower slowly closes to its dot while the settings fade away
const LEAD_MS = CLOSE_MS + 3000; // then 3 s of stillness before the first breath
const EASE = Easing.inOut(Easing.sin); // soft at both ends, no sharp acceleration
const HOLD_DRIFT = 0.035; // how far the flower drifts back and forth during a hold
// After a breath the flower keeps drifting a tiny bit, so the stillness never feels frozen.
const drift = (to: number) => withRepeat(withTiming(to, { duration: 2800, easing: EASE }), -1, true);
// Breathing in: the same soft start as EASE, with only a slightly longer settle at the very end.
const EASE_IN = Easing.bezier(0.37, 0, 0.45, 1);

// Waiting to be tapped, the flower breathes slowly by itself.
// One animation played back and forth (reverse), from IDLE_LOW up to open, so there is no restart point to snap at.
const IDLE_LOW = 0.7;
const idle = () => withRepeat(withTiming(1, { duration: 4500, easing: EASE }), -1, true);

const ABOUT: Record<BreathType, string> = {
  regular: 'Even breaths with a short pause, for calm.',
  relax: 'A longer exhale, to help you wind down.',
  box: 'Four equal steps, for focus and steadiness.',
  '478': 'In 4, hold 7, out 8. Often used before sleep.',
};

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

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
  const progress = useSharedValue(IDLE_LOW); // flower: 1 open, 0 dot; idle breathing starts at its low point
  const run = useSharedValue(0); // 0 settings showing, 1 session showing
  const [st, setSt] = useState<Settings>(cached ?? DEFAULTS);
  const [ready, setReady] = useState(cached !== null);
  useTakeOver();
  const shown = useSharedValue(0); // the controls fade in once the start screen has handed over
  useEffect(() => { shown.set(withTiming(1, { duration: 500, easing: EASE })); }, [shown]);
  const [running, setRunning] = useState(false);
  const [label, setLabel] = useState('Get ready');
  const [left, setLeft] = useState('');
  const cancelRef = useRef<(() => void) | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const backRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reload on focus: the tap strength is changed on the Settings screen.
  useFocusEffect(useCallback(() => { loadSettings().then((v) => { setSt(v); setReady(true); }); }, []));
  // Ease to the low point first: idle() swings between wherever it starts and open, so started near open it barely moves.
  useEffect(() => { if (ready) progress.set(withSequence(withTiming(IDLE_LOW, { duration: 1200, easing: EASE }), idle())); }, [ready, progress]);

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
    progress.set(withSequence(withTiming(IDLE_LOW, { duration: 3200, easing: EASE }), idle()));
    run.value = withTiming(0, { duration: 2200 });
    setRunning(false);
  };

  // Fade out and settle the flower where the start screen picks it up, then go back.
  const goHome = () => {
    shown.set(withTiming(0, { duration: 350, easing: EASE }));
    progress.set(withTiming(IDLE_LOW, { duration: 350, easing: EASE }));
    // the start screen's flower reappears under ours just before we leave
    setTimeout(() => handoff.set(1), 360);
    setTimeout(() => router.back(), 430);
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
    run.value = withTiming(1, { duration: 2500 });
    progress.set(withTiming(0, { duration: CLOSE_MS, easing: EASE }));
    tickRef.current = setInterval(() => setLeft(clock(endAt - Date.now())), 500);

    cancelRef.current = runSession(events, (e) => {
      if (e.kind === 'tap') {
        Haptics.impactAsync(IMPACT[st.strength]);
      } else if (e.kind === 'phase') {
        if (e.phase === 'in') {
          setLabel('Breathe in');
          // The inhale takes up to 25% longer than its phase, reaching full into the rest, so it feels slower.
          const ms = phases.inMs + Math.min(0.25 * phases.inMs, phases.holdInMs);
          progress.set(withSequence(withTiming(1, { duration: ms, easing: EASE_IN }), drift(1 - HOLD_DRIFT)));
        } else if (e.phase === 'out') {
          setLabel('Breathe out');
          progress.set(withSequence(withTiming(0, { duration: phases.outMs, easing: EASE }), drift(HOLD_DRIFT)));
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

  const settingsStyle = useAnimatedStyle(() => ({ opacity: (1 - run.value) * shown.value }));
  // Not tied to shown: the hint and the bar are already there when the start screen hands over.
  const idleStyle = useAnimatedStyle(() => ({ opacity: 1 - run.value }));
  const sessionStyle = useAnimatedStyle(() => ({ opacity: run.value }));

  if (!ready) return <View style={s.screen} />;

  const Comp = FLOWER[st.flower];
  const size = Math.min(width * 0.92, height * 0.44);
  const flowerTop = height * 0.395 - size / 2;
  const textTop = flowerTop + size + 4;
  const pad = 24;

  return (
    <View style={s.screen}>
      {/* Clock, wifi and battery fade away for the session. */}
      <StatusBar style="light" hidden={running} animated hideTransitionAnimation="fade" />
      <Pressable disabled={running} onPress={begin} accessibilityRole="button" accessibilityLabel="Start breathing"
        style={{ position: 'absolute', top: flowerTop, left: (width - size) / 2 }}>
        <Comp key={st.flower} progress={progress} twist={run} size={size} />
      </Pressable>

      <Animated.View pointerEvents="none" style={[s.center, { top: textTop }, idleStyle]}>
        <Text style={s.hint}>Touch {flowerName(st.flower)} to start</Text>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[s.center, { top: textTop }, sessionStyle]}>
        <Text style={s.label}>{label || ' '}</Text>
        <Text style={s.left}>{left || ' '}</Text>
      </Animated.View>

      <Animated.View pointerEvents={running ? 'none' : 'auto'}
        style={[s.panel, { left: pad, right: pad, bottom: insets.bottom + 4 }, settingsStyle]}>
        <View style={s.pickRow}>
          <Pick min={0} max={MINUTES.length - 1} step={1} value={MINUTES.indexOf(st.minutes)}
            onChange={(i) => change({ minutes: MINUTES[i] })} />
          <Text style={s.v}>Duration: {st.minutes} {st.minutes === 1 ? 'minute' : 'minutes'}</Text>
        </View>
        <View style={s.pickRow}>
          <Pick min={BPM_MIN} max={BPM_MAX} step={1} value={st.bpm} onChange={(bpm) => change({ bpm })} />
          <Text style={s.v}>{Math.round(st.bpm)} breaths per minute</Text>
        </View>
        <Text style={[s.h, { marginTop: 14, marginBottom: 8 }]}>TYPE</Text>
        <View style={s.types}>
          {TYPES.map((t) => (
            <Pressable key={t} onPress={() => { Haptics.selectionAsync(); change({ type: t, bpm: defaultBpm(t) }); }}
              style={[s.type, t === st.type && s.typeOn]}>
              <Text style={[s.typeText, t === st.type && s.typeTextOn]}>{labelOf(t)}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={s.about}>{ABOUT[st.type]}</Text>
      </Animated.View>

      <Animated.View pointerEvents={running ? 'none' : 'box-none'} style={[s.top, { top: insets.top }, idleStyle]}>
        <TopBar onHome={goHome} />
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
  screen: { flex: 1 },
  center: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  hint: { color: '#8e8e93', fontSize: 14 },
  label: { color: '#f5f5f7', fontSize: 24, fontWeight: '600' },
  left: { color: '#8e8e93', fontSize: 15, marginTop: 4, fontVariant: ['tabular-nums'] },
  panel: { position: 'absolute' },
  pickRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10 },
  about: { color: '#8e8e93', fontSize: 13, lineHeight: 18, marginTop: 8, textAlign: 'center' },
  types: { flexDirection: 'row', gap: 8 },
  type: { flex: 1, paddingVertical: 10, borderRadius: 12, backgroundColor: '#1c1c1e', alignItems: 'center' },
  typeOn: { backgroundColor: MINT },
  typeText: { color: '#f5f5f7', fontSize: 14, fontWeight: '600' },
  typeTextOn: { color: '#000' },
  top: { position: 'absolute', left: 20, right: 20 },
  h: { color: '#8e8e93', fontSize: 11, fontWeight: '600', letterSpacing: 0.6 },
  v: { color: '#f5f5f7', fontSize: 13, fontWeight: '600', width: 142, textAlign: 'right', fontVariant: ['tabular-nums'] },
  slider: { flex: 1, height: 32 },
  end: { paddingVertical: 10, paddingHorizontal: 30, borderRadius: 14, backgroundColor: '#1c1c1e' },
  endText: { color: '#f5f5f7', fontSize: 15, fontWeight: '600' },
});
