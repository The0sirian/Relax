import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

// Home on the left (inside a sub-app), settings on the right.
export function TopBar({ onHome }: { onHome?: () => void }) {
  return (
    <View style={s.bar}>
      {onHome ? (
        <Pressable onPress={onHome} style={s.btn} hitSlop={8} accessibilityRole="button" accessibilityLabel="Home">
          <SymbolView name="house" size={20} tintColor="#8e8e93" />
        </Pressable>
      ) : <View style={s.btn} />}
      <Pressable onPress={() => router.push('/settings')} style={s.btn} hitSlop={8} accessibilityRole="button" accessibilityLabel="Settings">
        <SymbolView name="gearshape" size={20} tintColor="#8e8e93" />
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', height: 36 },
  btn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
});