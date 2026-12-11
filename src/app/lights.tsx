import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type HaSettings, NO_HA, loadHa, saveHa } from '@/ha';
import { type Light, cleanUrl, flash, getLights, settle } from '@/haCore';

const MINT = '#24dfb2';

export default function Lights() {
  const insets = useSafeAreaInsets();
  const [ha, setHa] = useState<HaSettings>(NO_HA);
  const [lights, setLights] = useState<Light[]>([]);
  const [note, setNote] = useState('');
  const [open, setOpen] = useState('');

  const connect = async (next: HaSettings) => {
    setNote('Connecting...');
    try {
      const found = await getLights(next);
      setLights(found);
      // forget picks that are no longer offered (removed lamps, groups)
      const kept = { ...next, lights: next.lights.filter((id) => found.some((l) => l.id === id)) };
      setHa(kept);
      saveHa(kept);
      setNote(found.length ? 'Connected. Open a room and switch on the lights that may flash.' : 'Connected, but there are no lights.');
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

  const rooms = [...new Set(lights.map((l) => l.room))];

  const test = () => flash(ha, ha.lights).then(() => settle(ha)).catch(() => setNote('The test flash did not work.'));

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
      {rooms.map((room) => {
        const inRoom = lights.filter((l) => l.room === room);
        const picked = inRoom.filter((l) => ha.lights.includes(l.id)).length;
        const shown = open === room;
        return (
          <View key={room} style={s.room}>
            <Pressable style={s.roomHead} onPress={() => setOpen(shown ? '' : room)} accessibilityRole="button"
              accessibilityState={{ expanded: shown }}>
              <Text style={s.name} numberOfLines={1}>{room}</Text>
              <Text style={[s.count, picked > 0 && { color: MINT }]}>{picked} of {inRoom.length}</Text>
              <SymbolView name={shown ? 'chevron.up' : 'chevron.down'} size={14} tintColor="#8e8e93" />
            </Pressable>
            {shown && inRoom.map((l) => (
              <View key={l.id} style={s.row}>
                <Text style={s.light} numberOfLines={1}>{l.name}</Text>
                <Switch value={ha.lights.includes(l.id)} onValueChange={(on) => toggle(l.id, on)} trackColor={{ true: MINT }} />
              </View>
            ))}
          </View>
        );
      })}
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
  room: { marginTop: 10, backgroundColor: '#1c1c1e', borderRadius: 12, paddingHorizontal: 14 },
  roomHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  count: { color: '#8e8e93', fontSize: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingBottom: 12 },
  light: { color: '#d1d1d6', fontSize: 15, flex: 1 },
  name: { color: '#f5f5f7', fontSize: 16, flex: 1 },
});