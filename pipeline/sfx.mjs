// Synthesises the house sound effects (zero cost, our own work, so the license is ours: assets/audio/LICENSES.md).
// Short (<0.6 s), soft, and mixed well under the voice (editing-pacing.md §3). Run: node pipeline/sfx.mjs
import fs from "node:fs";

const SR = 48000;
function wav(samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + samples.length * 2, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), 44 + i * 2));
  return buf;
}
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const gen = (sec, f) => Array.from({ length: Math.round(SR * sec) }, (_, i) => f(i / SR, i));

const pop = (f0 = 900, f1 = 260) => { let ph = 0; return gen(0.12, (t, i) => { ph += (2 * Math.PI * (f0 * Math.exp(-t * 28) + f1)) / SR; return 0.55 * Math.sin(ph) * Math.exp(-t * 32) * Math.min(1, i / 60); }); };
function noiseSweep(sec, amp, from, to) {
  let lp = 0;
  return gen(sec, (t) => { const x = t / sec, a = from + (to - from) * Math.sin(Math.PI * x) ** 2; lp += a * (rnd() - lp); return amp * lp * Math.sin(Math.PI * x) ** 1.5; });
}
const tick = () => gen(0.045, (t) => 0.5 * Math.sin(2 * Math.PI * 1800 * t) * Math.exp(-t * 140));
const boing = () => { let ph = 0; return gen(0.42, (t) => { const f = 180 + 120 * Math.sin(2 * Math.PI * 11 * t) * Math.exp(-t * 4) + 140 * Math.exp(-t * 6); ph += (2 * Math.PI * f) / SR; return 0.5 * Math.sin(ph) * Math.exp(-t * 6) * Math.min(1, t * 400); }); };
const thud = () => { let ph = 0, lp = 0; return gen(0.3, (t) => { ph += (2 * Math.PI * (110 * Math.exp(-t * 9) + 45)) / SR; lp += 0.08 * (rnd() - lp); return (0.7 * Math.sin(ph) + 0.5 * lp * Math.exp(-t * 30)) * Math.exp(-t * 11); }); };
const chime = () => gen(0.6, (t) => [1318.5, 1975.5, 2637].reduce((s, f, k) => s + (0.22 / (k + 1)) * Math.sin(2 * Math.PI * f * t) * Math.exp(-t * (5 + 2 * k)) * (t > k * 0.05 ? 1 : 0), 0));
const ring = () => gen(0.6, (t) => 0.3 * Math.sign(Math.sin(2 * Math.PI * 22 * t)) * (Math.sin(2 * Math.PI * 1500 * t) + 0.5 * Math.sin(2 * Math.PI * 2250 * t)) * Math.exp(-t * 2) * Math.min(1, t * 200));

const SOUNDS = {
  pop: () => pop(900, 260),
  pop2: () => pop(1050, 300),
  pop3: () => pop(780, 230),
  whoosh: () => noiseSweep(0.38, 0.6, 0.02, 0.5),
  swish: () => noiseSweep(0.18, 0.45, 0.05, 0.7),
  tick,
  boing,
  thud,
  chime,
  ring,
};
fs.mkdirSync("assets/sfx", { recursive: true });
for (const [name, fn] of Object.entries(SOUNDS)) fs.writeFileSync(`assets/sfx/${name}.wav`, wav(fn()));
console.log(`wrote assets/sfx/{${Object.keys(SOUNDS).join(",")}}.wav`);
