// Item 82's audition, the versions: each song rolled by roll.cjs (DIR/now/proj/<ID>.json) written
// with each kind of change (src/lib/patterns/changes.ts), only its patterns' extra steps
// differing: node make.cjs DIR ID... → DIR/cut/<version>~<ID>.json (the first 16 bars after the
// intro), DIR/cut/whole-<version>~<ID>.json for WHOLE=ID,ID (the song), DIR/cut/amb~<ID>.json for AMB=ID,ID,
// DIR/clips.json (with what
// changes in each bar). STATS=1 prints how many bars repeat, over every song in DIR/now/proj.
// Run from the repo's folder (it bundles the app's modules with esbuild).
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const { buildSync } = require(path.join(ROOT, 'node_modules/esbuild'));
const [DIR, ...IDS] = process.argv.slice(2);
const out = path.join(DIR, 'lib.cjs');
buildSync({ stdin: { contents: `export * from './src/lib/patterns/changes'; export { drumRoles, drumKind, partPcs, harmonyScale } from './src/lib/patterns/song'; export { partKey } from './src/lib/patterns/parts'; export { SCALES } from './src/lib/melody/theory'; export { seededRandom } from './src/lib/random'; export { everyPlays } from './src/audio/drums';`, resolveDir: ROOT, loader: 'ts' },
	bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'error', define: { 'import.meta.env.BASE_URL': '"/"' } });
const L = require(path.resolve(out));
const FULL = ['main', 'answer', 'lift'];
const seedOf = (id) => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 82);

function changed(d, id, version) {
	if (version === 'now' || version === 'short') return { d, logs: {} };
	d = JSON.parse(JSON.stringify(d));
	const p = d.patterns, root = d.melody.keyRoot, scale = d.melody.keyScale;
	const kinds = d.drums.slots.map((s) => L.drumKind(s.sound));
	const roles = L.drumRoles(kinds);
	const pick = L.seededRandom(seedOf(id));
	const logs = {};
	p.slots = p.slots.map((slot, s) => {
		const part = p.songParts[s];
		if (!slot || !part || ['build', 'drop'].includes(part.energy)) return slot;
		const full = FULL.includes(part.energy);
		let want = [version];
		if (version === 'mix') {
			const x = [['beat', 0.8], ['layer', 0.7], ['ending', 0.35]].filter(([, c]) => pick() < c).map(([k]) => k);
			want = x.length > 2 ? [x[0], x[1 + Math.floor(pick() * 2)]] : x.length ? x : ['beat'];
		}
		if (!full) want = want.filter((k) => k === 'layer');
		if (!want.length) return slot;
		const key = L.partKey(root, L.SCALES[scale] ?? L.harmonyScale(scale), L.partPcs(part, root, scale), 100, 2000);
		const log = [];
		const res = L.changeSlot(slot, want, { n: d.ui.stepLength ?? slot.tracks[0].steps.length, sounds: d.drums.slots.map((x) => x.sound), kinds, roles, key, fill: (part.fill ?? 'none') !== 'none', first: !!part.main }, L.seededRandom(seedOf(id + s + version)), log);
		logs[s] = log;
		return res;
	});
	// The lane is the slot showing, as it's being edited
	const cur = p.slots[p.current], r = cur.tracks.find((t) => t.machine === 'rhythm'), b = cur.tracks.find((t) => t.machine === 'bass'), dr = cur.tracks.find((t) => t.machine === 'drums');
	if (r) Object.assign(d.instruments[0], { ...r, machine: undefined });
	if (b) Object.assign(d.bass.lane, { ...b, machine: undefined });
	if (dr) d.drums.lane.rows = dr.rows;
	return { d, logs };
}
const cellsOf = (p) => p.chain.flatMap((s, i) => (s == null ? [] : [[s, p.chainRepeats[i]]]));
function setCells(d, cells) {
	d.patterns.chain = Array.from({ length: 16 }, (_, i) => cells[i]?.[0] ?? null);
	d.patterns.chainRepeats = Array.from({ length: 16 }, (_, i) => cells[i]?.[1] ?? 1);
	d.patterns.chainOn = true;
}
const barsOf = (cells) => cells.flatMap(([s, r]) => Array(r).fill(s));
// The first `n` bars after the intro; for `short` each cell half as long, so twice as many patterns
function cut(d, n, short) {
	const cells = cellsOf(d.patterns).filter(([s]) => d.patterns.songParts[s]?.energy !== 'intro');
	const src = short ? cells.map(([s, r]) => [s, Math.max(1, r / 2)]) : cells;
	const res = []; let bar = 0;
	for (const [s, r] of src) { if (bar >= n) break; const k = Math.min(r, n - bar); res.push([s, k]); bar += k; }
	setCells(d, res);
	return res;
}
// What plays in a bar, as text (chance and ghosts not counted, as they're random)
function barText(d, s, bar) {
	return s + JSON.stringify((d.patterns.slots[s]?.tracks ?? []).map((t) => {
		const on = (r) => r.steps.map((x, i) => (x && L.everyPlays(r.every?.[i], bar) ? 1 : 0)).join('');
		return t.machine === 'drums' ? t.rows.map(on) : t.steps ? on(t) : '';
	}));
}
const stats = (d) => {
	const b = barsOf(cellsOf(d.patterns)).map((s, i) => barText(d, s, i));
	let run = 1, longest = 1, third = 0;
	b.forEach((x, i) => { run = i && x === b[i - 1] ? run + 1 : 1; longest = Math.max(longest, run); if (run >= 3) third++; });
	return { bars: b.length, longest, third };
};

const read = (id) => JSON.parse(fs.readFileSync(path.join(DIR, 'now/proj', id + '.json'), 'utf8'));
const VERSIONS = ['now', 'beat', 'layer', 'ending', 'short', 'mix'];
if (process.env.STATS) {
	for (const v of ['now', 'beat', 'layer', 'ending', 'mix']) {
		const all = fs.readdirSync(path.join(DIR, 'now/proj')).map((f) => stats(changed(read(f.slice(0, -5)).data, f.slice(0, -5), v).d));
		const bars = all.reduce((a, x) => a + x.bars, 0);
		console.log(v.padEnd(7), `${all.length} songs, longest run ${Math.max(...all.map((x) => x.longest))} (${all.map((x) => x.longest).join(' ')}), bars that are the 3rd the same or more: ${Math.round((100 * all.reduce((a, x) => a + x.third, 0)) / bars)} %`);
	}
}
fs.mkdirSync(path.join(DIR, 'cut'), { recursive: true });
const clips = [];
const write = (cid, j, cells, logs) => {
	fs.writeFileSync(path.join(DIR, 'cut', cid + '.json'), JSON.stringify(j));
	const bars = barsOf(cells);
	clips.push({ id: cid, proj: `cut/${cid}.json`, play: 'chain', tempo: j.data.transport.tempo, bars: bars.length,
		letters: bars.map((s) => 'ABCDEF'[s]), changes: bars.map((s, i) => (logs[s] ?? []).filter((c) => c.bars.includes((i % 4) + 1)).map((c) => [c.kind, c.what])) });
};
for (const id of IDS) for (const v of VERSIONS) {
	const j = read(id), { d, logs } = changed(j.data, id, v);
	j.data = d;
	write(`${v}~${id}`, j, cut(d, 16, v === 'short'), logs);
}
for (const id of (process.env.WHOLE ?? '').split(',').filter(Boolean)) for (const v of ['now', 'mix']) {
	const j = read(id), { d, logs } = changed(j.data, id, v);
	j.data = d; d.patterns.chainOn = true;
	write(`whole-${v}~${id}`, j, cellsOf(d.patterns), logs);
}
// AMB=ID,...: the first 16 bars from the song's start, its intro too (ambience.py's)
for (const id of (process.env.AMB ?? '').split(',').filter(Boolean)) {
	const j = read(id), cells = [];
	let bar = 0;
	for (const [s, r] of cellsOf(j.data.patterns)) { if (bar >= 16) break; const k = Math.min(r, 16 - bar); cells.push([s, k]); bar += k; }
	setCells(j.data, cells);
	write(`amb~${id}`, j, cells, {});
}
fs.writeFileSync(path.join(DIR, 'clips.json'), JSON.stringify(clips, null, 1));
console.log(clips.length, 'clips');
