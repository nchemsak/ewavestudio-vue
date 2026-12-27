import { makeAmbient } from '/home/user/ewavestudio-vue/src/audio/ambienceSounds';
import fs from 'node:fs';
for (const s of ['rain','waves','crickets','wind','thunder'] as const) {
  const g = makeAmbient(s); let x = g.next(); while (!x.done) x = g.next();
  const { channels, sampleRate } = x.value; const n = channels[0].length; const o = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { o[2*i] = channels[0][i]; o[2*i+1] = channels[1][i]; }
  fs.writeFileSync(`${process.argv[2]}/${s}.f32`, Buffer.from(o.buffer)); console.log(s, n / sampleRate, sampleRate);
}
