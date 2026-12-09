const MIN_GAP = 5; // ms, two taps closer than this blur together

// Tap offsets (ms) inside one in or out phase: first at 0, last on phaseMs.
// The gap starts tiny (a dense flutter) and stays small for a while, then opens
// up fast near the end: gap(s) = startGap + (endGap - startGap) * s^2, s = 0..1.
export function tapTimes(phaseMs: number, startGap = 80, endGap = 1500): number[] {
  if (phaseMs <= 0) return [];
  if (phaseMs < MIN_GAP) return [0];
  if (phaseMs < 600) return even(phaseMs);
  endGap = Math.min(endGap, phaseMs / 4); // short phases end on a shorter gap

  const raw = [0];
  let t = 0;
  for (;;) {
    const s = t / phaseMs;
    t += startGap + (endGap - startGap) * s * s;
    if (t >= phaseMs) break;
    raw.push(t);
  }
  // t is the first tap past the end: squeeze everything so that one lands exactly on phaseMs.
  const k = phaseMs / t;
  return [...raw.map((v) => v * k), phaseMs];
}

function even(phaseMs: number): number[] {
  const n = Math.max(1, Math.round(phaseMs / 400)); // number of gaps
  return Array.from({ length: n + 1 }, (_, k) => (phaseMs * k) / n);
}
