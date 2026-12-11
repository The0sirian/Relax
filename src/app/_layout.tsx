import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

const seeThrough = { presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } } as const;

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#000' }, animation: 'fade' }}>
        {/* The start screen animates into and out of these itself, and stays visible behind them. */}
        <Stack.Screen name="breathe" options={seeThrough} />
        <Stack.Screen name="thunderspace" options={seeThrough} />
        {/* no swipe down to close: dragging the lamp order would close it */}
        <Stack.Screen name="lights" options={{ gestureEnabled: false }} />
      </Stack>
    </>
  );
}
