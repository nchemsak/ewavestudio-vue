// src/audio/solo.ts
// The drummer's solos (the plan's item 113; docs/drums.md, "Drum solos"), four bars each, written by hand as
// its fills are and picked by ear: for both engines and the MIDI file, through drummerBar() (drummer.ts), in
// the chunk the drummer is in. In a pattern with one it plays this instead of the kick's, the snare's and the
// hats' rows; whether the others play with it is the pattern's own (Roll a song makes one of the drums, with
// the bass or alone).
import type { DrummerDrum } from './drummer';
import type { SoloWay } from '../lib/machines/drummer';

export type SoloHit = readonly [step: number, drum: DrummerDrum, vel: number];
const k = (...s: [number, number][]): SoloHit[] => s.map(([a, v]) => [a, 'kick', v]);
const sn = (...s: [number, number][]): SoloHit[] => s.map(([a, v]) => [a, 'snare', v]);
const h = (v: number, ...s: number[]): SoloHit[] => s.map((a, i) => [a, 'closed', v * (i % 2 ? .7 : 1)]);
const o = (...s: [number, number][]): SoloHit[] => s.map(([a, v]) => [a, 'open', v]);
const hi = (...s: [number, number][]): SoloHit[] => s.map(([a, v]) => [a, 'hitom', v]);
const lo = (...s: [number, number][]): SoloHit[] => s.map(([a, v]) => [a, 'tom', v]);
const ri = (v: number, ...s: number[]): SoloHit[] => s.map((a, i) => [a, 'ride', v * (i % 2 ? .7 : 1)]);

export const SOLOS: Readonly<Record<SoloWay, readonly (readonly SoloHit[])[]>> = {
	// The groove goes on and opens up: the beat never leaves, more and more between it, round the toms to the end
	open: [
		[...k([0, .95], [7, .6], [10, .85]), ...sn([4, .92], [12, .95], [3, .14], [6, .2], [6.5, .14], [9, .24], [11, .16], [15, .26]), ...h(.75, 0, 1, 2, 5, 8, 10, 13), ...o([14, .6])],
		[...k([0, .95], [3, .6], [10, .88], [11, .6]), ...sn([4, .95], [12, .92], [1, .16], [7, .3], [7.5, .18], [9, .26], [14, .5], [14.5, .2], [15, .3]), ...h(.75, 0, 2, 5, 8, 9, 13), ...o([6, .62])],
		[...k([0, .95], [6, .7], [8, .85], [15, .6]), ...sn([4, .95], [2, .2], [3, .28], [7, .25], [10, .9], [11, .3], [13, .9]), ...h(.75, 0, 1, 5, 9, 12), ...hi([14, .7]), ...lo([14.67, .7], [15.33, .8])],
		[...k([0, .95], [4, .7], [8, .9], [12, .85]), ...sn([1, .3], [2, .6], [3, .88], [5, .4], [12, .55], [12.67, .7], [13.33, .82], [14, .98], [15.5, .4]), ...hi([6, .85], [7, .7], [9, .6]), ...lo([8, .8], [10, .95], [11, .7], [14.67, .85], [15, 1])],
	],
	// Round the kit: from almost nothing, in threes over the beat, the toms, a roll that swells
	round: [
		[...k([0, .9], [4, .5], [8, .6], [12, .5]), ...lo([3, .5], [6, .65], [11, .5], [14, .7]), ...hi([7, .5], [15, .55]), ...sn([10, .16], [10.5, .16], [13, .2]), ...ri(.45, 0, 2, 4, 6, 8, 10, 12, 14)],
		[...k([0, .9], [6, .75], [12, .8]), ...sn([1, .25], [2, .3], [3, .8], [4, .25], [5, .3], [7, .25], [8, .3], [9, .85], [10, .25], [11, .3], [13, .3], [14, .6], [15, .9]), ...o([6, .55])],
		[...k([0, .95], [3, .7], [8, .9], [11, .7]), ...sn([0, .9], [1, .5], [6, .5], [7, .7], [8, .9], [9, .5], [15, .6]), ...hi([2, .8], [3, .65], [10, .85], [11, .7]), ...lo([4, .9], [5, .75], [12, 1], [13, .8], [14, .9])],
		[...k([0, .9], [4, .8], [8, .85], [12, .9], [14, .9]), ...sn([0, .3], [.5, .25], [1, .32], [1.5, .28], [2, .38], [2.5, .32], [3, .42], [3.5, .36], [4, .6], [4.5, .4], [5, .48], [5.5, .44], [6, .55], [6.5, .48], [7, .6], [7.5, .55], [8, .85], [8.5, .6], [9, .66], [10, .9], [12, .95], [15, 1]), ...hi([9.5, .7], [11, .9]), ...lo([11.5, .85], [13, .95], [14, 1])],
	],
};
/** A step shorter than this (a fast Drum and bass): the hits between two steps are left out, or they'd be a machine's */
export const SOLO_FAST_S = .1;
