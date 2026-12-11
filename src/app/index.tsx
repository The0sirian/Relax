import { router, useFocusEffect } from 'expo-router';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing, type SharedValue, interpolate, interpolateColor, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bolt } from '@/Bolt';
import { useClock } from '@/shell/hooks';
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

const NAMES: Record<App, string> = { breathe: 'Breathe', thunderspace: 'Thunderspace' };
// The others open with a plain fade. Each has a simple icon that moves a little.
type Motion = 'flicker' | 'rock' | 'breathe' | 'wave' | 'shimmer' | 'float' | 'pulse';
const OTHERS: { path: '/hearth' | '/train' | '/scan' | '/tides' | '/aurora' | '/unload' | '/focus' | '/ripples'; name: string; icon: SFSymbol; color: string; motion: Motion }[] = [
  { path: '/hearth', name: 'Hearth', icon: 'flame.fill', color: '#ff9a3d', motion: 'flicker' },
  { path: '/train', name: 'Night Train', icon: 'tram.fill', color: '#7fb2ff', motion: 'rock' },
  { path: '/scan', name: 'Body Scan', icon: 'figure.stand', color: '#7fe9cf', motion: 'breathe' },
  { path: '/tides', name: 'Tides', icon: 'water.waves', color: '#4fb3ff', motion: 'wave' },
  { path: '/aurora', name: 'Aurora', icon: 'sparkles', color: '#b58cff', motion: 'shimmer' },
  { path: '/unload', name: 'Unload', icon: 'wind', color: '#bfe9ff', motion: 'float' },
  { path: '/focus', name: 'Focus', icon: 'timer', color: '#7fe9cf', motion: 'breathe' },
  { path: '/ripples', name: 'Ripples', icon: 'dot.radiowaves.left.and.right', color: '#35c4f0', motion: 'pulse' },
];

function TileIcon({ icon, color, motion, clock, size }: { icon: SFSymbol; color: string; motion: Motion; clock: SharedValue<number>; size: number }) {
  const style = useAnimatedStyle(() => {
    const t = clock.value;
    switch (motion) {
      case 'flicker': return { opacity: 0.8 + 0.2 * Math.sin(t * 7) * Math.sin(t * 2.3), transform: [{ scale: 1 + 0.05 * Math.sin(t * 5.1) }] };
      case 'rock': return { transform: [{ translateX: 2.5 * Math.sin(t * 3) }, { translateY: 1.2 * Math.sin(t * 6) }] };
      case 'breathe': return { opacity: 0.75 + 0.25 * Math.sin(t * 1.2), transform: [{ scale: 1 + 0.05 * Math.sin(t * 1.2) }] };
      case 'wave': return { transform: [{ translateY: 4 * Math.sin(t * 1.3) }] };
      case 'shimmer': return { opacity: 0.6 + 0.4 * Math.sin(t * 1.7) * Math.sin(t * 0.7 + 1) };
      case 'float': return { opacity: 0.8 + 0.2 * Math.sin(t * 0.9), transform: [{ translateY: -5 * Math.sin(t * 0.9) }] };
      default: return { transform: [{ scale: 1 + 0.08 * Math.sin(t * 1.6) }] };
    }
  });
  return <Animated.View style={style}><SymbolView name={icon} size={size} tintColor={color} /></Animated.View>;
}

const OPEN_MS = 700;
const EASE = Easing.inOut(Easing.sin);
const rectOf = (v: Box | null) =>
  new Promise<Rect>((done) => v?.measureInWindow((x, y, w, h) => done({ x, y, w, h })));

// Start screen: one box per sub-app. Breathe and Thunderspace grow to fill the screen and their icon travels
// to where the sub-app draws it, so the screen change is not seen. The others fade in.
export default function Home() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [flower, setFlower] = useState<FlowerStyle>(DEFAULTS.flower);
  const [morph, setMorph] = useState<Morph | null>(null);
  const morphRef = useRef<Morph | null>(null);
  const busy = useRef(false);
  const m = useSharedValue(0); // 0 tile, 1 full screen
  const veil = useSharedValue(0); // the growing box stays invisible until its drawing is ready
  useEffect(() => onSettings((v) => setFlower(v.flower)), []);
  const boxes = useRef<Partial<Record<App, Box | null>>>({});
  const icons = useRef<Partial<Record<App, Box | null>>>({});
  const clock = useClock();
  // The glow behind the tiles is not drawn while a sub-app is open above the start screen.
  const [shown, setShown] = useState(true);
  useFocusEffect(useCallback(() => { setShown(true); return () => setShown(false); }, []));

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
    const next = { app, box: await rectOf(boxes.current[app] ?? null), icon: await rectOf(icons.current[app] ?? null) };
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
  const side = Math.floor((width - 40 - 14) / 2); // every tile is a square, two to a row
  const size = side * 0.5;
  const bolt = size * 0.65;
  // Where Breathe and Thunderspace draw their icon.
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
      borderRadius: interpolate(m.value, [0, 1], [22, 0]),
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
    <Pressable onPress={() => open(app)} style={{ width: side, height: side }} accessibilityRole="button" accessibilityLabel={name}>
      <View ref={(v) => { boxes.current[app] = v; }} style={[s.box, { flex: 1 }]} collapsable={false}>
        <View ref={(v) => { icons.current[app] = v; }} collapsable={false} pointerEvents="none">
          {icon}
        </View>
        <Text style={s.name}>{name}</Text>
      </View>
    </Pressable>
  );

  return (
    <View style={s.screen}>
      {shown && <View style={StyleSheet.absoluteFill} pointerEvents="none"><TileGlow size={{ w: width, h: height }} /></View>}
      <Animated.View style={[s.content, { paddingTop: insets.top, paddingBottom: insets.bottom + 8 }, rest]}>
        <View style={s.barSpace} />
        <ScrollView contentContainerStyle={s.grid} showsVerticalScrollIndicator={false}>
          {tile('breathe', 'Breathe',
            <View style={{ width: size, height: size }}><Comp key={flower} progress={progress} twist={twist} size={size} /></View>)}
          {tile('thunderspace', 'Thunderspace',
            <View style={{ width: bolt, height: size, justifyContent: 'center' }}><Bolt size={bolt} /></View>)}
          {OTHERS.map((app) => (
            <Pressable key={app.path} onPress={() => { if (!busy.current) router.push(app.path); }} style={[s.box, { width: side, height: side }]}
              accessibilityRole="button" accessibilityLabel={app.name}>
              <TileIcon icon={app.icon} color={app.color} motion={app.motion} clock={clock} size={size} />
              <Text style={s.name}>{app.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </Animated.View>
      {/* The sub-app's own texts lie exactly over the ones in here. */}
      {morph && (
        <Animated.View style={[StyleSheet.absoluteFill, veiled]} pointerEvents="none">
          <Animated.View pointerEvents="none" style={[s.abs, s.sheet, sheet]}>
            <Animated.View style={[s.abs, { width, height }, fixed]}>
              {/* the name stays centred on the tile it belongs to, not on the screen */}
              <Animated.View style={[s.line, { left: morph.box.x, right: width - morph.box.x - morph.box.w, top: morph.icon.y + morph.icon.h + 8 }, leaving]}>
                <Text style={s.name}>{NAMES[morph.app]}</Text>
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
  grid: { flexGrow: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'center', gap: 14, paddingBottom: 12 },
  box: { borderRadius: 22, backgroundColor: 'rgba(12,12,14,0.6)', borderWidth: 1, borderColor: '#1c1c1e', alignItems: 'center', justifyContent: 'center', gap: 8, overflow: 'hidden' },
  name: { color: '#f5f5f7', fontSize: 16, fontWeight: '600' },
  abs: { position: 'absolute' },
  sheet: { overflow: 'hidden', borderWidth: 1 },
  line: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: { position: 'absolute', left: 20, right: 20 },
  barSpace: { height: 36 },
  title: { color: '#f5f5f7', fontSize: 24, fontWeight: '600' },
  hint: { color: '#8e8e93', fontSize: 14 },
});