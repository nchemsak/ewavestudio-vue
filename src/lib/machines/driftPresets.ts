// src/lib/machines/driftPresets.ts
// The Drift machine's built-in sounds and progressions, and their dice (the plan's item 6,
// part 2): what the transport card's boxes offer while Drift is chosen. Like Drums' and Bass's:
// a sound sets Drift's sound only (Voices, Drift, Wave, Spread, Filter, Attack, Release, and
// Motion, Pulse, Octave, Voicing and Wave ↔ particle, which came later); a progression its bars
// only (how many, and the plates each holds). Pure (no Vue), unit-tested.
//
// The six sounds were made again in the plan's item 41, picked by ear from an audition page of
// the app's own renders (scripts/audition-drift-sounds/): Strings, Haze, Glass and Tide in new
// versions that use what Drift gained since PR 123, and Pump and Trance in Choir's and Dust's
// places. A project saved with Choir's or Dust's sound keeps it (a preset only sets settings).
//
// A progression is written as plates, not notes: 0–5 are the key's chord in thirds, degrees
// 1 3 5 7 9 11 (src/audio/drift.ts), so it plays in whatever key and scale the Melody Maker has.
// Three plates in a row are a triad: [0,1,2] the key's own chord (A minor: Am), [1,2,3] the one
// a third up (C), [2,3,4] a fifth up (Em), [3,4,5] a seventh up (G). Neighbouring triads share
// two notes, so a progression of them moves smoothly (the notes they share carry on).

import { DRIFT_MAX_BARS, DRIFT_PLATES, DRIFT_RANGES, type DriftVoice, type DriftVoicing } from '../../audio/drift';
import { MOTION_RATES, MOTION_SHAPES, type MotionShape } from '../../audio/driftMotion';
import { SPIN_LENGTHS, SPIN_SHAPES } from '../../audio/driftSpin';
import { isWall } from '../../audio/guitar';

export type DriftSoundPreset = { id: string; label: string; description: string; sound: DriftVoice };

// Motion (the plan's item 19): [shape, Rate, Depth]; none, Depth 0
type M = [MotionShape, number, number];
const NONE: M = ['circle', 4, 0];
// The rest, when not the plain ones: Pulse, Octave and Voicing, Wave ↔ particle and its Drops
type More = Partial<Pick<DriftVoice, 'pulseMode' | 'pulseDepth' | 'octave' | 'voicing' | 'particle' | 'grain' | 'spinShape' | 'spinLength' | 'body'>>;
const s = (voices: number, drift: number, wave: number, spread: number, cutoff: number, attack: number, release: number,
	[motionShape, motionRate, motionDepth]: M = NONE, more: More = {}): DriftVoice =>
	({ voices, drift, wave, spread, cutoff, attack, release, motionShape, motionRate, motionDepth, pulseMode: 'off', pulseDepth: 0.7,
		octave: 0, voicing: 'close', particle: 0, grain: 'fine', spinShape: 'spin', spinLength: 2, body: 'swarm', ...more });

export const DRIFT_SOUNDS: readonly DriftSoundPreset[] = [
	{ id: 'strings', label: 'Strings', description: 'Strings: a bright, wide string section swelling in over a bar, the filter opening with each new chord, a cello on the root an octave under it.',
		sound: s(6, 0.35, 0.85, 0.7, 2600, 1, 1, ['swell', 4, 0.5], { voicing: 'lowroot' }) },
	{ id: 'haze', label: 'Haze', description: 'Haze: every voice wandering, as wide as it goes, slow to come and go, the filter wandering too, a shimmer of fine grains through it.',
		sound: s(7, 0.8, 0.4, 1, 1100, 2, 2, ['wander', 8, 0.3], { particle: 0.35, grain: 'fine' }) },
	{ id: 'glass', label: 'Glass', description: 'Glass: three pure voices an octave up, ringing out, a run of drops spinning down at each bar like a roulette ball.',
		sound: s(3, 0.1, 0.05, 0.35, 6000, 0.25, 2, NONE, { octave: 1, particle: 0.6, grain: 'drops', spinShape: 'spin', spinLength: 1 }) },
	{ id: 'tide', label: 'Tide', description: 'Tide: dark, deep and wide, three bars to rise and three to fall, the filter sweeping up and back every 8 bars, the root doubled underneath.',
		sound: s(6, 0.6, 0.6, 0.9, 700, 3, 3, ['sweep', 8, 0.4], { octave: -1, voicing: 'lowroot' }) },
	{ id: 'pump', label: 'Pump', description: 'Pump: a bright pad that ducks at every kick (every beat while the Drums\' first row is empty), the root an octave under it.',
		sound: s(5, 0.3, 0.8, 0.8, 2400, 0.25, 0.5, NONE, { pulseMode: 'duck', pulseDepth: 0.75, voicing: 'lowroot' }) },
	{ id: 'trance', label: 'Trance', description: 'Trance: a wide chord, spread over two octaves, chopped into sixteenths, the filter sweeping up and back every 4 bars.',
		sound: s(6, 0.2, 0.9, 0.9, 1600, 0.25, 0.5, ['sweep', 4, 0.5], { pulseMode: '1/16', pulseDepth: 0.8, voicing: 'open' }) },
	// The shoegaze guitar (the plan's item 95, src/audio/guitar.ts): the chords strummed on a heavily
	// distorted guitar instead of the swarm. Picked by ear, all three (scripts/audition-guitar-95/)
	{ id: 'strum', label: 'Strum', description: 'Strum: a heavily distorted guitar, strummed, the tremolo arm in the hand the whole time: every strum sags and comes back.',
		sound: s(3, 0.7, 0.5, 1, 6000, 0.25, 0.25, NONE, { voicing: 'lowroot', body: 'strum' }) },
	{ id: 'reverse', label: 'Reverse', description: 'Reverse: the same guitar turned round, each bar\'s chord rising out of nothing into the next bar, like a tape run backwards.',
		sound: s(3, 0.23, 0.5, 1, 6000, 0.25, 0.25, NONE, { voicing: 'lowroot', body: 'backwards' }) },
	{ id: 'shimmer', label: 'Shimmer', description: 'Shimmer: a brighter guitar, sixteenths brushed so fast that they blur into one chord.',
		sound: s(3, 0.13, 0.5, 1, 6000, 0.25, 0.25, NONE, { voicing: 'open', body: 'shimmer' }) },
];

/** The guitar the sound plays its chords on (the plan's item 95), or undefined: the swarm */
export const driftGuitar = (v: Pick<DriftVoice, 'body'>) => (isWall(v.body) ? DRIFT_SOUNDS.find((s) => s.sound.body === named(v.body)) : undefined);
// (an older song's Reverse, twice a bar, goes by the same name: item 116)
const named = (body: DriftVoice['body']) => (body === 'reverse' ? 'backwards' : body);

/** A key to compare a sound by (rounded as the knobs step). With Depth 0 Motion's shape and
 * Rate change nothing, so they don't count. */
export function driftSoundKey(v: DriftVoice): string {
	const depth = Math.round((v.motionDepth ?? 0) * 100);
	const motion = depth > 0 ? [v.motionShape, v.motionRate, depth] : [];
	// Pulse likewise: Off, or Depth 0, whatever the rest
	const pulseDepth = Math.round((v.pulseDepth ?? 0) * 100);
	const pulse = (v.pulseMode ?? 'off') !== 'off' && pulseDepth > 0 ? ['pulse', v.pulseMode, pulseDepth] : [];
	// Octave and Voicing: only when not the plain ones (so a sound from before still matches)
	const voiced = (v.octave ?? 0) !== 0 || (v.voicing ?? 'close') !== 'close' ? ['voiced', v.octave ?? 0, v.voicing ?? 'close'] : [];
	// Wave ↔ particle likewise: only above 0, and then Fine or Drops with it
	const particle = Math.round((v.particle ?? 0) * 100);
	const grains = particle > 0 ? ['particle', particle, v.grain ?? 'fine'] : [];
	// Drops' runs (the plan's item 39): only while Drops is heard
	const spin = particle > 0 && v.grain === 'drops' ? [v.spinShape ?? 'spin', v.spinLength ?? 2] : [];
	// A guitar (the plan's item 95), which has no voices to count
	const body = isWall(v.body) ? ['guitar', named(v.body)] : [];
	return JSON.stringify([body.length ? 0 : Math.round(v.voices), Math.round(v.drift * 100), Math.round(v.wave * 100), Math.round(v.spread * 100),
		Math.round(v.cutoff), Math.round(v.attack * 4), Math.round(v.release * 4), ...motion, ...pulse, ...voiced, ...grains, ...spin, ...body]);
}

/** Every key the song's Drift sound goes by: with the Pulse of the pattern showing, and with each
 * of the song's other patterns' (`pulses`). Each pattern keeps its own Pulse (item 40; a song's
 * breakdown has none, its build runs in sixteenths, its drop ducks), so a sound picked or rolled
 * stays named as the song goes round. driftSoundKey first */
export function driftSoundKeys(v: DriftVoice, pulses: readonly Pick<DriftVoice, 'pulseMode' | 'pulseDepth'>[]): string[] {
	return [...new Set([driftSoundKey(v), ...pulses.map((p) => driftSoundKey({ ...v, pulseMode: p.pulseMode, pulseDepth: p.pulseDepth }))])];
}

// A progression: its length (4 or 8 bars) and each bar's plates
export type DriftProgression = { id: string; label: string; description: string; length: number; bars: number[][] };

const I = [0, 1, 2], III = [1, 2, 3], V = [2, 3, 4], VII = [3, 4, 5];
const I7 = [0, 1, 2, 3], III7 = [1, 2, 3, 4], V7 = [2, 3, 4, 5];
const Iadd9 = [0, 1, 2, 4], OPEN = [0, 2, 4];

export const DRIFT_PROGRESSIONS: readonly DriftProgression[] = [
	{ id: 'hold', label: 'Hold', description: 'Hold: the key\'s own chord for four bars, a 7th and then a 9th added and taken away.',
		length: 4, bars: [I, I, I7, Iadd9] },
	{ id: 'rise', label: 'Rise', description: 'Rise: each chord a third above the last (Am, C, Em, G in A minor).',
		length: 4, bars: [I, III, V, VII] },
	{ id: 'fall', label: 'Fall', description: 'Fall: each chord a third below the last, coming home on the fourth bar.',
		length: 4, bars: [VII, V, III, I] },
	{ id: 'sway', label: 'Sway', description: 'Sway: back and forth between the key\'s chord and the one a third up.',
		length: 4, bars: [I, III, I, III7] },
	{ id: 'wander', label: 'Wander', description: 'Wander: eight bars climbing slowly by thirds, the 7ths between, ending open.',
		length: 8, bars: [I, I7, III, III7, V, V7, VII, OPEN] },
	{ id: 'circle', label: 'Circle', description: 'Circle: eight bars round the key and back (Am, G, C, Em... in A minor).',
		length: 8, bars: [I, VII, III, V, I7, VII, III7, OPEN] },
];

/** A progression's bars as the machine's chords: DRIFT_MAX_BARS bars of DRIFT_PLATES plates (the bars after its length empty) */
export function progressionChords(bars: number[][]): boolean[][] {
	return Array.from({ length: DRIFT_MAX_BARS }, (_, b) =>
		Array.from({ length: DRIFT_PLATES }, (_, k) => (bars[b] ?? []).includes(k)));
}

/** A key to compare a progression by: its length and the bars it plays */
export function driftProgressionKey(length: number, chords: boolean[][]): string {
	return JSON.stringify([length, chords.slice(0, length).map((r) => r.map((on) => (on ? 1 : 0)).join(''))]);
}

// The dice START

const pick = <T,>(r: () => number, list: readonly T[]) => list[Math.floor(r() * list.length)];
const between = (r: () => number, lo: number, hi: number, step: number) => Math.round((lo + r() * (hi - lo)) / step) * step;
const round2 = (x: number) => Math.round(x * 100) / 100;

/** A random sound: every setting within a range that keeps it a pad (never silent, never a
 * buzz with no room), on the knobs' steps. Motion is drawn last (so every roll from before it
 * is the same sound otherwise): in half the rolls, any shape, a Rate of 2–16 bars, Depth
 * 0.15–0.5 */
export function randomDriftSound(r: () => number = Math.random): DriftVoice {
	const [lo, hi] = [400, 5000];
	const v = {
		voices: Math.round(between(r, DRIFT_RANGES.voices[0], DRIFT_RANGES.voices[1], 1)),
		drift: round2(between(r, 0.1, 0.9, 0.01)),
		wave: round2(between(r, 0, 1, 0.01)),
		spread: round2(between(r, 0.2, 1, 0.01)),
		cutoff: Math.round(lo * (hi / lo) ** r()),
		attack: between(r, 0.25, 3, 0.25),
		release: between(r, 0.5, 3, 0.25),
	};
	const m = r() < 0.5
		? { motionShape: NONE[0], motionRate: NONE[1], motionDepth: 0 }
		: { motionShape: pick(r, MOTION_SHAPES), motionRate: pick(r, MOTION_RATES.slice(1)), motionDepth: round2(between(r, 0.15, 0.5, 0.01)) };
	// Pulse, drawn after Motion (the plan's item 20): in a quarter of the rolls, a gate or Duck,
	// Depth 0.4–0.9 (so every roll from before it is the same sound otherwise)
	const p = r() < 0.25
		? { pulseMode: pick(r, DICE_PULSES), pulseDepth: round2(between(r, 0.4, 0.9, 0.01)) }
		: { pulseMode: 'off' as const, pulseDepth: 0.7 };
	// Octave and Voicing, drawn after Pulse (the plan's item 21): an octave down or up in a fifth
	// of the rolls each way; Open in a third, Low root in a sixth
	const o = r(), w = r();
	const voiced = { octave: o < 0.2 ? -1 : o > 0.8 ? 1 : 0, voicing: (w < 1 / 3 ? 'open' : w < 0.5 ? 'lowroot' : 'close') as DriftVoicing };
	// Wave ↔ particle, drawn last (the plan's item 36): in a fifth of the rolls, Fine at
	// 0.3–0.7 or Drops at 0.6–1 (so every roll from before it is the same sound otherwise)
	const grains = r() < 0.2
		? (r() < 0.5 ? { particle: round2(between(r, 0.3, 0.7, 0.01)), grain: 'fine' as const } : { particle: round2(between(r, 0.6, 1, 0.01)), grain: 'drops' as const })
		: { particle: 0, grain: 'fine' as const };
	// Drops' runs, drawn after (the plan's item 39): any shape and length, only for Drops
	const runs = grains.grain === 'drops'
		? { spinShape: pick(r, SPIN_SHAPES), spinLength: pick(r, SPIN_LENGTHS) }
		: { spinShape: 'spin' as const, spinLength: 2 as const };
	return { ...v, ...m, ...p, ...voiced, ...grains, ...runs, body: 'swarm' }; // (a guitar is picked, never rolled)
}

// Pulse's modes the dice draws: the four it had (1/32, item 39, isn't drawn, so every roll from
// before it is the same sound)
const DICE_PULSES = ['1/4', '1/8', '1/16', 'duck'] as const;

const TRIADS = [I, III, V, VII];

/** A random progression: 4 bars (or 8, a third of the time) starting on the key's own chord,
 * each next chord mostly a neighbour (a third up or down: two notes carry on), now and then a
 * leap; a 7th added to some; never the same chord twice in a row */
export function randomDriftProgression(r: () => number = Math.random): { length: number; bars: number[][] } {
	const length = r() < 1 / 3 ? 8 : 4;
	const bars: number[][] = [];
	let at = 0;
	for (let b = 0; b < length; b++) {
		if (b > 0) {
			const near = [at - 1, at + 1].filter((i) => i >= 0 && i < TRIADS.length);
			const far = TRIADS.map((_, i) => i).filter((i) => i !== at && !near.includes(i));
			at = r() < 0.75 || !far.length ? pick(r, near) : pick(r, far);
		}
		const chord = [...TRIADS[at]];
		const top = chord[chord.length - 1] + 1;
		if (b > 0 && top < DRIFT_PLATES && r() < 0.3) chord.push(top);
		bars.push(chord);
	}
	return { length, bars };
}

// The dice END
