import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Easing, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuroraFlower } from '@/flower/AuroraFlower';
import { Flower } from '@/flower/Flower';
import { LotusFlower, OrbFlower, RippleFlower, StardustFlower, TideFlower } from '@/flower/MoreFlowers';
import { RingFlower } from '@/flower/RingFlower';

const MINT = '#24dfb2';
const STYLES = [
  { name: 'Petals', Comp: Flower },
  { name: 'Rings', Comp: RingFlower },
  { name: 'Aurora', Comp: AuroraFlower },
  { name: 'Orb', Comp: OrbFlower },
  { name: 'Ripples', Comp: RippleFlower },
  { name: 'Stardust', Comp: StardustFlower },
  { name: 'Tide', Comp: TideFlower },
  { name: 'Lotus', Comp: LotusFlower },
];

// Test screen: every style breathes in and out on a loop, with the twist on as in a session.
export default function FlowerStyles() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const progress = useSharedValue(0.1);
  const twist = useSharedValue(1);
  const [pick, setPick] = useState(0);

  useEffect(() => {
    progress.set(withRepeat(withTiming(1, { duration: 5500, easing: Easing.inOut(Easing.sin) }), -1, true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { Comp } = STYLES[pick];
  return (
    <View style={[s.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 20 }]}>
      <View style={s.bar}>
        <Text style={s.title}>Flower styles</Text>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button">
          <Text style={s.done}>Done</Text>
        </Pressable>
      </View>
      <View style={s.stage}>
        <Comp key={pick} progress={progress} twist={twist} size={Math.min(width * 0.95, 420)} />
      </View>
      <View style={s.row}>
        {STYLES.map((st, i) => (
          <Pressable key={st.name} onPress={() => setPick(i)} style={[s.btn, i === pick && s.btnOn]}>
            <Text style={[s.btnText, i === pick && s.btnTextOn]}>{st.name}</Text>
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
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  btn: { flexBasis: '23%', flexGrow: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: '#1c1c1e', alignItems: 'center' },
  btnOn: { backgroundColor: MINT },
  btnText: { color: '#f5f5f7', fontSize: 15, fontWeight: '600' },
  btnTextOn: { color: '#000' },
});
