import { router, useFocusEffect } from 'expo-router';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing, interpolate, interpolateColor, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bolt } from '@/Bolt';
import { FLOWER } from '@/flower/styles';
import { live, progress, twist } from '@/art';
import { loadSettings, onSettings } from '@/settings';
import { DEFAULTS, type FlowerStyle, flowerName } from '@/settingsCore';
import { TileGlow } from '@/TileGlow';
import { TopBar } from '@/TopBar';

type App = 'breathe' | 'thunderspace';
type Box = ComponentRef<typeof View>;
type Morph = { app: App; box: Rect; icon: Rect };
type Rect = { x: number; y: number; w: number; h: number };

// The newer sub-apps simply fade in.
const MORE: { path: '/hearth' | '/train' | '/scan' | '/tides' | '/aurora' | '/unload' | '/focus' | '/ripples'; name: string; icon: SFSymbol }[] = [
  { path: '/hearth', name: 'Hearth', icon: 'flame.fill' },
  { path: '/train', name: 'Night Train', icon: 'tram.fill' },
  { path: '/scan', name: 'Body Scan', icon: 'figure.stand' },
  { path: '/tides', name: 'Tides', icon: 'water.waves' },
  { path: '/aurora', name: 'Aurora', icon: 'sparkles' },
  { path: '/unload', name: 'Unload', icon: 'wind' },
  { path: '/focus', name: 'Focus', icon: 'timer' },
  { path: '/ripples', name: 'Ripples', icon: 'dot.radiowaves.left.and.right' },
];

const OPEN_MS = 700;
const EASE = Easing.inOut(Easing.sin);
const rectOf = (v: Box | null) =>
  new Promise<Rect>((done) => v?.measureInWindow((x, y, w, h) => done({ x, y, w, h })));

// Start screen: one box per sub-app. A tapped box grows to fill the screen and its icon travels
// to where the sub-app draws it, so the screen change is not seen.
export default function Home() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [flower, setFlower] = useState<FlowerStyle>(DEFAULTS.flower);
  const [morph, setMorph] = useState<Morph | null>(null);
  const morphRef = useRef<Morph | null>(null);
  const busy = useRef(false);
  const m = useSharedValue(0); // 0 tile, 1 full screen
  const veil = useSharedValue(0); // the growing box stays invisible until its drawing is ready
  const [spots, setSpots] = useState<Partial<Record<App, Rect>>>({});
  useEffect(() => onSettings((v) => setFlower(v.flower)), []);
  const boxes = { breathe: useRef<Box>(null), thunderspace: useRef<Box>(null) };
  const icons = { breathe: useRef<Box>(null), thunderspace: useRef<Box>(null) };

  const breatheIdle = useCallback(() => {
    progress.set(withSequence(withTiming(0.7, { duration: 600, easing: EASE }),
      withRepeat(withTiming(1, { duration: 4500, easing: EASE }), -1, true)));
  }, []);
  useEffect(breatheIdle, [breatheIdle]);

  // Coming back: shrink the screen into its box again.
  useFocusEffect(useCallback(() => {
    loadSettings().then((v) => setFlower(v.flower));
    if (!morphRef.current) return;
    m.set(withTiming(0, { duration: OPEN_MS, easing: EASE }));
    const t = setTimeout(() => { veil.set(0); morphRef.current = null; setMorph(null); busy.current = false; breatheIdle(); }, OPEN_MS);
    return () => clearTimeout(t);
  }, [m, veil, breatheIdle]));

  const open = async (app: App) => {
    if (busy.current) return;
    busy.current = true;
    const next = { app, box: await rectOf(boxes[app].current), icon: await rectOf(icons[app].current) };
    morphRef.current = next;
    setMorph(next);
    // A new canvas needs a few frames to draw; showing it sooner made the icon blink.
    await new Promise((done) => setTimeout(done, 100));
    veil.set(1);
    progress.set(withTiming(0.7, { duration: OPEN_MS, easing: EASE })); // where Breathe starts
    m.set(withTiming(1, { duration: OPEN_MS, easing: EASE }));
    setTimeout(() => router.push(`/${app}`), OPEN_MS);
  };

  const Comp = FLOWER[flower];
  const size = Math.min(height * 0.12, (width - 54) * 0.3);
  const bolt = size * 0.65;
  // Where each sub-app draws its icon.
  // The bolt fills its box more than the flower does, so 70% looks about the same size.
  const flowerSize = Math.min(width * 0.92, height * 0.44);
  const target = { breathe: flowerSize, thunderspace: flowerSize * 0.7 };

  const sheet = useAnimatedStyle(() => {
    if (!morph) return {};
    const { box } = morph;
    return {
      left: interpolate(m.value, [0, 1], [box.x, 0]),
      top: interpolate(m.value, [0, 1], [box.y, 0]),
      width: interpolate(m.value, [0, 1], [box.w, width]),
      height: interpolate(m.value, [0, 1], [box.h, height]),
      borderRadius: interpolate(m.value, [0, 1], [28, 0]),
      backgroundColor: interpolateColor(m.value, [0, 1], ['#0c0c0e', '#000000']),
      borderColor: interpolateColor(m.value, [0, 1], ['#1c1c1e', '#000000']),
    };
  });
  // Inside the growing box everything stays put on the screen, so the box works as a mask.
  const fixed = useAnimatedStyle(() => morph ? ({
    left: -interpolate(m.value, [0, 1], [morph.box.x, 0]) - 1,
    top: -interpolate(m.value, [0, 1], [morph.box.y, 0]) - 1,
  }) : {});
  const leaving = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - m.value * 2) }));
  // These lines are the only copy: the see-through sub-apps draw no idle text of their own.
  const hintLine = useAnimatedStyle(() => ({ opacity: Math.max(0, m.value * 2 - 1) * (1 - twist.value) }));
  const arriving = useAnimatedStyle(() => ({ opacity: Math.max(0, m.value * 2 - 1) }));
  const startLine = useAnimatedStyle(() => ({ opacity: 1 - live.value }));
  const stopLine = useAnimatedStyle(() => ({ opacity: live.value }));
  const homeIcon = useAnimatedStyle(() => ({ opacity: m.value }));
  const flying = useAnimatedStyle(() => {
    if (!morph) return {};
    const { icon, app } = morph;
    const end = target[app];
    return {
      left: interpolate(m.value, [0, 1], [icon.x + icon.w / 2, width / 2]) - end / 2,
      top: interpolate(m.value, [0, 1], [icon.y + icon.h / 2, height * 0.395]) - end / 2,
      width: end,
      height: end,
      transform: [{ scale: interpolate(m.value, [0, 1], [icon.w / end, 1]) }],
    };
  });
  const rest = useAnimatedStyle(() => ({ opacity: 1 - m.value }));
  const veiled = useAnimatedStyle(() => ({ opacity: veil.value }));

  const tile = (app: App, name: string, icon: React.ReactNode) => (
    <Pressable onPress={() => open(app)} style={s.wrap} accessibilityRole="button" accessibilityLabel={name}>
      <View ref={boxes[app]} style={s.box} collapsable={false}
        onLayout={() => rectOf(boxes[app].current).then((r) => setSpots((v) => ({ ...v, [app]: r })))}>
        {spots[app] && (
          <View style={[s.abs, { left: -spots[app].x - 1, top: -spots[app].y - 1 }]}>
            <TileGlow size={{ w: width, h: height }} />
          </View>
        )}
        <View ref={icons[app]} collapsable={false} pointerEvents="none">
          {icon}
        </View>
        <Text style={s.name}>{name}</Text>
      </View>
    </Pressable>
  );

  return (
    <View style={s.screen}>
      <Animated.View style={[s.content, { paddingTop: insets.top, paddingBottom: insets.bottom + 8 }, rest]}>
        <View style={s.barSpace} />
        <View style={s.big}>
          {tile('breathe', 'Breathe',
            <View style={{ width: size, height: size }}><Comp key={flower} progress={progress} twist={twist} size={size} /></View>)}
          {tile('thunderspace', 'Thunderspace',
            <View style={{ width: bolt, height: size, justifyContent: 'center' }}><Bolt size={bolt} /></View>)}
        </View>
        <View style={s.grid}>
          {MORE.map((app) => (
            <Pressable key={app.path} onPress={() => { if (!busy.current) router.push(app.path); }} style={s.small}
              accessibilityRole="button" accessibilityLabel={app.name}>
              <SymbolView name={app.icon} size={30} tintColor="#7fe9cf" />
              <Text style={s.smallName}>{app.name}</Text>
            </Pressable>
          ))}
        </View>
      </Animated.View>
      {/* The sub-app's own texts lie exactly over the ones in here. */}
      {morph && (
        <Animated.View style={[StyleSheet.absoluteFill, veiled]} pointerEvents="none">
          <Animated.View pointerEvents="none" style={[s.abs, s.sheet, sheet]}>
            <Animated.View style={[s.abs, { width, height }, fixed]}>
              <TileGlow size={{ w: width, h: height }} />
              <Animated.View style={[s.line, { top: morph.icon.y + morph.icon.h + 12 }, leaving]}>
                <Text style={s.name}>{morph.app === 'breathe' ? 'Breathe' : 'Thunderspace'}</Text>
              </Animated.View>
              {morph.app === 'breathe' ? (
                <Animated.View style={[s.line, { top: height * 0.395 + target.breathe / 2 + 4 }, hintLine]}>
                  <Text style={s.hint}>Touch {flowerName(flower)} to start</Text>
                </Animated.View>
              ) : (
                <Animated.View style={[s.line, { top: height * 0.395 + flowerSize / 2 + 4, gap: 8 }, arriving]}>
                  <Text style={s.title}>Thunderspace</Text>
                  <View>
                    <Animated.View style={startLine}><Text style={s.hint}>Touch the bolt to start</Text></Animated.View>
                    <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center' }, stopLine]}>
                      <Text style={s.hint}>Touch the bolt to stop</Text>
                    </Animated.View>
                  </View>
                </Animated.View>
              )}
            </Animated.View>
          </Animated.View>
          <Animated.View pointerEvents="none" style={[s.abs, flying]}>
            {morph.app === 'breathe'
              ? <Comp progress={progress} twist={twist} size={target.breathe} />
              : <Bolt size={target.thunderspace} />}
          </Animated.View>
        </Animated.View>
      )}
      {/* Last, so the bar stays on top of the growing box. */}
      <View style={[s.bar, { top: insets.top }]} pointerEvents="box-none">
        <TopBar onHome={morph ? () => {} : undefined} homeStyle={homeIcon} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  content: { flex: 1, paddingHorizontal: 20, gap: 14 },
  wrap: { flex: 1 },
  big: { flex: 1.4, flexDirection: 'row', gap: 14 },
  grid: { flex: 3, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'stretch', gap: 14 },
  small: { flexGrow: 1, flexBasis: '47%', borderRadius: 22, backgroundColor: '#0c0c0e', borderWidth: 1, borderColor: '#1c1c1e', alignItems: 'center', justifyContent: 'center', gap: 8 },
  smallName: { color: '#f5f5f7', fontSize: 16, fontWeight: '600' },
  box: { flex: 1, borderRadius: 28, backgroundColor: '#0c0c0e', borderWidth: 1, borderColor: '#1c1c1e', alignItems: 'center', justifyContent: 'center', gap: 12, overflow: 'hidden' },
  name: { color: '#f5f5f7', fontSize: 19, fontWeight: '600' },
  abs: { position: 'absolute' },
  sheet: { overflow: 'hidden', borderWidth: 1 },
  line: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: { position: 'absolute', left: 20, right: 20 },
  barSpace: { height: 36 },
  title: { color: '#f5f5f7', fontSize: 24, fontWeight: '600' },
  hint: { color: '#8e8e93', fontSize: 14 },
});