import { router, useFocusEffect } from 'expo-router';
import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing, interpolate, interpolateColor, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bolt } from '@/Bolt';
import { FLOWER } from '@/flower/styles';
import { loadSettings } from '@/settings';
import { DEFAULTS, type FlowerStyle } from '@/settingsCore';
import { TileGlow } from '@/TileGlow';
import { TopBar } from '@/TopBar';

type App = 'breathe' | 'thunderspace';
type Box = ComponentRef<typeof View>;
type Morph = { app: App; box: Rect; icon: Rect };
type Rect = { x: number; y: number; w: number; h: number };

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
  const progress = useSharedValue(0.7);
  const twist = useSharedValue(0);
  const boxes = { breathe: useRef<Box>(null), thunderspace: useRef<Box>(null) };
  const icons = { breathe: useRef<Box>(null), thunderspace: useRef<Box>(null) };

  const breatheIdle = useCallback(() => {
    progress.set(withSequence(withTiming(0.7, { duration: 600, easing: EASE }),
      withRepeat(withTiming(1, { duration: 4500, easing: EASE }), -1, true)));
  }, [progress]);
  useEffect(breatheIdle, [breatheIdle]);

  // Coming back: shrink the screen into its box again.
  useFocusEffect(useCallback(() => {
    loadSettings().then((v) => setFlower(v.flower));
    if (!morphRef.current) return;
    m.set(withTiming(0, { duration: OPEN_MS, easing: EASE }));
    const t = setTimeout(() => { morphRef.current = null; setMorph(null); busy.current = false; breatheIdle(); }, OPEN_MS);
    return () => clearTimeout(t);
  }, [m, breatheIdle]));

  const open = async (app: App) => {
    if (busy.current) return;
    busy.current = true;
    const next = { app, box: await rectOf(boxes[app].current), icon: await rectOf(icons[app].current) };
    morphRef.current = next;
    setMorph(next);
    progress.set(withTiming(0.7, { duration: OPEN_MS, easing: EASE })); // where Breathe starts
    m.set(withTiming(1, { duration: OPEN_MS, easing: EASE }));
    setTimeout(() => router.push(`/${app}`), OPEN_MS);
  };

  const Comp = FLOWER[flower];
  const size = height * 0.24;
  const bolt = size * 0.5;
  // Where each sub-app draws its icon.
  const target = { breathe: Math.min(width * 0.92, height * 0.44), thunderspace: 96 };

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
    };
  });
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

  const tile = (app: App, name: string, icon: React.ReactNode, ms: number) => (
    <Pressable onPress={() => open(app)} style={s.wrap} accessibilityRole="button" accessibilityLabel={name}>
      <View ref={boxes[app]} style={s.box} collapsable={false}>
        <TileGlow ms={ms} />
        <View ref={icons[app]} collapsable={false} pointerEvents="none" style={{ opacity: morph?.app === app ? 0 : 1 }}>
          {icon}
        </View>
        <Text style={s.name}>{name}</Text>
      </View>
    </Pressable>
  );

  return (
    <View style={s.screen}>
      <Animated.View style={[s.content, { paddingTop: insets.top, paddingBottom: insets.bottom + 8 }, rest]}>
        <TopBar />
        {tile('breathe', 'Breathe',
          <View style={{ width: size, height: size }}><Comp key={flower} progress={progress} twist={twist} size={size} /></View>, 9000)}
        {tile('thunderspace', 'Thunderspace',
          <View style={{ width: bolt, height: bolt }}><Bolt size={bolt} /></View>, 12000)}
      </Animated.View>
      {morph && (
        <>
          <Animated.View pointerEvents="none" style={[s.abs, sheet]} />
          <Animated.View pointerEvents="none" style={[s.abs, flying]}>
            {morph.app === 'breathe'
              ? <Comp progress={progress} twist={twist} size={target.breathe} />
              : <Bolt size={target.thunderspace} />}
          </Animated.View>
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  content: { flex: 1, paddingHorizontal: 20, gap: 14 },
  wrap: { flex: 1 },
  box: { flex: 1, borderRadius: 28, backgroundColor: '#0c0c0e', borderWidth: 1, borderColor: '#1c1c1e', alignItems: 'center', justifyContent: 'center', gap: 12, overflow: 'hidden' },
  name: { color: '#f5f5f7', fontSize: 22, fontWeight: '600' },
  abs: { position: 'absolute' },
});