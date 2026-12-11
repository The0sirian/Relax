// The body scan from toes to head. `spot` names the shapes that light up in the drawing.
export const SCAN = [
  { name: 'Your feet', spot: 'feet' },
  { name: 'Your lower legs', spot: 'shins' },
  { name: 'Your knees', spot: 'knees' },
  { name: 'Your thighs', spot: 'thighs' },
  { name: 'Your hips', spot: 'hips' },
  { name: 'Your belly', spot: 'belly' },
  { name: 'Your chest', spot: 'chest' },
  { name: 'Your hands', spot: 'hands' },
  { name: 'Your arms', spot: 'arms' },
  { name: 'Your shoulders', spot: 'shoulders' },
  { name: 'Your neck', spot: 'neck' },
  { name: 'Your face', spot: 'face' },
  { name: 'The top of your head', spot: 'crown' },
] as const;

// Which part is due after `elapsed` ms with `secs` seconds each; SCAN.length when it is over.
export const scanStep = (elapsed: number, secs: number) => Math.min(SCAN.length, Math.floor(Math.max(0, elapsed) / (secs * 1000)));
// The lamps go a step darker with every part.
export const scanBright = (step: number) => Math.round(55 - (52 * Math.min(step, SCAN.length - 1)) / (SCAN.length - 1));
