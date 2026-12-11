import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type HaSettings, NO_HA, loadHa, saveHa } from '@/ha';
import { type Light, cleanUrl, flash, getLights } from '@/haCore';

const MINT = '#24dfb2';

export default function Lights() {
  const insets = useSafeAreaInsets();
  const [ha, setHa] = useState<HaSettings>(NO_HA);
  const [lights, setLights] = useState<Light[]>([]);
  const [note, setNote] = useState('');

  const connect = async (next: HaSettings) => {
    setNote('Connecting...');
    try {
      const found = await getLights(next);
      setLights(found);
      saveHa(next);
      setNote(found.length ? 'Connected. Switch on the lights that may flash.' : 'Connected, but there are no lights.');
    } catch (e) {
      setNote(e instanceof Error && e.name !== 'AbortError' && !e.message.startsWith('Network')
        ? e.message : 'Cannot reach Home Assistant. Check the address and your Wi-Fi.');
    }
  };

  useEffect(() => {
    loadHa().then((v) => { setHa(v); if (v.url && v.token) connect(v); });
  }, []);

  const toggle = (id: string, on: boolean) => {
    const next = { ...ha, lights: on ? [...ha.lights, id] : ha.lights.filter((l) => l !== id) };
    setHa(next);
    saveHa(next);
  };

  const test = () => flash(ha, ha.lights).catch(() => setNote('The test flash did not work.'));

  return (
    <ScrollView style={s.screen} keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }}>
      <View style={s.bar}>
        <Text style={s.title}>Home Assistant</Text>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button">
          <Text style={s.link}>Done</Text>
        </Pressable>
      </View>
      <Text style={s.h}>ADDRESS</Text>
      <TextInput style={s.input} value={ha.url} onChangeText={(url) => setHa({ ...ha, url })}
        placeholder="http://homeassistant.local:8123" placeholderTextColor="#55555a"
        autoCapitalize="none" autoCorrect={false} keyboardType="url" keyboardAppearance="dark" />
      <Text style={[s.h, { marginTop: 18 }]}>LONG-LIVED ACCESS TOKEN</Text>
      <TextInput style={s.input} value={ha.token} onChangeText={(token) => setHa({ ...ha, token: token.trim() })}
        placeholder="Paste your token" placeholderTextColor="#55555a" secureTextEntry
        autoCapitalize="none" autoCorrect={false} keyboardAppearance="dark" />
      <Text style={s.note}>Make one in Home Assistant: your profile, Security, Long-lived access tokens.</Text>
      <Pressable style={s.btn} accessibilityRole="button" onPress={() => {
        const next = { ...ha, url: cleanUrl(ha.url) };
        setHa(next);
        connect(next);
      }}>
        <Text style={s.btnText}>Connect</Text>
      </Pressable>
      {!!note && <Text style={s.note}>{note}</Text>}
      {lights.map((l) => (
        <View key={l.id} style={s.row}>
          <Text style={s.name} numberOfLines={1}>{l.name}</Text>
          <Switch value={ha.lights.includes(l.id)} onValueChange={(on) => toggle(l.id, on)} trackColor={{ true: MINT }} />
        </View>
      ))}
      {lights.length > 0 && ha.lights.length > 0 && (
        <Pressable style={s.btn} onPress={test} accessibilityRole="button">
          <Text style={s.btnText}>Test flash</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000', paddingHorizontal: 24 },
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 },
  title: { color: '#f5f5f7', fontSize: 24, fontWeight: '600' },
  link: { color: MINT, fontSize: 17, fontWeight: '600' },
  h: { color: '#8e8e93', fontSize: 12, fontWeight: '600', letterSpacing: 0.6, marginBottom: 8 },
  input: { backgroundColor: '#1c1c1e', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, color: '#f5f5f7', fontSize: 16 },
  note: { color: '#8e8e93', fontSize: 13, marginTop: 10 },
  btn: { marginTop: 16, paddingVertical: 13, borderRadius: 12, backgroundColor: '#1c1c1e', alignItems: 'center' },
  btnText: { color: '#f5f5f7', fontSize: 15, fontWeight: '600' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 14 },
  name: { color: '#f5f5f7', fontSize: 16, flex: 1 },
});