// The recordings with rain and thunder in one, each with the claps marked in tools/thunder-marker.html.
export const STORMS = [
  { id: 'home', name: 'Home', sound: require('../assets/sounds/storms/home.m4a'), claps: require('../assets/sounds/storms/home.claps.json').claps },
  { id: 'village', name: 'Village', sound: require('../assets/sounds/storms/village.m4a'), claps: require('../assets/sounds/storms/village.claps.json').claps },
  { id: 'mountain', name: 'Mountain', sound: require('../assets/sounds/storms/mountain.m4a'), claps: require('../assets/sounds/storms/mountain.claps.json').claps },
  { id: 'heavy-storm', name: 'Heavy Storm', sound: require('../assets/sounds/storms/heavy-storm.m4a'), claps: require('../assets/sounds/storms/heavy-storm.claps.json').claps },
  { id: 'lakehouse', name: 'Lakehouse', sound: require('../assets/sounds/storms/lakehouse.m4a'), claps: require('../assets/sounds/storms/lakehouse.claps.json').claps },
] as { id: string; name: string; sound: number; claps: { t: number; strength: number }[] }[];
