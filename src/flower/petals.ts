// Six petal centres (offsets from the middle) and radius, from flower.svg (1000 by 1000 box).
export const PETAL_RADIUS = 149.3;
export const PETALS: { x: number; y: number }[] = [
  { x: -73.3, y: -154.3 },
  { x: 71.4, y: -155.4 },
  { x: -71.4, y: 96.3 },
  { x: -144.7, y: -28.5 },
  { x: 144.7, y: -30.6 },
  { x: 73.3, y: 95.3 },
];
// Farthest edge of the open flower from the middle, used to size the box.
export const FLOWER_EXTENT = 340;
