// Work and rest take turns. All from the time passed, so a sleeping phone does not slow it down.
export function focusAt(elapsed: number, work: number, rest: number) {
  const round = (work + rest) * 60000;
  const at = Math.max(0, elapsed) % round;
  const working = at < work * 60000;
  const total = (working ? work : rest) * 60000;
  const left = working ? total - at : round - at;
  return { working, left, done: 1 - left / total, rounds: Math.floor(Math.max(0, elapsed) / round) };
}
export const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
