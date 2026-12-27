// src/lib/machines/drift.ts
// The Drift machine (the plan's item 6): its settings, reactive, and their factory values. Like
// drums.ts. Its sound (Voices, Drift, Wave, Spread, Filter, Attack, Release), its mixer (mute,
// level, Pedals: its reverb send) and its chords: 4 or 8 bars, each the plates it holds.
//
// Saved as the snapshot's `drift` group: { sound, muted, level, pedals, length, chords, strikes,
// lifts, follow } (snapshot.ts). The chords are the project's, not a pattern slot's: they count bars
// from Play across the chain, or since item 53 follow the patterns (`follow`: bar 1 with A, bar 2
// with B...). The plates are degrees of the key's chord (src/audio/drift.ts), so a new
// key or scale moves them with it.

import { reactive } from 'vue';
import { SLOT_COUNT } from '../patterns/slots';
import { clampGrain, clampOctave, clampVoicing, DRIFT_LENGTHS, DRIFT_MAX_BARS, DRIFT_PLATES, DRIFT_RANGES, type DriftBarMarks, type DriftVoice } from '../../audio/drift';
import { clampRate, clampShape, type DriftMotion } from '../../audio/driftMotion';
import { clampPulseMode } from '../../audio/driftPulse';
import { clampSpinLength, clampSpinShape } from '../../audio/driftSpin';
import { clampBody } from '../../audio/guitar';

export type DriftSoundKey = keyof DriftVoice;
// The knobs' numbers (kept within DRIFT_RANGES on load); Motion's three are loaded on their own
type DriftNumberKey = 'voices' | 'drift' | 'wave' | 'spread' | 'cutoff' | 'attack' | 'release';
const DRIFT_NUMBER_KEYS: readonly DriftNumberKey[] = ['voices', 'drift', 'wave', 'spread', 'cutoff', 'attack', 'release'];
export const DRIFT_SOUND_KEYS: readonly DriftSoundKey[] = [...DRIFT_NUMBER_KEYS, 'motionShape', 'motionRate', 'motionDepth', 'pulseMode', 'pulseDepth', 'octave', 'voicing', 'particle', 'grain', 'spinShape', 'spinLength', 'body'];

export type Drift = DriftVoice & {
	muted: boolean;
	level: number;
	pedals: number; // how much goes into the reverb (0..1)
	length: number; // 4 or 8 bars; following the patterns, 6 (A–F)
	chords: boolean[][]; // DRIFT_MAX_BARS bars × DRIFT_PLATES plates
	// Strike and Lift (the plan's item 43), DRIFT_MAX_BARS each: a struck bar starts its notes
	// again, a lifted one plays an octave up (src/audio/drift.ts, DriftBarMarks)
	strikes: boolean[];
	lifts: boolean[];
	// Following the patterns (item 53): a bar for each pattern, A–F (`length` DRIFT_FOLLOW_LENGTH,
	// six since item 70; A–D until then), the pattern showing picking the bar (the chain's repeats
	// then hold a chord as long as its cell); off, the bars count from Play
	follow: boolean;
};

// The factory sound: a fresh page and File → New
export const DRIFT_DEFAULTS: DriftVoice = {
	voices: 5, drift: 0.4, wave: 0.5, spread: 0.6, cutoff: 1800, attack: 1, release: 1,
	motionShape: 'circle', motionRate: 4, motionDepth: 0,
	pulseMode: 'off', pulseDepth: 0.7,
	octave: 0, voicing: 'close',
	particle: 0, grain: 'fine',
	spinShape: 'spin', spinLength: 2,
	body: 'swarm',
};
/** A new project's, 4 dB softer since item 87 (0.6 before: over everything else). A project saved with
 * Drift in it has its own written down, so it keeps it */
export const DRIFT_LEVEL_DEFAULT = 0.38;
export const DRIFT_PEDALS_DEFAULT = 0.6;
export const DRIFT_LENGTH_DEFAULT = 4;

export const emptyChords = (): boolean[][] =>
	Array.from({ length: DRIFT_MAX_BARS }, () => Array(DRIFT_PLATES).fill(false));
export const emptyMarks = (): boolean[] => Array(DRIFT_MAX_BARS).fill(false);

export function createDrift(): Drift {
	return reactive({
		...DRIFT_DEFAULTS,
		muted: false,
		level: DRIFT_LEVEL_DEFAULT,
		pedals: DRIFT_PEDALS_DEFAULT,
		length: DRIFT_LENGTH_DEFAULT,
		chords: emptyChords(),
		strikes: emptyMarks(),
		lifts: emptyMarks(),
		follow: false,
	}) as Drift;
}

// File → New: the factory sound, nothing held, 4 bars, unmuted at its level
export function resetDrift(d: Drift) {
	resetDriftSound(d);
	d.muted = false;
	d.level = DRIFT_LEVEL_DEFAULT;
	d.pedals = DRIFT_PEDALS_DEFAULT;
	d.length = DRIFT_LENGTH_DEFAULT;
	d.chords = emptyChords();
	d.strikes = emptyMarks();
	d.lifts = emptyMarks();
	d.follow = false;
}

export function resetDriftSound(d: Drift) {
	Object.assign(d, DRIFT_DEFAULTS);
}

/** The voice src/audio/drift.ts plays, from the settings now */
export function driftVoice(d: Drift): DriftVoice {
	return Object.fromEntries(DRIFT_SOUND_KEYS.map((k) => [k, d[k]])) as DriftVoice;
}

/** Motion's settings (src/audio/driftMotion.ts) */
export function driftMotion(v: Pick<DriftVoice, 'motionShape' | 'motionRate' | 'motionDepth'>): DriftMotion {
	return { shape: v.motionShape, rate: v.motionRate, depth: v.motionDepth };
}

/** Following the patterns: a bar for each (six since item 70, A–F) */
export const DRIFT_FOLLOW_LENGTH = SLOT_COUNT;
export const clampLength = (x: unknown) => (DRIFT_LENGTHS as readonly number[]).includes(x as number) || x === DRIFT_FOLLOW_LENGTH ? (x as number) : DRIFT_LENGTH_DEFAULT;

/** The chords as saved: 8 bars × 6 plates of booleans */
export function chordsFrom(x: unknown): boolean[][] {
	const out = emptyChords();
	if (!Array.isArray(x)) return out;
	for (let b = 0; b < DRIFT_MAX_BARS; b++) {
		const row = x[b];
		if (!Array.isArray(row)) continue;
		for (let k = 0; k < DRIFT_PLATES; k++) out[b][k] = row[k] === true;
	}
	return out;
}

/** As saved (`body` only for a guitar, so a project without one is saved, and shared, as before) */
export function driftSnapshot(d: Drift) {
	const { body, ...sound } = driftVoice(d);
	return {
		sound: body === 'swarm' ? sound : { ...sound, body },
		muted: d.muted,
		level: d.level,
		pedals: d.pedals,
		length: d.length,
		chords: d.chords.map((r) => [...r]),
		strikes: [...d.strikes],
		lifts: [...d.lifts],
		follow: d.follow,
	};
}

/** Strike's or Lift's list as saved: DRIFT_MAX_BARS booleans (anything else off) */
export function marksFrom(x: unknown): boolean[] {
	const out = emptyMarks();
	if (Array.isArray(x)) for (let b = 0; b < DRIFT_MAX_BARS; b++) out[b] = x[b] === true;
	return out;
}

const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** A saved group back into the settings: missing or wrongly typed values are left as they are,
 * numbers kept within their ranges */
export function applyDrift(d: Drift, s: any) {
	if (!s || typeof s !== 'object') return;
	const hasSound = !!s.sound && typeof s.sound === 'object';
	const snd = hasSound ? s.sound : {};
	for (const k of DRIFT_NUMBER_KEYS) {
		const x = snd[k];
		if (!num(x)) continue;
		const [lo, hi] = DRIFT_RANGES[k];
		d[k] = k === 'voices' ? Math.round(clamp(x, lo, hi)) : clamp(x, lo, hi);
	}
	// Motion (the plan's item 19): a sound saved before it has none (Depth 0, the factory's shape
	// and Rate), whatever was set before it was opened
	if (hasSound) {
		d.motionShape = clampShape(snd.motionShape ?? DRIFT_DEFAULTS.motionShape);
		d.motionRate = clampRate(snd.motionRate ?? DRIFT_DEFAULTS.motionRate);
		d.motionDepth = num(snd.motionDepth) ? clamp(snd.motionDepth, 0, 1) : DRIFT_DEFAULTS.motionDepth;
		// Pulse (the plan's item 20): likewise, a sound saved before it has none
		d.pulseMode = clampPulseMode(snd.pulseMode ?? DRIFT_DEFAULTS.pulseMode);
		d.pulseDepth = num(snd.pulseDepth) ? clamp(snd.pulseDepth, 0, 1) : DRIFT_DEFAULTS.pulseDepth;
		// Octave and Voicing (the plan's item 21): likewise, 0 and Close for a sound saved before
		d.octave = clampOctave(snd.octave ?? DRIFT_DEFAULTS.octave);
		d.voicing = clampVoicing(snd.voicing ?? DRIFT_DEFAULTS.voicing);
		// Wave ↔ particle (the plan's item 36): likewise, the plain swarm (0, Fine) for a sound saved before
		d.particle = num(snd.particle) ? clamp(snd.particle, 0, 1) : DRIFT_DEFAULTS.particle;
		d.grain = clampGrain(snd.grain ?? DRIFT_DEFAULTS.grain);
		// Drops' runs (the plan's item 39): likewise, Spin over 2 bars for a sound saved before
		d.spinShape = clampSpinShape(snd.spinShape ?? DRIFT_DEFAULTS.spinShape);
		d.spinLength = clampSpinLength(snd.spinLength ?? DRIFT_DEFAULTS.spinLength);
		// The guitars (the plan's item 95): likewise, the swarm for a sound saved before
		d.body = clampBody(snd.body ?? DRIFT_DEFAULTS.body);
	}
	if (typeof s.muted === 'boolean') d.muted = s.muted;
	if (num(s.level)) d.level = clamp(s.level, 0, 1);
	if (num(s.pedals)) d.pedals = clamp(s.pedals, 0, 1);
	if (s.length !== undefined) d.length = clampLength(s.length);
	if (s.chords !== undefined) {
		d.chords = chordsFrom(s.chords);
		// Strike and Lift (item 43) go with the bars: bars saved before them have none
		d.strikes = marksFrom(s.strikes);
		d.lifts = marksFrom(s.lifts);
		// Following the patterns (item 53) goes with them too: bars saved before it count from Play
		d.follow = s.follow === true;
	}
	// Following them, a bar each: a project saved with four patterns (A–D, before item 70) gets E's
	// and F's too, the bars it had after them (empty unless it once had 8)
	if (d.follow) d.length = DRIFT_FOLLOW_LENGTH;
}

/** A bar's Strike or Lift set (a new list, so watchers see it) */
export function setBarMark(d: Drift, kind: 'strike' | 'lift', bar: number, on: boolean) {
	const key = kind === 'strike' ? 'strikes' : 'lifts';
	if (bar < 0 || bar >= DRIFT_MAX_BARS || d[key][bar] === on) return;
	d[key] = d[key].map((v, b) => (b === bar ? on : v));
}

/** A plate turned on or off in one bar (a new list, so watchers see it) */
export function togglePlate(d: Drift, bar: number, plate: number) {
	d.chords = d.chords.map((r, b) => (b === bar ? r.map((on, k) => (k === plate ? !on : on)) : r));
}

/** The phone's Copy (part 3): bar `bar`'s plates into the next bar, which it returns (−1 from
 * the last bar: nothing copied). Its Lift too (item 43: what the bar plays); not its Strike
 * (how it follows the bar before) */
export function copyToNextBar(d: Drift, bar: number): number {
	const to = bar + 1;
	if (bar < 0 || to >= d.length) return -1;
	d.chords = d.chords.map((r, b) => (b === to ? [...d.chords[bar]] : r));
	setBarMark(d, 'lift', to, !!d.lifts[bar]);
	return to;
}

/**
 * Which plates of bar `bar` carry on into the next bar (held in both, so one note that doesn't
 * start again: driftNoteRuns()); the last bar's go round into bar 1, as they do while playing.
 * Not into a struck bar, nor between a lifted bar and one that isn't (item 43: another octave).
 */
export function carriesOn(chords: boolean[][], length: number, bar: number, marks?: DriftBarMarks): boolean[] {
	const n = Math.max(1, length);
	const nx = (bar + 1) % n;
	const now = chords[bar] ?? [], next = chords[nx] ?? [];
	const joins = n > 1 && !marks?.strikes?.[nx] && !!marks?.lifts?.[bar] === !!marks?.lifts?.[nx];
	return Array.from({ length: DRIFT_PLATES }, (_, k) => joins && !!now[k] && !!next[k]);
}
