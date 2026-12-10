import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IMPACT } from '@/impact';
import { setReminders } from '@/reminders';
import { loadSettings, saveSettings } from '@/settings';
import { DEFAULTS, HOURS, STRENGTHS, type Settings, type Strength } from '@/settingsCore';

const MINT = '#24dfb2';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const [st, setSt] = useState<Settings>(DEFAULTS);
  useEffect(() => { loadSettings().then(setSt); }, []);
  const [blocked, setBlocked] = useState(false);

  const toggle = async (hour: number) => {
    Haptics.selectionAsync();
    const reminders = st.reminders.includes(hour) ? st.reminders.filter((h) => h !== hour) : [...st.reminders, hour];
    const next = { ...st, reminders };
    setSt(next);
    saveSettings(next);
    setBlocked(!(await setReminders(reminders)));
  };

  const pick = (strength: Strength) => {
    Haptics.impactAsync(IMPACT[strength]);
    const next = { ...st, strength };
    setSt(next);
    saveSettings(next);
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }}>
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
      <Text style={[s.h, { marginTop: 32 }]}>DAILY REMINDERS</Text>
      <View style={s.row}>
        {HOURS.map((h) => {
          const on = st.reminders.includes(h);
          return (
            <Pressable key={h} onPress={() => toggle(h)} style={[s.hour, on && s.btnOn]} accessibilityState={{ selected: on }}>
              <Text style={[s.btnText, on && s.btnTextOn]}>{String(h).padStart(2, '0')}:00</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={s.note}>
        {blocked ? 'Notifications are off. Allow them for this app in the iPhone Settings.' : 'Pick every time you want a gentle nudge. None selected means no reminders.'}
      </Text>
      <Pressable onPress={() => router.push('/styles')} style={s.link} accessibilityRole="button">
        <Text style={s.btnText}>Animation style</Text>
      </Pressable>
    </ScrollView>);
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000', paddingHorizontal: 24 },
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 },
  title: { color: '#f5f5f7', fontSize: 24, fontWeight: '600' },
  done: { color: MINT, fontSize: 17, fontWeight: '600' },
  h: { color: '#8e8e93', fontSize: 12, fontWeight: '600', letterSpacing: 0.6, marginBottom: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  btn: { flexGrow: 1, flexBasis: '30%', paddingVertical: 12, borderRadius: 12, backgroundColor: '#1c1c1e', alignItems: 'center' },
  btnOn: { backgroundColor: MINT },
  hour: { flexBasis: '22%', flexGrow: 1, paddingVertical: 10, borderRadius: 12, backgroundColor: '#1c1c1e', alignItems: 'center' },
  btnText: { color: '#f5f5f7', fontSize: 15, fontWeight: '600' },
  btnTextOn: { color: '#000' },
  link: { marginTop: 32, paddingVertical: 14, borderRadius: 12, backgroundColor: '#1c1c1e', alignItems: 'center' },
  note: { color: '#8e8e93', fontSize: 13, marginTop: 12 },
});
