// src/audio/audition79.ts
// Item 79's audition (no PR): candidates the app plays when `globalThis.__audition79` names them,
// for scripts/audition-sounds-79/ to render through the app's own Roll a song and Export audio.
// Off unless the switch is set, so the app plays as it did. Removed once the maintainer has
// picked; the picks are then built for real.
//
// - `cut`: Chop's Cut in the export, in place of the project's (chop.ts plays them):
//   'skip' (now and then one 16th heard twice), 'dropout' (now and then a 16th or an 8th
//   silent), 'spread' (Scatter's beats, a 16th twice or an 8th twice, never a 32nd's roll).
// - `drop`: how Roll a song makes the drop (song.ts's auditionDrop()): 'on' (the build before it
//   without its bass; slot F, the drop, A's first bar after the build: one long bass note sliding
//   down an octave, the beat half time), 'gap' (the same, the build's last beat silent too).
//   `forms` makes Roll a song roll one of these forms (Trap has no build of its own).
// - `cymbal` and `dropBars`: the drop's cymbal (a kit sound's data) in the export, on the first
//   step of each of those bars, through the Drums machine (its level, its pedals).
// - `snap`: Snap evened, with Snap on the hit's level trimmed: 'fixed' (`snapFixedDb`, −3 dB),
//   'matched' (as loud as with Snap off: the hit's K-weighted energy with Snap's curve against
//   without, for its sound, Tune and Decay), 'half' (half of the rise kept, in dB).
import { SNAP_GAIN, SNAP_S, SNAP_TAU_S, drumHitShape } from './drums';
import type { SampleData } from './sample';

export interface Audition79 {
	cut?: 'skip' | 'dropout' | 'spread';
	drop?: 'on' | 'gap';
	forms?: string[];
	cymbal?: SampleData;
	cymbalLevel?: number;
	dropBars?: number[];
	snap?: 'fixed' | 'matched' | 'half';
	snapFixedDb?: number;
}

export const audition79 = (): Audition79 | null => ((globalThis as any).__audition79 as Audition79) ?? null;

// K-weighting (BS.1770's two stages) at any sample rate, as a list of biquads
function kWeight(x: Float32Array, sr: number): Float64Array {
	const biquad = (inp: Float64Array, b: number[], a: number[]) => {
		const out = new Float64Array(inp.length);
		let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
		for (let i = 0; i < inp.length; i++) {
			const y = b[0] * inp[i] + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2;
			x2 = x1; x1 = inp[i]; y2 = y1; y1 = y;
			out[i] = y;
		}
		return out;
	};
	let K = Math.tan(Math.PI * 1681.974450955533 / sr);
	const Vh = 10 ** (4 / 20), Vb = Vh ** 0.4996667741545416, Q = 1 / Math.SQRT2;
	let a0 = 1 + K / Q + K * K;
	const y = biquad(Float64Array.from(x), [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0],
		[1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]);
	K = Math.tan(Math.PI * 38.13547087602444 / sr);
	const Q2 = 0.5003270373238773;
	a0 = 1 + K / Q2 + K * K;
	return biquad(y, [1, -2, 1], [1, 2 * (K * K - 1) / a0, (1 - K / Q2 + K * K) / a0]);
}

const weighted = new WeakMap<AudioBuffer, Float64Array>();
const trims = new Map<string, number>();
const ids = new WeakMap<AudioBuffer, number>();
let nextId = 1;

/** Snap's level with the switch's trim: what a hit with Snap on is multiplied by (1: as now) */
export function snapTrim(buffer: AudioBuffer, tune: number, decay: number): number {
	const a = audition79();
	if (!a?.snap) return 1;
	if (a.snap === 'fixed') return 10 ** ((a.snapFixedDb ?? -3) / 20);
	if (!ids.has(buffer)) ids.set(buffer, nextId++);
	const key = `${ids.get(buffer)}:${tune}:${decay}`;
	let matched = trims.get(key);
	if (matched == null) {
		let k = weighted.get(buffer);
		if (!k) { k = kWeight(buffer.getChannelData(0), buffer.sampleRate); weighted.set(buffer, k); }
		const { rate, seconds, fade } = drumHitShape(buffer.duration, tune, decay);
		const snapS = Math.min(SNAP_S, seconds - fade - 0.0001);
		const end = Math.exp(-snapS / SNAP_TAU_S);
		let off = 0, on = 0;
		const sr = buffer.sampleRate;
		for (let i = 0; i < k.length; i++) {
			const t = i / sr / rate; // when the buffer's sample i plays
			if (t >= seconds) break;
			const f = t > seconds - fade ? (seconds - t) / fade : 1;
			const g = t < snapS ? 1 + (SNAP_GAIN - 1) * Math.max(0, (Math.exp(-t / SNAP_TAU_S) - end) / (1 - end)) : 1;
			const e = (k[i] * f) ** 2;
			off += e;
			on += e * g * g;
		}
		matched = on > 0 ? Math.sqrt(off / on) : 1;
		trims.set(key, matched);
	}
	return a.snap === 'half' ? Math.sqrt(matched) : matched;
}
