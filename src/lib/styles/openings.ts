// src/lib/styles/openings.ts
// The opening beats (the plan's item 87; docs/projects.md, "The first visit plays something"): what
// the very first visit in a browser opens with, one of these two at random, which the maintainer kept
// of three (the third, a club groove, is in git history). Each has all four instruments playing, and a
// small fill on the 4th bar of 4. A recipe (roll.ts) with one choice of
// everything, so it's the same each time: its notes are an arpeggio of its own (`arps`, a step of the
// scale a hit), its Drift's chords the bars below. In the recipes' chunk. Pure (no Vue).

import type { StyleRecipe } from './roll';

export type Opening = { id: string; recipe: StyleRecipe; drift: { length: number; bars: readonly (readonly number[])[] } };

const at = (v: number): readonly [number, number] => [v, v];
const FORMS = ['four'] as const; // (no song: a pattern that goes round)

export const OPENINGS: readonly Opening[] = [
	// A lazy, dusty one: a soft kick and a late snare on an old record, a round bass, a falling tune
	{ id: 'lazy', drift: { length: 4, bars: [[0, 1, 2, 3], [1, 2, 3], [0, 1, 2, 3], [2, 3, 4]] },
		recipe: {
			tempo: at(84), swing: at(0.14), feel: 0.8, scale: 'dorian', forms: FORMS,
			synth: { waves: ['triangle'], attack: at(4), decay: at(620), cutoff: at(2200), res: at(0.6),
				reverb: { chance: 1, mix: at(0.2), decay: at(1.8), tone: at(0.45) }, tape: { chance: 1, age: at(0.4), wobble: at(0.3), vinyl: 1 } },
			synthPattern: { rhythms: ['x..x..x.....x.e.'], notes: 'arp', arps: [[4, 2, 0, 3, 7]], octave: 1, vel: at(0.65) },
			bass: { waves: ['saw'], sub: at(0.9), cutoff: at(150), res: at(0.1), env: at(0.5), decay: at(600), accent: at(0.3), slide: at(90),
				rhythms: ['x-....x-..f-x...'], vel: at(0.8) },
			drums: { kit: [{ sounds: ['kick'], tune: at(-2), decay: at(0.7), level: at(0.95) }, { sounds: ['snare'], tune: at(-3), decay: at(0.6), level: at(0.75) },
				{ sounds: ['rim'], tune: at(0), decay: at(0.4), level: at(0.4) }, { sounds: ['closed'], tune: at(0), decay: at(0.15), level: at(0.38) }],
				grooves: [{ k: 'x......x..x.....', s: '....x..g....x.ge', p: '..........l.....', h: 'h.l.h.l.h.l.hll.' }] },
			drift: { chance: 1, sounds: ['haze'], cutoff: at(900), progression: 'hold', level: 0.22 },
		} },
	// A drive at night: a steady beat, a bass running in eighths, a rising and falling arpeggio, strings
	{ id: 'drive', drift: { length: 4, bars: [[0, 1, 2], [0, 1, 2], [1, 2, 3], [2, 3, 4]] },
		recipe: {
			tempo: at(100), swing: at(0), feel: 0.2, scale: 'naturalMinor', forms: FORMS,
			synth: { waves: ['sawtooth'], attack: at(2), decay: at(230), cutoff: at(2400), res: at(1), unison: { chance: 1, voices: [2], detune: at(8), spread: at(60) },
				delay: { chance: 1, divisions: ['1/8.'], mix: at(0.28), pingPong: 1 }, reverb: { chance: 1, mix: at(0.28), decay: at(2.4), tone: at(0.5) } },
			synthPattern: { rhythms: ['x.x.x.x.x.x.x.xe'], notes: 'arp', arps: [[0, 4, 7, 9, 7, 4, 2, 4, 6]], vel: at(0.65) },
			bass: { waves: ['saw'], sub: at(0.4), cutoff: at(420), res: at(0.2), env: at(1.4), decay: at(210), accent: at(0.35), slide: at(60),
				rhythms: ['x.xox.xox.xox.xo'], vel: at(0.8) },
			drums: { kit: [{ sounds: ['kick'], tune: at(-1), decay: at(0.8), level: at(0.95) }, { sounds: ['snare'], tune: at(-1), decay: at(0.9), level: at(0.8) },
				{ sounds: ['tom'], tune: at(-2), decay: at(0.7), level: at(0.65) }, { sounds: ['closed'], tune: at(0), decay: at(0.2), level: at(0.4) }],
				grooves: [{ k: 'x.....x.x.......', s: '....x.......x...', p: '.............eee', h: 'h.l.h.l.h.l.h.l.' }] },
			drift: { chance: 1, sounds: ['strings'], cutoff: at(2200), progression: 'hold', level: 0.28 },
		} },
];
