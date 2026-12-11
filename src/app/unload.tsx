import { BlurMask, Canvas, Circle } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, {
  type SharedValue, useAnimatedStyle, useDerivedValue, useSharedValue, withSequence, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { UnloadArt } from '@/scenes';
import { useClock } from '@/shell/hooks';
import { MINT } from '@/shell/ui';
import { TopBar } from '@/TopBar';

const AWAY_MS = 4000;
const BREATHS = 3;

// One speck of the worry as it drifts off.
function Speck({ t, i, width, height }: { t: SharedValue<number>; i: number; width: number; height: number }) {
  const x0 = width * (0.2 + 0.6 * ((i * 0.618) % 1));
  const y0 = height * (0.24 + 0.12 * ((i * 0.381) % 1));
  const x = useDerivedValue(() => x0 + Math.sin(i * 5.1) * 90 * t.value);
  const y = useDerivedValue(() => y0 - (140 + (i % 7) * 45) * t.value);
  const opacity = useDerivedValue(() => Math.min(1, t.value * 6) * (1 - t.value));
  return (
    <Circle cx={x} cy={y} r={2 + (i % 3)} color={i % 3 ? MINT : '#bfe9ff'} opacity={opacity}>
      <BlurMask blur={3} style="solid" />
    </Circle>
  );
}

// Type a worry and let it go. Nothing is saved or sent: the text only lives on this screen.
export default function Unload() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<'write' | 'going' | 'gone' | 'breathe'>('write');
  const [breath, setBreath] = useState('');
  const clock = useClock();
  const fly = useSharedValue(0);
  const ring = useSharedValue(0.4);

  const release = () => {
    if (!text.trim()) return;
    Keyboard.dismiss();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
    setPhase('going');
    fly.set(0);
    fly.set(withTiming(1, { duration: AWAY_MS }));
  };

  useEffect(() => {
    if (phase !== 'going') return;
    const done = setTimeout(() => { setText(''); setPhase('gone'); }, AWAY_MS);
    return () => clearTimeout(done);
  }, [phase]);

  // a few slow breaths: in for 4, out for 6
  useEffect(() => {
    if (phase !== 'breathe') return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (let i = 0; i < BREATHS; i++) {
      timers.push(setTimeout(() => {
        setBreath('Breathe in');
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
        ring.set(withSequence(withTiming(1, { duration: 4000 }), withTiming(0.4, { duration: 6000 })));
      }, i * 10000));
      timers.push(setTimeout(() => setBreath('Breathe out'), i * 10000 + 4000));
    }
    timers.push(setTimeout(() => setPhase('write'), BREATHS * 10000));
    return () => timers.forEach(clearTimeout);
  }, [phase, ring]);

  const leaving = useAnimatedStyle(() => ({
    opacity: 1 - Math.min(1, fly.value * 2),
    transform: [{ translateY: -90 * fly.value }, { scale: 1 - 0.3 * fly.value }],
  }));
  const circle = useAnimatedStyle(() => ({ transform: [{ scale: ring.value }] }));

  return (
    <Pressable style={s.screen} onPress={Keyboard.dismiss} accessible={false}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none"><UnloadArt t={clock} width={width} height={height} /></View>
      <View style={[s.top, { top: insets.top }]}><TopBar onHome={() => router.back()} app="none" /></View>
      <View style={[s.body, { paddingTop: insets.top + 80 }]}>
        {(phase === 'write' || phase === 'going') && (
          <>
            <Text style={s.title}>Unload</Text>
            <Text style={s.hint}>What is on your mind? Nothing is saved.</Text>
            <Animated.View style={[s.paper, phase === 'going' && leaving]}>
              <TextInput style={s.input} value={text} onChangeText={setText} multiline editable={phase === 'write'}
                placeholder="Write it here" placeholderTextColor="#55555a" keyboardAppearance="dark"
                accessibilityLabel="Your worry" />
            </Animated.View>
            {phase === 'write' && (
              <Pressable onPress={release} style={[s.btn, !text.trim() && { opacity: 0.4 }]} accessibilityRole="button">
                <Text style={s.btnText}>Let it go</Text>
              </Pressable>
            )}
          </>
        )}
        {phase === 'gone' && (
          <>
            <Text style={s.title}>It is gone.</Text>
            <Pressable onPress={() => setPhase('breathe')} style={s.btn} accessibilityRole="button">
              <Text style={s.btnText}>Breathe three times</Text>
            </Pressable>
            <Pressable onPress={() => setPhase('write')} style={s.link} accessibilityRole="button">
              <Text style={s.hint}>Write something else</Text>
            </Pressable>
          </>
        )}
        {phase === 'breathe' && (
          <View style={s.breathing}>
            <Animated.View style={[s.ring, circle]} />
            <Text style={s.title}>{breath}</Text>
          </View>
        )}
      </View>
      {phase === 'going' && (
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          {Array.from({ length: 48 }, (_, i) => <Speck key={i} t={fly} i={i} width={width} height={height} />)}
        </Canvas>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  top: { position: 'absolute', left: 20, right: 20, zIndex: 1 },
  body: { flex: 1, paddingHorizontal: 24, alignItems: 'center' },
  title: { color: '#f5f5f7', fontSize: 24, fontWeight: '600' },
  hint: { color: '#8e8e93', fontSize: 14, marginTop: 8, textAlign: 'center' },
  paper: { alignSelf: 'stretch', marginTop: 28 },
  input: { backgroundColor: '#0c0c0e', borderWidth: 1, borderColor: '#1c1c1e', borderRadius: 20, minHeight: 150, maxHeight: 220, padding: 18, color: '#f5f5f7', fontSize: 18, textAlignVertical: 'top' },
  btn: { marginTop: 22, paddingVertical: 13, paddingHorizontal: 34, borderRadius: 24, backgroundColor: '#1c1c1e' },
  btnText: { color: '#f5f5f7', fontSize: 16, fontWeight: '600' },
  link: { marginTop: 18 },
  breathing: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', gap: 30, paddingBottom: 120 },
  ring: { width: 220, height: 220, borderRadius: 110, backgroundColor: '#12433a', borderWidth: 2, borderColor: MINT },
});
