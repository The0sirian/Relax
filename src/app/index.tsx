import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TYPES, defaultBpm, labelOf } from '@/breath/plan';
import { Flower } from '@/flower/Flower';
import { loadSettings, saveSettings } from '@/settings';
import { BPM_MAX, BPM_MIN, DEFAULTS, MINUTES, STRENGTHS, type Settings } from '@/settingsCore';

const MINT = '#24dfb2';

function Chips<T extends string | number>({ values, value, label, onPick }: {
  values: T[]; value: T; label: (v: T) => string; onPick: (v: T) => void;
}) {
  return (
    <View style={s.row}>
      {values.map((v) => {
        const on = v === value;
        return (
          <Pressable key={String(v)} onPress={() => { Haptics.selectionAsync(); onPick(v); }}
            style={[s.chip, on && s.chipOn]}>
            <Text style={[s.chipText, on && s.chipTextOn]}>{label(v)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function Home() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const progress = useSharedValue(1);
  const [st, setSt] = useState<Settings>(DEFAULTS);
  const [ready, setReady] = useState(false);

  useEffect(() => { loadSettings().then((v) => { setSt(v); setReady(true); }); }, []);
  const change = (patch: Partial<Settings>) => {
    const next = { ...st, ...patch };
    setSt(next);
    saveSettings(next);
  };
  const step = (d: number) => change({ bpm: Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round((st.bpm + d) * 2) / 2)) });
  const start = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: '/session', params: {
      minutes: String(st.minutes), bpm: String(st.bpm), type: st.type, strength: st.strength } });
  };
  if (!ready) return <View style={s.screen} />;

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24, alignItems: 'center' }}>
      <Pressable onPress={start} accessibilityRole="button" accessibilityLabel="Start breathing">
        <Flower progress={progress} size={Math.min(width * 0.82, 360)} />
      </Pressable>
      <Text style={s.hint}>Tap the flower to begin</Text>

      <View style={s.panel}>
        <Text style={s.h}>DURATION</Text>
        <Chips values={MINUTES} value={st.minutes} label={(v) => `${v} min`} onPick={(minutes) => change({ minutes })} />

        <Text style={s.h}>TYPE</Text>
        <Chips values={TYPES} value={st.type} label={labelOf} onPick={(type) => change({ type, bpm: defaultBpm(type) })} />

        <Text style={s.h}>BREATHS PER MINUTE</Text>
        <View style={s.stepper}>
          <Pressable style={s.stepBtn} onPress={() => step(-0.5)} accessibilityLabel="Fewer breaths per minute"><Text style={s.stepText}>−</Text></Pressable>
          <Text style={s.stepValue}>{st.bpm.toFixed(1)}</Text>
          <Pressable style={s.stepBtn} onPress={() => step(0.5)} accessibilityLabel="More breaths per minute"><Text style={s.stepText}>+</Text></Pressable>
        </View>

        <Text style={s.h}>TAP STRENGTH</Text>
        <Chips values={STRENGTHS} value={st.strength} label={(v) => v[0].toUpperCase() + v.slice(1)}
          onPick={(strength) => { change({ strength }); Haptics.impactAsync(
            strength === 'soft' ? Haptics.ImpactFeedbackStyle.Light : strength === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Heavy); }} />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  hint: { color: '#8e8e93', fontSize: 14, marginTop: 4 },
  panel: { alignSelf: 'stretch', paddingHorizontal: 20, marginTop: 8 },
  h: { color: '#8e8e93', fontSize: 12, fontWeight: '600', letterSpacing: 0.6, marginTop: 20, marginBottom: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 11, paddingHorizontal: 14, borderRadius: 12, backgroundColor: '#1c1c1e' },
  chipOn: { backgroundColor: MINT },
  chipText: { color: '#f5f5f7', fontSize: 15, fontWeight: '600' },
  chipTextOn: { color: '#000' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  stepBtn: { width: 52, height: 44, borderRadius: 12, backgroundColor: '#1c1c1e', alignItems: 'center', justifyContent: 'center' },
  stepText: { color: '#f5f5f7', fontSize: 24, fontWeight: '600' },
  stepValue: { color: '#f5f5f7', fontSize: 22, fontWeight: '600', minWidth: 56, textAlign: 'center' },
});
