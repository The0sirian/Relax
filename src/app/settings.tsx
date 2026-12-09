import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { loadSettings, saveSettings } from '@/settings';
import { DEFAULTS, STRENGTHS, type Settings, type Strength } from '@/settingsCore';

const MINT = '#24dfb2';
const SAMPLE: Record<Strength, Haptics.ImpactFeedbackStyle> = {
  soft: Haptics.ImpactFeedbackStyle.Light,
  medium: Haptics.ImpactFeedbackStyle.Medium,
  strong: Haptics.ImpactFeedbackStyle.Heavy,
};

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const [st, setSt] = useState<Settings>(DEFAULTS);
  useEffect(() => { loadSettings().then(setSt); }, []);

  const pick = (strength: Strength) => {
    Haptics.impactAsync(SAMPLE[strength]);
    const next = { ...st, strength };
    setSt(next);
    saveSettings(next);
  };

  return (
    <View style={[s.screen, { paddingTop: insets.top + 8 }]}>
      <View style={s.bar}>
        <Text style={s.title}>Settings</Text>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button">
          <Text style={s.done}>Done</Text>
        </Pressable>
      </View>
      <Text style={s.h}>TAP STRENGTH</Text>
      <View style={s.row}>
        {STRENGTHS.map((v) => (
          <Pressable key={v} onPress={() => pick(v)} style={[s.btn, v === st.strength && s.btnOn]}>
            <Text style={[s.btnText, v === st.strength && s.btnTextOn]}>{v[0].toUpperCase() + v.slice(1)}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.note}>How hard each haptic tap feels during a session. Tap a choice to feel it.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000', paddingHorizontal: 24 },
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 },
  title: { color: '#f5f5f7', fontSize: 24, fontWeight: '600' },
  done: { color: MINT, fontSize: 17, fontWeight: '600' },
  h: { color: '#8e8e93', fontSize: 12, fontWeight: '600', letterSpacing: 0.6, marginBottom: 10 },
  row: { flexDirection: 'row', gap: 8 },
  btn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: '#1c1c1e', alignItems: 'center' },
  btnOn: { backgroundColor: MINT },
  btnText: { color: '#f5f5f7', fontSize: 15, fontWeight: '600' },
  btnTextOn: { color: '#000' },
  note: { color: '#8e8e93', fontSize: 13, marginTop: 12 },
});
