// Generates assets/sounds/chime.wav: two soft bell tones with a slow fade. Run once; the file is committed.
import { writeFileSync } from 'node:fs';

const rate = 44100, secs = 2.6, n = Math.floor(rate * secs);
const pcm = Buffer.alloc(n * 2);
for (let i = 0; i < n; i++) {
  const t = i / rate;
  const tone = (f, delay, gain) => (t < delay ? 0 : gain * Math.sin(2 * Math.PI * f * (t - delay)) * Math.exp(-1.6 * (t - delay)));
  const v = tone(659.25, 0, 0.5) + tone(987.77, 0.35, 0.35) + tone(1318.5, 0.35, 0.08);
  const attack = Math.min(1, t / 0.01);
  pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * attack)) * 32767 * 0.8), i * 2);
}
const h = Buffer.alloc(44);
h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8);
h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
writeFileSync(new URL('../assets/sounds/chime.wav', import.meta.url), Buffer.concat([h, pcm]));
