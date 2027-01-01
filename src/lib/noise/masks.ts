// src/lib/noise/masks.ts
// The ways to lay noise over a bar's steps: by where a step sits in the bar (PR 74), or by the pattern's
// hits (Accents, accents.ts). Pure, unit-tested.
//
// A bar is four beats of four steps. Noise is part of a step's note, so it's only heard on
// steps that are on: noiseGap() says when a button's pads would be silent, so the card can
// say so (Backbeat, before PR 69, often landed on steps with no hit and seemed dead).
import { accentMask } from './accents';

const STEPS_PER_BEAT = 4;

// Beats 2 and 4, where a snare sits: steps 5 and 13 of 16
export function backbeatMask(len: number): boolean[] {
	return Array.from({ length: len }, (_, i) => i % (STEPS_PER_BEAT * 2) === STEPS_PER_BEAT);
}

// The "and" of every beat, where an open hi-hat sits: steps 3, 7, 11 and 15 of 16
export function offbeatMask(len: number): boolean[] {
	return Array.from({ length: len }, (_, i) => i % STEPS_PER_BEAT === STEPS_PER_BEAT / 2);
}

// Why a mask can't be heard yet: 'none' (no pad has noise), 'silent' (none of its pads is
// on), or null (some step that's on has noise)
export function noiseGap(mask: readonly boolean[], steps: readonly boolean[]): 'none' | 'silent' | null {
	if (!mask.some(Boolean)) return 'none';
	return mask.some((m, i) => m && !!steps[i]) ? null : 'silent';
}

/** The six ways to lay noise over the steps: the Mod pages' keys (NoiseModule.vue) and the list at the
    Noise row's name in the Full view (NoiseSteps.vue, item 117) */
export const NOISE_LAYOUTS: readonly { id: string; label: string; tip: string; make: (mask: readonly boolean[], steps: readonly boolean[], velocities: readonly number[]) => boolean[] }[] = [
	{ id: 'every2', label: 'Every 2', tip: 'Noise on every other pad: 1, 3, 5…', make: (m) => m.map((_, i) => i % 2 === 0) },
	{ id: 'backbeat', label: 'Backbeat', tip: 'Noise on beats 2 and 4 (pads 5 and 13), where a snare sits', make: (m) => backbeatMask(m.length) },
	{ id: 'offbeats', label: 'Offbeats', tip: 'Noise between the beats (pads 3, 7, 11 and 15), where an open hi-hat sits', make: (m) => offbeatMask(m.length) },
	{ id: 'accents', label: 'Accents', tip: "Noise on the pattern's loudest hits", make: (m, steps, velocities) => { const loud = accentMask(steps, velocities); return m.map((_, i) => !!loud[i]); } },
	{ id: 'invert', label: 'Invert', tip: "Swap the pads that have noise and those that don't", make: (m) => m.map((on) => !on) },
	{ id: 'all', label: 'All', tip: 'Noise on every pad', make: (m) => m.map(() => true) },
];

/** What to say when a layout can't be heard; empty when it can */
export function gapWords(mask: readonly boolean[], steps: readonly boolean[]): string {
	const gap = noiseGap(mask, steps);
	return gap === 'none' ? 'No pad has noise now' : gap === 'silent' ? 'Those steps are off' : '';
}
