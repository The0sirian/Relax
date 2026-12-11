import { makeMutable } from 'react-native-reanimated';

// The start screen draws the only flower and bolt. The sub-apps are see-through and sit on top,
// so the icon never has to be swapped for a copy. Breathe drives the flower through these.
export const progress = makeMutable(0.7); // 1 open, 0 dot
export const twist = makeMutable(0); // 0 settings showing, 1 session running

// Thunderspace drives the bolt (and the line under it) through these.
export const live = makeMutable(0); // 1 while the storm plays
export const strike = makeMutable(0); // brightness of the lightning right now