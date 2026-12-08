// src/lib/patterns/library.ts
// The built-in patterns (see patterns.ts for what a pattern sets and how it's applied). The
// names and notes are a first try, to be changed once they've been heard.
//
// One entry per step, from step 1: `_` is an off step; n(note, velocity, repeats, rows) is a
// step that plays `note` semitones from the key's root (in the pads' octave), at `velocity`
// (0–1, the pad's slider), with `repeats` quick hits (a ratchet, 1–4). The notes are only the
// root, its fifth and octaves (0, 7, 12, −5, −12), which belong to every scale the Melody Maker
// offers, so a pattern is always in key.
//
// `rows` (item 49, the maintainer's 9: the patterns use the Synth's rows) are its letters:
// A an Accent (the downbeats, or the idea's strongest hits), S a Slide into the next step (only
// ever into a higher note, and only now and then), N noise on the step (the backbeat or the
// off-beats, the "snare" or "hat" of the pattern). A pattern says where the noise goes; the
// sound (the Noise card) says whether there is any: a pattern never turns the card on.

import type { PatternStep, StepPattern } from './patterns';

const _ = null;
const n = (note = 0, vel = 1, repeats = 1, rows = ''): PatternStep => ({
	note, vel, repeats,
	...(rows.includes('A') ? { accent: true } : {}),
	...(rows.includes('S') ? { slide: true } : {}),
	...(rows.includes('N') ? { noise: true } : {}),
});

export const PATTERNS: readonly StepPattern[] = [
	{
		// 3-3-2 twice: the tresillo, the last hit up a fifth. It replaced "Pulse" (PR 51), a hit
		// on every beat, which was Pattern Tools' Every 4 again. Accents on the two downbeats,
		// noise on the off-beat hit that ends each 3-3-2
		id: 'tresillo',
		label: 'Tresillo',
		description: 'Tresillo: three hits to every two beats, 3-3-2, the rhythm under a lot of dance and Latin music.',
		steps: [
			n(0, 1, 1, 'A'), _, _, n(0, 0.75),
			_, _, n(0, 0.85, 1, 'N'), _,
			n(0, 1, 1, 'A'), _, _, n(0, 0.75),
			_, _, n(7, 0.85, 1, 'N'), _,
		],
	},
	{
		// Half-time (PR 69, replacing Offbeat, which had no downbeat and seemed to float): the
		// root as the kick on beat 1, the octave up as the snare on beat 3, so the bar feels
		// twice as slow; a kick on the "a" of 2 and the "and" of 4, soft ghost notes between.
		// Accents on the kick and the snare, noise on the snare, and the last kick slides up an
		// octave into the ghost after it
		id: 'halftime',
		label: 'Halftime',
		description: 'Halftime: a heavy, slow groove, the snare (an octave up) on beat 3 only, with ghost notes.',
		steps: [
			n(0, 1, 1, 'A'), _, _, n(0, 0.45),
			_, _, n(0, 0.8), _,
			n(12, 1, 1, 'AN'), _, _, n(0, 0.45),
			_, _, n(0, 0.85, 1, 'S'), n(12, 0.4),
		],
	},
	{
		// Off-beat octave stabs over the root on the beats (PR 147, replacing Gallop, da-da-dum on
		// every beat, which sounded dated; picked by ear over Stutter, a ×2 on the off-16ths).
		// Accents on beats 1 and 3, noise on the off-beat stabs
		id: 'bounce',
		label: 'Bounce',
		description: 'Bounce: the root on the beat, octave stabs on the off-beats.',
		steps: [
			n(0, 1, 1, 'A'), _, n(12, 0.85, 1, 'N'), _,
			_, _, n(12, 0.9, 1, 'N'), n(0, 0.45),
			n(0, 0.95, 1, 'A'), _, n(12, 0.85, 1, 'N'), _,
			_, _, n(12, 0.9, 1, 'N'), n(7, 0.55),
		],
	},
	{
		// Sparse hits with rolls of quick repeats in between, the last one up a fifth. Accents on
		// beats 1 and 3, noise on the backbeat (2 and 4)
		id: 'rolls',
		label: 'Rolls',
		description: 'Rolls: sparse hits with quick rolls of two, three and four repeats.',
		steps: [
			n(0, 1, 1, 'A'), _, _, _,
			n(0, 0.85, 2, 'N'), _, _, _,
			n(0, 1, 1, 'A'), _, _, n(0, 0.7, 3),
			n(0, 1, 1, 'N'), _, n(7, 0.75, 4), _,
		],
	},
	{
		// A busy sixteenth-note line jumping between the root, its octave and its fifths. Accents
		// on its loudest notes, noise on the off-beat eighths, and the accented root on the "e" of
		// 2 slides up an octave into the note after it, as an acid line's does
		id: 'bassline',
		label: 'Bassline',
		description: 'Bassline: a busy line between the root, its octave and its fifths, with accents.',
		steps: [
			n(0, 1, 1, 'A'), _, n(12, 0.7, 1, 'N'), n(0, 0.8),
			_, n(0, 1, 1, 'AS'), n(12, 0.7, 1, 'N'), _,
			n(7, 0.9), _, n(0, 0.8, 1, 'N'), n(12, 0.7),
			n(0, 1, 1, 'A'), _, n(-5, 0.75, 1, 'N'), n(0, 0.6),
		],
	},
	{
		// A breakbeat (PR 69, replacing Broken, which had no clear groove): the root as the kick
		// on 1, the "and" of 1 and around beat 3, the octave up as the snare on beats 2 and 4,
		// with ghost snares and a quick double kick. Accents on the kick on 1 and the snares on 2
		// and 4, noise on every snare, the ghosts too
		id: 'breaks',
		label: 'Breaks',
		description: 'Breaks: a funky breakbeat, kicks on the root and snares an octave up on 2 and 4.',
		steps: [
			n(0, 1, 1, 'A'), _, n(0, 0.8), _,
			n(12, 1, 1, 'AN'), _, _, n(12, 0.45, 1, 'N'),
			_, n(0, 0.85), n(0, 0.75), _,
			n(12, 1, 1, 'AN'), _, _, n(12, 0.5, 1, 'N'),
		],
	},
];
