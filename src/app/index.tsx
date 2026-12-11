import { Canvas, Group } from '@shopify/react-native-skia';
import { router, useFocusEffect } from 'expo-router';
import { type ComponentRef, Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing, useFrameCallback, interpolate, interpolateColor, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bolt } from '@/Bolt';
import { EMBERS, HearthArt } from '@/HearthArt';
import { AuroraArt, BodyArt, FocusArt, RipplesArt, TidesArt, UnloadArt, bodyScale } from '@/scenes';
import { MINT } from '@/shell/ui';
import { useClock } from '@/shell/hooks';
import { TRAIN_SOFT, TrainArt, trainPos } from '@/TrainArt';
import { FLOWER } from '@/flower/styles';
import { live, progress, twist } from '@/art';
import { loadSettings, onSettings } from '@/settings';
import { DEFAULTS, type FlowerStyle, flowerName } from '@/settingsCore';
import { TileGlow } from '@/TileGlow';
import { TopBar } from '@/TopBar';

type Scene = 'hearth' | 'train' | 'scan' | 'tides' | 'aurora' | 'unload' | 'focus' | 'ripples';
type App = 'breathe' | 'thunderspace' | Scene;
type Box = ComponentRef<typeof View>;
type Morph = { app: App; box: Rect; icon: Rect };
type Rect = { x: number; y: number; w: number; h: number };

// Every sub-app but the first two grows a small view of its own picture, not an icon.
const isScene = (app: App) => {
  'worklet'; // also called from the animated styles
  return app !== 'breathe' && app !== 'thunderspace';
};
const NAMES: Record<App, string> = {
  breathe: 'Breathe', thunderspace: 'Thunderspace', hearth: 'Hearth', train: 'Night Train', scan: 'Body Scan',
  tides: 'Tides', aurora: 'Aurora', unload: 'Unload', focus: 'Focus', ripples: 'Ripples',
};
const SCENES: Scene[] = ['hearth', 'train', 'scan', 'tides', 'aurora', 'unload', 'focus', 'ripples'];
const IDLE_SPEED = 0.6;
const IDLE_BLUR = 14;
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
  useEffect(() => onSettings((v) => setFlower(v.flower)), []);
  const boxes = useRef<Partial<Record<App, Box | null>>>({});
  const icons = useRef<Partial<Record<App, Box | null>>>({});
  // the scenes of Hearth (embers) and Night Train (standing still), the same ones the sub-apps draw
  const clock = useClock();
  const embers = useSharedValue(EMBERS);
  // Nothing on the tiles is drawn while a sub-app is open above the start screen.
  const [shown, setShown] = useState(true);
  useFocusEffect(useCallback(() => { setShown(true); return () => setShown(false); }, []));
  const still = useSharedValue(0);
  const swell = useSharedValue(0.3);
  const faraway = useSharedValue(-400);
  const middle = useSharedValue(0);
  // The train on its tile is a blurred, slowly moving view. Opening the sub-app stops it and clears the blur.
  const trainSpeed = useSharedValue(IDLE_SPEED);
  const trainBlur = useSharedValue(IDLE_BLUR);
  useFrameCallback((f) => { trainPos.set(trainPos.get() + trainSpeed.get() * 320 * (f.timeSincePreviousFrame ?? 16) / 1000); });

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
    trainSpeed.set(withTiming(IDLE_SPEED, { duration: OPEN_MS * 2 }));
    trainBlur.set(withTiming(IDLE_BLUR, { duration: OPEN_MS }));
    const t = setTimeout(() => { veil.set(0); morphRef.current = null; setMorph(null); busy.current = false; breatheIdle(); }, OPEN_MS);
    return () => clearTimeout(t);
  }, [m, veil, breatheIdle, trainSpeed, trainBlur]));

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
    trainSpeed.set(withTiming(0, { duration: OPEN_MS, easing: Easing.out(Easing.quad) }));
    trainBlur.set(withTiming(TRAIN_SOFT, { duration: OPEN_MS }));
    setTimeout(() => router.push(`/${app}`), OPEN_MS);
  };

  const Comp = FLOWER[flower];
  const side = Math.floor((width - 40 - 14) / 2); // every tile is a square, two to a row
  const size = side * 0.5;
  const bolt = size * 0.65;
  // Where a picture sits on its screen, and how small it is in its tile: scaled about its middle, with `at` moved to the tile centre.
  // Where Breathe and Thunderspace draw their icon.
  // The bolt fills its box more than the flower does, so 70% looks about the same size.
  const flowerSize = Math.min(width * 0.92, height * 0.44);
  const target = { breathe: flowerSize, thunderspace: flowerSize * 0.7 };
  const body = bodyScale(width, height);
  const SCENE: Record<Scene, { at: { x: number; y: number }; k0: number }> = {
    hearth: { at: { x: width / 2, y: height * 0.52 - width * 0.62 * 0.35 }, k0: side / (width * 0.62 * 1.2) },
    train: { at: { x: width / 2, y: height * 0.7 }, k0: side / 360 },
    scan: { at: { x: width / 2, y: height * 0.13 + 110 * body }, k0: (side * 0.9) / (222 * body) },
    tides: { at: { x: width / 2, y: height * 0.5 }, k0: side / (width * 0.9) },
    aurora: { at: { x: width / 2, y: height * 0.3 }, k0: side / (width * 0.9) },
    unload: { at: { x: width / 2, y: height * 0.4 }, k0: side / (width * 0.9) },
    focus: { at: { x: width / 2, y: height * 0.34 }, k0: (side * 0.9) / (width * 0.74) },
    ripples: { at: { x: width / 2, y: height * 0.45 }, k0: side / (width * 0.9) },
  };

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
    if (!morph || isScene(morph.app)) return {};
    const { icon, app } = morph;
    const end = target[app as 'breathe' | 'thunderspace'];
    return {
      left: interpolate(m.value, [0, 1], [icon.x + icon.w / 2, width / 2]) - end / 2,
      top: interpolate(m.value, [0, 1], [icon.y + icon.h / 2, height * 0.395]) - end / 2,
      width: end,
      height: end,
      transform: [{ scale: interpolate(m.value, [0, 1], [icon.w / end, 1]) }],
    };
  });
  const scene = useAnimatedStyle(() => {
    if (!morph || !isScene(morph.app)) return {};
    const { at, k0 } = SCENE[morph.app as Scene];
    const k = interpolate(m.value, [0, 1], [k0, 1]);
    const qx = interpolate(m.value, [0, 1], [morph.icon.x + morph.icon.w / 2, at.x]);
    const qy = interpolate(m.value, [0, 1], [morph.icon.y + morph.icon.h / 2, at.y]);
    return { transform: [{ translateX: qx - width / 2 - k * (at.x - width / 2) }, { translateY: qy - height / 2 - k * (at.y - height / 2) }, { scale: k }] };
  });
  const rest = useAnimatedStyle(() => ({ opacity: 1 - m.value }));
  const veiled = useAnimatedStyle(() => ({ opacity: veil.value }));

  // `flat`: only the content, to draw inside a canvas of the tile's size, which is much cheaper than a full-screen canvas per tile
  const art = (app: Scene, flat = false) => {
    switch (app) {
      case 'hearth': return <HearthArt flat={flat} t={clock} burn={embers} width={width} height={height} />;
      case 'train': return <TrainArt flat={flat} t={clock} speed={trainSpeed} pos={trainPos} blur={trainBlur} width={width} height={height} />;
      case 'scan': return <BodyArt flat={flat} width={width} height={height} />;
      case 'tides': return <TidesArt flat={flat} t={clock} swell={swell} width={width} height={height} />;
      case 'aurora': return <AuroraArt flat={flat} t={clock} fx={middle} fy={faraway} width={width} height={height} />;
      case 'unload': return <UnloadArt flat={flat} t={clock} width={width} height={height} />;
      case 'focus': return <FocusArt flat={flat} fill={still} color={MINT} width={width} height={height} />;
      case 'ripples': return <RipplesArt flat={flat} width={width} height={height} />;
    }
  };
  // a small view of the picture, moved and scaled so the interesting part fills the tile
  const mini = (app: Scene) => {
    const { at, k0 } = SCENE[app];
    const inner = side - 2;
    return (
      <Canvas pointerEvents="none" style={[s.abs, { left: 0, top: 0, width: inner, height: inner }]}>
        <Group transform={[{ translateX: inner / 2 - k0 * at.x }, { translateY: inner / 2 - k0 * at.y }, { scale: k0 }]}>
          {art(app, true)}
        </Group>
      </Canvas>
    );
  };
  const tile = (app: App, name: string, icon: React.ReactNode) => (
    <Pressable onPress={() => open(app)} style={{ width: side, height: side }} accessibilityRole="button" accessibilityLabel={name}>
      <View ref={(v) => { boxes.current[app] = v; }} style={[s.box, { flex: 1 }]} collapsable={false}>
        <View ref={(v) => { icons.current[app] = v; }} collapsable={false} pointerEvents="none" style={isScene(app) ? StyleSheet.absoluteFill : undefined}>
          {icon}
        </View>
        <Text style={[s.name, isScene(app) && s.overlay]}>{name}</Text>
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
          {SCENES.map((app) => <Fragment key={app}>{tile(app, NAMES[app], shown ? mini(app) : null)}</Fragment>)}
        </ScrollView>
      </Animated.View>
      {/* The sub-app's own texts lie exactly over the ones in here. */}
      {morph && (
        <Animated.View style={[StyleSheet.absoluteFill, veiled]} pointerEvents="none">
          <Animated.View pointerEvents="none" style={[s.abs, s.sheet, sheet]}>
            <Animated.View style={[s.abs, { width, height }, fixed]}>
              {isScene(morph.app) && (
                <Animated.View style={[s.abs, { left: 0, top: 0, width, height }, scene]}>{art(morph.app as Scene)}</Animated.View>
              )}
              {/* the name stays centred on the tile it belongs to, not on the screen */}
              <Animated.View style={[s.line, { left: morph.box.x, right: width - morph.box.x - morph.box.w, top: isScene(morph.app) ? morph.icon.y + morph.icon.h - 30 : morph.icon.y + morph.icon.h + 8 }, leaving]}>
                <Text style={[s.name, isScene(morph.app) && s.overlay]}>{NAMES[morph.app]}</Text>
              </Animated.View>
              {isScene(morph.app) ? null : morph.app === 'breathe' ? (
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
          {!isScene(morph.app) && (
            <Animated.View pointerEvents="none" style={[s.abs, flying]}>
              {morph.app === 'breathe'
                ? <Comp progress={progress} twist={twist} size={target.breathe} />
                : <Bolt size={target.thunderspace} />}
            </Animated.View>
          )}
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
  overlay: { position: 'absolute', bottom: 8, textShadowColor: '#000', textShadowRadius: 6 },
  abs: { position: 'absolute' },
  sheet: { overflow: 'hidden', borderWidth: 1 },
  line: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: { position: 'absolute', left: 20, right: 20 },
  barSpace: { height: 36 },
  title: { color: '#f5f5f7', fontSize: 24, fontWeight: '600' },
  hint: { color: '#8e8e93', fontSize: 14 },
});