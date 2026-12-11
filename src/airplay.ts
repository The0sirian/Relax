import { requireNativeView, requireOptionalNativeModule } from 'expo';
import type { ComponentType } from 'react';
import type { ViewProps } from 'react-native';

// Our own native module: missing in Expo Go, where there is no AirPlay button.
const native = requireOptionalNativeModule<{ outputDelay: () => number }>('RelaxAudio');

export const AirPlayButton: ComponentType<ViewProps> | null = native ? requireNativeView('RelaxAudio') : null;

export const speakerDelayMs = () => Math.round((native?.outputDelay() ?? 0) * 1000);