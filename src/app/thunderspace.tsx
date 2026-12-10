import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bolt } from '@/Bolt';
import { handoff, useTakeOver } from '@/handoff';
import { TopBar } from '@/TopBar';

const between = (a: number, b: number) => a + Math.random() * (b - a);

export default function Thunderspace() {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [playing, setPlaying] = useState(false);
  // shortcut: the recording is not made as a loop, crossfade two players if the seam is audible
  const rain = useAudioPlayer(require('../../assets/sounds/rain.mp3'));
  const clap1 = useAudioPlayer(require('../../assets/sounds/thunder1.mp3'));
  const clap2 = useAudioPlayer(require('../../assets/sounds/thunder2.mp3'));
  const clap3 = useAudioPlayer(require('../../assets/sounds/thunder3.mp3'));
  useTakeOver();

  useEffect(() => {
    if (!playing) return;
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true });
    Object.assign(rain, { loop: true });
    rain.play();
    const claps = [clap1, clap2, clap3];
    let timer: ReturnType<typeof setTimeout>;
    const strike = () => {
      const clap = claps[Math.floor(Math.random() * claps.length)];
      Object.assign(clap, { volume: between(0.5, 1) }); // near and far
      clap.seekTo(0);
      clap.play();
      timer = setTimeout(strike, between(10000, 35000));
    };
    timer = setTimeout(strike, between(3000, 8000));
    return () => {
      clearTimeout(timer);
      try {
        [rain, ...claps].forEach((p) => p.pause());
      } catch {
        // leaving the screen may release the players before this runs
      }
    };
  }, [playing, rain, clap1, clap2, clap3]);

  const goHome = () => {
    setPlaying(false);
    handoff.set(1);
    setTimeout(() => router.back(), 60);
  };

  return (
    <View style={s.screen}>
      <View style={[s.top, { top: insets.top }]}><TopBar onHome={goHome} /></View>
      <View style={[s.center, { top: height * 0.395 - 48 }]}>
        <Pressable onPress={() => setPlaying((p) => !p)} style={s.bolt} accessibilityRole="button"
          accessibilityLabel={playing ? 'Stop rain and thunder' : 'Start rain and thunder'}>
          <Bolt size={96} />
        </Pressable>
        <Text style={s.title}>Thunderspace</Text>
        <Text style={s.note}>Touch the bolt to {playing ? 'stop' : 'start'}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  top: { position: 'absolute', left: 20, right: 20 },
  center: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 14 },
  bolt: { width: 96, height: 96 },
  title: { color: '#f5f5f7', fontSize: 24, fontWeight: '600' },
  note: { color: '#8e8e93', fontSize: 14 },
});