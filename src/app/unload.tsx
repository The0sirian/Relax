import { Canvas, Group, matchFont, Points, Text as SkText } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, type LayoutRectangle, Pressable, StyleSheet, Text, type TextLayoutEvent, TextInput, View, useWindowDimensions } from 'react-native';
import { type SharedValue, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { UnloadArt } from '@/scenes';
import { useClock } from '@/shell/hooks';
import { ping, playInSilentMode } from '@/sound';
import { MINT } from '@/shell/ui';
import { TopBar } from '@/TopBar';

const AWAY_MS = 6500;
const RELEASE = require('../../assets/sounds/unload_release.m4a');
const GONE = require('../../assets/sounds/unload_gone.m4a');
const FONT = matchFont({ fontFamily: 'Helvetica', fontSize: 22 });

type Star = { x: number; y: number; delay: number; life: number; rise: number; sway: number; look: number };
type Glyph = { ch: string; x: number; y: number; delay: number; dir: number };

// The text is drawn again letter by letter in the same place. Each letter fades away and, as it does, leaves stars
// behind that blow outwards. To keep it light, letters and stars are grouped by the moment they start (BUCKETS
// groups), and every group is animated as one piece instead of every letter and star on its own.
const BUCKETS = 8;
const STEP = 0.075;
const LOOKS = [{ color: '#e4f6ff', width: 2.6 }, { color: MINT, width: 2.6 }, { color: '#ffffff', width: 4 }, { color: '#d9c7ff', width: 4 }];
const bucketOf = (delay: number) => Math.min(BUCKETS - 1, Math.floor(delay / STEP));
const progress = (t: SharedValue<number>, delay: number, span: number) => {
  'worklet';
  return Math.min(1, Math.max(0, (t.value - delay) / span));
};

function Letters({ t, items, b, at }: { t: SharedValue<number>; items: Glyph[]; b: number; at: LayoutRectangle }) {
  const opacity = useDerivedValue(() => 1 - progress(t, b * STEP, 0.12));
  const move = useDerivedValue(() => [{ translateY: -5 * progress(t, b * STEP, 0.12) }]);
  return (
    <Group opacity={opacity} transform={move}>
      {items.map((g, i) => <SkText key={i} x={at.x + g.x} y={at.y + g.y} text={g.ch} font={FONT} color="#f5f5f7" />)}
    </Group>
  );
}

function Dust({ t, items, b, look, at }: { t: SharedValue<number>; items: Star[]; b: number; look: number; at: LayoutRectangle }) {
  const points = useDerivedValue(() => items.map((star) => {
    const p = progress(t, star.delay, star.life);
    if (p <= 0 || p >= 1) return { x: -50, y: -50 };
    return { x: at.x + star.x + star.sway * p, y: at.y + star.y - star.rise * Math.pow(p, 1.3) + 5 * Math.sin(p * 9 + star.x) };
  }));
  const opacity = useDerivedValue(() => {
    const p = progress(t, b * STEP + 0.04, 0.42);
    return p <= 0 ? 0 : Math.min(1, p * 14) * (1 - p * p * p);
  });
  return <Points points={points} mode="points" color={LOOKS[look].color} style="stroke" strokeWidth={LOOKS[look].width} strokeCap="round" opacity={opacity} />;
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

  // The text is always drawn by this screen itself (the real input only holds the caret), so that letting it go
  // does not swap one drawing of the text for another.
  const measure = (e: TextLayoutEvent) => {
    const lines = e.nativeEvent.lines;
    if (!lines.length) { setGlyphs([]); return; }
    const left = Math.min(...lines.map((l) => l.x)), right = Math.max(...lines.map((l) => l.x + l.width));
    const mid = (left + right) / 2, half = Math.max(1, (right - left) / 2), wide = Math.max(1, right);
    const letters: Glyph[] = [];
    lines.forEach((l, li) => {
      const line = l.text.replace(/\n$/, '');
      const widths = FONT.getGlyphWidths(FONT.getGlyphIDs(line));
      const sum = widths.reduce((a, c) => a + c, 0) || 1;
      const k = l.width / sum; // stretch to the real width of the line
      const baseline = l.y + (l.height - l.ascender - Math.abs(l.descender)) / 2 + l.ascender; // the text sits in the middle of the line box
      let x = l.x;
      [...line].forEach((ch, i) => {
        if (/[^\s\u200b-\u200d\ufeff]/.test(ch)) {
          letters.push({
            ch, x, y: baseline, dir: Math.max(-1, Math.min(1, (x - mid) / half)),
            delay: 0.55 * (0.3 * (li / lines.length) + 0.3 * ((x - l.x) / wide) + 0.4 * Math.random()),
          });
        }
        x += (widths[i] ?? 0) * k;
      });
    });
    setGlyphs(letters);
  };

  const release = () => {
    if (!text.trim() || !glyphs.length) return;
    Keyboard.dismiss();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
    // each letter leaves some stars behind, blown outwards from the middle, left as well as right
    const each = Math.min(6, Math.max(2, Math.round(600 / glyphs.length)));
    setStars(glyphs.flatMap((g) => Array.from({ length: each }, () => ({
      x: g.x + Math.random() * 12, y: g.y - Math.random() * 16, delay: g.delay + 0.02 + 0.06 * Math.random(),
      life: 0.3 + 0.25 * Math.random(), rise: 30 + Math.random() * 240, sway: 300 * g.dir + (Math.random() - 0.5) * 360, look: Math.floor(Math.random() * LOOKS.length),
    }))));
    fly.set(0);
    playInSilentMode().then(() => ping(RELEASE, 0.8, 1));
    setPhase('going');
  };

  useEffect(() => {
    if (phase !== 'going') return;
    fly.set(withTiming(1, { duration: AWAY_MS }));
    const done = setTimeout(() => { setText(''); setGlyphs([]); setStars([]); setPhase('gone'); ping(GONE, 0.7, 1); }, AWAY_MS);
    return () => clearTimeout(done);
  }, [phase, fly]);

  const writeMore = () => { fly.set(0); setPhase('write'); };

  return (
    <Pressable style={s.screen} onPress={Keyboard.dismiss} accessible={false}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none"><UnloadArt t={clock} width={width} height={height} /></View>
      <View style={[s.top, { top: insets.top }]}><TopBar onHome={() => router.back()} app="none" /></View>
      {phase !== 'gone' && (
        <>
          {/* gone as soon as the text is let go: nothing invisible is left to select */}
          {phase === 'write' && <View style={s.middle} pointerEvents="box-none">
            {/* the return key lets it go; the input is practically invisible (iOS ignores touches on a fully invisible view), so no caret shows */}
            <TextInput style={[s.said, { color: 'transparent', opacity: 0.02 }]} autoFocus value={text} onChangeText={setText}
              multiline submitBehavior="submit" returnKeyType="done" onSubmitEditing={release} keyboardAppearance="dark" accessibilityLabel="Your worry" />
          </View>}
          {phase === 'write' && !text && (
            <View style={s.middle} pointerEvents="none"><Text style={[s.said, { color: '#55555a' }]}>Write it here</Text></View>
          )}
          {/* invisible: it only tells where the lines of the centred text are */}
          <View style={s.middle} pointerEvents="none">
            <Text style={[s.said, { opacity: 0 }]} onLayout={(e) => setWhere(e.nativeEvent.layout)} onTextLayout={(e) => (text ? measure(e) : setGlyphs([]))}>{text}</Text>
          </View>
          <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
            {where && Array.from({ length: BUCKETS }, (_, b) => (
              <Letters key={b} t={fly} b={b} at={where} items={glyphs.filter((g) => bucketOf(g.delay) === b)} />
            ))}
            {where && phase === 'going' && Array.from({ length: BUCKETS * LOOKS.length }, (_, k) => {
              const b = Math.floor(k / LOOKS.length), look = k % LOOKS.length;
              return <Dust key={k} t={fly} b={b} look={look} at={where} items={stars.filter((q) => bucketOf(q.delay) === b && q.look === look)} />;
            })}
          </Canvas>
        </>
      )}
      <View style={[s.body, { paddingTop: insets.top + 80 }]} pointerEvents="box-none">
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
            <Pressable onPress={writeMore} style={s.btn} accessibilityRole="button">
              <Text style={s.btnText}>Write more</Text>
            </Pressable>
          </>
        )}
      </View>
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
  said: { color: '#f5f5f7', fontFamily: 'Helvetica', fontSize: 22, lineHeight: 30, textAlign: 'center', padding: 0, alignSelf: 'stretch' },
  btn: { marginTop: 22, paddingVertical: 13, paddingHorizontal: 34, borderRadius: 24, backgroundColor: '#1c1c1e' },
  btnText: { color: '#f5f5f7', fontSize: 16, fontWeight: '600' },
});
