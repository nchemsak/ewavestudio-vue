// src/lib/melody/keyPlace.ts
// Where the song's key is on the Melody Maker's two octaves of piano, and the song moved to another
// (item 102, the maintainer's note 9 after PR 224: "It should go up and down an octave if I choose a note
// on either F3 or F4"). Until then a key was a note's name: F3 and F4 did the same, by the shorter way.
//
// The key clicked is where the key goes: from F3, F4 is an octave up and E4 11 semitones. Every pattern
// moves as far, the instrument shown exactly (a note the pads can't reach plays in the nearest octave
// they can), the other one as a whole, as near as its range lets it.
import { pianoLow } from './roll';
import { foldIntoRange } from './theory';

const midiOf = (hz: number) => 69 + 12 * Math.log2(hz / 440);
const ratio = (semis: number) => Math.pow(2, semis / 12);

/** The key's place for each instrument that plays notes: MIDI notes, saved once a key is picked */
export type KeyAt = { rhythm: number; bass: number };
/** The lowest C of the octaves a melody is made in, for each: C3 to B4, and two octaves lower */
export const KEY_HOME: KeyAt = { rhythm: 48, bass: 24 };

/** A pattern's pads for one instrument */
export type Pads = { pitches: readonly number[]; steps: readonly boolean[] };
/** The notes a song plays on it; every pad's while none is on */
export function songNotes(lanes: readonly Pads[]): number[] {
	const on = lanes.flatMap((l) => l.pitches.filter((_, i) => l.steps[i]));
	return on.length ? on : lanes.flatMap((l) => [...l.pitches]);
}

/** Where the key is: the place it was given (`kept`), while it's this key's and the song still plays
 *  around it, or else the root (`pc`) of the piano's lower octave, or its upper one if every note is over that */
export function placeOfKey(hz: readonly number[], pc: number, home: number, kept?: number | null): number {
	let min = Infinity, max = -Infinity;
	for (const h of hz) { const m = Math.round(midiOf(h)); min = Math.min(min, m); max = Math.max(max, m); }
	if (kept != null && kept % 12 === pc && min < kept + 12 && max >= kept) return kept;
	const at = pianoLow(hz, home, 2) + pc;
	return min !== Infinity && min >= at + 12 ? at + 12 : at;
}

/** The piano's lowest C. While a key has been picked (`kept`) it stays put as long as it has that key
 *  (`now`: where it is), so the way back is on it too; otherwise it's where the song's notes are */
export function pianoAt(hz: readonly number[], at: number, home: number, octaves: number, kept: boolean, now?: number): number {
	const has = (low: number) => at >= low && at < low + 12 * octaves;
	if (octaves < 2 || !kept) return pianoLow(hz, home, octaves);
	if (now != null && has(now)) return now;
	const low = has(home) ? home : pianoLow(hz, home, octaves);
	return has(low) ? low : Math.floor(at / 12) * 12;
}

/** How many of a song's notes the pads can play as they are, `semis` higher: 0 to 1 */
export function landing(hz: readonly number[], semis: number, minHz: number, maxHz: number): number {
	const by = ratio(semis), fits = hz.filter((h) => h * by >= minHz - 1e-6 && h * by <= maxHz + 1e-6).length;
	return hz.length ? fits / hz.length : 1;
}
/** A key is too high or too low when most of the song would have to play in another octave */
export const reaches = (hz: readonly number[], semis: number, minHz: number, maxHz: number) => landing(hz, semis, minHz, maxHz) >= 0.5;

const same = (a: number | undefined, b: number) => a != null && Math.abs(a / b - 1) < 1e-6;

/** Moves an instrument's pads, every pattern's together. It remembers what its range held back (a note
 *  kept an octave lower, a bass that stayed), so going back to a key gives the song as it was */
export function createKeyMover(minHz: number, maxHz: number) {
	let held: number[][] = [], free: number[][] = [], owed = 0;
	/** `exact`: this far, whatever it takes; otherwise as a whole, by whole octaves more or less */
	return function move(lanes: readonly Pads[], semis: number, exact: boolean): { pitches: number[][]; by: number } {
		// Something else has moved them since (undo, another song): nothing to remember
		let pads = 0, known = 0;
		lanes.forEach((l, i) => l.pitches.forEach((hz, k) => { pads++; if (same(held[i]?.[k], hz)) known++; }));
		if (known * 2 < pads) { held = []; free = []; owed = 0; }
		const from = lanes.map((l, i) => l.pitches.map((hz, k) => (same(held[i]?.[k], hz) ? free[i][k] : hz)));
		let by = semis;
		if (exact) owed = 0;
		else {
			const want = owed + semis, notes = songNotes(from.map((pitches, i) => ({ pitches, steps: lanes[i].steps })));
			const ways = [0, 12, -12, 24, -24, 36, -36].map((o) => want + o).sort((a, b) => Math.abs(a - want) - Math.abs(b - want) || Math.abs(a) - Math.abs(b));
			by = ways.reduce((best, w) => (landing(notes, w, minHz, maxHz) > landing(notes, best, minHz, maxHz) + 1e-9 ? w : best));
			owed = want - by;
		}
		free = from.map((l) => l.map((hz) => hz * ratio(by)));
		held = free.map((l) => l.map((hz) => foldIntoRange(hz, minHz, maxHz)));
		return { pitches: held.map((l) => [...l]), by };
	};
}
