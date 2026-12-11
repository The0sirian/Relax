import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import { type ReactNode, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TopBar } from '@/TopBar';

import { useFade, type useLamps } from './hooks';

export const MINT = '#24dfb2';

export function Pills<V extends string | number>({ options, value, onPick }: {
  options: { value: V; label: string }[]; value: V; onPick: (v: V) => void;
}) {
  return (
    <View style={s.pills}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onPick(o.value)} style={[s.pill, o.value === value && s.on]}
          accessibilityRole="button" accessibilityState={{ selected: o.value === value }}>
          <Text style={[s.pillText, o.value === value && { color: '#000' }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Round({ icon, label, on, onPress, onLongPress }: { icon: SFSymbol; label: string; on: boolean; onPress: () => void; onLongPress?: () => void }) {
  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} style={[s.round, on && s.on]} accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{ selected: on }}>
      <SymbolView name={icon} size={24} tintColor={on ? '#000' : '#8e8e93'} />
    </Pressable>
  );
}

// Switches the room lights of this sub-app on or off. Which lamps is chosen with the gear (it opens the picker if none is chosen yet).
export function LampButton({ lamps, title }: { lamps: ReturnType<typeof useLamps>; title: string }) {
  const choose = () => router.push({ pathname: '/lights', params: { app: lamps.app, title } });
  return (
    <Round icon={lamps.on ? 'lightbulb.fill' : 'lightbulb.slash'} label="Use the room lights" on={lamps.on}
      onPress={lamps.linked ? lamps.toggle : choose} />
  );
}

// What every new sub-app looks like: its drawing behind, a title, and the choices at the bottom.
// Touching the drawing starts and stops (unless the sub-app uses touch itself).
export function Screen({ title, hint, art, running, onToggle, lamps, controls, buttons, fades = true }: {
  title: string; hint: string; art: ReactNode; running: boolean; onToggle: () => void;
  lamps?: ReturnType<typeof useLamps>; controls?: ReactNode; buttons?: ReactNode; fades?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { style, wake, isAwake } = useFade(fades && running);
  useEffect(() => {
    if (!running) return;
    activateKeepAwakeAsync(title);
    return () => { deactivateKeepAwake(title); };
  }, [running, title]);
  return (
    <View style={s.screen}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">{art}</View>
      <Pressable style={s.touch} onPress={() => { if (fades && running && !isAwake()) wake(); else onToggle(); }} accessibilityRole="button"
        accessibilityLabel={running ? `Stop ${title}` : `Start ${title}`} />
      <View style={[s.top, { top: insets.top }]}><TopBar onHome={() => router.back()} app={lamps?.app} title={title} /></View>
      <Animated.View style={[s.panel, { bottom: insets.bottom + 20 }, style]}>
        <Text style={s.title}>{title}</Text>
        <Text style={s.hint}>{hint}</Text>
        {controls}
        <View style={s.buttons}>
          {lamps && <LampButton lamps={lamps} title={title} />}
          {buttons}
        </View>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  touch: { position: 'absolute', left: 0, right: 0, top: '14%', height: '48%' },
  top: { position: 'absolute', left: 20, right: 20 },
  panel: { position: 'absolute', left: 24, right: 24, alignItems: 'center' },
  title: { color: '#f5f5f7', fontSize: 24, fontWeight: '600' },
  hint: { color: '#8e8e93', fontSize: 14, marginTop: 6, marginBottom: 16, textAlign: 'center' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 8 },
  pill: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 18, backgroundColor: '#1c1c1e' },
  pillText: { color: '#f5f5f7', fontSize: 14, fontWeight: '600' },
  buttons: { flexDirection: 'row', gap: 20, marginTop: 10 },
  round: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#1c1c1e', alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: MINT },
});
