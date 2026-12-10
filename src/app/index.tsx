import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Easing, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bolt } from '@/Bolt';
import { FLOWER } from '@/flower/styles';
import { loadSettings } from '@/settings';
import { DEFAULTS, type FlowerStyle } from '@/settingsCore';

// Start screen: one box per sub-app.
export default function Home() {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [flower, setFlower] = useState<FlowerStyle>(DEFAULTS.flower);
  useFocusEffect(useCallback(() => { loadSettings().then((v) => setFlower(v.flower)); }, []));
  const progress = useSharedValue(0.7);
  const twist = useSharedValue(0);
  useEffect(() => {
    progress.set(withRepeat(withTiming(1, { duration: 4500, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [progress]);

  const Comp = FLOWER[flower];
  const size = height * 0.24;
  return (
    <View style={[s.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 }]}>
      <Pressable onPress={() => router.push('/settings')} hitSlop={12} style={s.top} accessibilityRole="button">
        <Text style={s.settings}>Settings</Text>
      </Pressable>
      <Pressable onPress={() => router.push('/breathe')} style={s.box} accessibilityRole="button" accessibilityLabel="Breathe">
        <View pointerEvents="none">
          <Comp key={flower} progress={progress} twist={twist} size={size} />
        </View>
        <Text style={s.name}>Breathe</Text>
      </Pressable>
      <Pressable onPress={() => router.push('/thunderspace')} style={s.box} accessibilityRole="button" accessibilityLabel="Thunderspace">
        <Bolt size={size * 0.6} />
        <Text style={s.name}>Thunderspace</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000', paddingHorizontal: 20, gap: 16 },
  top: { alignSelf: 'flex-end' },
  settings: { color: '#8e8e93', fontSize: 15 },
  box: { flex: 1, borderRadius: 28, backgroundColor: '#0c0c0e', borderWidth: 1, borderColor: '#1c1c1e', alignItems: 'center', justifyContent: 'center', gap: 12, overflow: 'hidden' },
  name: { color: '#f5f5f7', fontSize: 22, fontWeight: '600' },
});