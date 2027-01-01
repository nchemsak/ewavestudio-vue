// src/lib/bassView.ts
// What the Bass machine's screen draws (BassSound.vue): one note of the sound as it plays (the
// wave through the filter, worked out here at a low rate, enough for a picture), the level's
// envelope, and where the cutoff goes as the filter's envelope falls back; a sound that moves
// (item 105), over a bar or two: its wave, brighter as it opens, how open it is, and its Sub, the clean low
// note under it, which never moves (item 115). Pure, unit-tested.

import { bassNoteShape, bassQ, type BassVoice } from '../audio/bass';
import { moveAt } from '../audio/bassMove';

// The picture's length: the note's decay and a little after, at least 0.25 s
export function viewSeconds(v: BassVoice) {
	return Math.max(0.25, Math.min(2.2, (v.decayMs / 1000) * 1.3));
}

/** The level's envelope at `t` seconds, 0..1 (its peak 1) */
export function ampAt(v: BassVoice, t: number) {
	const s = bassNoteShape(v, { time: 0 });
	if (t < 0.003) return t / 0.003;
	return Math.exp(-(t - s.hold) / s.ampTc);
}

/** Octaves above Cutoff the filter is at `t` seconds */
export function envOctAt(v: BassVoice, t: number) {
	const s = bassNoteShape(v, { time: 0 });
	return s.envOct * Math.exp(-Math.max(0, t - 0.003) / s.envTc);
}

/** `n` samples of one note on `hz` (a state-variable low-pass, oversampled), scaled to ±1 */
export function noteSamples(v: BassVoice, n: number, hz: number): number[] {
	const secs = viewSeconds(v);
	const OS = 16;
	const fs = (n / secs) * OS;
	const q = 1 / bassQ(v.resonance);
	let low = 0, band = 0;
	const out: number[] = [];
	for (let k = 0; k < n; k++) {
		for (let r = 0; r < OS; r++) {
			const t = (k * OS + r) / fs;
			const ph = (t * hz) % 1;
			const osc = v.wave === 'square' ? (ph < 0.5 ? 0.6 : -0.6) : 1 - 2 * ph;
			const x = osc + 0.9 * v.sub * Math.sin(2 * Math.PI * (hz / 2) * t);
			const fc = Math.min(fs / 7, v.cutoff * 2 ** envOctAt(v, t));
			const f = 2 * Math.sin((Math.PI * fc) / fs);
			low += f * band;
			const high = x - low - q * band;
			band += f * high;
		}
		out.push(low * ampAt(v, (k / n) * secs));
	}
	const peak = Math.max(1e-6, ...out.map(Math.abs));
	return out.map((x) => x / peak);
}

/** How many steps a moving sound's picture is: a bar, or the two a swing of "2 bars" needs */
export const moveViewSteps = (v: BassVoice) => (v.moveSpeed === '2/1' ? 32 : 16);

/** A held note of a sound that moves, from the bar's start: `n` points of its wave (±1; a picture, not
 * its sound: few enough turns to see), 200 of how open it is, 0..1, and its Sub's, a sine at the note's own
 * pitch as tall as the knob is up (bassMove.ts), none at 0 */
export function moveView(v: BassVoice, n: number): { wave: number[]; open: number[]; sub: number[] } {
	const steps = moveViewSteps(v), grid = { at: 0, stepS: 1 }, m = { speed: v.moveSpeed ?? '1/4', depth: v.moveDepth ?? 1 };
	const openAt = (x: number) => moveAt(m, x * steps, steps, grid);
	const wave = Array.from({ length: n }, (_, i) => {
		const x = i / (n - 1), o = openAt(x), turn = 2 * Math.PI * 17 * x;
		let y = 0;
		for (let h = 1; h <= 14; h++) {
			const loud = v.move === 'growl' ? Math.exp(-((h - 1.5 - 8 * o) ** 2) / 22) * (1 + 0.5 * o) : 1 / (1 + (h / (1 + 9 * o)) ** 4);
			// Churn: a second saw a little faster, pulling apart from the first and back
			const pair = v.move === 'churn' ? (Math.sin(h * turn) + Math.sin(h * (turn + 2 * Math.PI * 1.5 * x))) / 2 : Math.sin(h * turn);
			y += (pair / h) * loud;
		}
		return Math.tanh(1.5 * y) * Math.min(1, x * 60);
	});
	const sub = v.sub > 0 ? Array.from({ length: 340 }, (_, i) => v.sub * Math.sin(2 * Math.PI * 17 * (i / 339)) * Math.min(1, (i / 339) * 60)) : [];
	return { wave, open: Array.from({ length: 200 }, (_, i) => openAt(i / 199)), sub };
}
