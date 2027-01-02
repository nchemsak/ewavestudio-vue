// src/lib/patterns/song.ts
// The Song dice (the plan's item 35): a dice beside the rail's Copy makes a short song from the
// pattern showing, which is kept as A: patterns B, C and D, and the chain. Pure (no Vue),
// unit-tested.
//
// A roll (rollSong()) picks a form, and for each slot a chord and an energy, and the form's
// `loop` of 4 or 8 bars, which songLayout() lays out as the song (item 53: 16 cells, each ×1,
// ×2, ×4 or ×8; see it). The forms' loops:
// - Four chords: I–V–vi–IV (in a minor scale i–VI–III–VII), a slot each, chained A B C D.
// - Two chords with a breakdown: I and IV full, then I and IV quiet, chained A B A B C D C D,
//   so the drop is A coming round.
// - Blues: the 12-bar's moves in 8 bars, A A B A C B A D (I I IV I V IV I V), D the
//   turnaround with a fill.
// - Build and drop: one chord; main, a variation, a breakdown and a build, chained
//   A B A B C C C D, the drop again A coming round (the build once, at the end).
// - Twelve more since the maintainer's ideas after PR 170 (Doo-wop, Turnaround, Three chords,
//   Call & response, AABA, Rondo, Climax, ♭VI ♭VII I, Canon, Rock, Andalusian, Minor loop):
//   see rollSong(). Some borrow a chord from outside the key (`shift`, `quality`: the parts
//   move by semitones), some push the hits a sixteenth early (`push`), and with Drift holding a
//   chord a roll may colour every chord (`color`: 7ths, 9ths, 11ths, sus4).
// Then makeSong() builds the slots from A, using only what slots hold:
// - The Synth and Bass move to the chord by steps of the scale (IV is three steps up, V three
//   down: the nearer way, the other way if that leaves the pads' range).
// - The energy: an answer (the Synth's second half answers its first, ending on the chord's
//   root), a lift (the Synth an octave up, the hats on the off-beats, a crash on step 1 if a
//   Drums slot has one), a breakdown (the kick or all the drums out, the bass out or one held
//   note, the Synth every other note, softer, on a softer wave) or a build (a snare roll getting
//   louder, the bass in eighths on the root, the Synth's hits getting louder: with Filter's VEL
//   switch on, its filter opens as it goes). A fill takes the bar's last beat.
// - Parts that differ (item 63, the maintainer's picks after its audition): every full slot but
//   A (as A, an answer or a lift) is made from A's material, not only moved: its Synth varied (A's
//   notes in a new rhythm, A's rhythm with a new line, turned over, backwards, call and response,
//   half time, filled in or displaced; each slot a different one), one of them a new bass line,
//   another a new groove (half time, busy hats or toms). src/lib/patterns/parts.ts.
// - A machine with nothing on in A stays empty.
// - Repetitive (item 69, the maintainer's pick for house, techno and trance; a style's only): one
//   chord, one bass line, no new lines; the parts differ by what plays: A full, B the groove (the
//   drums and bass, the Synth and Drift out), C the breakdown, D the build, in cells of 8 and 4
//   (repeatLayout()). Half the songs open with the groove (an intro), half full.
// - Since item 69 the song is built around the pattern showing: it keeps its slot. Since item 90 (arrange.ts's
//   letters()) the others are named in the order they're heard, any of the six in any part.
// - Intros (item 70, the maintainer's picks from item 69's audition, "Intros: A + B + C"): half
//   the songs (not Repetitive ones, which open with their groove) open with the main pattern
//   stripped, 4 bars: its drums and bass ('beat'), or its Synth and
//   Drift ('tune'), or building ('building': the drums and bass 4 bars, then the Synth
//   joining them 4 bars, then the song, Drift coming in with it). An intro only leaves out
//   an instrument that plays, and keeps one that does (`opts.has`).
// Drift's bars aren't a slot's: songDriftFollow() gives its bars A–F the chords of the slots, as
// Drift's plates can hold them (IV and vi, which the plates can't spell, as the notes they
// share), and sets it to follow the patterns (item 53), so the slot playing picks its bar. Its Pulse is (the plan's item 40): songPulse() gives a breakdown none, a
// build a 1/16 gate, and a drop Duck, while Drift holds a chord.

import { NOTE_TO_SEMITONE, foldIntoRange, freqToMidiExact, keyPrefersFlats, midiToFreq, type KeyScale } from '../melody/theory';
import { DRIFT_MAX_BARS, DRIFT_PLATES, chordLabel, platePitchClasses, plateSpelling } from '../../audio/drift';
import { BASS_MAX_HZ, BASS_MIN_HZ, bassBarPower } from '../../audio/bass';
import { copyDrumRow, drumRow, type DrumRow } from '../../audio/drums';
import type { SoloWay } from '../machines/drummer';
import { CHAIN_LENGTH, SLOT_COUNT, bassOf, chainLength, chainText, driftOf, driftTrackFrom, drumRowsOf, drumsTrackFrom, emptyChain, emptyRepeats, rhythmOf, type BassTrack, type Chain, type DriftPulse, type PatternSlot, type PatternTrack, type RhythmTrack } from './slots';
import type { Rng } from './random';
import { SONG_BASS_LINES, asLoud, bassLine, groove, hzAt, loudness, near, scaleIndex, varySynth, type BassLine, type Groove, type PartKey, type SynthVariation } from './parts';
import { seededRandom } from '../random';
import { changeSlot, rollChanges } from './changes';
import { arrange, type SongShape } from './arrange';
import { CHANGE_KINDS, FILLS, INTRO_MACHINES, INTRO_SLOT, MAJOR, SONG_SLOTS, SOON, chordPcs, drumRoles, harmonyScale, isMinorScale, part, partKeyOf, partPcs, stepHz,
	type ChordColor, type Energy, type IntroMachine, type SlotPart, type SongContext, type SongHas, type SongLayoutRecipe, type SongOwn, type SongPart } from './songParts';
export * from './songParts';

const mod = (n: number, m: number) => ((n % m) + m) % m;
const pick = <T,>(r: Rng, list: readonly T[]) => list[Math.min(list.length - 1, Math.floor(r() * list.length))];
const r05 = (v: number) => Math.round(v * 20) / 20;

// The plan START

// The forms: the first four since PR 152; the rest since the maintainer's ideas after PR 170.
// Some only in a major key, some only in a minor one (where their chords are the key's own)
export const SONG_FORMS = ['four', 'two', 'blues', 'build', 'doowop', 'turnaround', 'three', 'call', 'aaba', 'rondo',
	'climax', 'cadence', 'canon', 'rock', 'andalusian', 'minorloop', 'repeat', 'swell', 'phase'] as const;
export type SongForm = typeof SONG_FORMS[number];
export const SONG_FORM_NAMES: Record<SongForm, string> = {
	four: 'Four chords', two: 'Two chords', blues: 'Blues', build: 'Build & drop', doowop: 'Doo-wop',
	turnaround: 'Turnaround', three: 'Three chords', call: 'Call & response', aaba: 'AABA', rondo: 'Rondo',
	climax: 'Climax', cadence: '♭VI ♭VII I', canon: 'Canon', rock: 'Rock', andalusian: 'Andalusian', minorloop: 'Minor loop',
	repeat: 'Repetitive', swell: 'Slow swell', phase: 'Phase',
};
/** A form's name in a minor key, where it differs */
const MINOR_NAMES: Partial<Record<SongForm, string>> = { cadence: 'VI VII i' };
const MAJOR_ONLY: readonly SongForm[] = ['rock'];
const MINOR_ONLY: readonly SongForm[] = ['andalusian', 'minorloop'];
/** The forms only a style rolls (item 69: Repetitive, house's, techno's and trance's; item 87: Slow
 * swell, Soundtrack's) */
export const STYLE_ONLY_FORMS: readonly SongForm[] = ['repeat', 'swell', 'phase'];
/** The forms a scale doesn't suit (item 87): harmonic minor's raised 7th makes III and VII chords out
 * of tune with the others (its i, iv, V and VI are what it's for), and Phrygian's V is a diminished
 * chord (its ♭II, ♭III and ♭vii aren't) */
const SCALE_OUT: Partial<Record<KeyScale, readonly SongForm[]>> = {
	harmonicMinor: ['four', 'turnaround', 'cadence', 'andalusian', 'minorloop'],
	phrygian: ['blues', 'doowop', 'three', 'call', 'aaba', 'rondo', 'climax', 'canon', 'minorloop'],
};
/** The forms a key rolls: every form but those of the other mode, those its scale doesn't suit (and
 * a style's own) */
export function songForms(minor: boolean, scale?: KeyScale): SongForm[] {
	const out = (scale && SCALE_OUT[scale]) ?? [];
	return SONG_FORMS.filter((f) => !(minor ? MAJOR_ONLY : MINOR_ONLY).includes(f) && !STYLE_ONLY_FORMS.includes(f) && !out.includes(f));
}

/** The intros a roll opens with (the maintainer's A, B and C): the drums and bass; the Synth and
 * Drift; the drums and bass, then the Synth joining them. Each 4 bars */
export const INTROS = {
	beat: [['drums', 'bass']],
	tune: [['rhythm', 'drift']],
	building: [['drums', 'bass'], ['drums', 'bass', 'rhythm']],
} as const satisfies Record<string, readonly (readonly IntroMachine[])[]>;
export type IntroKind = keyof typeof INTROS;
/** How often a roll opens with an intro (some songs, not all: the maintainer, after PR 183) */
export const INTRO_CHANCE = 0.5;
export const INTRO_BARS = 4;
/** Item 90: how many of Roll a song's songs use all six patterns as they please (arrange.ts), and how many of
 * those open with an intro where a style doesn't say */
export const ARRANGED_CHANCE = 0.9;
export const ARRANGED_INTRO = 0.35;
/** What the pattern die picks from on an intro (item 70): another of these */
export const INTRO_KEEPS: readonly (readonly IntroMachine[])[] = [['drums', 'bass'], ['rhythm', 'drift'], ['drums'], ['drums', 'bass', 'rhythm'], ['rhythm']];

/** A roll: its form and parts; `loop`, the form once round (4 or 8 cells, a bar each); and the
 * song laid out from it (item 53): `chain`, 16 cells, and each one's `repeats`; `main`, the slot
 * of its main pattern (0 until letters() names them); `intro`, a Repetitive song
 * opening with its groove; `opening`, the intro a song opens with (item 70). `parts` has one per
 * slot, A–F (null for a slot the song doesn't use) */
export type SongPlan = { form: SongForm; minor: boolean; parts: (SongPart | null)[]; loop: number[]; chain: Chain; repeats: number[]; lush?: boolean;
	main?: number; intro?: boolean; opening?: IntroKind; shapes?: SongShape[] };

const DOM7 = [0, 4, 7, 10];
/** A borrowed major chord `shift` semitones above the key's root (degree the nearest step) */
const borrowed = (shift: number, degree: number, quality = MAJOR): Partial<SongPart> => ({ shift, degree, quality });

/** A roll: a form, a chord and an energy per slot, and the chain (A is the pattern showing).
 * `drifting`: the Drift machine holds a chord, so a roll may colour the chords (its plates hold
 * their 7ths and 9ths). `forms`: a style's forms (item 64), those the key's mode allows; all of
 * them when none is. One draw either way, so a roll without it stays as it was */
export type RollSongOpts = { drifting?: boolean; forms?: readonly SongForm[]; has?: SongHas;
	// A style's (item 76): how often its songs open with an intro, and which
	intro?: { chance: number; kinds?: readonly IntroKind[] };
	changing?: boolean; // Roll a song's (item 82): some songs keep changing, some are shorter
	// How long its chords are held and the song is (item 87): a style's own, or `soon`, a slow song's,
	// a chord two bars, not four
	layout?: SongLayoutRecipe; soon?: boolean;
	keeps?: readonly SongOwn[]; // a style's (item 87): what every part keeps of the main pattern (SongPart's `keeps`)
	lines?: readonly BassLine[]; // a style's (item 119): what its parts' new bass line is picked from (drum and bass's long ones)
	// Item 90: all six patterns the song's (arrange.ts); `soft`: a style where nothing stops dead; `shape`: this one
	// alone (the tests'); `bounce`: its hits are bounces (Marbles), backwards in the parts that answer
	arrange?: boolean; soft?: boolean; shape?: SongShape; bounce?: boolean;
	solos?: readonly SoloWay[] }; // the drum solos some of its songs have one of (item 113, arrange.ts)
/** A song rolled: its form, parts and chain; each fill on its cells' last bar (item 76) */
export function rollSong(scale: KeyScale, r: Rng = Math.random, opts: RollSongOpts = {}): SongPlan {
	const plan = bounced(rolledSong(scale, r, opts), opts.bounce);
	// (drawn last, so a song is otherwise the roll it was; a roll of 0 is as before)
	const x = opts.changing && !STYLE_ONLY_FORMS.includes(plan.form) ? r() : 0;
	const short = !opts.layout && !opts.soon && !plan.shapes; // (a song of its own length, or a slow one, is as long as it is)
	const done = withDrop((plan.shapes ? fillsWhereTheyFit : fillsOnTheirBars)(short && x >= 1 - CHANGING_CHANCE - SHORTER_CHANCE && x < 1 - CHANGING_CHANCE ? shorter(plan) : plan));
	return x >= 1 - CHANGING_CHANCE ? { ...done, parts: done.parts.map((p) => (p ? withNewChanges(p, r, opts.bounce) : p)) } : done;
}

/** Marbles (item 90): the parts that answer, lift or lead away play the bounces backwards */
const FLIPPED: readonly Energy[] = ['answer', 'lift', 'bridge'];
const bounced = (plan: SongPlan, bounce = false): SongPlan =>
	(bounce ? { ...plan, parts: plan.parts.map((p) => (p && FLIPPED.includes(p.energy) ? { ...p, flip: true } : p)) } : plan);

/**
 * Songs that keep changing (item 82, the maintainer's note 1 after PR 200 and their picks by ear:
 * Beat, Layers and Endings kept, "two songs in three", Shorter "in some songs"): in two of Roll a
 * song's songs in three, each pattern changes a little as it repeats (changes.ts); one in six is
 * shorter instead, each pattern two bars; the rest as before. Never a Repetitive one (Club's,
 * which repeats on purpose), and never the Song dice's own (the pattern it starts from is yours).
 */
export const CHANGING_CHANCE = 2 / 3;
export const SHORTER_CHANCE = 1 / 6;
/** A part with changes of its own, by its energy (none: the part as it is) */
function withNewChanges<P extends SongPart>(p: P, r: Rng, bounce = false): P {
	const { changes: _, changeSeed: __, ...rest } = p;
	const changes = rollChanges(p.energy, r).filter((c) => !bounce || c !== 'layer'); // (a bounce's gaps are its rhythm)
	return (changes.length ? { ...rest, changes, changeSeed: Math.floor(r() * 2 ** 31) } : rest) as P;
}
export const SHORTER_SPEEDS: number[][] = [[2, 2, 2, 2], [2, 2, 2], [2, 2], [2, -2]];
export const SHORTER_BARS: [number, number] = [24, 36];
/** The same song, each pattern two bars: about 32 bars (28 and an intro), not 44 */
function shorter(plan: SongPlan): SongPlan {
	const steps = plan.opening ? INTROS[plan.opening].length : 0;
	const layout = songLayout(plan.loop, plan.parts, SHORTER_SPEEDS, CHAIN_LENGTH - steps, SHORTER_BARS, true);
	return layout ? { ...plan, ...(steps ? withIntro(layout, steps) : layout) } : plan;
}

/**
 * The drop (item 79; the maintainer's pick by ear, the audition's sizzle drop): where the main
 * pattern comes back after a build (Build & drop, Repetitive), its first bar is slot F, the drop:
 * the main pattern's Synth and Drift's chord over one long bass note sliding down an octave on
 * beat 3, the beat half time (the kick on 1, the snare on 3, the hats in 8ths, softer), the
 * chain's crash mark on it (the Sizzle on its beat 1: DrumSequencer.vue). The build before it is
 * thin in the low end (`thin`: its bass out). The cell the main pattern was in is split (F ×1,
 * then the main for the rest of its bars), where the 16 cells hold it, else (an A ×2 in a song
 * with an intro) F takes the cell: a drop of two bars, its note struck again on the second; not
 * where a building intro holds F. Draws no random numbers, so a song rolls as before but for its
 * drop.
 */
export function withDrop(plan: SongPlan): SongPlan {
	// (the last slot free: item 90's songs name theirs in the order they're heard after this)
	const at = plan.parts.lastIndexOf(null);
	if (at < 0) return plan;
	const main = plan.main ?? 0;
	const cells: [number, number][] = [];
	plan.chain.forEach((slot, i) => { if (slot != null) cells.push([slot, plan.repeats[i] ?? 1]); });
	// n bars of a slot as cells of 8, 4, 2 and 1
	const cellsOf = (slot: number, bars: number): [number, number][] =>
		[8, 4, 2, 1].flatMap((k) => { const m = Math.floor(bars / k); bars -= m * k; return Array(m).fill([slot, k]); });
	let dropped = false;
	const out: [number, number][] = [];
	cells.forEach(([slot, n], i) => {
		const before = i > 0 ? plan.parts[cells[i - 1]![0]] : null;
		if (slot === main && before?.energy === 'build') {
			const split: [number, number][] = [[at, 1], ...cellsOf(main, n - 1)];
			if (out.length + split.length + cells.length - i - 1 <= CHAIN_LENGTH) { out.push(...split); dropped = true; return; }
			// No room (an intro's cell before a Build & drop): a drop of two bars, the cell as it is
			if (n <= 2) { out.push([at, n]); dropped = true; return; }
		}
		out.push([slot, n]);
	});
	if (!dropped) return plan;
	const chain = emptyChain(), repeats = emptyRepeats();
	out.forEach(([slot, n], i) => { chain[i] = slot; repeats[i] = n; });
	const parts = plan.parts.map((p) => (p ? { ...p } : p));
	const drop: SongPart = { ...(parts[main] ?? part(0, 'main')), energy: 'drop', fill: 'none' };
	delete drop.fillEvery;
	parts[at] = drop;
	parts.forEach((p) => { if (p?.energy === 'build') p.thin = true; });
	return { ...plan, parts, chain, repeats };
}

function rolledSong(scale: KeyScale, r: Rng, opts: RollSongOpts): SongPlan {
	const minor = isMinorScale(scale);
	const allowed = songForms(minor, scale);
	const styled = opts.forms?.filter((f) => allowed.includes(f) || STYLE_ONLY_FORMS.includes(f)) ?? [];
	const form = pick(r, styled.length ? styled : allowed);
	const step = (): 1 | -1 => (r() < 0.5 ? 1 : -1);
	const fill = (): 'snare' | 'toms' => (r() < 0.5 ? 'snare' : 'toms');
	// A chance that a roll of 0 never takes (the browser test's known roll stays as it was)
	const chance = (p: number) => r() >= 1 - p;
	// A full slot that isn't A: as A, an answer, or (some forms) a lift
	const full = (degree: number, energies: Energy[], more: Partial<SongPart> = {}) => {
		const energy = pick(r, energies);
		return part(degree, energy, { answerStep: step(), openHats: energy === 'answer' && r() < 0.3, ...more });
	};
	const fillIn = (p: SongPart): SongPart => ({ ...p, fill: fill() });
	let parts: SongPart[];
	let chain: number[];
	if (form === 'four') {
		const [, b, c, d] = minor ? [0, 5, 2, 6] : [0, 4, 5, 3];
		parts = [part(0, 'main'), full(b, ['main', 'answer']), full(c, ['main', 'answer', 'lift']), fillIn(full(d, ['main', 'answer']))];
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
	} else if (form === 'build') {
		// One chord: a variation (an answer or a lift, open hats or a fill), a breakdown, a build.
		// Three bars of breakdown and one of build, so the build comes once, just before the drop
		// (until the maintainer's note after PR 170 it was C C D D: building up twice)
		const b = full(0, ['answer', 'lift']);
		const variation = r() < 0.5 ? { ...b, openHats: true } : { ...b, fill: fill() };
		parts = [part(0, 'main'), variation, part(0, 'breakdown', { drumsOut: r() < 0.5 ? 'kick' : 'all', bassHold: r() < 0.5 }), part(0, 'build')];
		chain = [0, 1, 0, 1, 2, 2, 2, 3];
	} else if (form === 'doowop') {
		// I vi IV V (i VI iv v), the fifties' loop, twice
		parts = [part(0, 'main'), full(5, ['main', 'answer']), full(3, ['main', 'answer', 'lift']), fillIn(full(4, ['main', 'answer']))];
		chain = [0, 1, 2, 3, 0, 1, 2, 3];
	} else if (form === 'turnaround') {
		// I vi ii V, or with secondary dominants I VI7 II7 V7; in minor i iv VII III round the fifths
		if (minor) parts = [part(0, 'main'), full(3, ['main', 'answer']), full(6, ['main', 'answer', 'lift']), fillIn(full(2, ['main', 'answer']))];
		else if (chance(0.5)) parts = [part(0, 'main'), full(5, ['main', 'answer'], borrowed(9, 5, DOM7)), full(1, ['main', 'answer'], borrowed(2, 1, DOM7)),
			fillIn(full(4, ['main', 'answer'], { color: 'seventh' }))];
		else parts = [part(0, 'main'), full(5, ['main', 'answer']), full(1, ['main', 'answer', 'lift']), fillIn(full(4, ['main', 'answer']))];
		chain = [0, 1, 2, 3];
	} else if (form === 'three') {
		// I IV V IV, a loop groove, its IV and V sometimes syncopated: I IV V IV I IV V V
		const push = chance(0.5);
		parts = [part(0, 'main'), full(3, ['main', 'answer'], { push }), full(4, ['main', 'lift']), fillIn(part(4, 'answer', { answerStep: step(), push }))];
		chain = [0, 1, 2, 1, 0, 1, 2, 3];
	} else if (form === 'call') {
		// A calls, B answers it (syncopated); then IV calls, the I answers, and V ends it
		parts = [part(0, 'main'), part(0, 'answer', { answerStep: step(), push: true }), full(3, ['main', 'lift']),
			fillIn(part(4, 'answer', { answerStep: step(), push: true }))];
		chain = [0, 1, 0, 1, 2, 1, 2, 3];
	} else if (form === 'aaba') {
		// The 32-bar form in 8 bars: A (I vi) twice, the bridge (IV, lifted), A again ending on V
		parts = [part(0, 'main'), full(5, ['main', 'answer']), part(3, 'lift'), fillIn(full(4, ['main', 'answer']))];
		chain = [0, 1, 0, 1, 2, 2, 0, 3];
	} else if (form === 'rondo') {
		// A B A C A B A D: A comes round between the episodes (IV, vi lifted, V)
		parts = [part(0, 'main'), full(3, ['main', 'answer']), part(5, 'lift'), fillIn(full(4, ['main', 'answer']))];
		chain = [0, 1, 0, 2, 0, 1, 0, 3];
	} else if (form === 'climax') {
		// Climbing to the end: I, then IV answering, vi lifted three times, V lifted with a fill
		parts = [part(0, 'main'), part(3, 'answer', { answerStep: step() }), part(5, 'lift'), part(4, 'lift', { fill: fill() })];
		chain = [0, 0, 1, 1, 2, 2, 2, 3];
	} else if (form === 'cadence') {
		// I I IV IV I I ♭VI ♭VII: the borrowed chords land back on I (in minor VI VII i, the key's own)
		parts = minor
			? [part(0, 'main'), full(3, ['main', 'answer']), full(5, ['main', 'lift']), fillIn(full(6, ['main', 'answer']))]
			: [part(0, 'main'), full(3, ['main', 'answer']), full(5, ['main', 'lift'], borrowed(8, 5)), fillIn(full(6, ['main', 'answer'], borrowed(10, 6)))];
		chain = [0, 0, 1, 1, 0, 0, 2, 3];
	} else if (form === 'canon') {
		// Pachelbel's I V vi iii IV I IV V, iii played as I (they share two notes; four slots hold
		// four chords): I V vi I IV I IV V, the V (D) with its fill both times
		parts = [part(0, 'main'), full(3, ['main', 'answer']), full(5, ['main', 'answer', 'lift']), fillIn(full(4, ['main', 'answer']))];
		chain = [0, 3, 2, 0, 1, 0, 1, 3];
	} else if (form === 'rock') {
		// I ♭VII IV, the mixolydian rock loop (major keys)
		parts = [part(0, 'main'), full(6, ['main', 'answer'], borrowed(10, 6)), full(3, ['main', 'lift']), fillIn(full(3, ['answer']))];
		chain = [0, 1, 2, 0, 0, 1, 2, 3];
	} else if (form === 'andalusian') {
		// i VII VI V, stepping down to a major V (borrowed from harmonic minor; minor keys)
		parts = [part(0, 'main'), full(6, ['main', 'answer']), full(5, ['main', 'lift']), fillIn(full(4, ['main', 'answer'], borrowed(7, 4)))];
		chain = [0, 1, 2, 3];
	} else if (form === 'repeat') {
		// Repetitive (item 69): one chord, A's lines all through; the groove, the breakdown (the
		// kick and the bass out, the Synth softer) and the build differ only by what plays
		parts = [part(0, 'main'), part(0, 'groove'), part(0, 'breakdown'), part(0, 'build')];
		chain = [0, 0, 1, 0, 2, 2, 2, 3];
	} else if (form === 'phase') {
		// Phase (item 90): one line on the Synth and the Bass; in each pattern the Bass falls further behind,
		// until they meet again, Drift's chords changing under it
		const under = pick(r, minor ? [[0, 5, 2, 6, 3, 5], [0, 0, 5, 5, 3, 6], [0, 3, 5, 0, 6, 5]] : [[0, 5, 3, 1, 3, 4], [0, 0, 5, 5, 3, 3], [0, 3, 0, 5, 1, 4]]);
		parts = [0, 1, 2, 3, 4, 6].map((offset, k) => part(under[k]!, 'main', { offset }));
		chain = [0, 1, 2, 3, 4, 5];
	} else if (form === 'swell') {
		// Slow swell (item 87, Soundtrack's): almost nothing (the Synth and Drift), another chord over a
		// held bass, a third with the drum alone, its last bar rolling into the peak, the peak answered
		// an octave up, and back to almost nothing
		const [b, c, d] = pick(r, [[5, 3, 5], [3, 5, 4], [5, 4, 3]] as const);
		parts = [part(0, 'main'), part(b, 'breakdown', { drumsOut: 'all', bassHold: true }),
			part(c, 'breakdown', { drumsOut: 'rest', bassHold: true, fill: 'toms' }), part(d, 'lift')];
		chain = [1, 2, 0, 3];
	} else {
		// minorloop: i v VI VII (Bm F#m G A; minor keys), twice
		parts = [part(0, 'main'), full(4, ['main', 'answer']), full(5, ['main', 'answer', 'lift']), fillIn(full(6, ['main', 'answer']))];
		chain = [0, 1, 2, 3, 0, 1, 2, 3];
	}
	// Lush: with Drift holding a chord, sometimes every chord coloured (maj9, m11, a V's sus4...)
	const lush = !!opts.drifting && chance(0.4);
	if (lush) parts = parts.map((p) => (p.shift != null || p.color ? p : { ...p, color: lushColor(p, harmonyScale(scale), r) }));
	const six = (list: SongPart[], e: SongPart | null = null, f: SongPart | null = null): (SongPart | null)[] => [...list, e, f];
	const introChance = opts.intro?.chance ?? INTRO_CHANCE;
	if (form === 'phase') return { form, minor, parts, loop: chain, ...cellsLayout(pick(r, PHASE_CELLS)), ...(lush ? { lush } : {}), shapes: [] };
	// Item 90: the song's six patterns, whatever each is for (nine songs in ten; the others as before)
	const has0: SongHas = opts.has ?? { rhythm: true, bass: true, drums: true, drift: !!opts.drifting };
	if (opts.arrange && chance(ARRANGED_CHANCE)) {
		const made = arrange({ form, minor, loop: chain, parts: STYLE_ONLY_FORMS.includes(form) ? parts : partsThatDiffer(opts.keeps?.length ? parts.map((p) => ({ ...p, keeps: opts.keeps })) : parts, r, opts.lines) }, r,
			{ scale, has: has0, own: opts.layout ?? (opts.soon ? SOON : null), introChance: opts.intro?.chance ?? ARRANGED_INTRO, kinds: opts.intro?.kinds, soft: opts.soft, shape: opts.shape, solos: opts.solos, lines: opts.lines });
		if (made) return { form, minor, loop: chain, ...made, ...(lush ? { lush } : {}) };
	}
	if (form === 'repeat') {
		const intro = r() < introChance;
		return { form, minor, parts: six(parts), loop: chain, ...repeatLayout(intro), ...(lush ? { lush } : {}), ...(intro ? { intro } : {}) };
	}
	if (form === 'swell') return { form, minor, parts: six(parts, part(0, 'intro', { keep: ['rhythm', 'drift'] })), loop: chain, ...cellsLayout(SWELL_CELLS), ...(lush ? { lush } : {}), opening: 'tune' };
	parts = partsThatDiffer(opts.keeps?.length ? parts.map((p) => ({ ...p, keeps: opts.keeps })) : parts, r, opts.lines);
	// An intro (item 70), drawn last, so a roll without one is the roll it was. A roll of 0 has none
	const has: SongHas = opts.has ?? { rhythm: true, bass: true, drums: true, drift: !!opts.drifting };
	const own = opts.layout ?? (opts.soon ? SOON : null);
	const plain = (own && songLayout(chain, parts, own.speeds, CHAIN_LENGTH, own.bars, true)) ?? songLayout(chain, parts);
	// the song after an intro of n cells, about as long as one without (null: it doesn't fit)
	const after = (n: number) => (own && songLayout(chain, parts, own.speeds, CHAIN_LENGTH - n, [own.bars[0] - INTRO_BARS, own.bars[1]], true))
		|| songLayout(chain, parts, INTRO_SPEEDS, CHAIN_LENGTH - n, INTRO_SONG_BARS, true);
	// (a building intro takes F, which a Build & drop needs for its drop)
	const kinds = introKinds(has).filter((k) => after(INTROS[k].length) && (k !== 'building' || form !== 'build') && (!opts.intro?.kinds || opts.intro.kinds.includes(k)));
	const opening = kinds.length && chance(introChance) ? pick(r, kinds) : null;
	if (!opening) return { form, minor, parts: six(parts), loop: chain, ...plain, ...(lush ? { lush } : {}) };
	const steps = INTROS[opening];
	const intro = (keep: readonly IntroMachine[]) => part(0, 'intro', { keep: [...keep] });
	const layout = after(steps.length)!;
	return {
		form, minor, parts: six(parts, intro(steps[0]), steps[1] ? intro(steps[1]) : null), loop: chain,
		...withIntro(layout, steps.length), ...(lush ? { lush } : {}), opening,
	};
}

// A fill on its bar (item 76, the maintainer's note: "a pattern set with 4 fills in a row"; B of
// the audition, "its last bar only"): a part with a fill, laid out ×4, played it every bar. Now
// each fill plays on the last bar of 4 (or of 2) where all its cells end on one, counted from the
// song's first bar, as Every counts them; the groove plays on under it. Where the cells don't
// line up, every bar, as before
export function fillsOnTheirBars(plan: SongPlan): SongPlan {
	const lastBars: number[][] = plan.parts.map(() => []);
	let bar = 0;
	plan.chain.forEach((slot, i) => {
		if (slot == null) return;
		bar += Math.max(1, plan.repeats[i] ?? 1);
		lastBars[slot]?.push(bar - 1);
	});
	const ends = (b: number[], k: number) => bar % k === 0 && b.length > 0 && b.every((x) => x % k === k - 1);
	return {
		...plan,
		parts: plan.parts.map((p, s) => {
			if (!p || p.fill === 'none') return p;
			const every = ends(lastBars[s], 4) ? '4/4' : ends(lastBars[s], 2) ? '2/2' : null;
			return every ? { ...p, fillEvery: every } : p;
		}),
	};
}

/** The same (item 90's songs), but a fill whose cells don't end a phrase is left out where it would play
 * several bars running */
function fillsWhereTheyFit(plan: SongPlan): SongPlan {
	const done = fillsOnTheirBars(plan);
	const long = new Set(plan.chain.filter((s, i) => s != null && (plan.repeats[i] ?? 1) > 1));
	return { ...done, parts: done.parts.map((p, s) => (p && p.fill !== 'none' && !p.fillEvery && long.has(s) ? { ...p, fill: 'none' } : p)) };
}

/** The intros a main pattern allows: each leaves out an instrument that plays and keeps one that
 * does, and a building one adds something at each step (the Synth, then Drift) */
export function introKinds(has: SongHas): IntroKind[] {
	const plays = (keep: readonly IntroMachine[]) => keep.some((m) => has[m]);
	const leaves = (keep: readonly IntroMachine[]) => INTRO_MACHINES.some((m) => has[m] && !keep.includes(m));
	return (Object.keys(INTROS) as IntroKind[]).filter((k) => INTROS[k].every((keep) => plays(keep) && leaves(keep))
		&& (k !== 'building' || (has.rhythm && has.drift)));
}

/** The intro's cells before the song's: E (and F) ×4 */
function withIntro(layout: { chain: Chain; repeats: number[] }, steps: number): { chain: Chain; repeats: number[] } {
	const chain = emptyChain(), repeats = emptyRepeats();
	const cells = chainCellsOf(layout.chain);
	for (let k = 0; k < steps; k++) { chain[k] = INTRO_SLOT + k; repeats[k] = INTRO_BARS; }
	cells.forEach((i, k) => { chain[steps + k] = layout.chain[i]; repeats[steps + k] = layout.repeats[i]; });
	return { chain, repeats };
}
const chainCellsOf = (chain: Chain) => chain.flatMap((c, i) => (c == null ? [] : [i]));

// A Repetitive song (item 69; the maintainer picked it by ear, "A · One chord, what plays
// changes"): 44 bars in cells of 8 and 4, the groove (B) opening it (an intro) or A twice with the
// groove between; then the breakdown (C ×4 ×2 ×1), the build (D) once, A again, the groove to end
export const REPEAT_CELLS: Readonly<Record<'intro' | 'full', readonly (readonly [number, number])[]>> = {
	intro: [[1, 8], [0, 8], [0, 8], [2, 4], [2, 2], [2, 1], [3, 1], [0, 8], [1, 4]],
	full: [[0, 8], [1, 8], [0, 8], [2, 4], [2, 2], [2, 1], [3, 1], [0, 8], [1, 4]],
};
export const repeatLayout = (intro: boolean) => cellsLayout(REPEAT_CELLS[intro ? 'intro' : 'full']);
// A Slow swell (item 87): 28 bars, the intro's almost nothing at both ends
export const SWELL_CELLS: readonly (readonly [number, number])[] = [[INTRO_SLOT, 4], [1, 4], [2, 4], [0, 4], [3, 4], [0, 4], [INTRO_SLOT, 4]];
const PHASE_CELLS = [[[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4], [0, 4], [0, 4]], [[0, 8], [1, 4], [2, 4], [3, 4], [4, 4], [5, 2], [1, 2], [0, 8]]] as const;
function cellsLayout(cells: readonly (readonly [number, number])[]): { chain: Chain; repeats: number[] } {
	const chain = emptyChain(), repeats = emptyRepeats();
	cells.forEach(([slot, n], i) => { chain[i] = slot; repeats[i] = n; });
	return { chain, repeats };
}

// Parts that differ (item 63): the maintainer kept all eight Synth variations, the four bass
// lines and three of the five grooves (Breakbeat and Four on the floor out). Every full slot but
// A gets a variation, each a different one (a roll of 0 takes them in this order: A new line
// keeps A's rhythm and first note, so the browser test's known roll still reads as it did); one
// of them a new bass line, another a new groove
export const SONG_VARIATIONS: readonly SynthVariation[] = ['line', 'response', 'rhythm', 'filled', 'half', 'displaced', 'over', 'backwards'];
export const SONG_GROOVES: readonly Groove[] = ['half', 'busy', 'toms'];
const FULL: readonly Energy[] = ['main', 'answer', 'lift'];
// where a new bass line or groove plays: the full slots, and a groove (the pattern die's, item 69)
const LINED: readonly Energy[] = [...FULL, 'groove', 'bridge'];
function partsThatDiffer(parts: SongPart[], r: Rng, lines = SONG_BASS_LINES): SongPart[] {
	const out = parts.map((p) => ({ ...p }));
	const full = out.flatMap((p, s) => (s > 0 && FULL.includes(p.energy) ? [s] : []));
	const keeps = (x: SongOwn) => !!out[0]?.keeps?.includes(x); // (all of them, or none)
	const left = [...SONG_VARIATIONS];
	for (const s of keeps('tune') ? [] : full) {
		const v = pick(r, left);
		left.splice(left.indexOf(v), 1);
		out[s].vary = v;
		out[s].seed = Math.floor(r() * 2 ** 31);
	}
	if (full.length) {
		const b = keeps('bass') ? -1 : pick(r, full);
		if (b >= 0) out[b].bassLine = pick(r, lines);
		const rest = full.filter((s) => s !== b);
		if (rest.length && !keeps('beat')) out[pick(r, rest)].groove = pick(r, SONG_GROOVES);
	}
	return out;
}

// The song (item 53): the form round several times, a chord held 4 bars, then 4 again, then 2,
// then each bar, as a song speeds up from its intro to its end; as many times round as fit in
// the 16 cells (a 4-chord form all four, 44 bars; an 8-bar form ×4 then ×2, 48), so a roll is
// 40–56 bars, about 1½–2 minutes at 120 BPM. A form that is a 4-chord loop twice (Doo-wop) counts
// as the loop. Each time round is the form's bars ×4, ×2 or ×1 (whole phrases), split into cells
// of 8, 4, 2 and 1 bars, but the build plays once: its bars go to the breakdown before it, so it
// still leads straight into A (a build twice in a row was what the maintainer heard in PR 171).
// A fill (its bar's last beat) repeats with its cell: D×4 is a fill each bar into A.
export const SONG_SPEEDS: number[][] = [[4, 4, 2, 1], [4, 2, 1, 1], [4, 2, 1], [4, 2], [4, 1], [2, 1]];
// With an intro's cell or two before it (item 70), the song in the cells left, 40–56 bars as one
// without (`bars`): a 4-chord form twice round at 4 bars a chord, then at 2 (40 bars, with its
// intro 44, as one without); an 8-bar form round at 4, then its second half at 2 (a negative
// speed: the form from its last A in its first half, so the last time round starts on A and ends
// as the loop does, and a build still leads into A), 40–44 bars. A Build & drop song doesn't fit
// beside a building intro's two cells (`strict`: null, and the roll picks another intro)
export const SONG_BARS: [number, number] = [40, 56];
export const INTRO_SONG_BARS: [number, number] = [36, 56]; // (with its intro's four, 40 at least)
/** No pattern plays for longer than 7 bars in one go (item 82; 8 to 15 in one song in eight
 * before): a run of the same slot (A A) that would is held 4, as the others are */
const LONG_RUN = 8;
export const INTRO_SPEEDS: number[][] = [[4, 4, 2, 1], [4, 4, 2], [4, 2, 1, 1], [4, 2, 1], [4, 2], [4, -2], [4, 1], [2, 1]];
export function songLayout(loop: number[], parts: readonly (SongPart | null)[], speedsTried?: number[][], cells?: number,
	bars?: readonly [number, number]): { chain: Chain; repeats: number[] };
export function songLayout(loop: number[], parts: readonly (SongPart | null)[], speedsTried: number[][], cells: number, bars: readonly [number, number],
	strict: true): { chain: Chain; repeats: number[] } | null;
export function songLayout(loop: number[], parts: readonly (SongPart | null)[], speedsTried: number[][] = SONG_SPEEDS, cells = CHAIN_LENGTH,
	bars: readonly [number, number] = [0, Infinity], strict = false): { chain: Chain; repeats: number[] } | null {
	const half = loop.length % 2 === 0 && loop.slice(0, loop.length / 2).every((x, i) => x === loop[i + loop.length / 2]);
	const form = half ? loop.slice(0, loop.length / 2) : loop;
	const from = form.reduce((at, slot, i) => (slot === form[0] && i <= form.length / 2 ? i : at), 0);
	const round = (speed: number) => roundCells(speed < 0 ? form.slice(from) : form, Math.abs(speed), parts);
	const barsOf = (sp: number[]) => sp.reduce((n, k) => n + round(k).reduce((b, [, m]) => b + m, 0), 0);
	const fits = (sp: number[]) => sp.reduce((n, k) => n + round(k).length, 0) <= cells && barsOf(sp) >= bars[0] && barsOf(sp) <= bars[1];
	const found = speedsTried.find(fits);
	if (!found && strict) return null;
	const speeds = found ?? [1];
	const laid = speeds.flatMap(round).slice(0, cells);
	const chain = emptyChain(), repeats = emptyRepeats();
	laid.forEach(([slot, n], i) => { chain[i] = slot; repeats[i] = n; });
	return { chain, repeats };
}

/** A cell of the chain: its slot, and how many bars it plays */
export type Cell = [slot: number, bars: number];
/** A loop once round, each of its bars `speed` bars: in runs of one slot (A A: two bars of A), its cells of 8,
 * 4, 2 and 1 bars; a build's extra bars go to what's before it */
export function roundCells(loop: readonly number[], speed: number, parts: readonly (SongPart | null)[]): Cell[] {
	const runs: Cell[] = [];
	for (const slot of loop) {
		const last = runs[runs.length - 1];
		if (last && last[0] === slot) last[1]++;
		else runs.push([slot, 1]);
	}
	const bars = runs.map(([slot, n]): Cell => [slot, n > 1 && n * speed >= LONG_RUN ? 4 : n * speed]);
	bars.forEach((r, i) => {
		if (parts[r[0]]?.energy !== 'build' || r[1] === 1 || i === 0) return;
		bars[i - 1]![1] += r[1] - 1;
		r[1] = 1;
	});
	return bars.flatMap(([slot, n]) => [8, 4, 2, 1].flatMap((m) => { const k = Math.floor(n / m); n -= k * m; return Array(k).fill(null).map((): Cell => [slot, m]); }));
}

// A lush chord: a V sometimes sus4, else a 9th or a 7th, or on a minor chord an 11th (on a major
// one the 11th rubs against the 3rd); partPcs() falls back where the scale's 9th or 11th doesn't
// make a chord with a name
function lushColor(p: SongPart, steps: readonly number[], r: Rng): ChordColor {
	if (p.degree === 4 && r() < 0.3) return 'sus4';
	const minorChord = mod(steps[mod(p.degree + 2, 7)] - steps[p.degree], 12) === 3;
	return pick(r, (minorChord ? ['ninth', 'ninth', 'seventh', 'eleventh'] : ['ninth', 'ninth', 'seventh']) as ChordColor[]);
}

// The plan END

// Notes START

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

/** The chord's name ("Am", "F", "B°"), spelled as the key */
export function chordName(degree: number, root: string, scale: KeyScale): string {
	const r = NOTE_TO_SEMITONE[root] ?? 9;
	const names = plateSpelling(harmonyScale(scale).map((st) => r + st), keyPrefersFlats(root) ? 'flat' : 'sharp');
	return chordLabel(chordPcs(degree, root, scale), names).replace(/dim$/, '°');
}

/** A part's chord's name ("Fmaj9", "C", "Bb"); a borrowed ♭III, ♭VI or ♭VII in flats */
export function partName(p: Pick<SongPart, 'degree' | 'color' | 'shift' | 'quality' | 'key'>, root: string, scale: KeyScale): string {
	if (p.key) return partName({ ...p, key: undefined }, rootUp(root, p.key), scale);
	if (p.shift == null && !p.color) return chordName(p.degree, root, scale);
	const r = NOTE_TO_SEMITONE[root] ?? 9;
	const flat = p.shift != null && [3, 8, 10].includes(mod(p.shift, 12));
	const names = p.shift != null
		? plateSpelling([], flat || keyPrefersFlats(root) ? 'flat' : 'sharp')
		: plateSpelling(harmonyScale(scale).map((st) => r + st), keyPrefersFlats(root) ? 'flat' : 'sharp');
	return chordLabel(partPcs(p, root, scale), names).replace(/dim$/, '°');
}

/** Pitches moved by `semis` semitones, the nearer way, or the other way when that keeps every
 * one in range; one still out of it folded (a borrowed chord's move) */
export function transposeBy(pitches: number[], semis: number, min: number, max: number): number[] {
	const up = mod(semis, 12);
	if (!up) return pitches.slice();
	const near = up <= 6 ? up : up - 12;
	const far = near > 0 ? near - 12 : near + 12;
	const at = (hz: number, k: number) => hz * 2 ** (k / 12);
	const fits = (k: number) => pitches.every((hz) => at(hz, k) >= min - 1e-6 && at(hz, k) <= max + 1e-6);
	const k = fits(near) || !fits(far) ? near : far;
	return pitches.map((hz) => foldIntoRange(at(hz, k), min, max));
}

/** A part's pads moved to its chord: along the scale, or a borrowed chord's semitones */
function movePart(pitches: number[], p: SongPart, rootPc: number, steps: readonly number[], min: number, max: number): number[] {
	return p.shift != null ? transposeBy(pitches, p.shift, min, max) : moveToChord(pitches, p.degree, rootPc, steps, min, max);
}

/** Syncopation: each hit on beat 2, 3 or 4 a sixteenth early, where that step is free (every
 * list of the step's settings moves with it) */
function anticipate(steps: boolean[], lists: unknown[][]) {
	for (let i = 4; i < steps.length; i += 4) {
		if (!steps[i] || steps[i - 1]) continue;
		for (const l of lists) l[i - 1] = l[i];
		steps[i - 1] = true;
		steps[i] = false;
	}
}

// Notes END

// The parts START

// A softer wave for a breakdown (a recording stays itself)
const SOFTER: Record<string, string> = {
	sawtooth: 'triangle', square: 'triangle', pulse: 'triangle', hollow: 'triangle',
	organ: 'sine', glass: 'sine', triangle: 'sine', sine: 'sine',
};

// A bounce backwards (Marbles, item 90: `flip`): the first hit where it is, the others drawing apart to the next bar
function backwards<T extends { steps: boolean[] }>(t: T): T {
	const n = t.steps.length;
	return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Array.isArray(v) && v.length === n ? v.map((_, i) => v[(n - i) % n]) : v])) as T;
}

// Phase (item 90): a lane's list so many steps later, round the bar
const later = <T>(list: readonly T[], steps: number): T[] => list.map((_, i) => list[mod(i - steps, list.length)]!);

function rhythmPart(a: RhythmTrack, p: SongPart, ctx: SongContext): RhythmTrack {
	const steps = harmonyScale(ctx.scale);
	const rootPc = NOTE_TO_SEMITONE[ctx.root] ?? 9;
	const [min, max] = ctx.padRange;
	const n = a.steps.length;
	let t: RhythmTrack = {
		...a, steps: [...a.steps], velocities: [...a.velocities], ratchets: [...a.ratchets], repeatNotes: [...a.repeatNotes],
		accents: [...(a.accents ?? a.steps.map(() => false))], slides: [...(a.slides ?? a.steps.map(() => false))],
		pitches: p.offset != null ? [...a.pitches] : movePart(a.pitches, p, rootPc, steps, min, max),
		...(a.waveforms ? { waveforms: [...a.waveforms] } : {}),
		...(a.noise ? { noise: [...a.noise] } : {}),
	};
	if (!t.steps.some(Boolean)) return t;
	if (p.flip) t = backwards(t);
	// Parts that differ (item 63): A's material varied, before the energy
	if (p.vary) t = varied(t, p, partKeyOf(p, ctx, [min, max]));
	const lit = () => t.steps.flatMap((on, i) => (on ? [i] : [])), loud = loudness(a); // (parts.ts: as loud as A)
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
		if (last != null) t.pitches[last] = nearestPcHz(partPcs(p, ctx.root, ctx.scale)[0], t.pitches[last], min, max);
	} else if (p.energy === 'lift') {
		t.pitches = t.pitches.map((hz) => (hz * 2 <= max ? hz * 2 : hz));
	} else if (p.energy === 'breakdown') {
		// Every other hit, softer, on a softer wave
		lit().forEach((i, k) => {
			if (k % 2) t.steps[i] = false;
			else t.velocities[i] = Math.max(asLoud(0.2, loud), near(t.velocities[i] * 0.6, loud));
		});
		if (t.waveforms) t.waveforms = t.waveforms.map((w) => SOFTER[w] ?? w);
	} else if (p.energy === 'build') {
		// Louder and louder across the bar (with VEL on, brighter too)
		for (const i of lit()) t.velocities[i] = asLoud(r05(0.25 + 0.75 * (i / Math.max(1, n - 1))), loud);
	} else if (p.energy === 'groove') {
		// The drums and bass alone (item 69)
		t.steps = t.steps.map(() => false);
	} else if (p.energy === 'bridge') {
		for (const i of lit()) t.velocities[i] = near(t.velocities[i] * 0.85, loud);
	} else if (p.energy === 'ending' || p.energy === 'break') {
		// Written fresh, on the part's chord, from the note nearest the pattern's first (item 90)
		const key = partKeyOf(p, ctx, [min, max]), first = lit()[0]!;
		const root = scaleIndex(nearestPcHz(key.chord[0]!, t.pitches[first]!, min, max), key.rootPc, key.steps).at;
		const inChord = (k: number) => { let at = root; for (let left = k; left > 0;) { at++; if (key.chord.slice(0, 3).includes(mod(key.rootPc + key.steps[mod(at, key.steps.length)]!, 12))) left--; } return at; };
		const every = p.energy === 'ending' ? '1/2' as const : 'all' as const; // (an ending's second bar only rings)
		t.steps = t.steps.map(() => false);
		t.every = t.steps.map(() => 'all' as const);
		const put = (i: number, at: number, vel: number, more: { rat?: number; acc?: boolean; up?: boolean } = {}) => {
			if (i >= n) return;
			t.steps[i] = true; t.velocities[i] = asLoud(vel, loud); t.pitches[i] = foldIntoRange(hzAt(at, key.rootPc, key.steps), min, max);
			t.ratchets[i] = more.rat ?? 1; t.repeatNotes[i] = more.up ? 'up' : 'same'; t.accents![i] = !!more.acc; t.slides![i] = false; t.every![i] = every;
			if (t.waveforms) t.waveforms[i] = a.waveforms![first]!;
			if (t.noise) t.noise[i] = false;
		};
		const quick = (most: number) => Math.max(1, Math.min(most, Math.floor(15000 / Math.max(1, ctx.tempo) / 25)));
		if (p.energy === 'ending') {
			if (p.how) [0, 1, 2, 3].forEach((k) => put(k, inChord(k), 1 - 0.12 * k, { acc: k === 0 })); // rolled up the chord
			else put(0, root, 1, { acc: true });
		} else if (p.how === 0) { // the band stops, and a run on the last beat leads back in
			put(0, root, 1, { acc: true });
			put(12, root, 0.6, { rat: quick(2), up: true }); put(14, inChord(1), 0.75, { rat: quick(3), up: true }); put(15, inChord(2), 0.9, { rat: quick(4), up: true });
		} else if (p.how === 2) Array.from({ length: n }, (_, i) => put(i, root + (i % 2 ? (i - 1) / 2 + 2 : i / 2), 0.55 + (0.4 * i) / n, { acc: i % 4 === 0 })); // the Synth alone, climbing in thirds
		else if (p.how === 3) UNISON[mod(p.degree, UNISON.length)]!.forEach(([i, k]) => put(i, root + k, 0.95, { acc: true })); // everybody one rhythm
	}
	if (p.push) anticipate(t.steps, [t.velocities, t.pitches, t.ratchets, t.repeatNotes, t.accents, t.slides, t.waveforms ?? [], t.noise ?? []]);
	return t;
}

/** A break where everybody plays one rhythm (item 90): its steps, and the scale's steps above the chord's root */
const UNISON: readonly (readonly (readonly [number, number])[])[] = [
	[[0, 0], [3, 0], [6, 2], [8, 3], [11, 2], [14, 4]], [[0, 0], [2, 0], [3, 2], [6, 3], [8, 0], [10, 0], [12, 4], [14, 3]], [[0, 0], [3, 2], [6, 4], [10, 3], [12, 2], [14, 1]],
];

/** The drop's long bass note against the bars around it, as bassBarPower() has them (item 88; the maintainer:
 * "the bass gets too loud and sounds poorly mixed"; their pick by ear, "as loud as the bars around it"). At full
 * velocity it was 11.6 dB over them (the median of 23 songs' exports, 4.4 to 17.1): their notes are short and
 * die away, and it's held all bar. A little under 1, as those exports came out 0.8 dB over the sum */
export const DROP_LEVEL = 0.9;
function bassPart(a: BassTrack, p: SongPart, ctx: SongContext): BassTrack {
	const steps = harmonyScale(ctx.scale);
	const rootPc = NOTE_TO_SEMITONE[ctx.root] ?? 9;
	const [min, max] = ctx.bassRange ?? [BASS_MIN_HZ, BASS_MAX_HZ];
	const n = a.steps.length;
	let t: BassTrack = {
		machine: 'bass', steps: [...a.steps], velocities: [...a.velocities], accents: [...a.accents], slides: [...a.slides], ties: [...a.ties],
		pitches: movePart(a.pitches, p, rootPc, steps, min, max),
	};
	if (p.offset != null) return { ...t, steps: later(a.steps, p.offset), velocities: later(a.velocities, p.offset), accents: later(a.accents, p.offset),
		slides: later(a.slides, p.offset), ties: later(a.ties, p.offset), pitches: later(a.pitches, p.offset) };
	const first = a.steps.findIndex(Boolean);
	if (first < 0) return t;
	// A new bass line (item 63), on the full slots
	if (p.bassLine && LINED.includes(p.energy)) t = bassLine(t, p.bassLine, partKeyOf(p, ctx, [min, max]), [min, max]);
	// The chord's root nearest A's first note; what's written here is as loud as A's bass (parts.ts)
	const root = nearestPcHz(partPcs(p, ctx.root, ctx.scale)[0], a.pitches[first], min, max), loud = loudness(a);
	const plain = (on: (i: number) => boolean, vel: (i: number) => number, tie = false): BassTrack => ({
		machine: 'bass',
		steps: Array.from({ length: n }, (_, i) => on(i)),
		velocities: Array.from({ length: n }, (_, i) => asLoud(on(i) ? vel(i) : 1, loud)),
		pitches: Array(n).fill(root),
		accents: Array(n).fill(false),
		slides: Array(n).fill(false),
		ties: Array.from({ length: n }, (_, i) => tie && i < n - 1),
	});
	// A held note is soft: held all bar, it would be as loud as the full slots' bass
	if (p.energy === 'breakdown') return p.bassHold ? plain((i) => i === 0, () => 0.4, true) : { ...t, steps: Array(n).fill(false) };
	// The build thin before a drop (item 79: no bass); the drop one long note, an octave up where
	// it fits (else the root, sliding down a fourth), accented, sliding down to the root on beat 3
	// and held to the bar's end; as loud as the main pattern's bar of short notes (DROP_LEVEL)
	if (p.energy === 'build' && p.thin) return plain(() => false, () => 1);
	if (p.energy === 'drop') {
		const hi = root * 2 <= max + 1e-6 ? root * 2 : root;
		const lo = hi === root ? (root * 2 ** (-5 / 12) >= min - 1e-6 ? root * 2 ** (-5 / 12) : root) : root;
		const d = plain((i) => i === 0 || i === 8, () => 1);
		d.pitches = d.pitches.map((_, i) => (i < 8 ? hi : lo));
		d.accents[0] = true;
		d.ties = d.ties.map((_, i) => i !== 7 && i < n - 1);
		d.slides[7] = true;
		d.velocities.fill(1);
		const power = (t: BassTrack) => bassBarPower(ctx.bass, t, n, 15 / ctx.tempo);
		d.velocities.fill(Math.round(100 * Math.max(0.02, Math.min(1, DROP_LEVEL * Math.sqrt(power(a) / power(d))))) / 100);
		return d;
	}
	if (p.energy === 'build') return plain((i) => i % 2 === 0, (i) => r05(0.5 + 0.5 * (i / Math.max(1, n - 2))));
	if (p.energy === 'bridge') return p.bassHold ? plain((i) => i === 0, () => 0.6, true) : t;
	if (p.energy === 'ending') { const e = plain((i) => i === 0, () => 0.7, true); e.every = e.steps.map((on) => (on ? '1/2' : 'all')); return e; }
	if (p.energy === 'break') {
		if (p.how === 0) { const e = plain((i) => i === 0, () => 1); e.accents[0] = true; return e; }
		if (p.how !== 3) return plain(() => false, () => 1);
		const key = partKeyOf(p, ctx, [min, max]), at = scaleIndex(root, key.rootPc, key.steps).at, hits = new Map(UNISON[mod(p.degree, UNISON.length)]!);
		const e = plain((i) => hits.has(i), () => 1);
		e.pitches = e.pitches.map((hz, i) => (hits.has(i) ? foldIntoRange(hzAt(at + hits.get(i)!, key.rootPc, key.steps), min, max) : hz));
		return e;
	}
	if (p.push && !p.keeps?.includes('bass')) {
		anticipate(t.steps, [t.velocities, t.pitches, t.accents, t.slides]);
		t.ties = t.ties.map((tie, i) => tie && !!t.steps[i + 1]); // a tie only into a note
	}
	return t;
}

/** A break the drums play alone (item 90): k the kick, s the snare (g a ghost, r twice), l the low drum */
const BREAKS = ['k.sgk.s.llk.srsr', 'k..sk.g.s.llslsr', 'kgs.kgs.l.l.srsr', 's.s.kks.s.llkksr'];
function drumsPart(a: DrumRow[], p: SongPart, ctx: SongContext): DrumRow[] {
	const n = ctx.n;
	let rows = (p.metre != null && ctx.metres?.[p.metre] ? ctx.metres[p.metre]! : a).map(copyDrumRow);
	if (p.flip && rows[2]) rows[2] = backwards(rows[2]);
	if (!rows.some((r) => r.steps.some(Boolean))) return rows;
	if (p.offset) { // (slot 3 as far behind as the Bass; the kick out while the two are near, where they flam)
		const row = rows[2]!;
		rows[2] = { ...row, steps: later(row.steps, p.offset), velocities: later(row.velocities, p.offset), repeats: later(row.repeats, p.offset) };
		if (p.offset < 3) rows[0] = drumRow(n);
		return rows;
	}
	const roles = drumRoles(ctx.drumKinds);
	const { kick, snare, hat, open, crash, perc } = roles;
	// A new groove (item 63), on the full slots; toms without a Tom, Conga or Wood slot: half time
	if (p.groove && LINED.includes(p.energy)) rows = groove(rows, p.groove === 'toms' && (perc == null || perc === snare || perc === kick) ? 'half' : p.groove, roles, n);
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
	if (p.energy === 'bridge') {
		if (!p.groove) rows[kick] = empty(); // (half time or toms, else the kick out)
		if (rows[kick]?.steps.some(Boolean) || rows.some((x) => x.steps.some(Boolean))) rows.forEach((x) => { x.velocities = x.velocities.map((v) => near(v * 0.9, 1)); });
	} else if (p.energy === 'ending') {
		rows.forEach((_, k) => { rows[k] = empty(); });
		for (const [row, v] of [[kick, 1], [crash ?? (open >= 0 ? open : snare), 0.9]] as const) { set(row, 0, v); if (rows[row]) rows[row]!.every[0] = '1/2'; }
	} else if (p.energy === 'break') {
		rows.forEach((_, k) => { rows[k] = empty(); });
		const low = perc != null && perc !== snare ? perc : kick;
		if (p.how === 0) { set(kick, 0, 1); if (crash != null) set(crash, 0, 0.8); [0.5, 0.65, 0.8, 1].forEach((v, k) => set(snare, n - 4 + k, v, k === 3 ? 2 : 1)); }
		else if (p.how === 1) {
			// The drums alone: a phrase on the snare, the low drum and the kick
			const way = BREAKS[mod(p.degree + (p.seed ?? 0), BREAKS.length)]!;
			[...way].forEach((c, i) => { if (c === 'k') set(kick, i, 1); else if (c === 's') set(snare, i, 0.9); else if (c === 'g') set(snare, i, 0.4); else if (c === 'l') set(low, i, 0.9); else if (c === 'r') set(snare, i, 0.8, 2); });
		} else if (p.how === 2) set(kick, 0, 1);
		else UNISON[mod(p.degree, UNISON.length)]!.forEach(([i], k) => { set(kick, i, 1); if (k % 2) set(snare, i, 0.9); });
	} else if (p.energy === 'breakdown') {
		if (p.drumsOut === 'all') rows.forEach((_, k) => { rows[k] = empty(); });
		else if (p.drumsOut === 'rest') rows.forEach((_, k) => { if (k !== kick) rows[k] = empty(); });
		else rows[kick] = empty();
	} else if (p.energy === 'build') {
		// A snare roll getting louder: eighths, then sixteenths, the last beat doubled
		rows.forEach((_, k) => { rows[k] = empty(); });
		for (let i = 0; i < n; i++) {
			const beat = Math.floor(i / 4);
			if (beat < 2 ? i % 2 === 0 : true) set(snare, i, r05(0.3 + 0.7 * (i / Math.max(1, n - 1))), beat >= 3 ? 2 : 1);
		}
	} else if (p.energy === 'drop') {
		// The drop (item 79): half time, the kick on 1, the snare on 3, the hats in 8ths, softer
		rows.forEach((_, k) => { rows[k] = empty(); });
		set(kick, 0, 1);
		set(snare, n / 2, 0.9);
		if (hat !== kick && hat !== snare) for (let i = 0; i < n; i += 2) set(hat, i, i % 4 ? 0.45 : 0.6);
	} else {
		if ((p.energy === 'lift' || p.openHats) && !p.keeps?.includes('beat')) {
			// Open hats: on the off-beats (an Open hat slot's, else the hat's alone)
			if (open >= 0) { for (const i of offbeats) { clear(hat, i, i + 1); set(open, i, 0.8); } }
			else if (hat !== crash) { rows[hat] = empty(); for (const i of offbeats) set(hat, i, 0.9); } // (a kit without hats: no crash on every off-beat)
		}
		if (p.energy === 'lift' && crash != null && crash !== kick && crash !== snare) set(crash, 0, 0.9);
	}
	if (p.fill !== 'none') {
		// The last beat: the snare in sixteenths getting louder (its last doubled), or two snares and two toms
		const from = n - 4;
		// On its bar alone (item 76): the fill's hits on the steps free, playing that bar, the groove
		// kept; else every bar, the beat cleared for it
		const on = p.fillEvery;
		const hit = on
			? (row: number, i: number, vel: number, repeats = 1) => { if (rows[row] && !rows[row].steps[i]) { set(row, i, vel, repeats); rows[row].every[i] = on; } }
			: set;
		if (!on) {
			rows.forEach((_, k) => { if (k !== kick) clear(k, from, n); });
			clear(kick, from + 1, n);
		}
		if (p.fill === 'toms' && perc != null && perc !== snare) {
			hit(snare, from, 0.7); hit(snare, from + 1, 0.8); hit(perc, from + 2, 0.9); hit(perc, from + 3, 1);
		} else {
			[0.55, 0.7, 0.85, 1].forEach((v, k) => hit(snare, from + k, v, k === 3 ? 2 : 1));
		}
	}
	return rows;
}

/** The Synth's pattern varied as the part says; if that leaves its notes as they were (turned over
 * or backwards, on a pattern of one note), the next variation that doesn't */
function varied(t: RhythmTrack, p: SongPart, key: PartKey): RhythmTrack {
	const same = (x: RhythmTrack) => x.steps.every((on, i) => on === t.steps[i] && (!on || (Math.abs(x.pitches[i] - t.pitches[i]) < 1e-6 && x.ratchets[i] === t.ratchets[i])));
	for (const v of [p.vary!, ...SONG_VARIATIONS.filter((x) => x !== p.vary)]) {
		const x = varySynth(t, v, key, seededRandom(p.seed ?? 0));
		if (!same(x)) return x;
	}
	return t;
}

/**
 * The song's slots from the main pattern `a` (as it is, in the plan's `main` slot), as the plan says: the others
 * each its chord and energy. A machine with nothing on in `a` stays empty. A slot the song doesn't use is
 * `keep`'s (the Song dice leaves a pattern of yours as it is), else empty.
 */
export function makeSong(a: PatternSlot, plan: SongPlan, ctx: SongContext, keep?: readonly (PatternSlot | null)[]): (PatternSlot | null)[] {
	return Array.from({ length: SLOT_COUNT }, (_, s) => (plan.parts[s] ? songSlot(a, plan.parts, s, plan.main ?? 0, ctx) : keep?.[s] ?? null));
}
/** One slot of a song made from the main pattern `a` (the pattern die, item 69, makes one alone):
 * the main slot (or one without a part) a copy of it */
export function songSlot(a: PatternSlot, parts: readonly (SongPart | null)[], s: number, main: number, ctx: SongContext): PatternSlot {
	const slot = plainSlot(a, parts, s, main, ctx);
	const p = parts[s];
	if (!p?.changes?.length) return slot;
	const [min, max] = ctx.padRange;
	return changeSlot(slot, p.changes, {
		n: ctx.n, kinds: ctx.drumKinds, roles: drumRoles(ctx.drumKinds), key: partKeyOf(p, inKey(a, p, ctx).ctx, [min, Math.min(max, CHANGE_MAX_HZ)]),
		fill: p.fill !== 'none', first: s === main,
	}, seededRandom(p.changeSeed ?? 0));
}
const CHANGE_MAX_HZ = 2000; // an echo an octave up goes no higher
/** A part in a key of its own (item 90: a key change): the main pattern and the key it's made in moved, its
 * notes an exact number of semitones up */
function inKey(a: PatternSlot, p: SongPart | null, ctx: SongContext): { a: PatternSlot; ctx: SongContext } {
	if (!p?.key) return { a, ctx };
	const [bmin, bmax] = ctx.bassRange ?? [BASS_MIN_HZ, BASS_MAX_HZ];
	return {
		a: { tracks: a.tracks.map((t) => (t.machine === 'rhythm' ? { ...t, pitches: transposeBy(t.pitches, p.key!, ...ctx.padRange) }
			: t.machine === 'bass' ? { ...t, pitches: transposeBy(t.pitches, p.key!, bmin, bmax) } : t)) },
		ctx: { ...ctx, root: rootUp(ctx.root, p.key) },
	};
}
/** The root so many semitones above another */
export const rootUp = (root: string, semis: number) => {
	const pc = mod((NOTE_TO_SEMITONE[root] ?? 9) + semis, 12);
	return Object.keys(NOTE_TO_SEMITONE).find((k) => NOTE_TO_SEMITONE[k] === pc) ?? root;
};
/** The instruments in a drum solo's pattern (item 113): the groove opening up has the bass, round the kit is alone */
const soloKeeps = (p: SongPart): IntroMachine[] => (p.how ? ['drums'] : ['drums', 'bass']);
/** The slot without what changes as it repeats */
function plainSlot(a0: PatternSlot, parts: readonly (SongPart | null)[], s: number, main: number, ctx0: SongContext): PatternSlot {
	const { a, ctx } = inKey(a0, parts[s] ?? null, ctx0);
	const rhythm = rhythmOf(a), bass = bassOf(a), drift = driftOf(a);
	const p = parts[s];
	const pulse = drift ? [driftTrackFrom(songPulse(drift, { parts }, s, !!ctx.drifting, ctx.pumping))] : [];
	const copy = (t: PatternTrack) => JSON.parse(JSON.stringify(t)) as PatternTrack;
	if (s === main || !p) return { tracks: [...a.tracks.filter((t) => t.machine !== 'drift').map(copy), ...pulse] };
	// An intro (item 70): the main pattern with only the instruments it keeps (Drift's chord is its
	// bar's). The Synth, left out, keeps its pads with every one off: their waves are the sound's
	// (a slot without a Synth track would load every pad on one wave), and a pad turned on there
	// plays as in the main pattern
	// A drum solo (item 113) likewise: the drums, with the bass or alone. Its rows are the main pattern's beat, for
	// when the machine plays them, but for slot 3's, which the machine always does
	if (p.energy === 'intro' || p.energy === 'solo') {
		const keep = p.energy === 'solo' ? soloKeeps(p) : p.keep ?? [];
		const kept = a.tracks.filter((t) => t.machine !== 'drift' && keep.includes(t.machine)).map(copy)
			.map((t) => (p.energy === 'solo' && t.machine === 'drums' ? { ...t, rows: t.rows.map((row, k) => (k === 2 ? drumRow(ctx.n) : row)) } : t));
		const silent = rhythm && !keep.includes('rhythm') ? [{ ...copy(rhythm), steps: rhythm.steps.map(() => false) } as PatternTrack] : [];
		return { tracks: [...silent, ...kept, ...pulse] };
	}
	const tracks: PatternTrack[] = [];
	if (rhythm) tracks.push(rhythmPart(rhythm, p, ctx));
	if (bass) tracks.push(bassPart(bass, p, ctx));
	if (a.tracks.some((t) => t.machine === 'drums')) tracks.push(drumsTrackFrom(drumsPart(drumRowsOf(a, ctx.n), p, ctx)));
	return { tracks: [...tracks, ...pulse] };
}

// Drift's Pulse per slot (the plan's item 40), while Drift holds a chord: a breakdown's Off, so
// the chords swell freely; a build's a 1/16 gate, the tension; and where the form has a drop (Two
// chords, Build & drop: A coming round after the breakdown) the full slots, A among them, Duck,
// pumping, unless Pump (item 105) dips it with the rest already. A Pulse A has already stays on its
// full slots (the drop is A's). Its Depth is A's (the knob's, set or not; 70 % if it's at 0).
// Otherwise, and in the forms without a drop, each slot keeps A's.
export const SONG_PULSE_DEPTH = 0.7;
export function songPulse(a: DriftPulse, plan: { parts: readonly (SongPart | null)[] }, s: number, drifting: boolean, pumping = false): DriftPulse {
	const own: DriftPulse = { pulseMode: a.pulseMode, pulseDepth: a.pulseDepth };
	const p = plan.parts[s];
	if (!drifting || !p || p.energy === 'intro' || p.energy === 'solo') return own;
	const depth = a.pulseDepth > 0 ? a.pulseDepth : SONG_PULSE_DEPTH;
	const on = a.pulseMode !== 'off' && a.pulseDepth > 0;
	if (p.energy === 'breakdown') return { pulseMode: 'off', pulseDepth: a.pulseDepth };
	if (p.energy === 'build') return { pulseMode: '1/16', pulseDepth: depth };
	const drop = plan.parts.some((x) => x?.energy === 'breakdown' || x?.energy === 'build')
		&& !plan.parts.some((x) => x?.energy === 'breakdown' && x.drumsOut === 'rest'); // (a Slow swell's peak isn't a drop)
	return drop && !on && !pumping ? { pulseMode: 'duck', pulseDepth: depth } : own;
}

// The parts END

/** Homemade (item 90): the plan's parts take turns between its beats (`metre`: which of the context's), the
 * main pattern's own coming back; a lift and a bridge a third */
export function inMetres(plan: SongPlan) {
	const main = plan.main ?? 0;
	plan.parts.forEach((p, i) => {
		if (!p || i === main || p.energy === 'intro' || p.energy === 'solo') return;
		if (p.energy === 'lift' || p.energy === 'bridge') p.metre = 1;
		else if (p.energy === 'answer' || mod(i - main, 2)) p.metre = 0;
	});
}

// The places START

/** The cells a song's sweep leads into (item 106): the first of its drop, each time it comes; with no drop, each
 * time a main part comes back after a break or a build; with none of those either, the first after the intro */
export function sweepCells(chain: readonly (number | null)[], parts: readonly ({ energy: Energy } | null | undefined)[]): boolean[] {
	const energy = chain.map((c) => (c == null ? null : parts[c]?.energy ?? null));
	const into = (to: readonly string[], from: readonly string[] | null) => energy.map((e, i) => i > 0 && !!e && to.includes(e) && (from ? from.includes(energy[i - 1] ?? '') : energy[i - 1] !== e));
	const MAIN = ['main', 'lift', 'answer'];
	return [into(['drop'], null), into(MAIN, ['breakdown', 'build', 'bridge']), into(MAIN, ['intro', 'groove'])].find((m) => m.some(Boolean)) ?? energy.map(() => false);
}

/** The cells a song's crash starts (items 79 and 113): its drop's, and the one that comes back after a drum solo */
export function crashCells(chain: readonly (number | null)[], parts: readonly ({ energy: Energy } | null | undefined)[]): boolean[] {
	const energy = chain.map((c) => (c == null ? null : parts[c]?.energy ?? null));
	return energy.map((e, i) => e === 'drop' || (!!e && e !== 'solo' && energy[i - 1] === 'solo'));
}

/** A plan's parts as each slot's place, its main one marked */
export function slotParts(plan: SongPlan): (SlotPart | null)[] {
	return plan.parts.map((p, s) => (!p ? null : s === (plan.main ?? 0) ? { ...p, main: true } : { ...p }));
}

/** The pattern die (item 69): a slot's place rolled again as the Song dice would make it, its
 * chord kept, so the song's harmony stays. A full slot: another variation of the main's Synth (a
 * third of the time a new bass line, a third a new groove); a breakdown: other instruments out;
 * a build: another fill; a groove: another groove. In a song of one line (`sameLines`, a
 * Repetitive one) a breakdown and a build keep the main's lines; elsewhere they vary them too. A
 * slot the Song dice didn't make (null): a variation of the main pattern. In a song that keeps
 * changing (`changing`, item 82), with new changes */
export function remakePart(p: SongPart | null, r: Rng = Math.random, opts: { sameLines?: boolean; has?: SongHas; changing?: boolean; bounce?: boolean; lines?: readonly BassLine[] } = {}): SongPart {
	const q = remade(p, r, opts);
	return opts.changing ? withNewChanges(q, r, opts.bounce) : q;
}
/** Whether a song keeps changing (item 82): the pattern die's slot then does too */
export const keepsChanging = (parts: readonly (SlotPart | null)[]) => parts.some((p) => p?.changes?.length);
/** The main pattern's place with new changes, for a new pattern in it (the pattern die) */
export function remadeMain(p: SlotPart, r: Rng = Math.random, bounce = false): SlotPart { return withNewChanges(p, r, bounce); }
/** Whether a song's hits are bounces (Marbles: some of its parts play them backwards) */
export const bounces = (parts: readonly (SlotPart | null)[]) => parts.some((p) => p?.flip);
function remade(p: SongPart | null, r: Rng, opts: { sameLines?: boolean; has?: SongHas; lines?: readonly BassLine[] }): SongPart {
	const other = <T>(list: readonly T[], not: T | undefined): T => pick(r, list.filter((x) => x !== not));
	const vary = (q: SongPart) => ({ ...q, vary: other(SONG_VARIATIONS, q.vary), seed: Math.floor(r() * 2 ** 31) });
	if (!p) return vary(part(0, 'main'));
	// An intro (item 70): the main pattern again with other instruments in it
	if (p.energy === 'intro') {
		const now = JSON.stringify([...(p.keep ?? [])].sort());
		const ways = INTRO_KEEPS.filter((k) => JSON.stringify([...k].sort()) !== now && (!opts.has || introPlays(k, opts.has)));
		return { ...p, keep: [...pick(r, ways.length ? ways : INTRO_KEEPS)] };
	}
	const q: SongPart = { ...p };
	// Phase (item 90): another number of steps behind, the lines as they are
	if (p.offset != null) return { ...q, offset: other([0, 1, 2, 3, 4, 5, 6, 7], p.offset) };
	// A break or an ending (item 90): another way of making it
	if (p.energy === 'break') return { ...q, how: other([0, 1, 2, 3], p.how ?? 0), seed: Math.floor(r() * 2 ** 31) };
	if (p.energy === 'ending' || p.energy === 'solo') return { ...q, how: p.how ? 0 : 1 };
	delete q.bassLine;
	delete q.groove;
	if (p.energy === 'bridge') return vary({ ...q, bassHold: r() < 0.5, ...(!p.keeps?.includes('beat') && r() < 0.5 ? { groove: pick(r, ['half', 'toms'] as const) } : {}) });
	if (p.energy === 'groove') {
		// Another groove from the drums (or the main's), the bass line kept: one through the song
		const g = other<Groove | undefined>([undefined, ...SONG_GROOVES], p.groove);
		return g ? { ...q, groove: g } : q;
	}
	if (p.energy === 'breakdown') {
		const ways = ([['kick', false], ['kick', true], ['all', false], ['all', true]] as const).filter(([d, b]) => d !== p.drumsOut || b !== p.bassHold);
		const [drumsOut, bassHold] = pick(r, ways);
		return opts.sameLines ? { ...q, drumsOut, bassHold } : vary({ ...q, drumsOut, bassHold });
	}
	if (p.energy === 'build') {
		const fill = other(FILLS, p.fill);
		return opts.sameLines ? { ...q, fill } : vary({ ...q, fill });
	}
	// A drop (item 79): its long bass note and half-time beat as they are, the Synth varied (in a
	// song of one line too: the drop is its own bar, and a roll that changed nothing would seem broken)
	if (p.energy === 'drop') return vary(q);
	const out = vary(q);
	if (p.energy === 'answer') out.answerStep = r() < 0.5 ? 1 : -1;
	const x = r();
	if (x < 1 / 3 && !p.keeps?.includes('bass')) out.bassLine = pick(r, opts.lines ?? SONG_BASS_LINES);
	else if (x >= 1 / 3 && x < 2 / 3 && !p.keeps?.includes('beat')) out.groove = pick(r, SONG_GROOVES);
	return out;
}

/** An intro keeping these instruments (the pattern die makes one in E, item 70) */
export function introPart(keep: readonly IntroMachine[]): SongPart {
	return part(0, 'intro', { keep: [...keep] });
}

/** Whether an intro keeping these plays something and leaves something out */
function introPlays(keep: readonly IntroMachine[], has: SongHas): boolean {
	return keep.some((m) => has[m]) && INTRO_MACHINES.some((m) => has[m] && !keep.includes(m));
}

// The places END

// Drift START

/** The plates that hold a chord: the plates whose notes are in it (none for a chord they share no note with) */
export function chordPlates(degree: number, root: string, scale: KeyScale): boolean[] {
	return platesFor(chordPcs(degree, root, scale), root, scale);
}
function platesFor(chord: number[], root: string, scale: KeyScale): boolean[] {
	const pcs = new Set(chord);
	return platePitchClasses(root, scale).slice(0, DRIFT_PLATES).map((pc) => pcs.has(pc));
}

/** Drift following the patterns (item 53): its bars A–F the chords of the slots (six since item
 * 70), as its plates can hold them (a groove's empty: Drift sits out, item 69; an intro's too
 * unless it keeps Drift); the chain's cells then pick them, as long as each one repeats */
export function songDriftFollow(plan: SongPlan, root: string, scale: KeyScale): { length: number; chords: boolean[][]; follow: true } {
	return {
		length: SLOT_COUNT,
		chords: Array.from({ length: DRIFT_MAX_BARS }, (_, b) => partPlates(plan.parts[b], root, scale)),
		follow: true,
	};
}
/** A part's chord on Drift's plates (a groove, a drum solo, an intro without Drift, or no part:
 * none, Drift sits out) */
export function partPlates(p: SongPart | null | undefined, root: string, scale: KeyScale): boolean[] {
	const out = !p || p.energy === 'groove' || p.energy === 'break' || p.energy === 'solo' || (p.energy === 'intro' && !(p.keep ?? []).includes('drift'));
	return out ? Array(DRIFT_PLATES).fill(false) : platesFor(partPcs(p, p.key ? rootUp(root, p.key) : root, scale), root, scale);
}

// Drift END

/** What the roll made, for the caption and screen readers: "Four chords", and the chords per slot */
export function songNames(plan: SongPlan, root: string, scale: KeyScale) {
	return {
		form: (plan.minor && MINOR_NAMES[plan.form]) || SONG_FORM_NAMES[plan.form],
		chords: plan.parts.flatMap((p) => (p && p.energy !== 'intro' && p.energy !== 'solo' ? [partName(p, root, scale)] : [])),
		chain: chainText(plan.chain, plan.repeats),
		bars: chainLength(plan.chain, plan.repeats),
	};
}
