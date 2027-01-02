import { makeAmbient } from '/home/user/ewavestudio-vue/src/audio/ambienceSounds';
import fs from 'node:fs';
for (const s of ['rain','waves','crickets','wind','thunder','coyotes','stream','birds','train'] as const) {
  const g = makeAmbient(s); let x = g.next(); while (!x.done) x = g.next();
  const { channels, sampleRate, hits } = x.value; const n = channels[0].length;
  // (the train with its wheels on, 12 pairs of beats at about 72 BPM: a whole number of them in its loop)
  hits?.forEach((_, k) => [0, 1, 2].forEach((round) => { const p = Math.floor(k / 4) + round * 4, at = Math.round(((p + [0, .125, .375, .5][k % 4]!) / 12) * n);
    hits[k]!.forEach((h, c) => h.forEach((v, i) => { channels[c]![(at + i) % n]! += v; })); }));
  const o = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { o[2*i] = channels[0][i]; o[2*i+1] = channels[1][i]; }
  fs.writeFileSync(`${process.argv[2]}/${s}.f32`, Buffer.from(o.buffer)); console.log(s, n / sampleRate, sampleRate);
}
