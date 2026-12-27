// Pattern Tools' Move: rotate the pattern one step either way (round the bar's end) or reverse
// it. Every per-step list (steps, velocities, pitches, waves, repeats and what they play, the
// noise mask) moves together, so each pad keeps its note, as a hit moved along the bar.

import { CHROMATIC, foldIntoRange, NOTE_TO_SEMITONE, SCALES, type KeyScale } from '../melody/theory';
import { stepHz } from './songParts';

export type MoveKind = 'left' | 'right' | 'reverse';

/** Where step i's contents come from after the move, in a bar of n steps */
export function moveSource(kind: MoveKind, i: number, n: number): number {
	if (kind === 'reverse') return n - 1 - i;
	const by = kind === 'right' ? 1 : -1; // right: every step one later; the last comes round to the first
	return (((i - by) % n) + n) % n;
}

/** The list moved; a missing list stays missing */
export function moveList<T>(list: readonly T[] | null | undefined, kind: MoveKind): T[] | null | undefined {
	if (!list) return list as null | undefined;
	const n = list.length;
	return list.map((_, i) => list[moveSource(kind, i, n)]);
}

/** The per-step lists of a lane that move together */
export const MOVED_LANE_FIELDS = ['steps', 'velocities', 'pitches', 'waveforms', 'ratchets', 'repeatNotes', 'accents', 'every'] as const;

/** The lists that join a step to the next (a slide; Bass's tie too): shifted as the others, but
 * reversed, a link joins the step before, which comes after, so it joins the same two notes */
export const LINKED_LANE_FIELDS = ['slides'] as const;

export function moveLinks<T>(list: readonly T[] | null | undefined, kind: MoveKind): T[] | null | undefined {
	if (!list || kind !== 'reverse') return moveList(list, kind);
	const n = list.length;
	return list.map((_, i) => list[(2 * n - 2 - i) % n]);
}

/** Every pad an octave up or down; one that would leave the range stays */
export function octavePitches(pitches: readonly number[], delta: number, minHz: number, maxHz: number): number[] {
	return pitches.map((hz) => {
		const to = hz * 2 ** delta;
		return to >= minHz && to <= maxHz ? to : hz;
	});
}

/** Every pad `delta` notes along the key's scale (no scale: a semitone each; a note between its steps
 *  stays as far between), an octave back in where it would leave the range */
export function notePitches(pitches: readonly number[], delta: number, root: string, scale: KeyScale, minHz: number, maxHz: number): number[] {
	const steps = scale === 'none' ? CHROMATIC : SCALES[scale];
	return pitches.map((hz) => foldIntoRange(stepHz(hz, delta, NOTE_TO_SEMITONE[root] ?? 9, steps), minHz, maxHz));
}
