import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Easing, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FLOWER } from '@/flower/styles';
import { loadSettings, saveSettings } from '@/settings';
import { DEFAULTS, FLOWERS, type FlowerStyle, flowerName } from '@/settingsCore';

const MINT = '#24dfb2';

// Style chooser: the picked style breathes on a loop, with the twist on as in a session, and is saved.
export default function FlowerStyles() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const progress = useSharedValue(0.1);
  const twist = useSharedValue(1);
  const [pick, setPick] = useState<FlowerStyle>(DEFAULTS.flower);
  useEffect(() => { loadSettings().then((v) => setPick(v.flower)); }, []);
  // Reload before saving, so the other settings are never overwritten with stale values.
  const choose = async (flower: FlowerStyle) => {
    setPick(flower);
    saveSettings({ ...(await loadSettings()), flower });
  };

  useEffect(() => {
    progress.set(withRepeat(withTiming(1, { duration: 5500, easing: Easing.inOut(Easing.sin) }), -1, true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={[s.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 20 }]}>
      <View style={s.bar}>
        <Text style={s.title}>Animation style</Text>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button">
          <Text style={s.done}>Done</Text>
        </Pressable>
      </View>
      <View style={s.stage}>
        {/* All stay mounted: a Skia canvas mounted on switch sometimes stayed blank (Cloud). */}
        {FLOWERS.map((f) => {
          const Comp = FLOWER[f];
          return (
            <View key={f} style={[s.layer, { opacity: f === pick ? 1 : 0 }]} pointerEvents="none">
              <Comp progress={progress} twist={twist} size={Math.min(width * 0.95, 420)} />
            </View>
          );
        })}
      </View>
      <View style={s.row}>
        {FLOWERS.map((f) => (
          <Pressable key={f} onPress={() => choose(f)} style={[s.btn, f === pick && s.btnOn]}>
            <Text style={[s.btnText, f === pick && s.btnTextOn]}>{flowerName(f)[0].toUpperCase() + flowerName(f).slice(1)}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000', paddingHorizontal: 24 },
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#f5f5f7', fontSize: 24, fontWeight: '600' },
  done: { color: MINT, fontSize: 17, fontWeight: '600' },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  layer: { position: 'absolute' },
  row: { flexDirection: 'row', gap: 6 },
  btn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: '#1c1c1e', alignItems: 'center' },
  btnOn: { backgroundColor: MINT },
  btnText: { color: '#f5f5f7', fontSize: 13, fontWeight: '600' },
  btnTextOn: { color: '#000' },
});
