// src/lib/drumPicture.ts
// A drum hit's picture: a filled shape, its peaks over the part a slot plays (Tune, Decay), the fade
// drawn in, 200 × 60. The Drums' Sound section (DrumSound.vue) and the Simple view's drum keys
// (simple/DrumKeys.vue) draw with it.

import { drumHitShape } from '../audio/drums';
import { decodeSample, type SampleData } from '../audio/sample';

const decoded = new Map<string, Float32Array>();
function decodedOf(d: SampleData) {
	const key = `${d.sampleRate}:${d.data.length}:${d.data.slice(0, 40)}`;
	let x = decoded.get(key);
	if (!x) { x = decodeSample(d.data); decoded.set(key, x); }
	return x;
}

/** How long the sound is, whole (seconds) */
export const hitSeconds = (d: SampleData) => decodedOf(d).length / d.sampleRate;

export const drumPicture = (d: SampleData | null, tune = 0, decay = 1, cols = 100): string =>
	(d ? samplesPicture(decodedOf(d), d.sampleRate, tune, decay, cols) : 'M0 30 L200 30');

/** The same of any sound's samples (the drummer's takes: item 106) */
export function samplesPicture(x: ArrayLike<number>, sampleRate: number, tune = 0, decay = 1, cols = 100): string {
	const { rate, seconds, fade } = drumHitShape(x.length / sampleRate, tune, decay);
	const n = Math.max(1, Math.round(seconds * rate * sampleRate));
	let peak = 0;
	for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(x[i] ?? 0));
	const h: number[] = [];
	for (let c = 0; c < cols; c++) {
		let m = 0;
		const a = Math.floor((c / cols) * n), b = Math.max(a + 1, Math.floor(((c + 1) / cols) * n));
		for (let i = a; i < b; i++) m = Math.max(m, Math.abs(x[i] ?? 0));
		const t = (c / cols) * seconds;
		const g = t > seconds - fade ? Math.max(0, (seconds - t) / fade) : 1;
		h.push((m / (peak || 1)) * g);
	}
	const w = 200 / cols;
	let top = 'M0 30', bottom = '';
	h.forEach((v, c) => { top += ` L${(c * w).toFixed(1)} ${(30 - v * 27).toFixed(1)}`; });
	for (let c = cols - 1; c >= 0; c--) bottom += ` L${(c * w).toFixed(1)} ${(30 + h[c] * 27).toFixed(1)}`;
	return `${top} L200 30${bottom} Z`;
}
