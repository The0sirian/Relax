import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bolt } from '@/Bolt';

export default function Thunderspace() {
  const insets = useSafeAreaInsets();
  return (
    <View style={s.screen}>
      <Pressable onPress={() => router.back()} hitSlop={12} style={[s.back, { top: insets.top + 8 }]} accessibilityRole="button">
        <Text style={s.backText}>Home</Text>
      </Pressable>
      <Bolt size={96} />
      <Text style={s.title}>Thunderspace</Text>
      <Text style={s.note}>Rain, thunder and lightning are coming soon.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', gap: 14 },
  back: { position: 'absolute', left: 24 },
  backText: { color: '#8e8e93', fontSize: 15 },
  title: { color: '#f5f5f7', fontSize: 24, fontWeight: '600' },
  note: { color: '#8e8e93', fontSize: 14 },
});