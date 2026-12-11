import Slider from '@react-native-community/slider';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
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
import { OFTEN, burst, isShake, lightLag, timing } from '@/storm';
import { TopBar } from '@/TopBar';

const MINT = '#24dfb2';
// How far into each recording the clap actually hits (measured).
const HITS_MS = [800, 1350, 1200];

const between = (a: number, b: number) => a + Math.random() * (b - a);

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

  // shortcut: the recording is not made as a loop, crossfade two players if the seam is audible
  const rain = useAudioPlayer(require('../../assets/sounds/rain.mp3'));
  const clap1 = useAudioPlayer(require('../../assets/sounds/thunder1.mp3'));
  const clap2 = useAudioPlayer(require('../../assets/sounds/thunder2.mp3'));
  const clap3 = useAudioPlayer(require('../../assets/sounds/thunder3.mp3'));

  useEffect(() => {
    if (!playing) return;
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true });
    Object.assign(rain, { loop: true });
    rain.play();
    live.set(withTiming(1, { duration: 600 }));
    const claps = [clap1, clap2, clap3];
    let stopped = false;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (ms: number, fn: () => void) => {
      const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
      timers.add(t);
    };

    const thunder = () => {
      const n = Math.floor(Math.random() * claps.length);
      const volume = between(0.5, 1); // near and far
      const when = timing(volume, HITS_MS[n]);
      const pulses = burst(volume);
      // an AirPlay speaker plays late, so everything that lights up waits for it
      const lag = lightLag(speakerDelayMs(), setRef.current.trim);
      later(when.sound, () => {
        Object.assign(claps[n], { volume: 0.4 + 0.6 * volume }); // far ones must still be heard over the rain
        // A finished clip sits at its end: play only once it has rewound, or nothing is heard.
        claps[n].seekTo(0).then(() => { if (!stopped) claps[n].play(); }, () => {});
      });
      later(when.flash - 300 + lag, () => {
        const now = setRef.current;
        // a light that cannot be reached must not disturb the rain
        if (now.flashes && now.url && now.token) flash(now, pickLights(now.lights, volume), fetch, pulses).catch(() => {});
      });
      later(when.flash + lag, () => {
        const steps = (peak: number) => pulses.flatMap((p) => [
          withTiming(peak, { duration: 40 }),
          withTiming(0, { duration: p.on + p.off - 40 }),
        ]);
        strike.set(withSequence(...steps(0.4 + 0.6 * volume)));
        if (setRef.current.screen) white.set(withSequence(...steps(volume * 0.9)));
      });
      const [min, max] = OFTEN[setRef.current.often].gap;
      later(between(min, max) * 1000, thunder);
    };
    later(between(2000, 5000), thunder);

    return () => {
      stopped = true;
      timers.forEach(clearTimeout);
      live.set(withTiming(0, { duration: 600 }));
      strike.set(0);
      white.set(0);
      const now = setRef.current;
      if (now.url && now.token) settle(now).catch(() => {});
      try {
        [rain, ...claps].forEach((p) => p.pause());
      } catch {
        // leaving the screen may release the players before this runs
      }
    };
  }, [playing, rain, clap1, clap2, clap3, white]);

  // While it plays, the controls fade to almost nothing. A real shake brings them back for a while.
  const dim = useSharedValue(1);
  const dimStyle = useAnimatedStyle(() => ({ opacity: dim.value }));
  const [woke, setWoke] = useState(0); // when the controls were last asked for; 0 = not since starting
  const wake = () => setWoke(Date.now());
  useEffect(() => {
    const fade = withTiming(0.1, { duration: 2000 });
    if (!playing) dim.set(withTiming(1, { duration: 300 }));
    else if (!woke) dim.set(fade);
    else dim.set(withSequence(withTiming(1, { duration: 300 }), withDelay(6000, fade)));
  }, [playing, woke, dim]);
  useEffect(() => {
    if (!playing) return;
    Accelerometer.setUpdateInterval(100);
    const sensor = Accelerometer.addListener((a) => { if (isShake(a)) setWoke(Date.now()); });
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

  const goHome = () => {
    setPlaying(false);
    router.back();
  };

  const round = (on: boolean, name: 'bolt.fill' | 'bolt.slash' | 'iphone', label: string, press: () => void) => (
    <Pressable onPress={press} style={[s.round, on && s.roundOn]} accessibilityRole="button"
      accessibilityLabel={label} accessibilityState={{ selected: on }}>
      <SymbolView name={name} size={24} tintColor={on ? '#000' : '#8e8e93'} />
    </Pressable>
  );

  return (
    <View style={s.screen}>
      <View style={[s.top, { top: insets.top }]}><TopBar onHome={goHome} /></View>
      {/* the bolt and the line under it are drawn by the start screen underneath */}
      <Pressable onPress={() => { setWoke(0); setPlaying((p) => !p); }} accessibilityRole="button"
        style={{ position: 'absolute', top: height * 0.395 - bolt / 2, left: (width - bolt) / 2, width: bolt, height: bolt }}
        accessibilityLabel={playing ? 'Stop rain and thunder' : 'Start rain and thunder'} />
      <Animated.View style={[s.panel, { bottom: insets.bottom + 20 }, dimStyle]}>
        <Text style={s.value}>Thunder: {OFTEN[set.often].name}</Text>
        <Slider style={s.slider} minimumValue={0} maximumValue={OFTEN.length - 1} step={1} value={set.often}
          minimumTrackTintColor={MINT} maximumTrackTintColor="#2c2c2e" thumbTintColor="#f5f5f7"
          onValueChange={(often) => { if (often !== set.often) { Haptics.selectionAsync(); change({ often }); } }} />
        {AirPlayButton && (
          <>
            <Text style={[s.value, { marginTop: 10 }]}>Light delay: auto {set.trim < 0 ? '' : '+'}{set.trim.toFixed(1)} s</Text>
            <Slider style={s.slider} minimumValue={-2} maximumValue={3} step={0.1} value={set.trim}
              minimumTrackTintColor={MINT} maximumTrackTintColor="#2c2c2e" thumbTintColor="#f5f5f7"
              onValueChange={(v) => { setSet({ ...set, trim: Math.round(v * 10) / 10 }); if (playing) wake(); }}
              onSlidingComplete={(v) => change({ trim: Math.round(v * 10) / 10 })} />
          </>
        )}
        <View style={s.buttons}>
          {/* not set up yet: the bolt opens the setup, otherwise it switches the lights on and off */}
          {round(lightsOn, lightsOn ? 'bolt.fill' : 'bolt.slash', 'Flash the room lights',
            () => (linked ? change({ flashes: !set.flashes }) : router.push('/lights')))}
          {round(set.screen, 'iphone', 'Flash the phone screen', () => change({ screen: !set.screen }))}
          {AirPlayButton && (
            <View style={s.round} accessibilityLabel="Choose speakers">
              <AirPlayButton style={{ width: 56, height: 56 }} />
            </View>
          )}
        </View>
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
  buttons: { flexDirection: 'row', gap: 20, marginTop: 18 },
  round: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#1c1c1e', alignItems: 'center', justifyContent: 'center' },
  roundOn: { backgroundColor: MINT },
  white: { backgroundColor: '#fff' },
});