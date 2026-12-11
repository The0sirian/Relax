import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

export const FADE_IN_MS = 3000;
export const FADE_OUT_MS = 2000;

// Calls `step` with 0..1 over `ms`.
export function ramp(ms: number, step: (x: number) => void, done?: () => void) {
  const start = Date.now();
  const timer = setInterval(() => {
    const x = Math.min((Date.now() - start) / ms, 1);
    step(x);
    if (x < 1) return;
    clearInterval(timer);
    done?.();
  }, 50);
  return timer;
}
export const setVolume = (player: AudioPlayer, volume: number) => Object.assign(player, { volume });
export const playInSilentMode = () => setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true });

// A sound that repeats until stopped and fades at both ends. The files are cut so the repeat is not heard.
// Players live as long as the app, so the fade out still happens after leaving the screen.
const made = new Map<number, ReturnType<typeof make>>();
function make(source: number) {
  const player = createAudioPlayer(source);
  let timer: ReturnType<typeof setInterval> | undefined;
  return {
    player,
    start(volume = 1) {
      clearInterval(timer);
      playInSilentMode();
      Object.assign(player, { loop: true, volume: 0 });
      player.play();
      timer = ramp(FADE_IN_MS, (x) => setVolume(player, x * volume));
    },
    stop() {
      clearInterval(timer);
      const from = player.volume;
      timer = ramp(FADE_OUT_MS, (x) => setVolume(player, from * (1 - x)), () => player.pause());
    },
  };
}
export function loopOf(source: number) {
  let loop = made.get(source);
  if (!loop) made.set(source, (loop = make(source)));
  return loop;
}

// A short sound that can start again before it has finished: a few players take turns.
const pools = new Map<number, { players: AudioPlayer[]; next: number }>();
export function ping(source: number, volume = 1, voices = 3) {
  let pool = pools.get(source);
  if (!pool) pools.set(source, (pool = { players: Array.from({ length: voices }, () => createAudioPlayer(source)), next: 0 }));
  const player = pool.players[pool.next++ % pool.players.length];
  setVolume(player, volume);
  player.seekTo(0).then(() => player.play(), () => player.play());
}
