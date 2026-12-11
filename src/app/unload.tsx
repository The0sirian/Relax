import { BlurMask, Canvas, Circle, matchFont, Text as SkText } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, type LayoutRectangle, Pressable, StyleSheet, Text, type TextLayoutEvent, TextInput, View, useWindowDimensions } from 'react-native';
import { type SharedValue, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { UnloadArt } from '@/scenes';
import { useClock } from '@/shell/hooks';
import { MINT } from '@/shell/ui';
import { TopBar } from '@/TopBar';

const AWAY_MS = 6500;
const FONT = matchFont({ fontFamily: 'Helvetica', fontSize: 22 });

type Star = { x: number; y: number; delay: number; life: number; rise: number; sway: number; r: number; tint: string };
type Glyph = { ch: string; x: number; y: number; delay: number; dir: number };

// The text is drawn again letter by letter in the same place. Each letter fades away and, as it does, leaves stars
// behind that drift up and out, slowly and softly.
const TINTS = ['#e4f6ff', '#bfe9ff', MINT, '#d9c7ff', '#ffffff'];
const progress = (t: SharedValue<number>, delay: number, span: number) => {
  'worklet';
  return Math.min(1, Math.max(0, (t.value - delay) / span));
};

function Letter({ t, g, at }: { t: SharedValue<number>; g: Glyph; at: LayoutRectangle }) {
  const opacity = useDerivedValue(() => 1 - progress(t, g.delay, 0.12));
  const y = useDerivedValue(() => at.y + g.y - 5 * progress(t, g.delay, 0.12));
  const x = useDerivedValue(() => at.x + g.x + 10 * g.dir * progress(t, g.delay, 0.12));
  return <SkText x={x} y={y} text={g.ch} font={FONT} color="#f5f5f7" opacity={opacity} />;
}

function Spark({ t, star, at }: { t: SharedValue<number>; star: Star; at: LayoutRectangle }) {
  const p = useDerivedValue(() => progress(t, star.delay, star.life));
  const x = useDerivedValue(() => at.x + star.x + star.sway * p.value);
  const y = useDerivedValue(() => at.y + star.y - star.rise * Math.pow(p.value, 1.3) + 5 * Math.sin(p.value * 9 + star.x));
  const opacity = useDerivedValue(() => (p.value <= 0 ? 0 : Math.min(1, p.value * 14) * (1 - p.value * p.value * p.value)));
  return (
    <Circle cx={x} cy={y} r={star.r} color={star.tint} opacity={opacity}>
      <BlurMask blur={0.8} style="normal" />
    </Circle>
  );
}

// Type a worry and let it go. Nothing is saved or sent: the text only lives on this screen.
export default function Unload() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [phase, setPhase] = useState<'write' | 'going' | 'gone'>('write');
  const clock = useClock();
  const fly = useSharedValue(0);
  const [where, setWhere] = useState<LayoutRectangle | null>(null);
  const [glyphs, setGlyphs] = useState<Glyph[]>([]);
  const [stars, setStars] = useState<Star[]>([]);

  const [hidden, setHidden] = useState(false); // the typed text steps aside once the drawn letters are on screen

  const release = () => {
    if (!text.trim()) return;
    Keyboard.dismiss();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
    setWhere(null);
    setGlyphs([]);
    setHidden(false);
    setStars([]);
    fly.set(0);
    setPhase('going');
  };

  // Stars are blown outwards from the middle, left as well as right.
  // Place every letter where the centred text has it (positions relative to the text), and give each some stars.
  const sow = (e: TextLayoutEvent) => {
    const lines = e.nativeEvent.lines;
    const left = Math.min(...lines.map((l) => l.x)), right = Math.max(...lines.map((l) => l.x + l.width));
    const mid = (left + right) / 2, half = Math.max(1, (right - left) / 2), wide = Math.max(1, right);
    const letters: Glyph[] = [];
    lines.forEach((l, li) => {
      const text = l.text.replace(/\n$/, '');
      const widths = FONT.getGlyphWidths(FONT.getGlyphIDs(text));
      const sum = widths.reduce((a, b) => a + b, 0) || 1;
      const k = l.width / sum; // the real font is not exactly this one: stretch to the real width of the line
      let x = l.x;
      [...text].forEach((ch, i) => {
        const w = (widths[i] ?? 0) * k;
        if (ch.trim()) {
          letters.push({ ch, x, y: l.y + l.ascender, delay: 0.55 * (0.3 * (li / lines.length) + 0.3 * ((x - l.x) / wide) + 0.4 * Math.random()), dir: Math.max(-1, Math.min(1, (x - mid) / half)) });
        }
        x += w;
      });
    });
    const each = Math.min(6, Math.max(2, Math.round(700 / Math.max(1, letters.length))));
    setGlyphs(letters);
    setStars(letters.flatMap((g) => Array.from({ length: each }, () => ({
      x: g.x + Math.random() * 12, y: g.y - Math.random() * 16, delay: g.delay + 0.02 + 0.06 * Math.random(),
      life: 0.3 + 0.25 * Math.random(), rise: 30 + Math.random() * 240, sway: 300 * g.dir + (Math.random() - 0.5) * 360, r: 1 + Math.random() * 1.8, tint: TINTS[Math.floor(Math.random() * TINTS.length)],
    }))));
  };

  useEffect(() => {
    if (phase !== 'going' || !where || !stars.length) return;
    // A new canvas needs a moment to draw its first frame; until then the typed text stays, so nothing blinks.
    const go = setTimeout(() => { setHidden(true); fly.set(withTiming(1, { duration: AWAY_MS })); }, 250);
    const done = setTimeout(() => { setText(''); setPhase('gone'); }, AWAY_MS + 250);
    return () => { clearTimeout(go); clearTimeout(done); };
  }, [phase, where, stars.length, fly]);

  return (
    <Pressable style={s.screen} onPress={Keyboard.dismiss} accessible={false}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none"><UnloadArt t={clock} width={width} height={height} /></View>
      <View style={[s.top, { top: insets.top }]}><TopBar onHome={() => router.back()} app="none" /></View>
      {phase !== 'gone' && (
        <View style={s.middle} pointerEvents="box-none">
          {/* the return key lets it go */}
          <TextInput style={[s.said, hidden && { color: 'transparent' }]} editable={phase === 'write'} value={text} onChangeText={setText} multiline submitBehavior="submit" returnKeyType="done"
            onSubmitEditing={release} placeholder="Write it here" placeholderTextColor="#55555a" keyboardAppearance="dark"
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
            <Pressable onPress={() => setPhase('write')} style={s.btn} accessibilityRole="button">
              <Text style={s.btnText}>Write more</Text>
            </Pressable>
          </>
        )}
      </View>
      {phase === 'going' && (
        <>
          {/* invisible: it only tells where the lines of the centred text are */}
          <View style={s.middle} pointerEvents="none">
            <Text style={[s.said, { opacity: 0 }]} onLayout={(e) => setWhere(e.nativeEvent.layout)} onTextLayout={sow}>{text}</Text>
          </View>
          <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
            {where && glyphs.map((g, i) => <Letter key={i} t={fly} g={g} at={where} />)}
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
});
