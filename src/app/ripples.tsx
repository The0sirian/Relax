import { BlurMask, Canvas, Circle } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { type GestureResponderEvent, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Easing, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLamps } from '@/shell/hooks';
import { Round } from '@/shell/ui';
import { ping, playInSilentMode } from '@/sound';
import { TopBar } from '@/TopBar';

// Five notes that always sound well together, and one more an octave up: low on the left, high on the right.
const NOTES = [
  { sound: require('../../assets/sounds/note0.m4a'), color: '#24dfb2', rgb: [36, 223, 178] },
  { sound: require('../../assets/sounds/note1.m4a'), color: '#35c4f0', rgb: [53, 196, 240] },
  { sound: require('../../assets/sounds/note2.m4a'), color: '#5a8bff', rgb: [90, 139, 255] },
  { sound: require('../../assets/sounds/note3.m4a'), color: '#9a6bff', rgb: [154, 107, 255] },
  { sound: require('../../assets/sounds/note4.m4a'), color: '#e06bd8', rgb: [224, 107, 216] },
  { sound: require('../../assets/sounds/note5.m4a'), color: '#8ff0c0', rgb: [143, 240, 192] },
] as const;
const LIFE_MS = 3500;

type Drop = { id: number; x: number; y: number; note: number };

function Ring({ x, y, color }: { x: number; y: number; color: string }) {
  const t = useSharedValue(0);
  useEffect(() => { t.set(withTiming(1, { duration: LIFE_MS, easing: Easing.out(Easing.quad) })); }, [t]);
  const r = useDerivedValue(() => 12 + 150 * t.value);
  const inner = useDerivedValue(() => 4 + 90 * t.value);
  const opacity = useDerivedValue(() => 1 - t.value);
  return (
    <>
      <Circle cx={x} cy={y} r={r} color={color} style="stroke" strokeWidth={3} opacity={opacity}>
        <BlurMask blur={3} style="solid" />
      </Circle>
      <Circle cx={x} cy={y} r={inner} color={color} style="stroke" strokeWidth={1.5} opacity={opacity} />
    </>
  );
}

// Dark water: every touch makes rings, a soft note and a tap. Several fingers work at once.
export default function Ripples() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [drops, setDrops] = useState<Drop[]>([]);
  const lamps = useLamps(true, 'ripples');
  const next = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    playInSilentMode();
    const all = timers.current;
    return () => all.forEach(clearTimeout);
  }, []);

  const touch = (e: GestureResponderEvent) => {
    for (const finger of e.nativeEvent.changedTouches) {
      const { pageX: x, pageY: y } = finger;
      const note = Math.max(0, Math.min(NOTES.length - 1, Math.floor((x / width) * NOTES.length)));
      const drop = { id: next.current++, x, y, note };
      setDrops((now) => [...now.slice(-14), drop]);
      ping(NOTES[note].sound, 0.8);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
      lamps.set({ bright: 55, rgb: [...NOTES[note].rgb], fade: 0.3 });
      timers.current.add(setTimeout(() => {
        setDrops((now) => now.filter((d) => d.id !== drop.id));
        lamps.set({ bright: 10, rgb: [20, 40, 90], fade: 2 });
      }, LIFE_MS));
    }
  };

  return (
    <View style={s.screen}>
      <View style={StyleSheet.absoluteFill} onTouchStart={touch}>
        <Canvas style={{ width, height }}>
          {drops.map((d) => <Ring key={d.id} x={d.x} y={d.y} color={NOTES[d.note].color} />)}
        </Canvas>
      </View>
      <View style={[s.top, { top: insets.top }]}><TopBar onHome={() => router.back()} /></View>
      <View style={[s.bottom, { bottom: insets.bottom + 20 }]} pointerEvents="box-none">
        {!drops.length && <Text style={s.hint}>Touch the water</Text>}
        <Round icon={lamps.on ? 'lightbulb.fill' : 'lightbulb.slash'} label="Use the room lights" on={lamps.on}
          onPress={() => router.push({ pathname: '/lights', params: { app: lamps.app, title: 'Ripples' } })} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#01070d' },
  top: { position: 'absolute', left: 20, right: 20 },
  bottom: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 14 },
  hint: { color: '#8e8e93', fontSize: 14 },
});
