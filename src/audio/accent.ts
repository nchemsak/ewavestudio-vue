// src/audio/accent.ts
// The Synth's Accent and Slide (the plan's item 42), per step, for both engines (note.ts plays
// them; liveEngine.ts and export/scheduleStepSequencer.ts decide which steps get them). Pure,
// unit-tested.
//
// Accent: a harder hit, one fixed amount (as the VEL switch: no knob). Louder by 3 dB, its
// filter envelope an octave further the way it goes (an octave above the cutoff, closing, when
// it has none: a brighter strike), and its pitch sweep half as far again. Velocity still says
// how loud; Accent changes the hit (Bass has both too).
//
// Slide: a step's Slide carries its note into the next step, when that step is on. The next
// hit still strikes (its own envelope, as every hit), but its pitch starts on this step's
// note (its last repeat's) and glides to its own over the Pitch card's Decay: the pitch sweep,
// starting from the last note rather than from Amount. A slide into the same note does nothing.

import { FILTER_ENV_OCTAVES } from './filterEnv';
import { ratchetPitches } from './ratchet';

export const ACCENT_GAIN = Math.SQRT2;       // +3 dB
export const ACCENT_FILTER_OCTAVES = 1;      // added to Env Amt, the way it goes
export const ACCENT_PITCH_FACTOR = 1.5;      // the sweep's Amount, half as far again
const PITCH_ENV_MAX_SEMITONES = 48;          // the Pitch card's Amount knob's range

/** An accented note's loudness */
export function accentAmp(amp: number, accent?: boolean): number {
	return accent ? amp * ACCENT_GAIN : amp;
}

/** An accented note's filter envelope, in octaves (Env Amt's ±5 kept) */
export function accentFilterOctaves(octaves: number, accent?: boolean): number {
	const o = Number.isFinite(octaves) ? octaves : 0;
	if (!accent) return o;
	const more = o < 0 ? o - ACCENT_FILTER_OCTAVES : o + ACCENT_FILTER_OCTAVES;
	return Math.max(-FILTER_ENV_OCTAVES, Math.min(FILTER_ENV_OCTAVES, more));
}

/** An accented note's pitch sweep, in semitones (no sweep stays none) */
export function accentSemitones(semitones: number, accent?: boolean): number {
	if (!accent || !(semitones > 0)) return semitones;
	return Math.min(PITCH_ENV_MAX_SEMITONES, semitones * ACCENT_PITCH_FACTOR);
}

/** Where a slid-into note's pitch starts, in cents from its own (0: no glide) */
export function slideStartCents(fromHz: number | null | undefined, toHz: number): number {
	if (!(fromHz && fromHz > 0) || !(toHz > 0)) return 0;
	const cents = 1200 * Math.log2(fromHz / toHz);
	return Math.abs(cents) < 0.5 ? 0 : cents;
}

/** The parts of a pattern Accent and Slide read */
export type SlidePattern = {
	active: boolean[];
	pitches: number[];
	slides?: boolean[];
	ratchets?: number[];
	repeatNotes?: string[];
	repeatChord?: number[];
};

/** A step's last hit's pitch (its last repeat's, for Up or Down) */
export function lastHitHz(p: SlidePattern, step: number): number {
	const hz = p.pitches[step] || 220;
	const hits = ratchetPitches(hz, p.ratchets?.[step] ?? 1, p.repeatNotes?.[step], p.repeatChord ?? []);
	return hits[hits.length - 1] ?? hz;
}

/**
 * The pitch the hit on `step` of `bar` slides from: the step before's last hit's, when that step
 * is on with Slide and this one is on; else null. The first step slides from the bar before's
 * last; bar 0's first from the last bar's only in a seamless loop (`loop`), as it plays looping.
 * @param patternAt - the pattern bar b plays (the chain's)
 */
export function slideFromHz(patternAt: (bar: number) => SlidePattern, bar: number, step: number, n: number,
	bars: number, loop = false): number | null {
	const p = patternAt(bar);
	if (!p.active[step]) return null;
	let pb = bar, ps = step - 1;
	if (ps < 0) {
		ps = n - 1;
		pb = bar - 1;
		if (pb < 0) {
			if (!loop) return null;
			pb = bars - 1;
		}
	}
	const prev = patternAt(pb);
	return prev.active[ps] && prev.slides?.[ps] ? lastHitHz(prev, ps) : null;
}
