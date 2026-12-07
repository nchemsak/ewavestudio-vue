// src/lib/patterns/song.ts
// The Song dice (the plan's item 35): a dice beside the rail's Copy makes a short song from the
// pattern showing, which is kept as A: patterns B, C and D, and the chain. Pure (no Vue),
// unit-tested.
//
// A roll (rollSong()) picks a form, and for each slot a chord and an energy, and the chain:
// - Four chords: I–V–vi–IV (in a minor scale i–VI–III–VII), a slot each, chained A B C D.
// - Two chords with a breakdown: I and IV full, then I and IV quiet, chained A B A B C D C D,
//   so the drop is A coming round.
// - Blues: the 12-bar's moves in 8 cells, A A B A C B A D (I I IV I V IV I V), D the
//   turnaround with a fill.
// - Build and drop: one chord; main, a variation, a breakdown and a build, chained
//   A B A B C C D D, the drop again A coming round.
// Then makeSong() builds the slots from A, using only what slots hold:
// - The Synth and Bass move to the chord by steps of the scale (IV is three steps up, V three
//   down: the nearer way, the other way if that leaves the pads' range).
// - The energy: an answer (the Synth's second half answers its first, ending on the chord's
//   root), a lift (the Synth an octave up, the hats on the off-beats, a crash on step 1 if a
//   Drums slot has one), a breakdown (the kick or all the drums out, the bass out or one held
//   note, the Synth every other note, softer, on a softer wave) or a build (a snare roll getting
//   louder, the bass in eighths on the root, the Synth's hits getting louder: with Filter's VEL
//   switch on, its filter opens as it goes). A fill takes the bar's last beat.
// - A machine with nothing on in A stays empty.
// Drift's bars aren't a slot's: songDriftChords() lines them up with the chain's cells, each the
// cell's chord as Drift's plates can hold it (IV and vi, which the plates can't spell, as the
// notes they share). Its Pulse is (the plan's item 40): songPulse() gives a breakdown none, a
// build a 1/16 gate, and a drop Duck, while Drift holds a chord.

import { NOTE_TO_SEMITONE, SCALES, foldIntoRange, freqToMidiExact, keyPrefersFlats, midiToFreq, nearestInScale, type KeyScale } from '../melody/theory';
import { DRIFT_MAX_BARS, DRIFT_PLATES, chordLabel, platePitchClasses, plateSpelling } from '../../audio/drift';
import { BASS_MAX_HZ, BASS_MIN_HZ } from '../../audio/bass';
import { copyDrumRow, drumRow, type DrumRow, type KitId } from '../../audio/drums';
import { SLOT_COUNT, bassOf, driftOf, driftTrackFrom, drumRowsOf, drumsTrackFrom, emptyChain, rhythmOf, type BassTrack, type Chain, type DriftPulse, type PatternSlot, type PatternTrack, type RhythmTrack } from './slots';
import type { Rng } from './random';

const mod = (n: number, m: number) => ((n % m) + m) % m;
const pick = <T,>(r: Rng, list: readonly T[]) => list[Math.min(list.length - 1, Math.floor(r() * list.length))];
const r05 = (v: number) => Math.round(v * 20) / 20;

// The plan START

export const SONG_FORMS = ['four', 'two', 'blues', 'build'] as const;
export type SongForm = typeof SONG_FORMS[number];
export const SONG_FORM_NAMES: Record<SongForm, string> = {
	four: 'Four chords', two: 'Two chords', blues: 'Blues', build: 'Build & drop',
};

/** What a slot does besides its chord */
export type Energy = 'main' | 'answer' | 'lift' | 'breakdown' | 'build';

export type SongPart = {
	degree: number;          // the chord: steps of the scale above the key's root (0 I, 3 IV, 4 V, 5 vi)
	energy: Energy;
	fill: 'none' | 'snare' | 'toms'; // a drum fill on the bar's last beat
	openHats: boolean;       // the hats on the off-beats (a lift has them always)
	drumsOut: 'kick' | 'all'; // a breakdown: the kick out, or every drum
	bassHold: boolean;       // a breakdown's bass: one held note (else out)
	answerStep: 1 | -1;      // an answer's second half, a step of the scale up or down
};

export type SongPlan = { form: SongForm; minor: boolean; parts: SongPart[]; chain: Chain };

/** Whether a scale is minor (its third is minor): the forms pick their minor chords */
export function isMinorScale(scale: KeyScale): boolean {
	const s: readonly number[] = scale !== 'none' && SCALES[scale] ? SCALES[scale] : SCALES.major;
	return s.includes(3) && !s.includes(4);
}

/** The seven notes the chords are built on and the parts move along: the Melody Maker's scale
 * when it has seven, else major or natural minor (a pentatonic scale's or no scale's) */
export function harmonyScale(scale: KeyScale): readonly number[] {
	if (scale !== 'none' && SCALES[scale]?.length === 7) return SCALES[scale];
	return isMinorScale(scale) ? SCALES.naturalMinor : SCALES.major;
}

function part(degree: number, energy: Energy, more: Partial<SongPart> = {}): SongPart {
	return { degree, energy, fill: 'none', openHats: false, drumsOut: 'kick', bassHold: false, answerStep: 1, ...more };
}

/** A roll: a form, a chord and an energy per slot, and the chain (A is the pattern showing) */
export function rollSong(scale: KeyScale, r: Rng = Math.random): SongPlan {
	const minor = isMinorScale(scale);
	const form = pick(r, SONG_FORMS);
	const step = (): 1 | -1 => (r() < 0.5 ? 1 : -1);
	const fill = (): 'snare' | 'toms' => (r() < 0.5 ? 'snare' : 'toms');
	// A full slot that isn't A: as A, an answer, or (some forms) a lift
	const full = (degree: number, energies: Energy[]) => {
		const energy = pick(r, energies);
		return part(degree, energy, { answerStep: step(), openHats: energy === 'answer' && r() < 0.3 });
	};
	let parts: SongPart[];
	let chain: number[];
	if (form === 'four') {
		const [, b, c, d] = minor ? [0, 5, 2, 6] : [0, 4, 5, 3];
		parts = [part(0, 'main'), full(b, ['main', 'answer']), full(c, ['main', 'answer', 'lift']),
			{ ...full(d, ['main', 'answer']), fill: fill() }];
		chain = [0, 1, 2, 3];
	} else if (form === 'two') {
		const drumsOut = r() < 0.5 ? 'kick' : 'all';
		const bassHold = r() < 0.5;
		parts = [part(0, 'main'), full(3, ['main', 'answer', 'lift']),
			part(0, 'breakdown', { drumsOut, bassHold }), part(3, 'breakdown', { drumsOut, bassHold, fill: fill() })];
		chain = [0, 1, 0, 1, 2, 3, 2, 3];
	} else if (form === 'blues') {
		// I I IV I V IV I V: the 12-bar's moves in 8 cells, the last V (D) a turnaround with a fill
		parts = [part(0, 'main'), full(3, ['main', 'answer']), full(4, ['main', 'lift']),
			part(4, 'answer', { answerStep: step(), fill: fill() })];
		chain = [0, 0, 1, 0, 2, 1, 0, 3];
	} else {
		// One chord: a variation (an answer or a lift, open hats or a fill), a breakdown, a build
		const b = full(0, ['answer', 'lift']);
		const variation = r() < 0.5 ? { ...b, openHats: true } : { ...b, fill: fill() };
		parts = [part(0, 'main'), variation, part(0, 'breakdown', { drumsOut: r() < 0.5 ? 'kick' : 'all', bassHold: r() < 0.5 }), part(0, 'build')];
		chain = [0, 1, 0, 1, 2, 2, 3, 3];
	}
	return { form, minor, parts, chain: [...chain, ...emptyChain()].slice(0, emptyChain().length) };
}

// The plan END

// Notes START

/** A pitch moved `k` steps along the scale (from `rootPc`), keeping its fine tuning and any
 * offset of a note that isn't in the scale */
export function stepHz(hz: number, k: number, rootPc: number, steps: readonly number[]): number {
	const exact = freqToMidiExact(hz);
	const m = Math.round(exact);
	const cents = exact - m;
	const base = nearestInScale(m, rootPc, steps);
	const rel = base - rootPc;
	const L = steps.length;
	const idx = steps.indexOf(mod(rel, 12));
	const at = Math.floor(rel / 12) * L + idx + k;
	return midiToFreq(rootPc + 12 * Math.floor(at / L) + steps[mod(at, L)] + (m - base) + cents);
}

/** Every pad moved to the chord `degree` steps up the scale, the nearer way (IV up three, V down
 * three), or the other way when that keeps every pad in range; a pad still out of it folded */
export function moveToChord(pitches: number[], degree: number, rootPc: number, steps: readonly number[], min: number, max: number): number[] {
	const L = steps.length;
	const d = mod(degree, L);
	if (!d) return pitches.slice();
	const near = d <= L / 2 ? d : d - L;
	const far = near > 0 ? near - L : near + L;
	const fits = (k: number) => pitches.every((hz) => { const x = stepHz(hz, k, rootPc, steps); return x >= min - 1e-6 && x <= max + 1e-6; });
	const k = fits(near) || !fits(far) ? near : far;
	return pitches.map((hz) => foldIntoRange(stepHz(hz, k, rootPc, steps), min, max));
}

/** The note of pitch class `pc` nearest `hz`, folded into range */
export function nearestPcHz(pc: number, hz: number, min: number, max: number): number {
	const m = freqToMidiExact(hz);
	const base = Math.floor((m - pc) / 12) * 12 + pc;
	const to = m - base <= base + 12 - m ? base : base + 12;
	return foldIntoRange(midiToFreq(to), min, max);
}

/** The chord's notes (pitch classes): the triad on `degree` of the harmony scale */
export function chordPcs(degree: number, root: string, scale: KeyScale): number[] {
	const steps = harmonyScale(scale);
	const r = NOTE_TO_SEMITONE[root] ?? 9;
	return [0, 2, 4].map((k) => mod(r + steps[mod(degree + k, 7)], 12));
}

/** The chord's name ("Am", "F", "B°"), spelled as the key */
export function chordName(degree: number, root: string, scale: KeyScale): string {
	const r = NOTE_TO_SEMITONE[root] ?? 9;
	const names = plateSpelling(harmonyScale(scale).map((st) => r + st), keyPrefersFlats(root) ? 'flat' : 'sharp');
	return chordLabel(chordPcs(degree, root, scale), names).replace(/dim$/, '°');
}

// Notes END

// The parts START

export type DrumKind = 'kick' | 'snare' | 'perc' | 'hat' | 'open' | 'crash';
const KINDS: Partial<Record<KitId, DrumKind>> = {
	kick: 'kick', sub: 'kick', subclick: 'kick', round: 'kick',
	snare: 'snare', clap: 'snare', rim: 'snare', pang: 'snare',
	tom: 'perc', conga: 'perc', wood: 'perc',
	closed: 'hat', shaker: 'hat', hat: 'hat', metal: 'hat',
	open: 'open', crash: 'crash', china: 'crash',
};
/** What a Drums slot's sound is ('kit:snare' a snare); a kept sound's is unknown (null) */
export function drumKind(ref: string): DrumKind | null {
	return ref.startsWith('kit:') ? KINDS[ref.slice(4) as KitId] ?? null : null;
}

export type SongContext = {
	root: string;
	scale: KeyScale;
	n: number;                  // steps
	padRange: [number, number]; // the Synth's pads (100–2000 Hz)
	bassRange?: [number, number];
	drumKinds: (DrumKind | null)[]; // each Drums slot's sound, to find the kick, the snare...
	drifting?: boolean;         // the Drift machine holds a chord (its Pulse then follows the energies)
};

// A softer wave for a breakdown (a recording stays itself)
const SOFTER: Record<string, string> = {
	sawtooth: 'triangle', square: 'triangle', pulse: 'triangle', hollow: 'triangle',
	organ: 'sine', glass: 'sine', triangle: 'sine', sine: 'sine',
};

function rhythmPart(a: RhythmTrack, p: SongPart, ctx: SongContext): RhythmTrack {
	const steps = harmonyScale(ctx.scale);
	const rootPc = NOTE_TO_SEMITONE[ctx.root] ?? 9;
	const [min, max] = ctx.padRange;
	const n = a.steps.length;
	const t: RhythmTrack = {
		...a, steps: [...a.steps], velocities: [...a.velocities], ratchets: [...a.ratchets], repeatNotes: [...a.repeatNotes],
		accents: [...(a.accents ?? a.steps.map(() => false))], slides: [...(a.slides ?? a.steps.map(() => false))],
		pitches: moveToChord(a.pitches, p.degree, rootPc, steps, min, max),
		...(a.waveforms ? { waveforms: [...a.waveforms] } : {}),
		...(a.noise ? { noise: [...a.noise] } : {}),
	};
	if (!t.steps.some(Boolean)) return t;
	const lit = () => t.steps.flatMap((on, i) => (on ? [i] : []));
	if (p.energy === 'answer') {
		// The second half answers the first: its rhythm (the first half's, if it has none), a step
		// of the scale away, ending on the chord's root
		const half = Math.floor(n / 2);
		if (!t.steps.slice(half).some(Boolean)) {
			for (const f of ['steps', 'velocities', 'pitches', 'ratchets', 'repeatNotes', 'waveforms', 'noise', 'accents', 'slides'] as const) {
				const list = t[f] as unknown[] | undefined;
				if (list) for (let i = half; i < n; i++) list[i] = list[i - half];
			}
		}
		const second = lit().filter((i) => i >= half);
		for (const i of second) t.pitches[i] = foldIntoRange(stepHz(t.pitches[i], p.answerStep, rootPc, steps), min, max);
		const last = second[second.length - 1];
		if (last != null) t.pitches[last] = nearestPcHz(chordPcs(p.degree, ctx.root, ctx.scale)[0], t.pitches[last], min, max);
	} else if (p.energy === 'lift') {
		t.pitches = t.pitches.map((hz) => (hz * 2 <= max ? hz * 2 : hz));
	} else if (p.energy === 'breakdown') {
		// Every other hit, softer, on a softer wave
		lit().forEach((i, k) => {
			if (k % 2) t.steps[i] = false;
			else t.velocities[i] = Math.max(0.2, r05(t.velocities[i] * 0.6));
		});
		if (t.waveforms) t.waveforms = t.waveforms.map((w) => SOFTER[w] ?? w);
	} else if (p.energy === 'build') {
		// Louder and louder across the bar (with VEL on, brighter too)
		for (const i of lit()) t.velocities[i] = r05(0.25 + 0.75 * (i / Math.max(1, n - 1)));
	}
	return t;
}

function bassPart(a: BassTrack, p: SongPart, ctx: SongContext): BassTrack {
	const steps = harmonyScale(ctx.scale);
	const rootPc = NOTE_TO_SEMITONE[ctx.root] ?? 9;
	const [min, max] = ctx.bassRange ?? [BASS_MIN_HZ, BASS_MAX_HZ];
	const n = a.steps.length;
	const t: BassTrack = {
		machine: 'bass', steps: [...a.steps], velocities: [...a.velocities], accents: [...a.accents], slides: [...a.slides], ties: [...a.ties],
		pitches: moveToChord(a.pitches, p.degree, rootPc, steps, min, max),
	};
	const first = a.steps.findIndex(Boolean);
	if (first < 0) return t;
	// The chord's root nearest A's first note
	const root = nearestPcHz(chordPcs(p.degree, ctx.root, ctx.scale)[0], a.pitches[first], min, max);
	const plain = (on: (i: number) => boolean, vel: (i: number) => number, tie = false): BassTrack => ({
		machine: 'bass',
		steps: Array.from({ length: n }, (_, i) => on(i)),
		velocities: Array.from({ length: n }, (_, i) => (on(i) ? vel(i) : 1)),
		pitches: Array(n).fill(root),
		accents: Array(n).fill(false),
		slides: Array(n).fill(false),
		ties: Array.from({ length: n }, (_, i) => tie && i < n - 1),
	});
	// A held note is soft: held all bar, it would be as loud as the full slots' bass
	if (p.energy === 'breakdown') return p.bassHold ? plain((i) => i === 0, () => 0.4, true) : { ...t, steps: Array(n).fill(false) };
	if (p.energy === 'build') return plain((i) => i % 2 === 0, (i) => r05(0.5 + 0.5 * (i / Math.max(1, n - 2))));
	return t;
}

function drumsPart(a: DrumRow[], p: SongPart, ctx: SongContext): DrumRow[] {
	const n = ctx.n;
	const rows = a.map(copyDrumRow);
	if (!rows.some((r) => r.steps.some(Boolean))) return rows;
	const kinds = ctx.drumKinds;
	const find = (k: DrumKind, fallback: number | null) => { const i = kinds.indexOf(k); return i >= 0 ? i : fallback; };
	const kick = find('kick', 0)!, snare = find('snare', 1)!, hat = find('hat', 3)!;
	const open = kinds.findIndex((k, i) => k === 'open' && i !== hat);
	const crash = find('crash', null), perc = find('perc', null);
	const empty = () => drumRow(n);
	// A step set plainly (no variations)
	const set = (row: number, i: number, vel: number, repeats = 1) => {
		const r = rows[row];
		if (!r || i < 0 || i >= n) return;
		r.steps[i] = true; r.velocities[i] = vel; r.repeats[i] = repeats;
		r.chances[i] = 100; r.every[i] = 'all'; r.ghosts[i] = false;
	};
	const clear = (row: number, from: number, to: number) => {
		const r = rows[row];
		if (r) for (let i = Math.max(0, from); i < Math.min(n, to); i++) { r.steps[i] = false; r.repeats[i] = 1; r.ghosts[i] = false; }
	};
	const offbeats = Array.from({ length: n }, (_, i) => i).filter((i) => i % 4 === 2);
	if (p.energy === 'breakdown') {
		if (p.drumsOut === 'all') rows.forEach((_, k) => { rows[k] = empty(); });
		else rows[kick] = empty();
	} else if (p.energy === 'build') {
		// A snare roll getting louder: eighths, then sixteenths, the last beat doubled
		rows.forEach((_, k) => { rows[k] = empty(); });
		for (let i = 0; i < n; i++) {
			const beat = Math.floor(i / 4);
			if (beat < 2 ? i % 2 === 0 : true) set(snare, i, r05(0.3 + 0.7 * (i / Math.max(1, n - 1))), beat >= 3 ? 2 : 1);
		}
	} else {
		if (p.energy === 'lift' || p.openHats) {
			// Open hats: on the off-beats (an Open hat slot's, else the hat's alone)
			if (open >= 0) { for (const i of offbeats) { clear(hat, i, i + 1); set(open, i, 0.8); } }
			else { rows[hat] = empty(); for (const i of offbeats) set(hat, i, 0.9); }
		}
		if (p.energy === 'lift' && crash != null && crash !== kick && crash !== snare) set(crash, 0, 0.9);
	}
	if (p.fill !== 'none') {
		// The last beat: the snare in sixteenths getting louder (its last doubled), or two snares and two toms
		const from = n - 4;
		rows.forEach((_, k) => { if (k !== kick) clear(k, from, n); });
		clear(kick, from + 1, n);
		if (p.fill === 'toms' && perc != null && perc !== snare) {
			set(snare, from, 0.7); set(snare, from + 1, 0.8); set(perc, from + 2, 0.9); set(perc, from + 3, 1);
		} else {
			[0.55, 0.7, 0.85, 1].forEach((v, k) => set(snare, from + k, v, k === 3 ? 2 : 1));
		}
	}
	return rows;
}

/**
 * The song's four slots from A (the pattern showing), as the plan says: A as it is, B, C and D
 * each its chord and energy. A machine with nothing on in A stays empty.
 */
export function makeSong(a: PatternSlot, plan: SongPlan, ctx: SongContext): PatternSlot[] {
	const rhythm = rhythmOf(a), bass = bassOf(a), drift = driftOf(a);
	const hasDrums = a.tracks.some((t) => t.machine === 'drums');
	const drumRows = drumRowsOf(a, ctx.n);
	return Array.from({ length: SLOT_COUNT }, (_, s) => {
		const p = plan.parts[s];
		const pulse = drift ? [driftTrackFrom(songPulse(drift, plan, s, !!ctx.drifting))] : [];
		if (s === 0 || !p) return { tracks: [...a.tracks.filter((t) => t.machine !== 'drift').map((t) => JSON.parse(JSON.stringify(t)) as PatternTrack), ...pulse] };
		const tracks: PatternTrack[] = [];
		if (rhythm) tracks.push(rhythmPart(rhythm, p, ctx));
		if (bass) tracks.push(bassPart(bass, p, ctx));
		if (hasDrums) tracks.push(drumsTrackFrom(drumsPart(drumRows, p, ctx)));
		return { tracks: [...tracks, ...pulse] };
	});
}

// Drift's Pulse per slot (the plan's item 40), while Drift holds a chord: a breakdown's Off, so
// the chords swell freely; a build's a 1/16 gate, the tension; and where the form has a drop (Two
// chords, Build & drop: A coming round after the breakdown) the full slots, A among them, Duck,
// pumping. A Pulse A has already stays on its full slots (the drop is A's). Its Depth is A's
// (the knob's, set or not; 70 % if it's at 0). Otherwise, and in the forms without a drop, each
// slot keeps A's.
export const SONG_PULSE_DEPTH = 0.7;
export function songPulse(a: DriftPulse, plan: SongPlan, s: number, drifting: boolean): DriftPulse {
	const own: DriftPulse = { pulseMode: a.pulseMode, pulseDepth: a.pulseDepth };
	const p = plan.parts[s];
	if (!drifting || !p) return own;
	const depth = a.pulseDepth > 0 ? a.pulseDepth : SONG_PULSE_DEPTH;
	const on = a.pulseMode !== 'off' && a.pulseDepth > 0;
	if (p.energy === 'breakdown') return { pulseMode: 'off', pulseDepth: a.pulseDepth };
	if (p.energy === 'build') return { pulseMode: '1/16', pulseDepth: depth };
	const drop = plan.parts.some((x) => x.energy === 'breakdown' || x.energy === 'build');
	return drop && !on ? { pulseMode: 'duck', pulseDepth: depth } : own;
}

// The parts END

// Drift START

/** The plates that hold a chord: the plates whose notes are in it (none for a chord they share no note with) */
export function chordPlates(degree: number, root: string, scale: KeyScale): boolean[] {
	const pcs = new Set(chordPcs(degree, root, scale));
	return platePitchClasses(root, scale).slice(0, DRIFT_PLATES).map((pc) => pcs.has(pc));
}

/** Drift's bars lined up with the chain's cells: as many bars as filled cells (4 or 8), each
 * the cell's chord */
export function songDriftChords(plan: SongPlan, root: string, scale: KeyScale): { length: number; chords: boolean[][] } {
	const cells = plan.chain.filter((c): c is number => c != null);
	return {
		length: cells.length,
		chords: Array.from({ length: DRIFT_MAX_BARS }, (_, b) => (b < cells.length
			? chordPlates(plan.parts[cells[b]].degree, root, scale) : Array(DRIFT_PLATES).fill(false))),
	};
}

// Drift END

/** What the roll made, for the caption and screen readers: "Four chords", and the chords per slot */
export function songNames(plan: SongPlan, root: string, scale: KeyScale) {
	return {
		form: SONG_FORM_NAMES[plan.form],
		chords: plan.parts.map((p) => chordName(p.degree, root, scale)),
		chain: plan.chain.filter((c): c is number => c != null).map((c) => 'ABCD'[c]).join(' '),
	};
}
