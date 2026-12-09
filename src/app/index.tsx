import { useEffect } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Easing, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { Flower } from '@/flower/Flower';

export default function Home() {
  const { width } = useWindowDimensions();
  const progress = useSharedValue(0);
  useEffect(() => {
    // temporary look check
    progress.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 4000, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
    );
  }, [progress]);
  return (
    <View style={{ flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' }}>
      <Flower progress={progress} size={width * 0.9} />
    </View>
  );
}
