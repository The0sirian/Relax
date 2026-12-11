import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

// Home on the left (inside a sub-app), settings on the right. The gear opens the settings of that sub-app:
// Breathe its taps and animation, a sub-app with lamps its lamps, the start screen notifications and Home Assistant.
// A sub-app with nothing to set has no gear: pass `app="none"`.
export function TopBar({ onHome, homeStyle, app, title }: {
  onHome?: () => void; homeStyle?: AnimatedStyle<StyleProp<ViewStyle>>; app?: string; title?: string;
}) {
  const open = () => router.push(!app ? '/settings' : app === 'breathe' ? { pathname: '/settings', params: { app } }
    : { pathname: '/lights', params: { app, title } });
  return (
    <View style={s.bar}>
      {onHome ? (
        <Animated.View style={homeStyle}>
          <Pressable onPress={onHome} style={s.btn} hitSlop={8} accessibilityRole="button" accessibilityLabel="Home">
            <SymbolView name="house" size={20} tintColor="#8e8e93" />
          </Pressable>
        </Animated.View>
      ) : <View style={s.btn} />}
      {app === 'none' ? <View style={s.btn} /> : (
        <Pressable onPress={open} style={s.btn} hitSlop={8} accessibilityRole="button" accessibilityLabel="Settings">
          <SymbolView name="gearshape" size={20} tintColor="#8e8e93" />
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', height: 36 },
  btn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
});