// src/lib/machines/madeHits.ts
// Drum hits made of the Synth (the plan's item 90, Homemade: "take a few different sounds from the
// Synth and use the KEEP AS DRUM"). A song's own four, one a slot ('made:1' to 'made:4'), beside the
// kit and the sounds you keep. What's saved is how each is made, the Synth's settings that differ
// from its factory sound, a note and a wave (some 100 characters), not the recording: so a share
// link keeps them, and none takes one of the eight kept sounds' places. They're rendered when a song has them
// (renderMadeHit() in exportFiles.ts, by the Synth's own voice; DrumSequencer.vue asks for it),
// and a render is kept here, so undo doesn't make them again. Pure (no Vue), unit-tested.
import { RHYTHM_DEFAULTS } from './rhythm';
import { isWave, type Wave } from '../../audio/waves';
import type { VoiceSettings } from '../../audio/note';
import type { SampleData } from '../../audio/sample';

export const MADE_MAX = 4;
/** The settings a hit may have, each with its range; a group left out is the factory sound's */
const FIELDS = {
	envelope: { attackMs: [0, 500], decayMs: [1, 1500] },
	filter: { cutoff: [20, 20000], resonance: [0.1, 20], envAmount: [-5, 5], envDecayMs: [5, 2000] },
	pitchEnv: { semitones: [0, 48], decayMs: [1, 2000] },
	noise: { amount: [0, 1], color: [0, 1], burstMs: [1, 1000] },
	fm: { ratio: [0.1, 16], index: [0, 50] },
	pulse: { width: [5, 50] },
} as const;
type Fields = typeof FIELDS;
export type HitSynth = { [G in keyof Fields]?: { [K in keyof Fields[G]]?: number } };
export type MadeHit = { id: string; name: string; hz: number; wave: Wave; synth: HitSynth };
/** A hit and, once rendered, its recording (not saved) */
export type MadeSound = MadeHit & { sound?: SampleData };

/** Of a sound's settings (a preset's, or a file's), those a hit keeps, each in its range */
export function hitSynth(from: any): HitSynth {
	const out: Record<string, Record<string, number>> = {};
	for (const [group, fields] of Object.entries(FIELDS)) {
		const g: Record<string, number> = {};
		for (const [k, [lo, hi]] of Object.entries(fields) as [string, readonly [number, number]][]) {
			const v = from?.[group]?.[k];
			if (typeof v === 'number' && Number.isFinite(v)) g[k] = Math.min(hi, Math.max(lo, v));
		}
		if (Object.keys(g).length) out[group] = g;
	}
	return out as HitSynth;
}

/** The voice a hit is played with: the factory sound with its settings, what it sets switched on */
export function hitVoice(s: HitSynth): VoiceSettings {
	const d = RHYTHM_DEFAULTS;
	return {
		envelope: { ...d.envelope, ...s.envelope },
		filter: { ...d.filter, ...s.filter },
		noise: { ...d.noise, ...(s.noise ? { enabled: true, attackBurst: true, ...s.noise } : {}) },
		unison: { ...d.unison },
		lfo: { enabled: false, target: 'filter', waveform: 'sine', depth: 0, rateHz: 1, retrigger: false },
		fm: { ...d.fm, ...(s.fm ? { enabled: true, ...s.fm } : {}) },
		pitchEnv: { ...d.pitchEnv, ...s.pitchEnv },
		pulse: { ...d.pulse, ...s.pulse },
	};
}

// The renders of this visit, by how each is made
const renders = new Map<string, SampleData>();
const madeKey = (h: Pick<MadeHit, 'hz' | 'wave' | 'synth'>) => JSON.stringify([h.hz, h.wave, h.synth]);
export function keepRender(h: MadeHit, sound: SampleData) {
	if (renders.size > 64) renders.delete(renders.keys().next().value!);
	renders.set(madeKey(h), sound);
}
/** A hit with its recording, if this visit has made it */
export const withRender = (h: MadeHit): MadeSound => { const sound = renders.get(madeKey(h)); return sound ? { ...h, sound } : { ...h }; };

/** A song's hits as saved: how each is made */
export const madeSaved = (list: readonly MadeSound[]): MadeHit[] => list.map(({ id, name, hz, wave, synth }) => ({ id, name, hz, wave, synth }));
/** Saved hits, checked: at most four, each with a number of its own, a note, a wave and a name */
export function madeFrom(v: unknown): MadeSound[] {
	const out: MadeSound[] = [];
	for (const x of Array.isArray(v) ? v : []) {
		if (typeof x?.id !== 'string' || !/^made:[1-4]$/.test(x.id) || out.some((h) => h.id === x.id) || !isWave(x.wave) || !Number.isFinite(x.hz)) continue;
		out.push(withRender({ id: x.id, name: typeof x.name === 'string' && x.name ? x.name.slice(0, 24) : x.id.replace('made:', 'Hit '),
			hz: Math.min(4000, Math.max(20, x.hz)), wave: x.wave, synth: hitSynth(x.synth) }));
	}
	return out.slice(0, MADE_MAX);
}
