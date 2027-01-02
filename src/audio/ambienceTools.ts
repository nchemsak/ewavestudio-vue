// src/audio/ambienceTools.ts
// What the ambient sounds are made with (ambienceSounds.ts, ambienceOutdoors.ts): filters, lines that
// wander, and a slice at a time. Pure.
import type { AmbientSound } from '../lib/machines/ambience';

export type Rng = () => number;
export type Filter = (x: number) => number;
export type Slices = Generator<void, void>;
export type Out = { sr: number; n: number; L: Float32Array; R: Float32Array; r: Rng };

const SLICE = 2048; // samples between places to stop

// Filters START
export const hp1 = (hz: number, sr: number): Filter => {
	const a = Math.exp((-2 * Math.PI * hz) / sr);
	let lp = 0;
	return (x) => { lp = x + (lp - x) * a; return x - lp; };
};
export const lp1 = (hz: number, sr: number): Filter => {
	const a = Math.exp((-2 * Math.PI * hz) / sr);
	let y = 0;
	return (x) => (y = x + (y - x) * a);
};
/** 12 dB an octave (Butterworth) */
export const biquad = (kind: 'lp' | 'hp', hz: number, sr: number): Filter => {
	const w = (2 * Math.PI * Math.min(hz, sr * 0.45)) / sr, c = Math.cos(w), al = Math.sin(w) / Math.SQRT2;
	const a0 = 1 + al, a1 = (-2 * c) / a0, a2 = (1 - al) / a0;
	const b1 = (kind === 'lp' ? 1 - c : -(1 + c)) / a0, b0 = Math.abs(b1) / 2;
	let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
	return (x) => {
		const y = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;
		x2 = x1; x1 = x; y2 = y1; y1 = y;
		return y;
	};
};
export const chain = (...f: Filter[]): Filter => (f.length === 1 ? f[0]! : (x) => f.reduce((v, g) => g(v), x));
/** Between two frequencies, gently (6 dB an octave each side) or steeper (12) */
export const soft = (lo: number, hi: number, sr: number) => chain(hp1(lo, sr), lp1(hi, sr));
export const steep = (lo: number, hi: number, sr: number) => chain(biquad('hp', lo, sr), biquad('lp', hi, sr));
/** Between two frequencies, 6 dB an octave each side, as loud as it was in the middle (`soft` is a little quieter there) */
export const band = (lo: number, hi: number, sr: number): Filter => {
	const a = Math.tan((Math.PI * lo) / sr), b = Math.tan((Math.PI * hi) / sr), w2 = a * b, w = b - a, n = 1 + w + w2;
	const b0 = w / n, a1 = (2 * (w2 - 1)) / n, a2 = (1 - w + w2) / n;
	let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
	return (x) => {
		const y = b0 * (x - x2) - a1 * y1 - a2 * y2;
		x2 = x1; x1 = x; y2 = y1; y1 = y;
		return y;
	};
};
// Filters END

/** A line wandering at random about `hz` times a second, from lo to hi */
export function wander(hz: number, lo: number, hi: number, sr: number, r: Rng): () => number {
	const step = hz / sr;
	let a = r(), b = r(), at = 0;
	return () => {
		at += step;
		if (at >= 1) { at -= 1; a = b; b = r(); }
		return lo + (hi - lo) * (a + (b - a) * (0.5 - 0.5 * Math.cos(Math.PI * at)));
	};
}
/** Left and right shares of a place from 0 (left) to 1 */
export const pan = (p: number): [number, number] => [Math.sqrt(1 - p), Math.sqrt(p)];

/** Every sample in turn, stopping now and then */
export function* each(n: number, f: (i: number) => void): Slices {
	for (let i = 0; i < n; i++) {
		f(i);
		if (i % SLICE === SLICE - 1) yield;
	}
}

/** How a sound is made: its maker, sample rate, its loop's length (s), the gain that makes it as loud as the others, its seed */
export type SoundRecipe = { make: (o: Out) => Slices; sr: number; loop: number; gain: number; seed: number };
export type SoundRecipes<S extends AmbientSound = AmbientSound> = Record<S, SoundRecipe>;
