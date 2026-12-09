const MIN_GAP = 5; // ms, two taps closer than this blur together

// Tap offsets (ms) inside one in or out phase: first at 0, last on phaseMs.
// Gaps grow by a fixed factor from startGap toward endGap.
export function tapTimes(phaseMs: number, startGap = 200, endGap = 2000): number[] {
  if (phaseMs <= 0) return [];
  if (phaseMs < MIN_GAP) return [0];
  if (phaseMs < startGap + endGap) return even(phaseMs);

  // Integer tap count n; the ratio r is solved so the gaps add up to phaseMs.
  // Pick the n whose last gap lands closest to endGap.
  const sumFor = (n: number, r: number) => (startGap * (Math.pow(r, n - 1) - 1)) / (r - 1);
  let best: { n: number; r: number; off: number } | null = null;
  const maxN = Math.min(2000, Math.floor(phaseMs / startGap));
  for (let n = 3; n <= maxN; n++) {
    let lo = 1.0000001, hi = 50;
    if (sumFor(n, lo) > phaseMs || sumFor(n, hi) < phaseMs) continue;
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (sumFor(n, mid) < phaseMs) lo = mid; else hi = mid;
    }
    const r = (lo + hi) / 2;
    const off = Math.abs(Math.log((startGap * Math.pow(r, n - 2)) / endGap));
    if (!best || off < best.off) best = { n, r, off };
  }
  if (!best) return even(phaseMs);

  const out = [0];
  let t = 0;
  for (let k = 0; k < best.n - 2; k++) { t += startGap * Math.pow(best.r, k); out.push(t); }
  out.push(phaseMs);
  return out;
}

function even(phaseMs: number): number[] {
  const n = Math.max(1, Math.round(phaseMs / 400)); // number of gaps
  return Array.from({ length: n + 1 }, (_, k) => (phaseMs * k) / n);
}
