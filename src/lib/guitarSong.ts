// The guitar helper's song (item 98; pure, unit-tested): the chord each bar plays, whatever made the
// pattern, and where the song is among them. guitar.ts has the shapes; GuitarHelper.vue draws them.

import { chordLabel, heldInBar, platePitchClasses, plateSpelling } from '../audio/drift';
import { NOTE_TO_SEMITONE, freqToMidiExact, keyPrefersFlats, type KeyScale } from './melody/theory';
import { chordName, partName, partPlates, rootUp } from './patterns/song';
import { chordPcs, type SlotPart } from './patterns/songParts';
import { bestCapo, chordOf } from './guitar';

// Each bar's chord START

/** A note a pattern plays, how much of the pattern it is, and whether it's Bass's */
export type HeardNote = { pc: number; weight: number; bass?: boolean };
/** A pattern as the helper hears it: its place in the song (the Song dice's), and its notes */
export type HeardPattern = { part: SlotPart | null; notes: HeardNote[] };
/** Drift's bars, null while it isn't heard */
export type HeardDrift = { chords: boolean[][]; length: number; follow: boolean } | null;
/** A bar's chord ("Am"), and the key it's in (a key change moves it) */
export type GuitarBar = { name: string; root: string };

export type GuitarSource = {
	root: string;
	scale: KeyScale;
	patterns: HeardPattern[];
	drift: HeardDrift;
	song: readonly number[] | null; // each of the song's bars' patterns; null: the pattern showing, over and over
	showing: number;
	shift?: number;                 // Drift's bar as the song's first starts, where it doesn't follow the patterns
};

/** Notes as heard: which pitch class, and for how many steps */
export function heardNotes(lane: { steps: readonly boolean[]; pitches: readonly number[]; ties?: readonly boolean[] }, bass = false): HeardNote[] {
	return lane.steps.flatMap((on, i) => (on ? [{
		pc: ((Math.round(freqToMidiExact(lane.pitches[i]!)) % 12) + 12) % 12,
		weight: 1 + (i === 0 ? 1 : 0) + (lane.ties?.[i] ? 1 : 0), ...(bass ? { bass } : {}),
	}] : []));
}

/** The key's triad a pattern's notes fit best (Bass's root counts twice); the key's own with none */
function triadOf(notes: readonly HeardNote[], root: string, scale: KeyScale): string {
	let best = 0, most = -1;
	for (let degree = 0; degree < 7; degree++) {
		const pcs = chordPcs(degree, root, scale);
		const fits = notes.reduce((n, x) => n + (pcs.includes(x.pc) ? x.weight : 0) + (x.bass && x.pc === pcs[0] ? x.weight : 0), 0);
		if (fits > most) { best = degree; most = fits; }
	}
	return chordName(best, root, scale);
}

const same = (a: readonly boolean[], b: readonly boolean[]) => a.every((on, i) => on === !!b[i]);

/**
 * The chord a pattern plays over a bar of Drift's (`plates`: what it holds; null: it isn't heard).
 * The Song dice's own chord first, unless Drift's plates were changed since; then Drift's, where its
 * plates name one; then the key's triad the notes fit.
 */
export function patternChord(p: HeardPattern, plates: readonly boolean[] | null, root: string, scale: KeyScale): GuitarBar {
	const held = plates?.some(Boolean) ? plates : null;
	const own = p.part && { name: partName(p.part, root, scale), root: p.part.key ? rootUp(root, p.part.key) : root };
	if (own && chordOf(own.name) && (!held || same(held, partPlates(p.part, root, scale)))) return own;
	if (held) {
		const pcs = platePitchClasses(root, scale), on = held.flatMap((h, k) => (h ? [pcs[k]!] : []));
		const name = chordLabel(on, plateSpelling(pcs, keyPrefersFlats(root) ? 'flat' : 'sharp'));
		if (on.length > 1 && chordOf(name)) return { name, root };
		if (!own) return { name: triadOf([...p.notes, ...on.map((pc) => ({ pc, weight: 4 }))], root, scale), root };
	}
	return own && chordOf(own.name) ? own : { name: triadOf(p.notes, root, scale), root };
}

/** Every bar's chord, of the song or of the pattern showing (Drift's bars, or one) */
export function guitarBars(s: GuitarSource): GuitarBar[] {
	const d = s.drift, none: HeardPattern = { part: null, notes: [] };
	const at = (slot: number, bar: number): GuitarBar => {
		const { name, root } = patternChord(s.patterns[slot] ?? none, d && heldInBar(d.chords, d.length, d.follow ? slot : bar), s.root, s.scale);
		return { name: name.replace('°', 'dim'), root }; // (as a songbook writes it)
	};
	if (s.song) return s.song.map((slot, b) => at(slot, b + (s.shift ?? 0)));
	return Array.from({ length: d && !d.follow ? Math.max(1, d.length) : 1 }, (_, b) => at(s.showing, b));
}

/** The fret a capo makes these bars easiest on (0: none) */
export const songCapo = (bars: readonly GuitarBar[]) => bestCapo([...new Set(bars.map((b) => b.name))].flatMap((n) => chordOf(n) ?? []));

// Each bar's chord END

// Where the song is START

/** The same chord, bar after bar: from which bar, how many, and what it's called */
type ChordRun = { bar: number; bars: number; as: string };
function chordRuns(bars: readonly GuitarBar[], called: (name: string) => string): ChordRun[] {
	const runs: ChordRun[] = [];
	bars.forEach((b, bar) => {
		const last = runs[runs.length - 1], as = called(b.name);
		if (last?.as === as) last.bars++;
		else runs.push({ bar, bars: 1, as });
	});
	return runs;
}

/** The most lamps that count a chord down: its last four bars' beats */
export const LAMPS = 16;
export type SongPlace = { now: GuitarBar; next: GuitarBar | null; lamps: number; lit: number };

/**
 * The chord now, the one after it (round again after the last: null while it's always the same) and the
 * beats left of it, as lamps. `beat` is 0 to 3, in bar `bar` of these. `called`: the chord as it's
 * played (Am11 and Am7 are one shape, so the fingers stay and that's no change).
 */
export function songPlace(bars: readonly GuitarBar[], bar: number, beat: number, called = (name: string) => name): SongPlace {
	const runs = chordRuns(bars, called), at = Math.min(Math.max(0, bar), bars.length - 1);
	const i = runs.findIndex((r) => at < r.bar + r.bars), run = runs[i]!, now = bars[at]!;
	const k = Math.min(3, Math.max(0, beat));
	let of = run.bars, left = run.bar + run.bars - at, n = (i + 1) % runs.length;
	// (the last chord and the first the same: it plays on, round the end)
	if (runs.length > 1 && i === runs.length - 1 && runs[0]!.as === run.as) { of += runs[0]!.bars; left += runs[0]!.bars; n = 1; }
	const next = runs[n]!;
	if (next.as === run.as) return { now, next: null, lamps: 4, lit: 4 - k };
	const lamps = Math.min(LAMPS, of * 4);
	return { now, next: bars[next.bar]!, lamps, lit: Math.min(lamps, left * 4 - k) };
}

// Where the song is END

/** The key's root as a pitch class */
export const rootPc = (root: string) => NOTE_TO_SEMITONE[root] ?? 9;
