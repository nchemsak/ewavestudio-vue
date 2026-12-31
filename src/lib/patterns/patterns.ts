// src/lib/patterns/patterns.ts
// Built-in patterns: ready-made step patterns, picked from the Pattern presets' stepper in the
// Step Sequencer's header (PresetStepper.vue; buttons in the transport card until item 50). The
// patterns themselves are in library.ts; the dice's random pattern is in random.ts.
//
// A pattern sets the synth lane's pattern only: which steps are on, their velocities, their
// pitches and their repeats (ratchets), and its rows: Accent, Slide and which steps get noise
// (item 49; until then a pattern left the noise steps and cleared Accent and Slide). Pitches are
// relative to the key: a pattern's notes are semitones from the key's root in the pads' octave
// (the pitch of an untouched pad, so A3 by default), folded by octaves into the pads' range. It
// never touches the sound (the Noise card on or off, so a pattern says where noise goes and the
// sound whether), the pads' waves, the key, tempo, swing or volume, or the Melody Maker.
// Off steps get the root, full velocity and one hit, as File → New leaves them, and no rows.
//
// Like snapshot.ts, this only reads and writes the settings' refs, so it's unit-tested in Node.

import type { ProjectState } from '../project/snapshot';
import { clampRatchet } from '../../audio/ratchet';
import type { DrumEvery } from '../../audio/drums';
import { restAsLoud } from './partKinds';

// A step that plays: semitones from the key's root, velocity 0–1, 1–4 quick hits; and its rows
// (item 49): an Accent, a Slide into the next step, noise; and which bars it plays (item 76: Roll
// a song's turns, a note on the 4th bar of 4; every bar when left out); `climb`, the way its quick
// hits go (item 87: the chord's notes up or down, a pad's "Notes"; the pad's own note when left out)
export type PatternStep = { note: number; vel: number; repeats: number; accent?: boolean; slide?: boolean; noise?: boolean; every?: DrumEvery; climb?: 'up' | 'down' };

export type StepPattern = {
	id: string;          // stable name, for tests and analytics
	label: string;       // the button's text: short (eight letters at most)
	description: string; // the button's tooltip
	steps: readonly (PatternStep | null)[]; // one per step from step 1 (null: off); 16
	trimmed?: boolean;   // a style's (item 87): its off steps wait at its loudest step's velocity, not at full
};

// The pads' range (DrumSequencer's MIN_PAD_HZ, MAX_PAD_HZ)
export const PAD_RANGE = { min: 100, max: 2000 } as const;

const synthLane = (st: ProjectState) => st.instruments.value.find(i => i.name === 'synth-voice');

// The pitch `semitones` from `rootHz`, moved by whole octaves into [min, max]
export function noteHz(rootHz: number, semitones: number, range: { min: number; max: number } = PAD_RANGE): number {
	let hz = rootHz * 2 ** (semitones / 12);
	while (hz > range.max && hz / 2 >= range.min) hz /= 2;
	while (hz < range.min && hz * 2 <= range.max) hz *= 2;
	return hz;
}

// Apply START

// The pattern on the synth lane, its notes from the key's root in the pads' octave. Repeated to
// fill the lane if it has more steps than the pattern.
export function applyPattern(st: ProjectState, pattern: StepPattern, range = PAD_RANGE) {
	const lane = synthLane(st);
	if (!lane) return;
	const rootHz = st.synth.tuning.currentDefaultHz.value;
	const count = st.ui.stepLength.value;
	const at = (i: number) => pattern.steps[i % pattern.steps.length];
	const idx = Array.from({ length: count }, (_, i) => i);
	lane.steps = idx.map(i => at(i) !== null);
	lane.velocities = idx.map(i => at(i)?.vel ?? 1);
	if (pattern.trimmed) lane.velocities = restAsLoud(lane);
	lane.pitches = idx.map(i => noteHz(rootHz, at(i)?.note ?? 0, range));
	lane.ratchets = idx.map(i => clampRatchet(at(i)?.repeats ?? 1));
	// Its repeats play the pad's note, or climb (a pad's "Notes" Up or Down is part of the pattern too)
	if (lane.repeatNotes) lane.repeatNotes = idx.map(i => at(i)?.climb ?? 'same');
	// Its rows (item 49; item 42's patterns had none): Accent, Slide, and where the noise goes.
	// The Noise card stays as it is: on, the pattern's noise steps are heard; off, they wait
	lane.accents = idx.map(i => at(i)?.accent === true);
	lane.slides = idx.map(i => at(i)?.slide === true);
	// Every step every bar (item 75: a step's Every is set on its pad), but a rolled song's turns
	// (item 76)
	if (lane.every) lane.every = idx.map(i => at(i)?.every ?? 'all');
	st.synth.noise.mask.value = idx.map(i => at(i)?.noise === true);
}

// Apply END

// Matching START

// The synth lane's pattern in a snapshot (from buildSnapshot() or the project store's copy), as
// text: equal texts are the same pattern. Velocities and pitches are rounded the way the pads'
// sliders and the snapshot round-trip leave them, so a pattern still matches once saved. Its
// rows count (item 49: a pattern sets them), so a change to Accent, Slide or Noise unlights it;
// so does a step's Every (item 75).
export function patternKey(s: any): string {
	const lane = Array.isArray(s?.instruments) ? s.instruments.find((i: any) => i?.name === 'synth-voice') : null;
	if (!lane || !Array.isArray(lane.steps)) return '';
	const r = (x: unknown, d: number) => (typeof x === 'number' ? Math.round(x * d) / d : null);
	return JSON.stringify({
		steps: lane.steps,
		vel: (lane.velocities ?? []).map((v: unknown) => r(v, 100)),
		hz: (lane.pitches ?? []).map((v: unknown) => r(v, 100)),
		rep: lane.ratchets ?? null,
		// Older snapshots have none: the same as every step 'same'
		notes: (lane.repeatNotes ?? []).some((n: unknown) => n === 'up' || n === 'down') ? lane.repeatNotes : null,
		// Accent and Slide (item 42): none, as in an older snapshot, is no list
		acc: (lane.accents ?? []).some(Boolean) ? lane.accents : null,
		sl: (lane.slides ?? []).some(Boolean) ? lane.slides : null,
		// Every (item 75): none, as in an older snapshot, is every step every bar
		ev: (lane.every ?? []).some((e: unknown) => e != null && e !== 'all') ? lane.every : null,
		// Which steps get noise (item 49), only where a step plays (an off step's is never heard)
		noise: Array.isArray(s?.synth?.noise?.mask) ? lane.steps.map((on: unknown, i: number) => on === true && s.synth.noise.mask[i] === true) : null,
	});
}

// Matching END
