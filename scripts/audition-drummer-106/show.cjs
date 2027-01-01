// node show.cjs COPY DIR: what the drummer plays in each song, a bar a line (K kick, S a loud snare, s a soft one, x hat, o open hat, r ride, t toms)
const { buildSync } = require(process.argv[2] + '/node_modules/esbuild'), fs = require('fs'), D = process.argv[3];
buildSync({ entryPoints: [process.argv[2] + '/src/audio/drummer.ts'], bundle: true, format: 'cjs', outfile: D + '/drummer.cjs', logLevel: 'error' });
const { drummerBar } = require(D + '/drummer.cjs');
for (const c of JSON.parse(fs.readFileSync(D + '/clips.json', 'utf8')).filter((x) => x.id.endsWith('-real'))) {
	const d = JSON.parse(fs.readFileSync(D + '/' + c.proj, 'utf8')).data, p = d.patterns, rows = d.drums.lane.rows.map((r) => ({ steps: r.steps, velocities: r.velocities, repeats: r.repeats ?? Array(16).fill(1), chances: r.chances ?? Array(16).fill(100), every: r.every ?? Array(16).fill('all'), ghosts: r.ghosts ?? Array(16).fill(false) }));
	const at = (r, i) => (!r.steps[i] ? '.' : r.ghosts[i] ? 'g' : r.every[i] !== 'all' ? 'e' : r.velocities[i] > .8 ? 'X' : 'x'); const str = (r) => r.steps.map((_, i) => at(r, i)).join('');
	console.log(`\n${c.id}  pattern: K ${str(rows[0])}  S ${str(rows[1])}  H ${str(rows[3])}`);
	for (let b = 0; b < 8; b++) {
		const h = drummerBar(rows, [false, false, false, false], 16, 0, .1, 0, b, c.aud.style), line = (f) => Array.from({ length: 32 }, (_, i) => f.map((g) => h.filter((x) => Math.round(x.step * 2) === i).map(g).find(Boolean)).find(Boolean) ?? (i % 2 ? '' : '.')).join('');
		console.log(`${b + 1} K ${line([(x) => x.drum === 'kick' && 'K'])}`.padEnd(24), `S ${line([(x) => /snare|rim/.test(x.drum) && (x.vel > .6 ? 'S' : x.vel > .3 ? 'm' : 's'), (x) => /tom/.test(x.drum) && 't'])}`.padEnd(26), `H ${line([(x) => ({ closed: 'x', half: 'h', open: 'o', ride: 'r' })[x.drum]])}`);
	}
}
