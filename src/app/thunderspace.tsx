import { router } from 'expo-router';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bolt } from '@/Bolt';
import { TileGlow } from '@/TileGlow';
import { TopBar } from '@/TopBar';

export default function Thunderspace() {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return (
    <View style={s.screen}>
      <TileGlow flip />
      <View style={[s.top, { top: insets.top }]}><TopBar onHome={() => router.back()} /></View>
      <View style={[s.center, { top: height * 0.395 - 48 }]}>
        <View style={s.bolt}><Bolt size={96} /></View>
        <Text style={s.title}>Thunderspace</Text>
        <Text style={s.note}>Rain, thunder and lightning are coming soon.</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  top: { position: 'absolute', left: 20, right: 20 },
  center: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 14 },
  bolt: { width: 96, height: 96 },
  title: { color: '#f5f5f7', fontSize: 24, fontWeight: '600' },
  note: { color: '#8e8e93', fontSize: 14 },
});