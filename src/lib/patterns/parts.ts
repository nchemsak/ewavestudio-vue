// src/lib/patterns/parts.ts
// Parts that differ (the plan's item 63): B, C and D made from A's material, not only A moved to
// a chord. Pure (no Vue), unit-tested.
// - The Synth (varySynth()): A's notes in a new rhythm, A's rhythm with a new line, turned over
//   (its intervals upside down), backwards (the bar played from its end, the downbeat kept), call
//   and response (the first half kept, the second a line falling to the chord's root), half time
//   (the first half stretched over the bar), filled in (pickups before the hits) or displaced
//   (the bar two or three steps later).
// - The Bass (bassLine()): a new line on the chord: octaves, a walk, 3-3-2 or the off-beats.
// - The Drums (groove()): a new groove: half time, busy hats, a breakbeat, four on the floor or
//   toms (the Song dice plays half time, busy hats and toms: the maintainer's picks; the other two
//   stay for scripts/audition-parts/).
// - Evolve (evolve(), evolveSlot()): six small changes to every machine's pattern, as Copy pressed
//   twice writes it into a slot: a note a step of the scale away, a hit moved, added or taken
//   away, a repeat, a hat.
// The Song dice's work on a slot's track after it is moved to its chord (song.ts); Evolve on the
// pattern showing.

import { NOTE_TO_SEMITONE, foldIntoRange, freqToMidiExact, midiToFreq, nearestInScale } from '../melody/theory';
import { BASS_MAX_HZ, BASS_MIN_HZ } from '../../audio/bass';
import { copyDrumRow, drumRow, type DrumEvery, type DrumRow } from '../../audio/drums';
import { bassOf, drumRowsOf, drumsTrackFrom, rhythmOf, type BassTrack, type PatternSlot, type PatternTrack, type RhythmTrack } from './slots';
import type { Rng } from './random';

const mod = (n: number, m: number) => ((n % m) + m) % m;
const pick = <T,>(r: Rng, list: readonly T[]) => list[Math.min(list.length - 1, Math.floor(r() * list.length))];
const r05 = (v: number) => Math.round(v * 20) / 20;

// Notes START

/** Where a pitch is on the scale: its index (7 a scale's octave up) and what's left over (a note
 * off the scale, fine tuning), so hzAt() gives it back */
export function scaleIndex(hz: number, rootPc: number, steps: readonly number[]): { at: number; rest: number } {
	const exact = freqToMidiExact(hz);
	const m = Math.round(exact);
	const base = nearestInScale(m, rootPc, steps);
	const rel = base - rootPc;
	return { at: Math.floor(rel / 12) * steps.length + steps.indexOf(mod(rel, 12)), rest: exact - base };
}
export function hzAt(at: number, rootPc: number, steps: readonly number[], rest = 0): number {
	const L = steps.length;
	return midiToFreq(rootPc + 12 * Math.floor(at / L) + steps[mod(at, L)] + rest);
}

/** The note of pitch class `pc` nearest `hz` (in range) */
function nearestPc(pc: number, hz: number, min: number, max: number): number {
	const m = freqToMidiExact(hz);
	const base = Math.floor((m - pc) / 12) * 12 + pc;
	return foldIntoRange(midiToFreq(m - base <= base + 12 - m ? base : base + 12), min, max);
}

// Notes END

// The Synth START

export const SYNTH_VARIATIONS = ['rhythm', 'line', 'over', 'backwards', 'response', 'half', 'filled', 'displaced'] as const;
export type SynthVariation = typeof SYNTH_VARIATIONS[number];
export const SYNTH_VARIATION_NAMES: Record<SynthVariation, string> = {
	rhythm: 'A new rhythm', line: 'A new line', over: 'Turned over', backwards: 'Backwards',
	response: 'Call & response', half: 'Half time', filled: 'Filled in', displaced: 'Displaced',
};

/** What a part plays in: its key (the scale's root and steps) and chord (pitch classes, its root
 * first), the pads' range */
export type PartKey = { rootPc: number; steps: readonly number[]; chord: number[]; min: number; max: number };
export function partKey(root: string, steps: readonly number[], chord: number[], min: number, max: number): PartKey {
	return { rootPc: NOTE_TO_SEMITONE[root] ?? 9, steps, chord, min, max };
}

// A step's note: everything a step holds, moved together
type Note = { vel: number; hz: number; rat: number; rep: RhythmTrack['repeatNotes'][number]; acc: boolean; sld: boolean; wave?: string; noise?: boolean; ev?: DrumEvery };
const noteAt = (t: RhythmTrack, i: number): Note => ({
	vel: t.velocities[i], hz: t.pitches[i], rat: t.ratchets[i], rep: t.repeatNotes[i], acc: !!t.accents?.[i], sld: !!t.slides?.[i],
	...(t.waveforms ? { wave: t.waveforms[i] } : {}), ...(t.noise ? { noise: t.noise[i] } : {}),
	...(t.every ? { ev: t.every[i] } : {}), // its Every (item 75)
});
const lit = (steps: readonly boolean[]) => steps.flatMap((on, i) => (on ? [i] : []));

/** How loud a track is: its loudest step's velocity (nothing on: 1). A style's trim (recipes.ts, LEVEL_DB)
 * lowers every step, and so may a hand: what a part writes anew is as loud as what's there (item 87: a new
 * bass line, a drop's or a held note came in at full velocity, 8 dB over Haunted's own, 18 over Sigil's) */
export const loudness = (t: { steps: readonly boolean[]; velocities: readonly number[] }): number =>
	(t.steps.some(Boolean) ? Math.max(...lit(t.steps).map((i) => t.velocities[i]!)) : 1);
/** A velocity written for a track whose loudest step is 1, in one as loud as `top` (loudness()) */
export const asLoud = (vel: number, top: number): number => (top >= 0.995 ? vel : Math.round(vel * top * 100) / 100);
/** A track's velocities with its off steps as loud as its loudest, so a pad turned on by hand is too (a
 * style's trim lowers only the steps it wrote; the others waited at full velocity) */
export const restAsLoud = (t: { steps: readonly boolean[]; velocities: readonly number[] }): number[] => {
	const top = loudness(t);
	return t.velocities.map((v, i) => (t.steps[i] ? v : top));
};
/** Rounded as the tracks' velocities are: to 0.05, or finer in a quiet track, whose steps are that near */
export const near = (vel: number, top: number): number => (top >= 0.6 ? r05(vel) : Math.round(vel * 100) / 100);

/** A track with only these notes on (the steps off keep their pitches and waves) */
function placed(t: RhythmTrack, notes: [number, Note][]): RhythmTrack {
	const n = t.steps.length;
	const out: RhythmTrack = {
		...t, steps: Array(n).fill(false), velocities: [...t.velocities], pitches: [...t.pitches], ratchets: [...t.ratchets],
		repeatNotes: [...t.repeatNotes], accents: Array(n).fill(false), slides: Array(n).fill(false),
		...(t.waveforms ? { waveforms: [...t.waveforms] } : {}), ...(t.noise ? { noise: [...t.noise] } : {}),
		...(t.every ? { every: Array(n).fill('all') } : {}), // only the notes placed keep an Every (item 75)
	};
	for (const [i, x] of notes) {
		if (i < 0 || i >= n) continue;
		out.steps[i] = true; out.velocities[i] = x.vel; out.pitches[i] = x.hz; out.ratchets[i] = x.rat; out.repeatNotes[i] = x.rep;
		out.accents[i] = x.acc; out.slides[i] = x.sld;
		if (out.waveforms && x.wave) out.waveforms[i] = x.wave;
		if (out.noise && x.noise != null) out.noise[i] = x.noise;
		if (out.every && x.ev) out.every[i] = x.ev;
	}
	return out;
}

// Rhythms a new rhythm is picked from (16 steps): the 3-3-2s, dotted eighths, off-beats...
const RHYTHMS: number[][] = [
	[0, 3, 6, 8, 11, 14], [0, 3, 6, 9, 12, 14], [0, 2, 3, 6, 8, 10, 11, 14], [0, 4, 6, 10, 12], [0, 1, 4, 6, 8, 9, 12, 14],
	[2, 6, 10, 14], [0, 3, 7, 10, 12, 15], [0, 6, 8, 14], [0, 2, 6, 8, 10, 14], [0, 3, 4, 7, 8, 11, 12, 15],
	[0, 2, 4, 7, 10, 12], [0, 6, 12, 14], [0, 1, 2, 6, 8, 9, 10, 14], [0, 3, 5, 8, 11, 13],
];
const euclid = (k: number, n: number) => Array.from({ length: n }, (_, i) => i).filter((i) => Math.floor((i * k) / n) !== Math.floor(((i - 1) * k) / n) || i === 0);
/** How unlike two rhythms are (0 the same, 1 nothing shared) */
function distance(a: number[], b: number[]): number {
	const sa = new Set(a), shared = b.filter((i) => sa.has(i)).length;
	return 1 - shared / new Set([...a, ...b]).size;
}

/** A's notes in a new rhythm: one about as busy, the most unlike A's of a few */
function newRhythm(t: RhythmTrack, r: Rng): RhythmTrack {
	const n = t.steps.length;
	const hits = lit(t.steps);
	const k = hits.length;
	const scale = n / 16;
	const options = [...RHYTHMS.map((x) => x.map((i) => Math.round(i * scale)).filter((i) => i < n)),
		...[k - 1, k + 1].filter((c) => c >= 3 && c < n).map((c) => euclid(c, n).map((i) => mod(i + 2, n)).sort((a, b) => a - b))]
		.filter((x) => Math.abs(x.length - k) <= Math.max(2, k / 3));
	const ranked = (options.length ? options : [euclid(Math.max(3, k), n)]).map((x) => ({ x, d: distance(hits, x) + r() * 0.25 })).sort((a, b) => b.d - a.d);
	const onsets = ranked[0].x;
	const notes = hits.map((i) => noteAt(t, i));
	return placed(t, onsets.map((i, j) => [i, notes[j % notes.length]]));
}

/** A's rhythm with a new line: steps of the scale, the strong beats on the chord, ending on its root */
function newLine(t: RhythmTrack, key: PartKey, r: Rng): RhythmTrack {
	const hits = lit(t.steps);
	if (hits.length < 2) return t;
	const { rootPc, steps, chord, min, max } = key;
	const first = scaleIndex(t.pitches[hits[0]], rootPc, steps).at;
	const lo = first - 3, hi = first + 6;
	const inChord = (at: number) => chord.includes(mod(rootPc + steps[mod(at, steps.length)], 12));
	const fits = (at: number) => { const hz = hzAt(at, rootPc, steps); return at >= lo && at <= hi && hz >= min && hz <= max; };
	let at = first, dir = r() < 0.5 ? 1 : -1;
	const ats = [at];
	for (let j = 1; j < hits.length; j++) {
		const strong = hits[j] % 4 === 0;
		if (r() < 0.3) dir = -dir;
		let next: number;
		if (strong) {
			// The nearest chord note the way it's going (else the other way)
			const tried = [1, 2, 3, 4].map((d) => at + d * dir).concat([1, 2, 3, 4].map((d) => at - d * dir));
			next = tried.find((x) => inChord(x) && fits(x)) ?? at;
		} else {
			const size = r() < 0.75 ? 1 : 2;
			next = at + size * dir;
			if (!fits(next)) { dir = -dir; next = at + size * dir; }
			if (!fits(next)) next = at;
		}
		at = next;
		ats.push(at);
	}
	const out = placed(t, hits.map((i, j) => [i, { ...noteAt(t, i), hz: foldIntoRange(hzAt(ats[j], rootPc, steps), min, max) }]));
	const last = hits[hits.length - 1];
	out.pitches[last] = nearestPc(chord[0], out.pitches[hits[hits.length - 2]], min, max);
	return out;
}

/** Turned over: each note as far below the first as it was above it (along the scale) */
function turnedOver(t: RhythmTrack, key: PartKey): RhythmTrack {
	const hits = lit(t.steps);
	if (!hits.length) return t;
	const { rootPc, steps, min, max } = key;
	const first = scaleIndex(t.pitches[hits[0]], rootPc, steps).at;
	const flip = (hz: number) => { const s = scaleIndex(hz, rootPc, steps); return foldIntoRange(hzAt(2 * first - s.at, rootPc, steps, s.rest), min, max); };
	return placed(t, hits.map((i) => [i, { ...noteAt(t, i), hz: flip(t.pitches[i]) }]));
}

/** Backwards: the bar from its end (step i at n − i, the downbeat kept), each note with its own */
function backwards(t: RhythmTrack): RhythmTrack {
	const n = t.steps.length;
	return placed(t, lit(t.steps).map((i) => [mod(n - i, n), noteAt(t, i)]));
}

/** Call and response: the first half as A's, the second half its rhythm, a line falling from a
 * chord note above to the chord's root */
function response(t: RhythmTrack, key: PartKey, r: Rng): RhythmTrack {
	const n = t.steps.length, half = Math.floor(n / 2);
	let call = lit(t.steps).filter((i) => i < half);
	if (call.length < 2) call = lit(t.steps).filter((i) => i >= half).map((i) => i - half);
	if (call.length < 2) return t;
	const { rootPc, steps, chord, min, max } = key;
	const notes: [number, Note][] = call.map((i) => [i, noteAt(t, i < half && t.steps[i] ? i : i + half)]);
	// From the 3rd or 5th above the chord's root, down by steps to the root
	const rootAt = scaleIndex(nearestPc(chord[0], t.pitches[call[0]], min, max), rootPc, steps).at;
	const top = rootAt + (r() < 0.5 ? 2 : 4) + (call.length > 4 ? 2 : 0);
	const k = call.length, loud = loudness(t);
	call.forEach((i, j) => {
		const at = j === k - 1 ? rootAt : Math.max(rootAt + 1, top - Math.round((j * (top - rootAt)) / (k - 1)));
		const src = noteAt(t, notes[j][0]);
		notes.push([i + half, { ...src, hz: foldIntoRange(hzAt(at, rootPc, steps), min, max), vel: j === k - 1 ? src.vel : near(src.vel * 0.9, loud) }]);
	});
	return placed(t, notes);
}

/** Half time: the first half stretched over the bar (its second half, if the first has fewer than two hits) */
function halfTime(t: RhythmTrack): RhythmTrack {
	const n = t.steps.length, half = Math.floor(n / 2);
	let from = lit(t.steps).filter((i) => i < half);
	let off = 0;
	if (from.length < 2) { from = lit(t.steps).filter((i) => i >= half); off = half; }
	return placed(t, from.map((i) => [(i - off) * 2, noteAt(t, i)]));
}

/** Filled in: a pickup a step before a hit after a gap (a step of the scale toward it, softer), a
 * hit repeated */
function filledIn(t: RhythmTrack, key: PartKey, r: Rng): RhythmTrack {
	const n = t.steps.length;
	const hits = lit(t.steps);
	if (!hits.length) return t;
	const { rootPc, steps, min, max } = key;
	const notes: [number, Note][] = hits.map((i) => [i, noteAt(t, i)]), loud = loudness(t);
	hits.forEach((i, j) => {
		const prev = hits[mod(j - 1, hits.length)];
		const gap = mod(i - prev, n) || n;
		if (gap < 2 || r() > (gap >= 3 ? 0.8 : 0.45)) return;
		const at = mod(i - 1, n);
		const s = scaleIndex(t.pitches[i], rootPc, steps);
		const from = scaleIndex(t.pitches[prev], rootPc, steps).at;
		const toward = from > s.at ? 1 : from < s.at ? -1 : r() < 0.5 ? 1 : -1;
		notes.push([at, { ...noteAt(t, i), hz: foldIntoRange(hzAt(s.at + toward, rootPc, steps, s.rest), min, max), vel: near(Math.max(asLoud(0.3, loud), t.velocities[i] * 0.65), loud), rat: 1, acc: false }]);
	});
	const out = placed(t, notes);
	const longest = hits.reduce((b, i, j) => (mod(hits[(j + 1) % hits.length] - i, n) > mod(hits[(b + 1) % hits.length] - hits[b], n) ? j : b), 0);
	out.ratchets[hits[longest]] = 2;
	return out;
}

/** Displaced: the bar two or three steps later (whichever is less like A) */
function displaced(t: RhythmTrack, r: Rng): RhythmTrack {
	const n = t.steps.length;
	const hits = lit(t.steps);
	const by = [2, 3].map((k) => ({ k, d: distance(hits, hits.map((i) => mod(i + k, n))) + r() * 0.1 })).sort((a, b) => b.d - a.d)[0].k;
	return placed(t, hits.map((i) => [mod(i + by, n), noteAt(t, i)]));
}

/** The Synth's pattern varied (A moved to its chord already) */
export function varySynth(t: RhythmTrack, v: SynthVariation, key: PartKey, r: Rng): RhythmTrack {
	if (!t.steps.some(Boolean)) return t;
	switch (v) {
		case 'rhythm': return newRhythm(t, r);
		case 'line': return newLine(t, key, r);
		case 'over': return turnedOver(t, key);
		case 'backwards': return backwards(t);
		case 'response': return response(t, key, r);
		case 'half': return halfTime(t);
		case 'filled': return filledIn(t, key, r);
		default: return displaced(t, r);
	}
}

// The Synth END

// The Bass START

export const BASS_LINES = ['octaves', 'walk', 'tresillo', 'offbeat'] as const;
export type BassLine = typeof BASS_LINES[number];
export const BASS_LINE_NAMES: Record<BassLine, string> = { octaves: 'Octaves', walk: 'A walk', tresillo: '3-3-2', offbeat: 'Off-beats' };

/** A new bass line on the chord, from its root nearest A's first note, as loud as A's */
export function bassLine(a: BassTrack, line: BassLine, key: PartKey, range: [number, number] = [BASS_MIN_HZ, BASS_MAX_HZ]): BassTrack {
	const n = a.steps.length;
	const first = a.steps.findIndex(Boolean);
	if (first < 0) return a;
	const [min, max] = range;
	let root = nearestPc(key.chord[0], a.pitches[first], min, max);
	if (root * 2 > max && root / 2 >= min) root /= 2; // room for its octave
	const up = (semis: number) => foldIntoRange(root * 2 ** (semis / 12), min, max);
	const iv = (pc: number) => mod(pc - key.chord[0], 12);
	const third = iv(key.chord[1] ?? key.chord[0] + 4), fifth = iv(key.chord[2] ?? key.chord[0] + 7);
	// The 6th: the scale's note two steps above the 5th
	const sixth = iv(key.rootPc + key.steps[mod(key.steps.findIndex((s) => mod(key.rootPc + s, 12) === key.chord[0]) + 5, key.steps.length)]);
	const hits: [number, number, number][] = // step, semitones above the root, velocity
		line === 'octaves' ? Array.from({ length: n / 2 }, (_, k) => [k * 2, k % 2 ? 12 : 0, k % 2 ? 0.8 : 1])
		: line === 'walk' ? [[0, 0, 1], [4, third, 0.85], [8, fifth, 0.9], [12, sixth, 0.85], [14, fifth, 0.7]]
		: line === 'tresillo' ? [[0, 0, 1], [3, 0, 0.8], [6, fifth, 0.85], [8, 0, 1], [11, 12, 0.8], [14, fifth, 0.85]]
		: [[2, 0, 1], [6, 0, 1], [10, 0, 1], [14, 0, 1]];
	const loud = loudness(a);
	const t: BassTrack = {
		machine: 'bass', steps: Array(n).fill(false), velocities: Array(n).fill(loud), pitches: Array(n).fill(root),
		accents: Array(n).fill(false), slides: Array(n).fill(false), ties: Array(n).fill(false),
	};
	for (const [i, s, v] of hits) {
		const at = Math.round((i * n) / 16);
		if (at >= n) continue;
		t.steps[at] = true; t.velocities[at] = asLoud(v, loud); t.pitches[at] = up(s);
	}
	if (line === 'tresillo') t.accents[0] = true;
	return t;
}

// The Bass END

// The Drums START

export const GROOVES = ['half', 'busy', 'break', 'four', 'toms'] as const;
export type Groove = typeof GROOVES[number];
export const GROOVE_NAMES: Record<Groove, string> = { half: 'Half time', busy: 'Busy hats', break: 'Breakbeat', four: 'Four on the floor', toms: 'Toms' };

/** Which Drums slot is the kick, the snare... (song.ts's drumKind() of each slot's sound) */
export type DrumRoles = { kick: number; snare: number; hat: number; open: number; perc: number | null };

/** A new groove: the kick, snare and hats (and the toms, an open hat) written fresh, the other rows as A's */
export function groove(a: DrumRow[], g: Groove, roles: DrumRoles, n: number): DrumRow[] {
	const rows = a.map(copyDrumRow);
	if (!rows.some((r) => r.steps.some(Boolean))) return rows;
	const { kick, snare, hat, open, perc } = roles;
	const write = (row: number, hits: [number, number][]) => {
		if (row < 0 || !rows[row]) return;
		const r = drumRow(n);
		for (const [i, v] of hits) { const at = Math.round((i * n) / 16); if (at < n) { r.steps[at] = true; r.velocities[at] = v; } }
		rows[row] = r;
	};
	const eighths = (v = 0.8): [number, number][] => Array.from({ length: 8 }, (_, k) => [k * 2, k % 2 ? v * 0.75 : v]);
	if (g === 'half') {
		write(kick, [[0, 1], [10, 0.8]]); write(snare, [[8, 1]]); write(hat, eighths(0.7));
	} else if (g === 'busy') {
		write(hat, Array.from({ length: 16 }, (_, i) => [i, i % 4 === 0 ? 0.9 : i % 2 === 0 ? 0.7 : 0.4]));
		if (open >= 0 && open !== hat) write(open, [[14, 0.7]]);
	} else if (g === 'break') {
		write(kick, [[0, 1], [2, 0.7], [10, 0.9]]); write(snare, [[4, 1], [7, 0.35], [9, 0.35], [12, 1]]); write(hat, eighths(0.75));
	} else if (g === 'four') {
		write(kick, [[0, 1], [4, 1], [8, 1], [12, 1]]); write(snare, [[4, 0.9], [12, 0.9]]);
		if (open >= 0 && open !== hat) { write(open, [[2, 0.7], [6, 0.7], [10, 0.7], [14, 0.7]]); write(hat, [[0, 0.6], [4, 0.6], [8, 0.6], [12, 0.6]]); }
		else write(hat, [[2, 0.9], [6, 0.9], [10, 0.9], [14, 0.9]]);
	} else {
		write(kick, [[0, 1], [8, 0.9]]); write(snare, [[12, 1]]);
		if (perc != null && perc !== snare && perc !== kick) write(perc, [[3, 0.8], [6, 0.9], [10, 0.8], [13, 0.9], [14, 1]]);
		write(hat, eighths(0.6));
	}
	return rows;
}

// The Drums END

// Evolve START

/** Evolve: `changes` small changes, spread over the Synth, Bass and Drums (those with something on) */
export function evolve(
	t: { rhythm?: RhythmTrack; bass?: BassTrack; drums?: DrumRow[] }, changes: number, key: PartKey, roles: DrumRoles, r: Rng,
): { rhythm?: RhythmTrack; bass?: BassTrack; drums?: DrumRow[] } {
	const rhythm = t.rhythm && placed(t.rhythm, lit(t.rhythm.steps).map((i) => [i, noteAt(t.rhythm!, i)]));
	const bass = t.bass && { ...t.bass, steps: [...t.bass.steps], velocities: [...t.bass.velocities], pitches: [...t.bass.pitches], accents: [...t.bass.accents], slides: [...t.bass.slides], ties: [...t.bass.ties],
		...(t.bass.every ? { every: [...t.bass.every] } : {}) };
	const drums = t.drums?.map(copyDrumRow);
	const { rootPc, steps, min, max } = key;
	const ops: (() => boolean)[] = [];
	if (rhythm && rhythm.steps.some(Boolean)) {
		const syn = rhythm;
		ops.push(() => { // a note a step of the scale away (not the first)
			const hits = lit(syn.steps).slice(1);
			if (!hits.length) return false;
			const i = pick(r, hits), s = scaleIndex(syn.pitches[i], rootPc, steps);
			syn.pitches[i] = foldIntoRange(hzAt(s.at + (r() < 0.5 ? 1 : -1) * (r() < 0.7 ? 1 : 2), rootPc, steps, s.rest), min, max);
			return true;
		}, () => { // a hit moved a step, into a free one
			const hits = lit(syn.steps).filter((i) => i > 0);
			const i = hits.length ? pick(r, hits) : -1, to = i + (r() < 0.5 ? 1 : -1);
			if (i < 0 || to <= 0 || to >= syn.steps.length || syn.steps[to]) return false;
			Object.assign(syn, placed(syn, lit(syn.steps).map((j) => [j === i ? to : j, noteAt(syn, j)])));
			return true;
		}, () => { // a hit added after one (its note), softer
			const free = lit(syn.steps).map((i) => i + 2).filter((i) => i < syn.steps.length && !syn.steps[i] && !syn.steps[i - 1]);
			if (!free.length) return false;
			const i = pick(r, free);
			syn.steps[i] = true; syn.velocities[i] = near(syn.velocities[i - 2] * 0.7, loudness(t.rhythm!)); syn.pitches[i] = syn.pitches[i - 2];
			return true;
		}, () => { // a hit taken away (not the first, nor the only ones)
			const hits = lit(syn.steps).slice(1);
			if (hits.length < 3) return false;
			syn.steps[pick(r, hits)] = false;
			return true;
		}, () => { // a repeat
			const hits = lit(syn.steps).filter((i) => syn.ratchets[i] < 2);
			if (!hits.length) return false;
			syn.ratchets[pick(r, hits)] = 2;
			return true;
		});
	}
	if (bass && bass.steps.some(Boolean)) {
		ops.push(() => { // a note to its octave or fifth
			const hits = lit(bass.steps).slice(1);
			if (!hits.length) return false;
			const i = pick(r, hits), up = r() < 0.5 ? 12 : 7;
			const hz = bass.pitches[i] * 2 ** (up / 12);
			bass.pitches[i] = hz <= BASS_MAX_HZ ? hz : bass.pitches[i] * 2 ** ((up - 12) / 12);
			return true;
		}, () => { // a hit added on a free off-beat (A's first note)
			const free = [3, 6, 7, 10, 11, 14, 15].map((i) => Math.round((i * bass.steps.length) / 16)).filter((i) => i < bass.steps.length && !bass.steps[i]);
			if (!free.length) return false;
			const i = pick(r, free), first = bass.steps.findIndex(Boolean);
			bass.steps[i] = true; bass.velocities[i] = asLoud(0.8, loudness(t.bass!)); bass.pitches[i] = bass.pitches[first]; bass.ties[i] = false; bass.slides[i] = false;
			if (bass.every) bass.every[i] = 'all'; // a new note plays every bar (item 75)
			if (i > 0) bass.ties[i - 1] = false;
			return true;
		});
	}
	if (drums && drums.some((row) => row.steps.some(Boolean))) {
		const set = (row: number, i: number, v: number) => { const d = drums[row]; if (!d) return false; d.steps[i] = !d.steps[i]; d.velocities[i] = v; d.repeats[i] = 1; d.ghosts[i] = false; return true; };
		const n = drums[0].steps.length;
		ops.push(
			() => set(roles.hat, pick(r, Array.from({ length: n }, (_, i) => i).filter((i) => i % 2)), 0.5), // a hat on a sixteenth (or one off)
			() => { const free = [3, 7, 10, 11, 14].filter((i) => i < n && !drums[roles.kick]?.steps[i]); return free.length ? set(roles.kick, pick(r, free), 0.8) : false; }, // a kick
			() => { const free = [7, 9, 15].filter((i) => i < n && !drums[roles.snare]?.steps[i]); return free.length ? set(roles.snare, pick(r, free), 0.4) : false; }, // a ghost snare
		);
	}
	for (let done = 0, tries = 0; done < changes && ops.length && tries < 50; tries++) if (pick(r, ops)()) done++;
	return { rhythm, bass, drums };
}

/** Evolve into a slot (item 63; the maintainer's pick: 6 changes): the pattern showing with a few
 * small changes, as Copy writes it. Drift's Pulse, and a machine with nothing on, as they are */
export const EVOLVE_CHANGES = 6;
export function evolveSlot(a: PatternSlot, n: number, key: PartKey, roles: DrumRoles, r: Rng, changes = EVOLVE_CHANGES): PatternSlot {
	const rhythm = rhythmOf(a), bass = bassOf(a);
	const drums = a.tracks.some((t) => t.machine === 'drums') ? drumRowsOf(a, n) : undefined;
	const e = evolve({ rhythm: rhythm ?? undefined, bass: bass ?? undefined, drums }, changes, key, roles, r);
	return {
		tracks: a.tracks.map((t): PatternTrack => {
			if (t.machine === 'rhythm' && e.rhythm) return e.rhythm;
			if (t.machine === 'bass' && e.bass) return { ...e.bass, machine: 'bass' };
			if (t.machine === 'drums' && e.drums) return drumsTrackFrom(e.drums);
			return JSON.parse(JSON.stringify(t));
		}),
	};
}

// Evolve END

