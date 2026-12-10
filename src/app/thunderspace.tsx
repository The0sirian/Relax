import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TopBar } from '@/TopBar';

const between = (a: number, b: number) => a + Math.random() * (b - a);

export default function Thunderspace() {
  const { width, height } = useWindowDimensions();
  // Same place and size as on the start screen, which draws the bolt.
  const flowerSize = Math.min(width * 0.92, height * 0.44);
  const bolt = flowerSize * 0.7;
  const insets = useSafeAreaInsets();
  const [playing, setPlaying] = useState(false);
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
    router.back();
  };

  return (
    <View style={s.screen}>
      <View style={[s.top, { top: insets.top }]}><TopBar onHome={goHome} /></View>
      {/* the bolt itself is drawn by the start screen underneath */}
      <Pressable onPress={() => setPlaying((p) => !p)} accessibilityRole="button"
        style={{ position: 'absolute', top: height * 0.395 - bolt / 2, left: (width - bolt) / 2, width: bolt, height: bolt }}
        accessibilityLabel={playing ? 'Stop rain and thunder' : 'Start rain and thunder'} />
      <View pointerEvents="none" style={[s.center, { top: height * 0.395 + flowerSize / 2 + 4 }]}>
        <Text style={s.title}>Thunderspace</Text>
        <Text style={s.note}>Touch the bolt to {playing ? 'stop' : 'start'}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  top: { position: 'absolute', left: 20, right: 20 },
  center: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 8 },
  title: { color: '#f5f5f7', fontSize: 24, fontWeight: '600' },
  note: { color: '#8e8e93', fontSize: 14 },
});