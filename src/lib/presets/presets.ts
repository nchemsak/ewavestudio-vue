// src/lib/presets/presets.ts
// Built-in presets: ready-made synth sounds, picked from the Sound presets' stepper in the Sound
// section's header (PresetStepper.vue; buttons in the transport card until item 50). The sounds
// themselves are in library.ts.
//
// A preset sets the sound only: the synth and effect settings, the main wave and every pad's
// wave. It never touches the pattern (steps, velocities, pitches, which steps get noise, the
// key and octave), the tempo, swing or volume, or the Melody Maker.
//
// A preset lists only what it changes from the factory sound. Applying one first puts the
// whole sound back to its factory defaults (resetSoundToFactoryDefaults in snapshot.ts), so a
// preset that doesn't mention the delay has the delay off, and each preset sounds the same
// whatever was set before it.
//
// Like snapshot.ts, this only reads and writes the settings' refs, so it's unit-tested in Node.

import type { PadWave } from '../../audio/waves';
import { rhythmOf, setSlotWaves, slotHasSteps, type PatternSlot } from '../patterns/slots';
import { showingPedals } from '../machines/ownSound';
import { readPedals } from '../project/ownSoundState';
import {
	applySnapshot,
	buildSnapshot,
	resetSoundToFactoryDefaults,
	type ProjectSnapshot,
	type ProjectState,
} from '../project/snapshot';

type DeepPartial<T> = T extends readonly unknown[] ? T : T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T;

type Synth = ProjectSnapshot['synth'];
type Fx = ProjectSnapshot['fx'];

// What a preset may set. Left out on purpose: the key and octave (they tune the pads), the
// noise mask (which steps get noise), the noise's legacy `type`, the delay's time and sync
// (the time is the division at the tempo), and Pump (the song's: a sound leaves it as it is).
export type PresetSynth = DeepPartial<Omit<Synth, 'tuning' | 'noise'> & { noise: Omit<Synth['noise'], 'mask' | 'type'> }>;
export type PresetFx = DeepPartial<Omit<Fx, 'delay' | 'pump'> & { delay: Omit<Fx['delay'], 'time' | 'sync'> }>;

export type SynthPreset = {
	id: string;          // stable name, for tests and analytics
	label: string;       // the button's text: short (five letters fit on a phone)
	description: string; // the button's tooltip
	wave: PadWave;       // the main wave, and every pad's
	synth?: PresetSynth;
	fx?: PresetFx;
};

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
	v !== null && typeof v === 'object' && !Array.isArray(v);

// `over` on top of `base`, recursing into objects; arrays and other values (null too) replace
function merge<T>(base: T, over: unknown): T {
	if (!isPlainObject(base) || !isPlainObject(over)) return (over === undefined ? base : over) as T;
	const out: Record<string, unknown> = { ...base };
	for (const [k, v] of Object.entries(over)) out[k] = merge(out[k], v);
	return out as T;
}

const synthLane = (st: ProjectState) => st.instruments.value.find(i => i.name === 'synth-voice');

// Apply START

// The preset's sound, from the factory sound: settings, main wave and every pad's wave
export function applyPreset(st: ProjectState, preset: SynthPreset) {
	resetSoundToFactoryDefaults(st);
	// applySnapshot() reads a section's on/off switch as "off" when it's missing, so give it
	// whole sections: the factory sound with the preset's changes on top
	const base = buildSnapshot(st);
	applySnapshot(st, {
		synth: merge(base.synth, preset.synth),
		// the pedals as they are now: the pattern showing's (its own, item 73, or the song's)
		fx: merge(readPedals(st), preset.fx),
		selectedWaveform: preset.wave,
	});
	// The wave on every pad, as clicking its tile does, in every pattern slot (each keeps its
	// own waves since the plan's item 13; the lane is the current one's)
	const lane = synthLane(st);
	if (lane) lane.waveforms = Array(st.ui.stepLength.value).fill(preset.wave);
	if (st.patterns?.slots) st.patterns.slots.value = setSlotWaves(st.patterns.slots.value, preset.wave, st.ui.stepLength.value);
}

// Apply END

// Matching START

// The parts of a snapshot that make up the sound, as text: equal texts sound the same. From
// buildSnapshot() or the project store's copy. Leaves out what a preset doesn't set (see
// PresetSynth), and the synced delay time, so a tempo change doesn't count as a new sound.
// First everything but the pads' waves, with the pedals given:
function settingsText(s: any, fx: any): string {
	// randomWaves (the dice badges) only says what Random picks from, and the recording (the
	// 'sample' wave) and how much of it plays stay through a preset: none is part of the sound
	const { tuning, noise, randomWaves, sample, sampleLength, ...synth } = s.synth;
	const { mask, type, ...noiseRest } = noise ?? {};
	const { time, ...delay } = fx.delay ?? {};
	const { pump: _, ...rest } = fx; // (Pump is the song's, on whatever the sound: item 105)
	return JSON.stringify({
		synth: { ...synth, noise: noiseRest },
		fx: { ...rest, delay: delay.sync ? delay : { ...delay, time } },
		wave: s.selectedWaveform,
	});
}
const wavesText = (waves: unknown) => JSON.stringify(waves ?? null);
const laneWaves = (s: any): unknown =>
	(Array.isArray(s.instruments) ? s.instruments.find((i: any) => i?.name === 'synth-voice') : null)?.waveforms;

/** The sound as the pattern showing plays it: the pedals (its own, item 73, else the song's) and
 * its pads' waves. What a sound picked or rolled is noted by */
export function soundKey(s: any): string {
	return s?.synth && s?.fx ? settingsText(s, showingPedals(s)) + wavesText(laneWaves(s)) : '';
}

/** Every key the song's sound goes by: with the pedals of the pattern showing or the song's, and
 * with the pads' waves of the pattern showing or of any other pattern with steps. A sound is
 * named, or "Rolled", when one of them is the one noted: a pattern's own pedals (a rolled song's
 * intro, item 73) or its own waves (item 13: a breakdown's are softer, and a note a variation
 * moves takes its wave along) don't take the name away as the song goes round. soundKey first */
export function soundKeys(s: any): string[] {
	if (!s?.synth || !s?.fx) return [];
	const slots: PatternSlot[] = Array.isArray(s.patterns?.slots) ? s.patterns.slots.filter(slotHasSteps) : [];
	const settings = new Set([settingsText(s, showingPedals(s)), settingsText(s, s.fx)]);
	const waves = new Set([laneWaves(s), ...slots.map((slot) => rhythmOf(slot)?.waveforms)].map(wavesText));
	return [...settings].flatMap((text) => [...waves].map((w) => text + w));
}

// Matching END
