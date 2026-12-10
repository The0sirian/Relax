import { useEffect } from 'react';
import { makeMutable } from 'react-native-reanimated';

// The sub-apps are see-through and sit on top of the start screen, which supplies their backdrop.
// This is the opacity of the start screen's copy of the icon and texts: it stays until the
// sub-app has drawn its own, so nothing ever blinks.
export const handoff = makeMutable(1);

export function useTakeOver() {
  useEffect(() => {
    const t = setTimeout(() => handoff.set(0), 200);
    return () => clearTimeout(t);
  }, []);
}