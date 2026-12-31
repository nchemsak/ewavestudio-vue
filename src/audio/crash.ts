// src/audio/crash.ts
// The song's crash (items 79 and 104; docs/patterns.md, "The song's crash"): one cymbal for the whole
// song, played where a cell of the chain is marked (slots.ts, crashSongBar), whatever the kit, through
// the Drums machine (its level, its mute and solo, its pedals). Two of them, each with a Level and a
// Tune, for both engines:
// - Sizzle, the kit's, on the marked cell's first beat, ringing from there;
// - Backwards, the same cymbal played backwards (the maintainer's pick by ear, note 12 after PR 224):
//   it swells through the bar before and stops on the marked beat. It never starts before that bar,
//   so an engine only has to know what the next bar is: in a fast song, or tuned low, its quiet
//   start is left out.
// Each engine keeps one sounding: a new crash cuts the last, as a slot's hits do.
import { drumHitShape, FULL_FADE_S, soundingOf, type DrumSounding, type KitId } from './drums';

// Saved (`patterns.crash`): never rename one
export const CRASH_SOUNDS = ['sizzle', 'backwards'] as const;
export type CrashSound = (typeof CRASH_SOUNDS)[number];
export const CRASH_NAMES: Record<CrashSound, string> = { sizzle: 'Sizzle', backwards: 'Backwards' };
/** `level`: 1 as loud as it's meant (CRASH_LEVEL of a full hit), 2 twice that; `tune` in semitones */
export type SongCrash = { sound: CrashSound; level: number; tune: number };
export const crashDefaults = (): SongCrash => ({ sound: 'sizzle', level: 1, tune: 0 });
export const CRASH_RANGES = { level: [0, 2], tune: [-12, 12] } as const;

export const CRASH_KIT: KitId = 'sizzle'; // both are made of the kit's
export const CRASH_LEVEL = 0.8;
// The MIDI file's note, General MIDI's Crash Cymbal 2, apart from a Crash slot's 49. On the marked beat for
// Backwards too: General MIDI has no cymbal that ends there
export const CRASH_NOTE = 57;

// Backwards: how much of the Sizzle's start it takes, at Tune 0, and its gain, both as on the listening page
// it was picked from: its last 400 ms are 5 dB over the Sizzle's first (that page meant them equal, but
// measured it without its end; kept as it was heard, and crash.test.ts holds it there)
export const BACKWARDS_S = 1.6;
export const BACKWARDS_GAIN = 1.93;
const SHORTEST_S = 0.08; // less than this left of the bar: not worth starting
const LATE_FADE_S = 0.15; // its fade in where its quiet start is left out

/** The saved crash, checked (a project from before it: the Sizzle as it was) */
export function crashFrom(saved: any): SongCrash {
	const d = crashDefaults();
	const n = (x: unknown, [lo, hi]: readonly [number, number], or: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : or);
	return {
		sound: (CRASH_SOUNDS as readonly unknown[]).includes(saved?.sound) ? saved.sound : d.sound,
		level: n(saved?.level, CRASH_RANGES.level, d.level),
		tune: Math.round(n(saved?.tune, CRASH_RANGES.tune, d.tune)),
	};
}
/** Whether it's another than every song starts with (it's saved only then) */
export const crashChanged = (c: SongCrash): boolean => { const d = crashDefaults(); return c.sound !== d.sound || c.level !== d.level || c.tune !== d.tune; };

/** Its Level and Tune in words */
export const crashPct = (c: SongCrash): string => `${Math.round(c.level * 100)}%`;
export const crashSemis = (c: SongCrash): string => `${c.tune > 0 ? '+' : ''}${c.tune} st`;

/** How long Backwards is, tuned: from its first sound to the beat it stops on */
export const backwardsSeconds = (tune: number): number => drumHitShape(BACKWARDS_S, tune, 1).seconds;

/** Backwards into the beat at `end`, from `barStart` at the earliest: when it starts, and how much of
 * its quiet start (in seconds, as it's heard) is left out; null with no room for it */
export function backwardsTimes(end: number, barStart: number, tune: number): { start: number; skip: number } | null {
	const seconds = backwardsSeconds(tune), start = Math.max(barStart, end - seconds);
	return end - start < SHORTEST_S ? null : { start, skip: Math.max(0, seconds - (end - start)) };
}

/** The cymbal's samples backwards: its first BACKWARDS_S, last one first, the start softer still */
export function backwardsOf(x: ArrayLike<number>, sampleRate: number): Float32Array {
	const n = Math.round(BACKWARDS_S * sampleRate), out = new Float32Array(n);
	for (let i = 0; i < n; i++) out[i] = (x[n - 1 - i] ?? 0) * (0.25 + (0.75 * i) / n) * BACKWARDS_GAIN;
	return out;
}
const turned = new WeakMap<AudioBuffer, AudioBuffer>();
/** The recording to play for a crash: the Sizzle's own, or it backwards (made once) */
export function crashBuffer(ctx: BaseAudioContext, sizzle: AudioBuffer, sound: CrashSound): AudioBuffer {
	if (sound !== 'backwards') return sizzle;
	let b = turned.get(sizzle);
	if (!b) {
		const x = backwardsOf(sizzle.getChannelData(0), sizzle.sampleRate);
		b = ctx.createBuffer(1, x.length, sizzle.sampleRate);
		b.getChannelData(0).set(x);
		turned.set(sizzle, b);
	}
	return b;
}

/** Backwards (crashBuffer()'s) into the beat at `end`, no sooner than `from`; null with no room for it */
export function playBackwards(ctx: BaseAudioContext, buffer: AudioBuffer, hit: { end: number; from: number; amp: number; tune: number }, out: AudioNode[]): DrumSounding | null {
	const at = backwardsTimes(hit.end, hit.from, hit.tune);
	if (!at) return null;
	const { rate } = drumHitShape(buffer.duration, hit.tune, 1), amp = Math.max(0, hit.amp);
	const src = ctx.createBufferSource();
	src.buffer = buffer;
	src.playbackRate.value = rate;
	const env = ctx.createGain();
	const fade = at.skip > 0.001 ? Math.min(LATE_FADE_S, (hit.end - at.start) / 3) : 0;
	env.gain.setValueAtTime(fade ? 0 : amp, at.start);
	if (fade) env.gain.linearRampToValueAtTime(amp, at.start + fade);
	env.gain.setValueAtTime(amp, hit.end - FULL_FADE_S);
	env.gain.linearRampToValueAtTime(0, hit.end);
	const cutGain = ctx.createGain();
	src.connect(env).connect(cutGain);
	for (const o of out) cutGain.connect(o);
	src.start(at.start, at.skip * rate);
	src.stop(hit.end + 0.01);
	return soundingOf(src, cutGain, at.start, hit.end);
}
