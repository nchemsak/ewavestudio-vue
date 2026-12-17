// Item 69's audition, the clips' projects: npx tsx cands.ts BASE_DIR OUT_DIR
// From the base songs (roll.cjs: Roll a song in each flavour, seeded), each clip's project file and
// OUT_DIR/clips.json (render.cjs's list) and OUT_DIR/page.json (the page's notes). Every clip is its
// base's sounds, key and mix, as the app rolled them, changed as the clip says:
// - rows-*: the song's main pattern (A), 8 bars, with no rows (as today), rows A (as the genre plays
//   them) or rows B (more): the Synth's Accent, Slide, Noise and repeats, Bass's ties and slides,
//   the Drums' ghosts, chances and Every, Drift's Motion, Pulse and Strike.
// - rep-*: House, Techno and Trance songs, as rolled today, then two repetitive ones (one chord,
//   then two), the parts differing by what plays, cells ×4 and ×8.
// - intro-*: a song's first 16 bars, then with three intros before them (made into one clip by
//   make_page.py: each part rendered by the app, their tails overlapping).
// - rows-*-solo: the same with the Synth soloed.
// Drift's balance is balance.py's (from the measured stems).
import fs from 'node:fs';
import path from 'node:path';
import { makeSong, songDriftFollow, drumKind, songPulse, type SongPart, type SongPlan } from '../../src/lib/patterns/song';
import { emptyChain, emptyRepeats, rhythmOf, type PatternSlot } from '../../src/lib/patterns/slots';
import type { KeyScale } from '../../src/lib/melody/theory';

const [BASE, OUT] = process.argv.slice(2);
fs.mkdirSync(path.join(OUT, 'proj'), { recursive: true });
const PADS: [number, number] = [100, 2000];
const N = 16;
const mulberry = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const part = (degree: number, energy: SongPart['energy'] = 'main', more: Partial<SongPart> = {}): SongPart =>
	({ degree, energy, fill: 'none', openHats: false, drumsOut: 'kick', bassHold: false, answerStep: 1, ...more });

type Clip = { id: string; proj: string; play: 'chain' | 'pattern'; bars?: number; group: string; song: string; title: string; note: string; bpm: number; join?: string[]; solo?: boolean };
const clips: Clip[] = [];
const load = (id: string) => JSON.parse(fs.readFileSync(path.join(BASE, 'proj', id + '.json'), 'utf8'));
const tempoOf = (j: any) => j.data.transport?.bpm ?? j.data.transport?.tempo ?? 120;
function write(j: any, c: Omit<Clip, 'proj' | 'bpm'>) {
	j.projectId = 'audition-69-' + c.id;
	j.meta = { ...(j.meta ?? {}), name: c.id };
	fs.writeFileSync(path.join(OUT, 'proj', c.id + '.json'), JSON.stringify(j));
	clips.push({ ...c, proj: `proj/${c.id}.json`, bpm: tempoOf(j) });
}

// The pattern showing lives twice in a project: the lanes (what's edited) and its slot's copy.
// Changes go to the lanes, then the slot is made from them again
const synthLane = (d: any) => d.instruments[0];
function fillRows(d: any) {
	for (const r of d.drums.lane.rows) {
		r.repeats ??= Array(N).fill(1); r.chances ??= Array(N).fill(100); r.every ??= Array(N).fill('all'); r.ghosts ??= Array(N).fill(false);
	}
}
function syncSlot(d: any) {
	const s = d.patterns.slots[d.patterns.current];
	const L = synthLane(d);
	const keep = s.tracks;
	const rh = keep.find((t: any) => t.machine === 'rhythm');
	if (rh) Object.assign(rh, { steps: [...L.steps], velocities: [...L.velocities], pitches: [...L.pitches], ratchets: [...L.ratchets], repeatNotes: [...L.repeatNotes],
		accents: [...L.accents], slides: [...L.slides], waveforms: [...L.waveforms], noise: [...d.synth.noise.mask] });
	const ba = keep.find((t: any) => t.machine === 'bass');
	if (ba) Object.assign(ba, clone(d.bass.lane));
	const dr = keep.find((t: any) => t.machine === 'drums');
	if (dr) dr.rows = clone(d.drums.lane.rows);
	const dt = keep.find((t: any) => t.machine === 'drift');
	if (dt) Object.assign(dt, { pulseMode: d.drift.sound.pulseMode, pulseDepth: d.drift.sound.pulseDepth });
}
const lit = (steps: boolean[]) => steps.flatMap((on, i) => (on ? [i] : []));

// The rows START

type Ctx = { d: any; r: () => number; notes: string[] };
const say = (x: Ctx, s: string) => { x.notes.push(s); };
function accents(x: Ctx, which: (i: number, k: number) => boolean, what: string) {
	const L = synthLane(x.d);
	let n = 0;
	lit(L.steps).forEach((i, k) => { if (which(i, k)) { L.accents[i] = true; n++; } });
	if (n) say(x, `Synth: ${n} accent${n > 1 ? 's' : ''} (${what})`);
}
function slides(x: Ctx, count: number, dir: 'up' | 'any' = 'any') {
	const L = synthLane(x.d);
	const hits = lit(L.steps);
	const pairs = hits.slice(0, -1).map((i, k) => [i, hits[k + 1]]).filter(([i, j]) => j - i <= 4 && Math.abs(L.pitches[j] - L.pitches[i]) > 1 && (dir === 'any' || L.pitches[j] > L.pitches[i]));
	const chosen = pairs.map((p) => [x.r(), p] as const).sort((a, b) => a[0] - b[0]).map(([, p]) => p).slice(0, count);
	for (const [i] of chosen) L.slides[i] = true;
	if (chosen.length) say(x, `Synth: ${chosen.length} slide${chosen.length > 1 ? 's' : ''} into the next note`);
}
function noise(x: Ctx, at: number[], amount: number, color: number, burst: number, what: string, near = 1) {
	const L = synthLane(x.d);
	const n = x.d.synth.noise;
	const hits = lit(L.steps);
	// A step at the place, else the Synth's hit nearest it (within a step)
	const used = new Set<number>();
	for (const p of at) { let h: number | undefined; for (let dd = 0; dd <= near && h == null; dd++) h = hits.find((i) => i === p + dd) ?? hits.find((i) => i === p - dd); if (h != null) used.add(h); }
	if (!used.size) return;
	Object.assign(n, { enabled: true, attackBurst: true, amount, color, burstMs: burst });
	for (const i of used) n.mask[i] = true;
	say(x, `Synth: Noise on ${used.size} step${used.size > 1 ? 's' : ''} (${what})`);
}
function ratchets(x: Ctx, count: number, times: 2 | 3) {
	const L = synthLane(x.d);
	const off = lit(L.steps).filter((i) => i % 4 !== 0 && L.ratchets[i] === 1);
	const chosen = off.filter((_, k) => k % Math.max(1, Math.floor(off.length / count)) === 0).slice(0, count);
	for (const i of chosen) L.ratchets[i] = times;
	if (chosen.length) say(x, `Synth: ${chosen.length} hit${chosen.length > 1 ? 's' : ''} repeated ×${times}`);
}
function bassRows(x: Ctx, ties: number, slideCount: number) {
	const b = x.d.bass.lane;
	let t = 0, s = 0;
	for (let i = 0; i < N - 1 && t < ties; i++) {
		if (b.steps[i] && !b.steps[i + 1] && !b.ties[i] && i % 4 !== 3) { b.ties[i] = true; b.steps[i + 1] = true; b.pitches[i + 1] = b.pitches[i]; b.velocities[i + 1] = b.velocities[i]; t++; i++; }
	}
	const hits = lit(b.steps);
	for (let k = hits.length - 2; k >= 0 && s < slideCount; k--) {
		const i = hits[k], j = hits[k + 1];
		if (j - i <= 2 && Math.abs(b.pitches[j] - b.pitches[i]) > 0.5 && !b.ties[i]) { b.slides[i] = true; s++; }
	}
	if (t) say(x, `Bass: ${t} note${t > 1 ? 's' : ''} tied over`);
	if (s) say(x, `Bass: ${s} slide${s > 1 ? 's' : ''}`);
}
const kinds = (d: any) => d.drums.slots.map((s: any) => drumKind(s.sound));
// The row of that kind (the busiest, for the hats: a shaker and a closed hat are both)
const rowOf = (d: any, k: string, fb: number) => {
	const ks = kinds(d);
	const rows = ks.flatMap((kk: string, i: number) => (kk === k ? [i] : []));
	if (!rows.length) return fb;
	return rows.sort((a: number, b: number) => lit(d.drums.lane.rows[b].steps).length - lit(d.drums.lane.rows[a].steps).length)[0];
};
// Up to `count` new ghost snares, from the places in order (a place already hit is passed)
function ghosts(x: Ctx, at: number[], count = at.length) {
	fillRows(x.d);
	const sn = x.d.drums.lane.rows[rowOf(x.d, 'snare', 1)];
	let n = 0;
	for (const i of at) if (n < count && !sn.steps[i]) { sn.steps[i] = true; sn.velocities[i] = 0.35; sn.ghosts[i] = true; n++; }
	if (n) say(x, `Drums: ${n} ghost snare${n > 1 ? 's' : ''}`);
}
function chances(x: Ctx, kind: string, fb: number, count: number, pct: number) {
	fillRows(x.d);
	const row = x.d.drums.lane.rows[rowOf(x.d, kind, fb)];
	const hits = lit(row.steps).filter((i) => i % 4 !== 0);
	const chosen = hits.filter((_, k) => k % Math.max(1, Math.floor(hits.length / count)) === Math.floor(hits.length / count / 2)).slice(0, count);
	for (const i of chosen) row.chances[i] = pct;
	if (chosen.length) say(x, `Drums: ${chosen.length} ${kind === 'hat' ? 'hat' : kind} hit${chosen.length > 1 ? 's' : ''} at ${pct} % chance`);
}
function every(x: Ctx, kind: string, fb: number, at: number, ev: string, vel = 0.8) {
	fillRows(x.d);
	const row = x.d.drums.lane.rows[rowOf(x.d, kind, fb)];
	row.steps[at] = true; row.velocities[at] = vel; row.every[at] = ev;
	say(x, `Drums: ${kind === 'open' ? 'an open hat' : 'a ' + kind} on step ${at + 1}, every ${ev === '2/2' ? 'second' : ev === '4/4' ? 'fourth' : ev} bar`);
}
const driftPlays = (d: any) => (d.drift.chords as boolean[][]).slice(0, d.drift.length).some((c) => c.some(Boolean));
function motion(x: Ctx, shape: string, rate: number, depth: number) {
	if (!driftPlays(x.d)) return;
	Object.assign(x.d.drift.sound, { motionShape: shape, motionRate: rate, motionDepth: depth });
	say(x, `Drift: Motion ${shape[0].toUpperCase() + shape.slice(1)}${shape === 'swell' ? '' : `, ${rate} bars`}, depth ${Math.round(depth * 100)} %`);
}
function pulse(x: Ctx, mode: string, depth: number) {
	if (!driftPlays(x.d)) return;
	Object.assign(x.d.drift.sound, { pulseMode: mode, pulseDepth: depth });
	say(x, `Drift: Pulse ${mode === 'duck' ? 'Duck' : mode}, depth ${Math.round(depth * 100)} %`);
}
function strike(x: Ctx) {
	if (!driftPlays(x.d)) return;
	x.d.drift.strikes[0] = true;
	say(x, 'Drift: Strike on its bar (A\'s chord struck again each bar)');
}

// One flavour per style: rows A (as the genre plays them), rows B (more)
const ROWS: Record<string, { why: string; a: (x: Ctx) => void; b: (x: Ctx) => void }> = {
	'ambient-float': { why: 'No Accent, Slide or Noise in ambient (as the item says); only Drift moves.',
		a: (x) => motion(x, 'wander', 8, 0.35),
		b: (x) => { motion(x, 'swell', 4, 0.5); strike(x); } },
	'synthwave-outrun': { why: 'The arpeggio\'s downbeats pushed, a ghost snare; more: a slide, hats that come and go, Drift sweeping.',
		a: (x) => { accents(x, (i) => i % 4 === 0, 'the beats'); ghosts(x, [15, 7, 10], 1); },
		b: (x) => { accents(x, (i) => i % 4 === 0 || i === 14, 'the beats, and step 15'); slides(x, 1, 'up'); ghosts(x, [15, 7, 10, 3], 2); chances(x, 'hat', 3, 2, 75); motion(x, 'sweep', 8, 0.3); } },
	'house-acid': { why: 'The acid line is the bass\'s (its recipe accents and slides it); the Synth\'s blip gets an accent and a slide too; more: every blip accented, an open hat every second bar.',
		a: (x) => { accents(x, (i) => i % 4 !== 0, 'off the beat'); slides(x, 1); },
		b: (x) => { accents(x, () => true, 'every hit'); slides(x, 4); every(x, 'open', 2, 14, '2/2', 0.7); } },
	'techno-hypnotic': { why: 'Accents off the beat, a bright tick of noise there, hats that come and go; more: a repeat, and Drift sweeping and gated (it isn\'t in this roll).',
		a: (x) => { accents(x, (i) => i % 4 >= 2, 'off the beat'); noise(x, [2, 6, 10, 14], 0.2, 0.85, 30, 'the off-beats'); chances(x, 'hat', 3, 3, 75); },
		b: (x) => { accents(x, (i) => i % 4 >= 2, 'off the beat'); noise(x, [2, 6, 10, 14], 0.35, 0.85, 40, 'the off-beats'); ratchets(x, 1, 2); chances(x, 'hat', 3, 4, 75); motion(x, 'sweep', 8, 0.4); pulse(x, '1/8', 0.5); } },
	'trance-uplifting': { why: 'The trance gate: Drift\'s chords chopped in sixteenths, the lead\'s beats pushed; more: deeper, slides, the gate sweeping.',
		a: (x) => { pulse(x, '1/16', 0.6); accents(x, (i) => i % 4 === 0, 'the beats'); },
		b: (x) => { pulse(x, '1/16', 0.85); accents(x, (i) => i % 4 === 0, 'the beats'); slides(x, 2, 'up'); motion(x, 'sweep', 4, 0.35); } },
	'dnb-jungle': { why: 'Noise on the backbeat (the break\'s snare, as the item says), ghost snares; more: accents, a repeat, hats that come and go.',
		a: (x) => { noise(x, [4, 12], 0.3, 0.6, 60, 'the hits by the backbeat', 2); ghosts(x, [10, 3, 14], 1); },
		b: (x) => { noise(x, [4, 12], 0.45, 0.6, 80, 'the hits by the backbeat', 2); accents(x, (i, k) => k % 2 === 1, 'every other hit'); ratchets(x, 1, 2); ghosts(x, [10, 3, 14, 6], 3); chances(x, 'hat', 3, 3, 75); } },
	'idm-warm': { why: 'Glitch: hits repeated, accents every third hit (across the beat), drums that skip; more: ×3s, noise, Drift wandering.',
		a: (x) => { ratchets(x, 2, 2); accents(x, (i, k) => k % 3 === 0, 'every third hit'); chances(x, 'wood', 2, 2, 75); },
		b: (x) => { ratchets(x, 1, 3); ratchets(x, 2, 2); accents(x, (i, k) => k % 3 === 0, 'every third hit'); noise(x, [2, 10], 0.25, 0.9, 25, 'two off-beats'); chances(x, 'wood', 2, 3, 50); every(x, 'snare', 1, 11, '2/2', 0.5); motion(x, 'wander', 2, 0.5); } },
	'pop-hyperpop': { why: 'Pitchy glides and pushed beats, Drift pumping (it isn\'t in this roll); more: a ×3 stutter, noise on the backbeat.',
		a: (x) => { slides(x, 2); accents(x, (i) => i % 4 === 0, 'the beats'); pulse(x, 'duck', 0.6); },
		b: (x) => { slides(x, 3); accents(x, (i) => i % 4 === 0, 'the beats'); ratchets(x, 1, 3); noise(x, [4, 12], 0.35, 0.8, 50, 'the backbeat'); pulse(x, 'duck', 0.8); } },
	'trap-trap': { why: 'A lead note gliding, the 808 held over, hats that skip; more: two glides, the beats pushed, a ×3 stutter, an open hat every other bar.',
		a: (x) => { slides(x, 1); bassRows(x, 1, 0); chances(x, 'hat', 3, 3, 75); },
		b: (x) => { slides(x, 2); accents(x, (i) => i % 4 === 0, 'the beats'); bassRows(x, 2, 0); ratchets(x, 1, 3); chances(x, 'hat', 3, 4, 75); every(x, 'open', 2, 14, '2/2', 0.7); } },
	'lofi-lofi': { why: 'Played by hand: a ghost snare, hats that skip, a held bass note; more: a lazy slide on the Synth, more ghosts, a kick that skips, Drift wandering like old tape.',
		a: (x) => { ghosts(x, [7, 15, 10, 3], 1); chances(x, 'hat', 3, 2, 75); bassRows(x, 1, 0); },
		b: (x) => { slides(x, 1); ghosts(x, [7, 15, 10, 3, 6], 3); chances(x, 'hat', 3, 4, 75); chances(x, 'kick', 0, 1, 75); bassRows(x, 2, 0); motion(x, 'wander', 8, 0.25); } },
	'game-chip': { why: 'The chip\'s noise channel as the snare (Noise on the backbeat), the beats pushed; more: portamento slides, a trill.',
		a: (x) => { noise(x, [4, 12], 0.35, 0.9, 40, 'the backbeat'); accents(x, (i) => i % 4 === 0, 'the beats'); },
		b: (x) => { noise(x, [4, 12], 0.45, 0.9, 50, 'the backbeat'); accents(x, (i) => i % 4 === 0, 'the beats'); slides(x, 2); ratchets(x, 1, 2); } },
};
const rowNotes: Record<string, { why: string; a: string[]; b: string[] }> = {};
for (const [id, spec] of Object.entries(ROWS)) {
	const base = load(id);
	base.data.patterns.chainOn = false;
	write(clone(base), { id: `rows-${id}-today`, play: 'pattern', bars: 8, group: 'rows', song: id, title: 'Today', note: 'No rows: as every style rolls now' });
	const out: Record<string, string[]> = {};
	for (const lvl of ['a', 'b'] as const) {
		const j = clone(base);
		const x: Ctx = { d: j.data, r: mulberry(69), notes: [] };
		spec[lvl](x);
		syncSlot(j.data);
		out[lvl] = x.notes;
		write(j, { id: `rows-${id}-${lvl}`, play: 'pattern', bars: 8, group: 'rows', song: id, title: lvl === 'a' ? 'A: as the genre plays them' : 'B: more', note: x.notes.join('; ') || '(nothing to change)' });
	}
	rowNotes[id] = { why: spec.why, a: out.a, b: out.b };
}

// The rows END

// Repetitive songs START

// House, techno and trance (the maintainer's 16): today's roll, then two repetitive songs from the
// same main pattern (A, as rolled): one bass line through, no new lines; the parts differ by what
// plays; cells ×4 and ×8.
function songCtx(d: any) {
	return { root: d.melody.keyRoot, scale: d.melody.keyScale as KeyScale, n: N, padRange: PADS, drumKinds: kinds(d), drifting: driftPlays(d) };
}
function strip(slot: PatternSlot, keep: string[]): PatternSlot {
	return { tracks: slot.tracks.map((t: any) => (t.machine === 'drift' || keep.includes(t.machine) ? t
		: t.machine === 'drums' ? { ...t, rows: t.rows.map((r: any) => ({ ...r, steps: r.steps.map(() => false) })) }
		: { ...t, steps: t.steps.map(() => false) })) };
}
function setSong(j: any, slots: PatternSlot[], cells: [number, number][], plan: SongPlan, driftSlots: (number | null)[]) {
	const d = j.data;
	const chain = emptyChain(), repeats = emptyRepeats();
	cells.forEach(([s, n], i) => { chain[i] = s; repeats[i] = n; });
	d.patterns.slots = slots;
	d.patterns.current = 0;
	d.patterns.chain = chain;
	d.patterns.chainRepeats = repeats;
	d.patterns.chainOn = true;
	// The lanes hold A
	const a = slots[0];
	const rh = a.tracks.find((t: any) => t.machine === 'rhythm') as any;
	if (rh) Object.assign(synthLane(d), { steps: rh.steps, velocities: rh.velocities, pitches: rh.pitches, ratchets: rh.ratchets, repeatNotes: rh.repeatNotes, accents: rh.accents, slides: rh.slides, waveforms: rh.waveforms ?? synthLane(d).waveforms });
	if (rh?.noise) d.synth.noise.mask = rh.noise;
	const ba = a.tracks.find((t: any) => t.machine === 'bass') as any;
	if (ba) d.bass.lane = { steps: ba.steps, velocities: ba.velocities, pitches: ba.pitches, accents: ba.accents, slides: ba.slides, ties: ba.ties };
	const dr = a.tracks.find((t: any) => t.machine === 'drums') as any;
	if (dr) d.drums.lane.rows = dr.rows;
	if (driftPlays(d)) {
		const f = songDriftFollow(plan, d.melody.keyRoot, d.melody.keyScale);
		// Each slot's chord bar, or silence (null) where Drift sits out
		f.chords = f.chords.map((c, b) => (b < 4 && driftSlots[b] == null ? c.map(() => false) : c));
		Object.assign(d.drift, { length: 4, chords: f.chords, follow: true, strikes: Array(8).fill(false), lifts: Array(8).fill(false) });
	}
	return chainBars(cells);
}
const chainBars = (cells: [number, number][]) => cells.reduce((n, [, k]) => n + k, 0);
const LETTER = 'ABCD';
const cellsText = (cells: [number, number][]) => cells.map(([s, n]) => LETTER[s] + (n > 1 ? `×${n}` : '')).join(' ');
const repNotes: Record<string, { today: string; a: string; b: string }> = {};
for (const id of ['house-deep', 'techno-driving', 'trance-uplifting']) {
	const base = load(id);
	const d0 = base.data;
	const todayCells: [number, number][] = d0.patterns.chain.flatMap((s: number | null, i: number) => (s == null ? [] : [[s, d0.patterns.chainRepeats[i]]]));
	write(clone(base), { id: `rep-${id}-today`, play: 'chain', group: 'rep', song: id, title: 'Today', note: `As rolled: ${cellsText(todayCells)} (${chainBars(todayCells)} bars), its parts each a new variation` });
	const a: PatternSlot = clone(d0.patterns.slots[0]);
	const ctx = songCtx(d0);
	// A: one chord. A full; B the groove (drums and bass, no Synth, Drift out); C the breakdown (the
	// kick and bass out, the Synth softer: makeSong's); D the build (makeSong's). The layout: the
	// groove first, A ×8 twice, the breakdown, the build, A ×8, the groove to end.
	{
		const plan: SongPlan = { form: 'build', minor: false, parts: [part(0), part(0), part(0, 'breakdown', { drumsOut: 'kick', bassHold: false }), part(0, 'build')], loop: [0, 1, 2, 3], chain: emptyChain(), repeats: emptyRepeats() };
		const made = makeSong(a, plan, ctx);
		const slots = [made[0], strip(made[1], ['bass', 'drums']), made[2], made[3]];
		const cells: [number, number][] = [[1, 8], [0, 8], [0, 8], [2, 4], [2, 2], [2, 1], [3, 1], [0, 8], [1, 4]];
		const j = clone(base);
		const bars = setSong(j, slots, cells, plan, [0, null, 2, 3]);
		const note = `One chord, one bass line: A full; B the groove (drums and bass); C the breakdown (no kick, no bass, the Synth softer); D the build. ${cellsText(cells)} (${bars} bars)`;
		write(j, { id: `rep-${id}-a`, play: 'chain', group: 'rep', song: id, title: 'A: one chord, what plays changes', note });
		repNotes[id] = { today: '', a: note, b: '' };
	}
	// B: two chords (I and IV), the same lines moved to IV (no new lines), the same layout idea:
	// A and B ×8, a breakdown on I, the build, A and B again, B's groove (A's drums and bass) to end
	{
		const plan: SongPlan = { form: 'two', minor: false, parts: [part(0), part(3), part(0, 'breakdown', { drumsOut: 'kick', bassHold: true }), part(0, 'build')], loop: [0, 1, 2, 3], chain: emptyChain(), repeats: emptyRepeats() };
		const made = makeSong(a, plan, ctx);
		const cells: [number, number][] = [[0, 8], [1, 8], [0, 8], [1, 4], [2, 4], [2, 2], [2, 1], [3, 1], [0, 8], [1, 8]];
		const j = clone(base);
		const bars = setSong(j, made, cells, plan, [0, 1, 2, 3]);
		const note = `Two chords (I and IV), the same lines moved, none new: A, B; C the breakdown (no kick, the bass one held note); D the build. ${cellsText(cells)} (${bars} bars)`;
		write(j, { id: `rep-${id}-b`, play: 'chain', group: 'rep', song: id, title: 'B: two chords, the same lines', note });
		repNotes[id].b = note;
	}
}

// Repetitive songs END

// Intros START

// A song's first 16 bars, and the same with an intro before them: each part rendered by the app
// (an intro: the song's A with only some instruments, as a pattern of 4 bars; the song: its chain's
// cells up to 16 bars), joined by make_page.py (the parts' tails overlapping the next).
const introNotes: Record<string, string> = {};
for (const id of ['pop-synthpop', 'synthwave-outrun', 'lofi-lofi']) {
	const base = load(id);
	const d0 = base.data;
	// The song's first 16 bars (its cells, the last shortened)
	const cells: [number, number][] = [];
	let left = 16;
	d0.patterns.chain.forEach((s: number | null, i: number) => { if (s == null || left <= 0) return; const n = Math.min(left, d0.patterns.chainRepeats[i]); cells.push([s, n]); left -= n; });
	const song = clone(base);
	const chain = emptyChain(), repeats = emptyRepeats();
	cells.forEach(([s, n], i) => { chain[i] = s; repeats[i] = n; });
	Object.assign(song.data.patterns, { chain, chainRepeats: repeats, chainOn: true, current: 0 });
	write(song, { id: `intro-${id}-song`, play: 'chain', group: 'intro-part', song: id, title: 'The song', note: cellsText(cells) });
	// The intros: A with only some machines (the rest emptied; Drift silent unless kept)
	const introOf = (keep: string[], drift: boolean, tag: string) => {
		const j = clone(base);
		const d = j.data;
		d.patterns.chainOn = false;
		if (!keep.includes('rhythm')) synthLane(d).steps = synthLane(d).steps.map(() => false);
		if (!keep.includes('bass')) d.bass.lane.steps = d.bass.lane.steps.map(() => false);
		if (!keep.includes('drums')) d.drums.lane.rows.forEach((r: any) => { r.steps = r.steps.map(() => false); });
		if (!drift) d.drift.chords = d.drift.chords.map((c: boolean[]) => c.map(() => false));
		syncSlot(d);
		write(j, { id: `intro-${id}-${tag}`, play: 'pattern', bars: 4, group: 'intro-part', song: id, title: tag, note: '' });
		return `intro-${id}-${tag}`;
	};
	const drumsBass = introOf(['drums', 'bass'], false, 'drumsbass');
	const synthDrift = introOf(['rhythm'], true, 'synthdrift');
	const threeOf = introOf(['drums', 'bass', 'rhythm'], false, 'three');
	const first = `the song's first 16 bars (${cellsText(cells)})`;
	clips.push({ id: `intro-${id}-none`, proj: '', play: 'chain', group: 'intro', song: id, title: 'Today: no intro', note: first, bpm: tempoOf(base), join: [`intro-${id}-song`] });
	clips.push({ id: `intro-${id}-a`, proj: '', play: 'chain', group: 'intro', song: id, title: 'A: drums and bass ×4', note: `4 bars of A with only its drums and bass, then ${first}`, bpm: tempoOf(base), join: [drumsBass, `intro-${id}-song`] });
	clips.push({ id: `intro-${id}-b`, proj: '', play: 'chain', group: 'intro', song: id, title: 'B: the Synth and Drift ×4', note: `4 bars of A with only the Synth and Drift's chord, then ${first}`, bpm: tempoOf(base), join: [synthDrift, `intro-${id}-song`] });
	clips.push({ id: `intro-${id}-c`, proj: '', play: 'chain', group: 'intro', song: id, title: 'C: drums and bass ×4, + the Synth ×4', note: `4 bars of drums and bass, 4 with the Synth too, then ${first} (Drift comes in with it)`, bpm: tempoOf(base), join: [drumsBass, threeOf, `intro-${id}-song`] });
	introNotes[id] = first;
}

// Intros END

// The Synth alone (its Solo) beside each rows clip: it sits 10 dB or more under the drums in most
// styles, so its accents, slides and noise are hard to hear in the mix (ambient has no Synth rows)
for (const c of clips.filter((x) => x.group === 'rows' && x.song !== 'ambient-float')) {
	const j = JSON.parse(fs.readFileSync(path.join(OUT, c.proj), 'utf8'));
	j.data.mixer.solo.rhythm = true;
	write(j, { ...c, id: c.id + '-solo', solo: true } as any);
}

fs.writeFileSync(path.join(OUT, 'clips.json'), JSON.stringify(clips.filter((c) => c.proj), null, 1));
fs.writeFileSync(path.join(OUT, 'page.json'), JSON.stringify({ clips, rowNotes, repNotes, introNotes }, null, 1));
console.log(clips.length, 'clips;', clips.filter((c) => c.proj).length, 'to render');
for (const [id, n] of Object.entries(rowNotes)) console.log(id, '\n  A:', n.a.join('; '), '\n  B:', n.b.join('; '));
