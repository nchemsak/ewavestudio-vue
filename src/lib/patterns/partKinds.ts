// src/lib/patterns/partKinds.ts
// Parts that differ (parts.ts): their names and types, and how loud a track is, which the page needs from
// the start. What makes them is a chunk of its own, with the songs' (songKit.ts; item 102).
import { NOTE_TO_SEMITONE } from '../melody/theory';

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

// A part's new bass line (saved with a slot's place: never rename one). The last two are drum and bass's own
// (item 119): long notes under the break, where a walk on the beats was a boogie
export const BASS_LINES = ['octaves', 'walk', 'tresillo', 'offbeat', 'deep', 'climb'] as const;
export type BassLine = typeof BASS_LINES[number];
export const BASS_LINE_NAMES: Record<BassLine, string> = { octaves: 'Octaves', walk: 'A walk', tresillo: '3-3-2', offbeat: 'Off-beats', deep: 'Long and deep', climb: 'A climb from below' };
/** What a song's part picks its new bass line from, in a style without a list of its own */
export const SONG_BASS_LINES: readonly BassLine[] = BASS_LINES.slice(0, 4);

export const GROOVES = ['half', 'busy', 'break', 'four', 'toms'] as const;
export type Groove = typeof GROOVES[number];
export const GROOVE_NAMES: Record<Groove, string> = { half: 'Half time', busy: 'Busy hats', break: 'Breakbeat', four: 'Four on the floor', toms: 'Toms' };

/** Which Drums slot is the kick, the snare... (song.ts's drumKind() of each slot's sound) */
export type DrumRoles = { kick: number; snare: number; hat: number; open: number; perc: number | null };

/** How loud a track is: its loudest step's velocity (nothing on: 1). A style's trim (recipes.ts, LEVEL_DB)
 * lowers every step, and so may a hand: what a part writes anew is as loud as what's there (item 87: a new
 * bass line, a drop's or a held note came in at full velocity, 8 dB over Haunted's own, 18 over Sigil's) */
export const loudness = (t: { steps: readonly boolean[]; velocities: readonly number[] }): number =>
	(t.steps.some(Boolean) ? Math.max(...t.velocities.filter((_, i) => t.steps[i])) : 1);
/** A velocity written for a track whose loudest step is 1, in one as loud as `top` (loudness()) */
export const asLoud = (vel: number, top: number): number => (top >= 0.995 ? vel : Math.round(vel * top * 100) / 100);
/** A track's velocities with its off steps as loud as its loudest, so a pad turned on by hand is too (a
 * style's trim lowers only the steps it wrote; the others waited at full velocity) */
export const restAsLoud = (t: { steps: readonly boolean[]; velocities: readonly number[] }): number[] => {
	const top = loudness(t);
	return t.velocities.map((v, i) => (t.steps[i] ? v : top));
};
