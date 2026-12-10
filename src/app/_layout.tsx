import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#000' }, animation: 'fade' }}>
        {/* The start screen animates into and out of these itself. */}
        <Stack.Screen name="breathe" options={{ animation: 'none' }} />
        <Stack.Screen name="thunderspace" options={{ animation: 'none' }} />
      </Stack>
    </>
  );
}
