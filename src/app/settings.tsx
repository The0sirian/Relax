import DateTimePicker from '@react-native-community/datetimepicker';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IMPACT } from '@/impact';
import { setReminders } from '@/reminders';
import { loadSettings, saveSettings } from '@/settings';
import { DEFAULTS, STRENGTHS, type Settings, type Strength } from '@/settingsCore';

const MINT = '#24dfb2';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  // from the start screen: notifications and Home Assistant; from Breathe: its taps and animation
  const breathe = useLocalSearchParams<{ app?: string }>().app === 'breathe';
  const [st, setSt] = useState<Settings>(DEFAULTS);
  useEffect(() => { loadSettings().then(setSt); }, []);
  const [blocked, setBlocked] = useState(false);

  const remind = async (patch: Partial<Settings>) => {
    const next = { ...st, ...patch };
    setSt(next);
    saveSettings(next);
    setBlocked(!(await setReminders(next.notify ? next.times : [])));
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
        <Text style={s.title}>{breathe ? 'Breathe' : 'Settings'}</Text>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button">
          <Text style={s.done}>Done</Text>
        </Pressable>
      </View>
      {breathe && <>
      <Text style={s.h}>TAP STRENGTH</Text>
      <View style={s.row}>
        {STRENGTHS.map((v) => (
          <Pressable key={v} onPress={() => pick(v)} style={[s.btn, v === st.strength && s.btnOn]}>
            <Text style={[s.btnText, v === st.strength && s.btnTextOn]}>{v[0].toUpperCase() + v.slice(1)}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.note}>How hard each haptic tap feels during a session. Tap a choice to feel it.</Text>
      <Pressable onPress={() => router.push('/styles')} style={s.link} accessibilityRole="button">
        <Text style={s.btnText}>Animation style</Text>
      </Pressable>
      </>}
      {!breathe && <>
      <View style={s.switchRow}>
        <Text style={s.switchText}>Notifications</Text>
        <Switch value={st.notify} onValueChange={(notify) => remind({ notify })} trackColor={{ true: MINT }} />
      </View>
      {st.notify && (
        <>
          {st.times.map((t, i) => (
            <View key={i} style={s.timeRow}>
              <DateTimePicker mode="time" display="compact" themeVariant="dark" accentColor={MINT}
                value={new Date(2000, 0, 1, Math.floor(t / 60), t % 60)}
                onValueChange={(_, d) => remind({ times: st.times.map((v, j) => (j === i ? d.getHours() * 60 + d.getMinutes() : v)) })} />
              <Pressable onPress={() => remind({ times: st.times.filter((_, j) => j !== i) })} hitSlop={12} accessibilityRole="button">
                <Text style={s.remove}>Remove</Text>
              </Pressable>
            </View>
          ))}
          <Pressable onPress={() => remind({ times: [...st.times, 12 * 60] })} style={s.add} accessibilityRole="button">
            <Text style={s.done}>Add time</Text>
          </Pressable>
        </>
      )}
      {blocked && <Text style={s.note}>Allow notifications for this app in the iPhone Settings.</Text>}
      <Pressable onPress={() => router.push('/lights')} style={s.link} accessibilityRole="button">
        <Text style={s.btnText}>Home Assistant</Text>
      </Pressable>
      </>}
    </ScrollView>
  );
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
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 32 },
  switchText: { color: '#f5f5f7', fontSize: 17, fontWeight: '600' },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  remove: { color: '#8e8e93', fontSize: 15 },
  add: { marginTop: 16, alignSelf: 'flex-start' },
  btnText: { color: '#f5f5f7', fontSize: 15, fontWeight: '600' },
  btnTextOn: { color: '#000' },
  link: { marginTop: 32, paddingVertical: 14, borderRadius: 12, backgroundColor: '#1c1c1e', alignItems: 'center' },
  note: { color: '#8e8e93', fontSize: 13, marginTop: 12 },
});
