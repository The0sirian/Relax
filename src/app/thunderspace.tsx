import Slider from '@react-native-community/slider';
import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { Accelerometer } from 'expo-sensors';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AirPlayButton, speakerDelayMs } from '@/airplay';
import { live, strike } from '@/art';
import { type HaSettings, NO_HA, loadHa, saveHa } from '@/ha';
import { flash, pickLights, settle } from '@/haCore';
import { FADE, burst, cloud, cloudLamps, crossfade, dueClaps, isShake, lightLag, loudness } from '@/storm';
import { FADE_IN_MS, FADE_OUT_MS, ramp, setVolume } from '@/sound';
import { STORMS } from '@/storms';
import { TopBar } from '@/TopBar';

const MINT = '#24dfb2';
// The players live as long as the app, so the sound can still fade out after leaving the screen.
// Two players per recording, so one can take over from the other. Made when first chosen.
const pairs = new Map<string, [AudioPlayer, AudioPlayer]>();
function pairOf(id: string, sound: number) {
  let pair = pairs.get(id);
  if (!pair) pairs.set(id, (pair = [createAudioPlayer(sound), createAudioPlayer(sound)]));
  return pair;
}

let fadingOut: ReturnType<typeof setInterval> | undefined;

export default function Thunderspace() {
  const { width, height } = useWindowDimensions();
  // Same place and size as on the start screen, which draws the bolt.
  const bolt = Math.min(width * 0.92, height * 0.44) * 0.7;
  const insets = useSafeAreaInsets();
  const [playing, setPlaying] = useState(false);
  const [set, setSet] = useState<HaSettings>(NO_HA);
  const setRef = useRef(set); // read at strike time, so changing a setting does not restart the rain
  useEffect(() => { setRef.current = set; }, [set]);
  useFocusEffect(useCallback(() => { loadHa().then(setSet); }, []));
  const white = useSharedValue(0); // the phone screen's own lightning
  const whiteStyle = useAnimatedStyle(() => ({ opacity: white.value }));

  // load the chosen recording before it is asked to play
  useEffect(() => {
    const chosen = STORMS.find((t) => t.id === set.storm);
    if (chosen) pairOf(chosen.id, chosen.sound);
  }, [set.storm]);

  const nearEnd = useRef(false); // testing: start the storm just before it loops

  useEffect(() => {
    if (!playing) return;
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true });
    live.set(withTiming(1, { duration: 600 }));
    const chosen = STORMS.find((t) => t.id === setRef.current.storm) ?? STORMS[0];
    const [stormA, stormB] = pairOf(chosen.id, chosen.sound);
    const all = [...pairs.values()].flat();
    clearInterval(fadingOut); // started again while the last session was still fading
    all.forEach((p) => p.pause());
    let master = 0; // the fade in; every volume is multiplied by it
    let stopped = false;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (ms: number, fn: () => void) => {
      const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
      timers.add(t);
    };

    // an AirPlay speaker plays late, so everything that lights up waits for it
    const speakerLag = () => lightLag(speakerDelayMs(), setRef.current.trim);

    // Lights for one clap: `ms` until the screen flashes, the real lights get 300 ms head start.
    const lightUp = (volume: number, ms: number) => {
      const pulses = burst(volume);
      later(Math.max(0, ms - 300), () => {
        const now = setRef.current;
        // a light that cannot be reached must not disturb the rain
        if (!(now.flashes && now.url && now.token)) return;
        // in the cloud the flicker jumps between two or three lamps, otherwise a few flicker together
        const lamps = now.cloud ? cloudLamps(now.lights) : pickLights(now.lights, volume);
        flash(now, lamps, fetch, now.cloud ? cloud(lamps, volume) : pulses).catch(() => {});
      });
      later(ms, () => {
        const steps = (peak: number) => pulses.flatMap((p) => [
          withTiming(peak, { duration: 40 }),
          withTiming(0, { duration: p.on + p.off - 40 }),
        ]);
        strike.set(withSequence(...steps(0.4 + 0.6 * volume)));
        if (setRef.current.screen) white.set(withSequence(...steps(volume * 0.9)));
      });
    };

    // The recording has its own thunder: follow its position, flash at the marked claps,
    // and let the second player take over just before the end.
    let current = stormA, next = stormB;
    let round = 0, seen = 0, fading = false;
    const follow = () => {
      const length = current.duration;
      if (!(length > FADE * 2)) return; // not loaded yet
      const period = length - FADE;
      const at = current.currentTime;
      if (!fading && at >= period) {
        fading = true;
        setVolume(next, 0);
        const incoming = next;
        incoming.seekTo(0).then(() => { if (!stopped) incoming.play(); }, () => {});
      }
      if (fading) {
        const v = crossfade((at - period) / FADE);
        setVolume(current, v.out * master);
        setVolume(next, v.in * master);
        // the old one is done: swap them
        if (at >= length - 0.15) {
          current.pause();
          setVolume(next, master);
          [current, next] = [next, current];
          round++;
          fading = false;
          return;
        }
      }
      const now = round * period + at;
      if (now <= seen) return;
      const lag = speakerLag() / 1000;
      for (const c of dueClaps(chosen.claps, seen, now, period, lag)) lightUp(loudness(c.strength), 300);
      seen = now;
    };

    let ticker: ReturnType<typeof setInterval> | undefined;
    let fadingIn: ReturnType<typeof setInterval> | undefined;
    setVolume(stormA, 0);
    // follow only once it has rewound: the old position would fire every clap before it at once
    const from = nearEnd.current ? Math.max(0, stormA.duration - FADE - 15) || 0 : 0;
    nearEnd.current = false;
    seen = from;
    const start = () => {
      if (stopped) return;
      stormA.play();
      fadingIn = ramp(FADE_IN_MS, (x) => { master = x; if (!fading) setVolume(current, x); });
      ticker = setInterval(follow, 100);
    };
    stormA.seekTo(from).then(start, start); // play even if a player that is still loading refuses to seek

    return () => {
      stopped = true;
      clearInterval(ticker);
      clearInterval(fadingIn);
      timers.forEach(clearTimeout);
      live.set(withTiming(0, { duration: 600 }));
      strike.set(0);
      white.set(0);
      const now = setRef.current;
      if (now.url && now.token) settle(now).catch(() => {});
      const from = all.map((p) => p.volume);
      fadingOut = ramp(FADE_OUT_MS, (x) => all.forEach((p, i) => setVolume(p, from[i] * (1 - x))),
        () => all.forEach((p) => p.pause()));
    };
  }, [playing, set.storm, white]);

  // While it plays, the controls fade to almost nothing. A real shake brings them back for a while.
  const dim = useSharedValue(1);
  const dimStyle = useAnimatedStyle(() => ({ opacity: dim.value }));
  const [woke, setWoke] = useState(0); // counts the times the controls were asked for; 0 = not since starting
  const wake = () => setWoke((n) => n + 1);
  useEffect(() => {
    const fade = withTiming(0.1, { duration: 2000 });
    if (!playing) dim.set(withTiming(1, { duration: 300 }));
    else if (!woke) dim.set(fade);
    else dim.set(withSequence(withTiming(1, { duration: 300 }), withDelay(6000, fade)));
  }, [playing, woke, dim]);
  useEffect(() => {
    if (!playing) return;
    Accelerometer.setUpdateInterval(100);
    const sensor = Accelerometer.addListener((a) => { if (isShake(a)) setWoke((n) => n + 1); });
    return () => sensor.remove();
  }, [playing]);

  // The screen can only flash while it is on.
  useEffect(() => {
    if (!(playing && set.screen)) return;
    activateKeepAwakeAsync('storm');
    return () => { deactivateKeepAwake('storm'); };
  }, [playing, set.screen]);

  const change = (patch: Partial<HaSettings>) => {
    if (playing) wake(); // do not fade while the controls are in use
    const next = { ...set, ...patch };
    setSet(next);
    saveHa(next);
  };

  const linked = !!(set.url && set.token && set.lights.length);
  const lightsOn = linked && set.flashes;

  // the controls fade in together with the picture the start screen fades in
  const arrived = useSharedValue(0);
  useEffect(() => { arrived.set(withTiming(1, { duration: 350 })); }, [arrived]);
  const intro = useAnimatedStyle(() => ({ opacity: arrived.value }));

  const goHome = () => {
    setPlaying(false);
    router.back();
  };

  // off, then flashes, then surrounded
  const nextLights = () => change(!set.flashes ? { flashes: true, cloud: false } : set.cloud ? { flashes: false } : { cloud: true });

  const round = (on: boolean, name: 'bolt.fill' | 'bolt.slash' | 'cloud.bolt.fill' | 'iphone', label: string, press: () => void) => (
    <Pressable onPress={press} style={[s.round, on && s.roundOn]} accessibilityRole="button"
      accessibilityLabel={label} accessibilityState={{ selected: on }}>
      <SymbolView name={name} size={24} tintColor={on ? '#000' : '#8e8e93'} />
    </Pressable>
  );

  return (
    <View style={s.screen}>
      <Animated.View style={[StyleSheet.absoluteFill, intro]} pointerEvents="box-none">
      <View style={[s.top, { top: insets.top }]}><TopBar onHome={goHome} app="storm" title="Thunderspace" /></View>
      {/* the bolt and the line under it are drawn by the start screen underneath */}
      <Pressable onPress={() => { setWoke(0); setPlaying((p) => !p); }} accessibilityRole="button"
        style={{ position: 'absolute', top: height * 0.395 - bolt / 2, left: (width - bolt) / 2, width: bolt, height: bolt }}
        accessibilityLabel={playing ? 'Stop rain and thunder' : 'Start rain and thunder'} />
      <Animated.View style={[s.panel, { bottom: insets.bottom + 20 }, dimStyle]}>
        <View style={s.pills}>
          {STORMS.map(({ id, name }) => (
            <Pressable key={id} onPress={() => change({ storm: id })} style={[s.pill, set.storm === id && s.roundOn]}
              accessibilityRole="button" accessibilityState={{ selected: set.storm === id }}>
              <Text style={[s.value, set.storm === id && { color: '#000' }]}>{name}</Text>
            </Pressable>
          ))}
        </View>
        {AirPlayButton && (
          <>
            <Text style={[s.value, { marginTop: 10 }]}>Light delay: auto {set.trim < 0 ? '' : '+'}{set.trim.toFixed(1)} s</Text>
            <Slider style={s.slider} minimumValue={-2} maximumValue={3} step={0.1} value={set.trim}
              minimumTrackTintColor={MINT} maximumTrackTintColor="#2c2c2e" thumbTintColor="#f5f5f7"
              onValueChange={(v) => { setSet({ ...set, trim: Math.round(v * 10) / 10 }); if (playing) wake(); }}
              onSlidingComplete={(v) => change({ trim: Math.round(v * 10) / 10 })} />
          </>
        )}
        {/* only while developing, never in a real build */}
        {__DEV__ && !playing && (
          <Pressable onPress={() => { nearEnd.current = true; setWoke(0); setPlaying(true); }} hitSlop={10} accessibilityRole="button">
            <Text style={[s.value, { color: MINT }]}>Test: start 15 s before the loop</Text>
          </Pressable>
        )}
        {/* the button has three states, so say which one it is in */}
        {linked && <Text style={s.mode}>Lights: {!set.flashes ? 'off' : set.cloud ? 'surrounded' : 'flashes'}</Text>}
        <View style={s.buttons}>
          {/* not set up yet: the bolt opens the setup, otherwise it switches the lights on and off */}
          {round(lightsOn, !lightsOn ? 'bolt.slash' : set.cloud ? 'cloud.bolt.fill' : 'bolt.fill',
            !lightsOn ? 'Room lights off' : set.cloud ? 'Room lights: surrounded' : 'Room lights: flashes',
            () => (linked ? nextLights() : router.push({ pathname: '/lights', params: { app: 'storm', title: 'Thunderspace' } })))}
          {round(set.screen, 'iphone', 'Flash the phone screen', () => change({ screen: !set.screen }))}
          {AirPlayButton && (
            <View style={s.round} accessibilityLabel="Choose speakers">
              <AirPlayButton style={{ width: 56, height: 56 }} />
            </View>
          )}
        </View>
      </Animated.View>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, s.white, whiteStyle]} />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  top: { position: 'absolute', left: 20, right: 20 },
  panel: { position: 'absolute', left: 24, right: 24, alignItems: 'center' },
  value: { color: '#f5f5f7', fontSize: 14, fontWeight: '600' },
  slider: { width: '100%', height: 32, marginTop: 6 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 16 },
  pill: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 18, backgroundColor: '#1c1c1e' },
  mode: { color: '#8e8e93', fontSize: 13, marginTop: 14 },
  buttons: { flexDirection: 'row', gap: 20, marginTop: 18 },
  round: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#1c1c1e', alignItems: 'center', justifyContent: 'center' },
  roundOn: { backgroundColor: MINT },
  white: { backgroundColor: '#fff' },
});