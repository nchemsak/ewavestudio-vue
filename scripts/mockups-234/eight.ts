import { readFileSync, writeFileSync } from 'node:fs';
import { drummerBar } from '../../src/audio/drummer';
import { rowsFrom } from '../../src/lib/machines/drums';
const d = JSON.parse(readFileSync(process.argv[2]!, 'utf8')).data, rows = rowsFrom(d.drums.lane.rows, 16), step = 60 / d.transport.tempo / 4;
const bars = Array.from({ length: 8 }, (_, bar) => drummerBar(rows, [false, false, false, false], 16, 0, step, d.transport.swing, bar, d.drums.drummer, null).map((h) => [h.drum, h.step, +h.vel.toFixed(2), h.added ? 1 : 0]));
writeFileSync(process.argv[3]!, JSON.stringify({ tempo: d.transport.tempo, style: d.drums.drummer.style, bars }));
bars.forEach((b, i) => console.log(i + 1, 'written', b.filter((h) => !h[3]).length, 'added', b.filter((h) => h[3]).map((h) => `${h[0]}@${h[1]}`).join(' ')));
