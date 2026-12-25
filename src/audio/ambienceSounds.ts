// src/audio/ambienceSounds.ts
// The ambient sounds themselves (the plan's item 82, part 2): rain, waves, crickets, wind and
// thunder, made from noise and tones, no recordings, as picked from the audition
// (scripts/audition-changes/ambience.py). Each is a stereo loop of 16 to 24 seconds, the same every
// time (a seed of its own), so the export plays what the app plays. A chunk of its own, fetched when
// a sound is first switched on (src/audio/ambience.ts). Made a slice at a time (a generator:
// each `yield` a place to stop), so the page never holds up the notes. Pure, unit-tested.
import { seededRandom } from '../lib/random';
import type { AmbientSound } from '../lib/machines/ambience';

type Rng = () => number;
type Filter = (x: number) => number;
type Slices = Generator<void, void>;
type Out = { sr: number; n: number; L: Float32Array; R: Float32Array; r: Rng };

const SLICE = 2048; // samples between places to stop
const SEAM_S = 1.5; // the loop's end faded into its start over this

// Filters START
const hp1 = (hz: number, sr: number): Filter => {
	const a = Math.exp((-2 * Math.PI * hz) / sr);
	let lp = 0;
	return (x) => { lp = x + (lp - x) * a; return x - lp; };
};
const lp1 = (hz: number, sr: number): Filter => {
	const a = Math.exp((-2 * Math.PI * hz) / sr);
	let y = 0;
	return (x) => (y = x + (y - x) * a);
};
/** 12 dB an octave (Butterworth) */
const biquad = (kind: 'lp' | 'hp', hz: number, sr: number): Filter => {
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
const chain = (...f: Filter[]): Filter => (f.length === 1 ? f[0]! : (x) => f.reduce((v, g) => g(v), x));
/** Between two frequencies, gently (6 dB an octave each side) or steeper (12) */
const soft = (lo: number, hi: number, sr: number) => chain(hp1(lo, sr), lp1(hi, sr));
const steep = (lo: number, hi: number, sr: number) => chain(biquad('hp', lo, sr), biquad('lp', hi, sr));
// Filters END

/** A line wandering at random about `hz` times a second, from lo to hi */
function wander(hz: number, lo: number, hi: number, sr: number, r: Rng): () => number {
	const step = hz / sr;
	let a = r(), b = r(), at = 0;
	return () => {
		at += step;
		if (at >= 1) { at -= 1; a = b; b = r(); }
		return lo + (hi - lo) * (a + (b - a) * (0.5 - 0.5 * Math.cos(Math.PI * at)));
	};
}
/** Left and right shares of a place from 0 (left) to 1 */
const pan = (p: number): [number, number] => [Math.sqrt(1 - p), Math.sqrt(p)];

/** Every sample in turn, stopping now and then */
function* each(n: number, f: (i: number) => void): Slices {
	for (let i = 0; i < n; i++) {
		f(i);
		if (i % SLICE === SLICE - 1) yield;
	}
}

// The sounds START

function* rain({ sr, n, L, R, r }: Out): Slices {
	// The drops: short ticks, many a second, left and right
	const len = Math.round(0.027 * sr), drops = Math.round((n / sr) * 45);
	for (let d = 0; d < drops; d++) {
		const at = Math.floor(r() * (n - len)), w = (2 * Math.PI * (1200 + r() * 4300)) / sr;
		const fall = Math.exp(-1 / ((0.0015 + r() * 0.0045) * sr)), size = (0.2 + r() * 0.8) ** 2 * 1.1;
		const [pl, pr] = pan(r());
		let e = size;
		for (let k = 0; k < len; k++) {
			const v = Math.sin(w * k) * e;
			L[at + k]! += v * pl;
			R[at + k]! += v * pr;
			e *= fall;
		}
		if (d % 40 === 39) yield;
	}
	// The hiss behind them
	const l = soft(900, 9000, sr), rt = soft(900, 9000, sr), swell = wander(0.3, 0.75, 1, sr, r);
	yield* each(n, (i) => {
		const g = swell() * 0.6;
		L[i]! += l(r() * 2 - 1) * g;
		R[i]! += rt(r() * 2 - 1) * g;
	});
}

function* waves({ sr, n, L, R, r }: Out): Slices {
	// Three waves a loop, each swelling, breaking and drawing back, a little to one side
	const env = new Float32Array(n), side = new Float32Array(n).fill(0.5);
	let t = 0;
	for (const s of [7.4, 8.3, 6.8, 7.4]) {
		const a = Math.round(t * sr), up = s * 0.42, size = 0.7 + r() * 0.3, to = 0.35 + r() * 0.3;
		for (let i = a; i < Math.min(n, a + Math.round(s * 1.4 * sr)); i++) {
			const k = (i - a) / sr;
			env[i]! += (k < up ? (k / up) ** 2.2 : Math.exp(-(k - up) / (s * 0.24))) * size;
			if (k < s) side[i] = 0.5 + (to - 0.5) * Math.sin((Math.PI * k) / s);
		}
		t += s;
		yield;
	}
	const mk = () => ({ body: soft(250, 1600, sr), foam: soft(2500, 9000, sr), low: soft(60, 260, sr) });
	const l = mk(), rt = mk();
	yield* each(n, (i) => {
		const e = env[i]!, f = e ** 2.5 * 0.8, [pl, pr] = pan(side[i]!);
		const voice = (c: ReturnType<typeof mk>) => {
			const x = r() * 2 - 1;
			return c.body(x) * e + c.foam(x) * f + c.low(r() * 2 - 1) * 0.25;
		};
		L[i] = voice(l) * pl;
		R[i] = voice(rt) * pr;
	});
}

function* crickets({ sr, n, L, R, r }: Out): Slices {
	// Three of them, each trilling for a while, then resting, at its own pace and place
	const each3 = [[4300, 31, 1.35, 0.25, 1], [4750, 28, 1.7, 0.75, 0.8], [3950, 34, 2.3, 0.5, 0.5]].map(([hz, rate, every, p, g]) =>
		({ w: 2 * Math.PI * hz!, rate: 2 * Math.PI * rate!, every: every!, at: r(), sides: pan(p!), g: g! * 0.6 }));
	const l = soft(200, 900, sr), rt = soft(200, 900, sr);
	const edge = 0.015; // a trill's start and end, seconds
	yield* each(n, (i) => {
		const t = i / sr, sway = 0.3 * Math.sin(2 * Math.PI * 5 * t);
		let a = l(r() * 2 - 1) * 0.2, b = rt(r() * 2 - 1) * 0.2; // the night behind them
		for (const c of each3) {
			const k = ((t / c.every + c.at) % 1) * c.every, long = c.every * 0.42;
			if (k >= long) continue;
			const beat = Math.sin(c.rate * t);
			if (beat <= 0) continue;
			const v = Math.sin(c.w * t + sway) * beat ** 1.5 * c.g * Math.min(1, k / edge, (long - k) / edge);
			a += v * c.sides[0];
			b += v * c.sides[1];
		}
		L[i] = a;
		R[i] = b;
	});
}

function* wind({ sr, n, L, R, r }: Out): Slices {
	// Gusts: three bands of the same noise, each rising and falling on its own, over a low rush
	const bands = [[180, 420], [380, 800], [700, 1500]].map(([lo, hi]) => ({ l: steep(lo!, hi!, sr), r: steep(lo!, hi!, sr), gust: wander(0.35, 0.05, 1, sr, r) }));
	const l = lp1(160, sr), rt = lp1(160, sr), rush = wander(0.2, 0.4, 1, sr, r);
	yield* each(n, (i) => {
		const x = r() * 2 - 1, y = r() * 2 - 1, g = rush() * 0.3;
		let a = l(r() * 2 - 1) * g, b = rt(r() * 2 - 1) * g;
		for (const band of bands) {
			const e = band.gust() ** 2;
			a += band.l(x) * e;
			b += band.r(y) * e;
		}
		L[i] = a;
		R[i] = b;
	});
}

function* thunder({ sr, n, L, R, r }: Out): Slices {
	// Two a loop, the first soon after it's switched on: a crack far away, then a long roll,
	// falling in pitch and coming in waves. Silence between them (rain has a key of its own)
	for (const [s, size] of [[0.35, 1], [12.4, 0.75]] as const) {
		const a = Math.round(s * sr), len = Math.min(n - a, Math.round(8 * sr));
		const mk = () => ({ roll: steep(28, 130, sr), mid: steep(110, 420, sr), crack: soft(120, 900, sr) });
		const l = mk(), rt = mk(), rumble = wander(3.2, 0.35, 1, sr, r), far = wander(5, 0.1, 1, sr, r);
		yield* each(len, (i) => {
			const k = i / sr, end = Math.min(1, (len - i) / (0.5 * sr));
			const roll = Math.min(1, k / 0.12) * Math.exp(-k / 1.9) * rumble() * 7 * end;
			const mid = Math.min(1, k / 0.05) * Math.exp(-k / 1.1) * far() * 2.4 * end;
			const crack = Math.min(1, k / 0.02) * Math.exp(-k / 0.35) * 1.4 * end;
			const voice = (c: ReturnType<typeof mk>) => {
				const x = r() * 2 - 1;
				return (c.roll(x) * roll + c.mid(x) * mid + c.crack(x) * crack) * size;
			};
			L[a + i]! += voice(l);
			R[a + i]! += voice(rt);
		});
	}
}

// Each one's sample rate (as low as its highest note allows: half the memory for wind and
// thunder), its loop's length, and the gain that makes them all as loud as each other (measured:
// −23 LUFS; thunder, mostly silence, its loudest 3 s)
const SOUNDS: Record<AmbientSound, { make: (o: Out) => Slices; sr: number; loop: number; gain: number; seed: number }> = {
	rain: { make: rain, sr: 32000, loop: 16, gain: 0.155, seed: 821 },
	waves: { make: waves, sr: 32000, loop: 22.5, gain: 0.431, seed: 822 },
	crickets: { make: crickets, sr: 32000, loop: 16.1, gain: 0.263, seed: 823 },
	wind: { make: wind, sr: 22050, loop: 20, gain: 0.718, seed: 824 },
	thunder: { make: thunder, sr: 22050, loop: 24, gain: 0.478, seed: 825 },
};
// The sounds END

export type AmbientData = { sampleRate: number; channels: [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] };

/** A sound's loop, a slice at a time: next() until done */
export function* makeAmbient(sound: AmbientSound): Generator<void, AmbientData> {
	const { make, sr, loop, gain: today, seed } = SOUNDS[sound];
	// Item 87's audition: crickets 4 dB down, thunder 4 dB up (`?amb87`)
	const even = typeof location !== 'undefined' && new URLSearchParams(location.search).has('amb87') ? ({ crickets: 0.631, thunder: 1.585 } as Record<string, number>)[sound] ?? 1 : 1;
	const gain = today * even;
	const n = Math.round(loop * sr), x = Math.round(SEAM_S * sr);
	const all: AmbientData['channels'] = [new Float32Array(n + x), new Float32Array(n + x)];
	yield* make({ sr, n: n + x, L: all[0], R: all[1], r: seededRandom(seed) });
	// What comes after the loop's end fades out over its start, as its start fades in: no seam
	const channels = all.map((d) => {
		for (let i = 0; i < x; i++) {
			const a = ((i + 0.5) / x) * (Math.PI / 2);
			d[i] = d[i]! * Math.sin(a) + d[n + i]! * Math.cos(a);
		}
		const out = d.slice(0, n);
		for (let i = 0; i < n; i++) out[i]! *= gain;
		return out;
	}) as AmbientData['channels'];
	return { sampleRate: sr, channels };
}
