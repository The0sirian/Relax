import { BlurMask, Canvas, Circle } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, type LayoutRectangle, Pressable, StyleSheet, Text, type TextLayoutEvent, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, {
  type SharedValue, useAnimatedStyle, useDerivedValue, useSharedValue, withSequence, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { UnloadArt } from '@/scenes';
import { useClock } from '@/shell/hooks';
import { MINT } from '@/shell/ui';
import { TopBar } from '@/TopBar';

const AWAY_MS = 6500;
const BREATHS = 3;

type Star = { x: number; y: number; delay: number; rise: number; sway: number; r: number; tint: string };

// One star, born where a letter of the text was, then drifting up and out, slowly and softly.
const TINTS = ['#e4f6ff', '#bfe9ff', MINT, '#d9c7ff', '#ffffff'];
function Spark({ t, star, at }: { t: SharedValue<number>; star: Star; at: LayoutRectangle }) {
  const p = useDerivedValue(() => Math.min(1, Math.max(0, (t.value - star.delay) / (1 - star.delay))));
  const x = useDerivedValue(() => at.x + star.x + star.sway * p.value + 8 * Math.sin(p.value * 5 + star.y));
  const y = useDerivedValue(() => at.y + star.y - star.rise * Math.pow(p.value, 1.4));
  const opacity = useDerivedValue(() => (p.value <= 0 ? 0 : Math.min(1, p.value * 6) * (1 - p.value) * (0.6 + 0.4 * Math.sin(p.value * 14 + star.x))));
  return (
    <Circle cx={x} cy={y} r={star.r} color={star.tint} opacity={opacity}>
      <BlurMask blur={star.r * 1.5} style="normal" />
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
  const [where, setWhere] = useState<LayoutRectangle | null>(null);
  const [stars, setStars] = useState<Star[]>([]);
  const ring = useSharedValue(0.4);

  const release = () => {
    if (!text.trim()) return;
    Keyboard.dismiss();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
    setWhere(null);
    setStars([]);
    fly.set(0);
    setPhase('going');
  };

  // the letters turn into stars along the lines of the centred text (positions relative to the text)
  const sow = (e: TextLayoutEvent) => {
    const lines = e.nativeEvent.lines;
    const total = lines.reduce((sum, l) => sum + l.width, 0);
    const wide = Math.max(1, ...lines.map((l) => l.x + l.width));
    const n = Math.min(450, Math.max(140, Math.round(total / 2)));
    setStars(Array.from({ length: n }, () => {
      let pick = Math.random() * total;
      const l = lines.find((q) => (pick -= q.width) <= 0) ?? lines[lines.length - 1];
      const x = l.x + Math.random() * l.width;
      return {
        x, y: l.y + Math.random() * l.height,
        delay: 0.6 * (0.25 * (x / wide) + 0.75 * Math.random()), // loosely left to right
        rise: 90 + Math.random() * 380, sway: (Math.random() - 0.5) * 160, r: 0.7 + Math.random() * 1.4, tint: TINTS[Math.floor(Math.random() * TINTS.length)],
      };
    }));
  };

  useEffect(() => {
    if (phase !== 'going' || !where || !stars.length) return;
    fly.set(withTiming(1, { duration: AWAY_MS }));
    const done = setTimeout(() => { setText(''); setPhase('gone'); }, AWAY_MS);
    return () => clearTimeout(done);
  }, [phase, where, stars.length, fly]);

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

  const words = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, fly.value * 2.4) }));
  const circle = useAnimatedStyle(() => ({ transform: [{ scale: ring.value }] }));

  return (
    <Pressable style={s.screen} onPress={Keyboard.dismiss} accessible={false}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none"><UnloadArt t={clock} width={width} height={height} /></View>
      <View style={[s.top, { top: insets.top }]}><TopBar onHome={() => router.back()} app="none" /></View>
      {phase === 'write' && (
        <View style={s.middle} pointerEvents="box-none">
          <TextInput style={s.said} value={text} onChangeText={setText} multiline
            placeholder="Write it here" placeholderTextColor="#55555a" keyboardAppearance="dark"
            accessibilityLabel="Your worry" />
        </View>
      )}
      <View style={[s.body, { paddingTop: insets.top + 80 }]}>
        {(phase === 'write' || phase === 'going') && (
          <>
            <Text style={s.title}>Unload</Text>
            <Text style={s.hint}>What is on your mind? Nothing is saved.</Text>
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
        <>
          <View style={s.middle} pointerEvents="none">
            <Animated.Text style={[s.said, words]} onLayout={(e) => setWhere(e.nativeEvent.layout)}
              onTextLayout={sow}>{text}</Animated.Text>
          </View>
          <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
            {where && stars.map((star, i) => <Spark key={i} t={fly} star={star} at={where} />)}
          </Canvas>
        </>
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
  middle: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', paddingHorizontal: 24 },
  said: { color: '#f5f5f7', fontSize: 22, lineHeight: 30, textAlign: 'center', padding: 0, alignSelf: 'stretch' },
  btn: { marginTop: 22, paddingVertical: 13, paddingHorizontal: 34, borderRadius: 24, backgroundColor: '#1c1c1e' },
  btnText: { color: '#f5f5f7', fontSize: 16, fontWeight: '600' },
  link: { marginTop: 18 },
  breathing: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', gap: 30, paddingBottom: 120 },
  ring: { width: 220, height: 220, borderRadius: 110, backgroundColor: '#12433a', borderWidth: 2, borderColor: MINT },
});
