// src/audio/ambienceOutdoors.ts
// Item 118's four ambient sounds, as the maintainer picked them by ear (scripts/audition-ambience-233/sounds.py,
// whose recipes these are): coyotes, a stream, morning birds and a train. The coyotes' yips and the
// birds' phrases are the very ones heard there, written out; the rest is noise with a seed of its own. What's out
// in the open has a place round it: a tail of noise, darker as it dies, and its echoes off the hills.
// The train is in time with the song: here only its rumble is a loop; its wheels over the joints are short
// hits, which the engines lay on the beat (ambience.ts). Pure, unit-tested, a slice at a time as the others.
import { band, chain, each, lp1, pan, steep, wander, type Out, type Rng, type Slices, type SoundRecipes } from './ambienceTools';

/** Noise as loud as numpy's, which the audition was made with (r() * 2 − 1 is 4.8 dB quieter) */
const noise = (r: Rng) => (r() * 2 - 1) * Math.sqrt(3);

// Lines and tones START
type Point = readonly [at: number, value: number];
/** Through these points (`at` 0 to 1), its corners rounded: straight lines under a Hann window 1/14 long, worked out */
function line(pts: readonly Point[]): (u: number) => number {
	const H = 1 / 28, corners = pts.map(([at, v], k) => {
		const slope = (i: number) => (i < 0 || i >= pts.length - 1 ? 0 : (pts[i + 1]![1] - pts[i]![1]) / (pts[i + 1]![0] - pts[i]![0]));
		return [at, slope(k) - slope(k - 1), v] as const;
	});
	return (u) => {
		let y = corners[0]![2];
		for (const [at, turn] of corners) {
			const d = u - at;
			if (d >= H) y += turn * d;
			else if (d > -H) y += turn * ((d + H) ** 2 / (4 * H) - (H * (1 + Math.cos((Math.PI * d) / H))) / (2 * Math.PI ** 2));
		}
		return y;
	};
}
const STRIDE = 32; // (a throat changes slowly: its harmonics' levels are worked out this often)
/** An animal's call: `f` Hz over its length, each harmonic as loud as `throat` lets it, `size` over its length; mono */
function* call(sr: number, seconds: number, f: (u: number, t: number) => number, throat: (hz: number, k: number) => number, size: (u: number) => number): Generator<void, Float32Array> {
	const n = Math.round(seconds * sr), y = new Float32Array(n), hz = new Float32Array(n);
	let low = Infinity;
	yield* each(n, (i) => { low = Math.min(low, (hz[i] = f(i / n, i / sr))); });
	for (let k = 1; k * low < 9000; k++) {
		let ph = 0, was = 0, now = 0;
		for (let i = 0; i < n; i++) {
			if (i % STRIDE === 0) {
				was = i ? now : throat(k * hz[0]!, k);
				const h = k * hz[Math.min(n - 1, i + STRIDE)]!;
				now = throat(h, k) * Math.min(1, Math.max(0, (0.48 * sr - h) / 1500)); // (never past what the rate can hold)
			}
			ph += (2 * Math.PI * k * hz[i]!) / sr;
			y[i]! += Math.sin(ph) * (was + ((now - was) * (i % STRIDE)) / STRIDE);
		}
		yield;
	}
	for (let i = 0; i < n; i++) y[i]! *= size(i / n);
	return y;
}
/** Laid into both ears at `at` seconds, `side` 0 (left) to 1 */
function put(o: Pick<Out, 'sr' | 'n' | 'L' | 'R'>, y: Float32Array, at: number, side: number, gain = 1) {
	const a = Math.round(at * o.sr), [l, r] = pan(side);
	for (let i = 0; i < y.length && a + i < o.n; i++) { o.L[a + i]! += y[i]! * l * gain; o.R[a + i]! += y[i]! * r * gain; }
}
// Lines and tones END

// A place round it START
/** A Fourier transform in place, as long as `turn` is twice, a few ms at a time */
function* fft(re: Float64Array, im: Float64Array, turn: readonly [cos: Float64Array, sin: Float64Array]): Slices {
	const n = re.length, [cos, sin] = turn;
	for (let i = 1, j = 0; i < n; i++) {
		let bit = n >> 1;
		for (; j & bit; bit >>= 1) j ^= bit;
		j ^= bit;
		if (i < j) { let t = re[i]!; re[i] = re[j]!; re[j] = t; t = im[i]!; im[i] = im[j]!; im[j] = t; }
	}
	for (let half = 1, done = 0; half < n; half *= 2) {
		const step = n / 2 / half;
		for (let a = 0; a < n; a += half * 2) {
			for (let k = 0, i = a, j = a + half, w = 0; k < half; k++, i++, j++, w += step) {
				const c = cos[w]!, s = sin[w]!, x = re[j]! * c - im[j]! * s, y = re[j]! * s + im[j]! * c;
				re[j] = re[i]! - x; im[j] = im[i]! - y;
				re[i]! += x; im[i]! += y;
			}
			if ((done += half) > 1e5) { done = 0; yield; }
		}
	}
}
/** What's out in the open: the sound, a tail `rt` s long under `hi` Hz, `wet` loud, `pre` s after it, and echoes [s, gain]
 * from the other side */
function* space({ sr, n, L, R, r }: Out, rt: number, wet: number, hi: number, pre = 0, echoes: readonly Point[] = []): Slices {
	const late = Math.round(pre * sr), tail = Math.round(rt * 1.3 * sr), len = late + tail;
	let N = 1024;
	while (N < len * 2) N *= 2;
	const turn = [Math.cos, Math.sin].map((f) => Float64Array.from({ length: N / 2 }, (_, k) => f((-2 * Math.PI * k) / N))) as [Float64Array, Float64Array];
	yield;
	// The tail, left the real part and right the imaginary: one transform does both
	const hr = new Float64Array(N), hi2 = new Float64Array(N), fl = band(150, hi, sr), fr = band(150, hi, sr);
	let sum = 0;
	yield* each(tail, (i) => {
		const e = Math.exp((-6.9 * i) / sr / rt);
		sum += (hr[late + i] = fl(noise(r)) * e) ** 2 + (hi2[late + i] = fr(noise(r)) * e) ** 2;
	});
	yield* fft(hr, hi2, turn);
	const g = wet / Math.sqrt(sum / 2), block = N - len, dry = [L.slice(), R.slice()] as const;
	for (let from = 0; from < n; from += block) {
		const xr = new Float64Array(N), xi = new Float64Array(N), to = Math.min(block, n - from);
		for (let i = 0; i < to; i++) { xr[i] = dry[0][from + i]!; xi[i] = dry[1][from + i]!; }
		yield* fft(xr, xi, turn);
		const yr = new Float64Array(N), yi = new Float64Array(N);
		yield* each(N, (k) => {
			// (two sounds in one transform, told apart by its symmetry)
			const j = (N - k) % N;
			const ar = (xr[k]! + xr[j]!) / 2, ai = (xi[k]! - xi[j]!) / 2, br = (xi[k]! + xi[j]!) / 2, bi = (xr[j]! - xr[k]!) / 2;
			const pr = (hr[k]! + hr[j]!) / 2, pi = (hi2[k]! - hi2[j]!) / 2, qr = (hi2[k]! + hi2[j]!) / 2, qi = (hr[j]! - hr[k]!) / 2;
			const lr = ar * pr - ai * pi, li = ar * pi + ai * pr, rr = br * qr - bi * qi, ri = br * qi + bi * qr;
			yr[k] = lr - ri; yi[k] = -(li + rr); // (turned over, so the same transform brings it back)
		});
		yield* fft(yr, yi, turn);
		for (let i = 0; i < N && from + i < n; i++) { L[from + i]! += (yr[i]! / N) * g; R[from + i]! -= (yi[i]! / N) * g; }
		yield;
	}
	for (const [at, gain] of echoes) {
		const d = Math.round(at * sr), a = band(200, 1500, sr), b = band(200, 1500, sr);
		yield* each(n - d, (i) => { L[i + d]! += b(dry[1][i]!) * gain; R[i + d]! += a(dry[0][i]!) * gain; });
	}
}
/** Both ears' loudest sample brought to 1 */
function level({ n, L, R }: Out) {
	let peak = 1e-9;
	for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]!), Math.abs(R[i]!));
	for (let i = 0; i < n; i++) { L[i]! /= peak; R[i]! /= peak; }
}
/** The air behind it: noise between two frequencies, this loud */
function* air({ sr, n, L, R, r }: Out, lo: number, hi: number, gain: number, sway?: () => number): Slices {
	const l = band(lo, hi, sr), rt = band(lo, hi, sr);
	yield* each(n, (i) => { const g = gain * (sway ? sway() : 1); L[i]! += l(noise(r)) * g; R[i]! += rt(noise(r)) * g; });
}
// A place round it END

// The sounds START

// Three coyotes, two rounds each: yips, a long wail, a few more yips. [seconds, Hz, how long, how loud] each
type Yip = readonly [number, number, number, number];
const PACK: readonly { side: number; far: number; calls: readonly Yip[] }[] = [
	{ side: 0.3, far: 0.1, calls: [
		[0.4, 741, 0.16, 0.64], [0.63, 822, 0.11, 0.62], [0.82, 809, 0.13, 0.66], [1.02, 811, 0.12, 0.85], [1.27, 814, 0.12, 0.67], [1.45, 781, 0.16, 0.91], [1.62, 860, 0.13, 0.88],
		[1.81, 772, 1.46, 1], [3.86, 962, 0.11, 0.74], [4.06, 853, 0.1, 0.64], [4.29, 860, 0.12, 0.65],
		[12.6, 816, 0.12, 0.81], [12.79, 703, 0.09, 0.88], [12.99, 855, 0.16, 0.75], [13.25, 796, 0.15, 0.76], [13.42, 717, 0.1, 0.84], [13.57, 688, 0.16, 0.64],
		[13.81, 816, 1.8, 1], [15.86, 875, 0.13, 0.7], [16.05, 901, 0.1, 0.79], [16.22, 917, 0.1, 0.42], [16.39, 971, 0.12, 0.41]] },
	{ side: 0.72, far: 0.35, calls: [
		[1.5, 996, 0.1, 0.62], [1.78, 910, 0.12, 0.62], [1.98, 892, 0.13, 0.6], [2.15, 857, 0.13, 0.72], [2.36, 874, 0.16, 0.98], [2.51, 857, 0.14, 0.91],
		[2.7, 925, 1.67, 1], [4.75, 1081, 0.12, 0.75], [4.97, 914, 0.13, 0.65], [5.12, 969, 0.11, 0.55],
		[13.9, 995, 0.13, 0.92], [14.11, 1029, 0.14, 0.99], [14.27, 1009, 0.13, 0.89], [14.44, 933, 0.11, 0.64], [14.59, 1014, 0.14, 0.68], [14.76, 915, 0.16, 0.65],
		[15.04, 1027, 1.5, 1], [17.09, 1073, 0.09, 0.68], [17.24, 1027, 0.11, 0.65], [17.45, 1141, 0.08, 0.46], [17.63, 1054, 0.13, 0.68], [17.84, 1163, 0.09, 0.5]] },
	{ side: 0.5, far: 0.6, calls: [
		[3, 723, 0.17, 0.66], [3.22, 727, 0.13, 0.97], [3.46, 762, 0.1, 0.68], [3.62, 753, 0.17, 0.61], [3.85, 736, 0.16, 0.71], [4.07, 652, 0.1, 0.9],
		[4.26, 751, 1.53, 1], [6.31, 779, 0.12, 0.5], [6.5, 752, 0.08, 0.59], [6.65, 843, 0.11, 0.51],
		[15.2, 726, 0.15, 0.71], [15.36, 764, 0.17, 0.67], [15.53, 686, 0.14, 1], [15.79, 780, 0.11, 0.84], [15.99, 651, 0.1, 0.67],
		[16.22, 689, 1.42, 1], [18.27, 689, 0.11, 0.6], [18.43, 787, 0.1, 0.66], [18.66, 752, 0.11, 0.49], [18.9, 806, 0.08, 0.5]] },
];
function* coyotes(o: Out): Slices {
	const throat = (h: number, k: number) => (Math.exp(-(((h - 1050) / 480) ** 2)) + 0.3 * Math.exp(-(((h - 2100) / 600) ** 2)) + 0.03) / k ** 0.3;
	const yip = line([[0, 0.7], [0.25, 1.35], [0.5, 1.2], [1, 0.75]]), yipSize = line([[0, 0], [0.12, 1], [0.6, 0.8], [1, 0]]);
	const wail = line([[0, 0.75], [0.12, 1.1], [0.3, 1], [0.34, 1.25], [0.55, 1.1], [0.6, 0.92], [1, 0.7]]), wailSize = line([[0, 0], [0.06, 1], [0.8, 0.7], [1, 0]]);
	for (const { side, far, calls } of PACK) for (const [at, hz, s, size] of calls) {
		const y: Float32Array = s < 1 ? yield* call(o.sr, s, (u) => yip(u) * hz, throat, yipSize)
			: yield* call(o.sr, s, (u, t) => wail(u) * hz * (1 + 0.02 * Math.sin(2 * Math.PI * 7.5 * t)), throat, wailSize);
		const away = lp1(4200 - 2600 * far, o.sr); // (farther away: duller and quieter)
		put(o, y.map(away), at, side, size * (1 - 0.55 * far));
		yield;
	}
	level(o);
	yield* space(o, 2.2, 0.45, 2400, 0.05, [[0.31, 0.14], [0.66, 0.06]]);
	yield* air(o, 120, 700, 0.03);
}

function* stream(o: Out): Slices {
	const { sr, n, L, R, r } = o;
	yield* air(o, 350, 5200, 0.1, wander(0.5, 0.8, 1, sr, r));
	// Bubbles: each a small ring that rises a little as it bursts, most of them low, a few loud
	for (let b = Math.round((n / sr) * 150); b > 0; b--) {
		let high: number;
		do high = r(); while (r() * 0.196 > high * (1 - high) ** 1.4);
		const hz = 380 * 2 ** (high * 3.3), d = (0.9 * 22) / hz + 0.004, rise = (r() * 0.9) / (d * 7) / 4;
		const size = r() ** 2.2 * (520 / hz) ** 0.35 * 0.5, at = Math.floor(r() * (n - 100)), [l, rt] = pan(0.1 + r() * 0.8);
		const len = Math.min(n - at, Math.round(d * Math.max(0.5, Math.min(7, Math.log(size / 0.0006))) * sr)), fall = Math.exp(-1 / (d * sr));
		let e = size;
		for (let i = 0; i < len; i++) {
			const t = i / sr, v = Math.sin(2 * Math.PI * hz * (t + rise * t * t)) * e * Math.min(1, t / 0.0015);
			L[at + i]! += v * l;
			R[at + i]! += v * rt;
			e *= fall;
		}
		if (b % 8 === 0) yield;
	}
}

// Morning birds: four robins' phrases, [seconds, Hz at its start, at its top, at its end, how long, how loud] a note;
// two tits, two trills and a dove twice between them
type Note = readonly [number, number, number, number, number, number];
const ROBINS: readonly { side: number; far: number; notes: readonly Note[] }[] = [
	{ side: 0.3, far: 0.1, notes: [
		[0.3, 3285, 4226, 3485, 0.15, 0.76], [0.49, 2547, 3041, 2222, 0.12, 0.7], [0.94, 2608, 3200, 2559, 0.14, 0.86], [1.15, 2280, 2589, 1836, 0.16, 0.67], [1.35, 2572, 3050, 2526, 0.19, 0.69],
		[1.57, 2495, 2894, 2341, 0.12, 0.89], [2.02, 3247, 4373, 2714, 0.2, 0.75], [2.27, 2997, 3551, 2646, 0.15, 0.78], [2.46, 2778, 3118, 2748, 0.2, 0.64], [2.71, 2651, 2988, 2172, 0.13, 0.75],
		[3.25, 2959, 3357, 3158, 0.15, 0.84], [3.46, 2738, 2998, 2341, 0.14, 0.74], [3.63, 2673, 3400, 2388, 0.24, 0.72], [3.92, 3269, 3685, 3056, 0.19, 0.66], [4.62, 2343, 2905, 2541, 0.17, 0.85], [4.83, 2884, 3114, 3027, 0.15, 0.79]] },
	{ side: 0.68, far: 0.5, notes: [
		[7.2, 2956, 3669, 2446, 0.24, 0.82], [7.48, 2322, 2936, 2421, 0.22, 0.84], [7.75, 2924, 3561, 3105, 0.14, 0.75], [7.92, 2126, 2510, 1714, 0.12, 0.87], [8.58, 2991, 3838, 3074, 0.17, 0.63],
		[8.77, 2333, 2716, 2439, 0.23, 0.75], [9.05, 2548, 3069, 2760, 0.22, 0.92], [9.67, 2876, 3388, 2432, 0.2, 0.7], [9.94, 2468, 2972, 2060, 0.15, 0.66], [10.16, 2690, 3556, 2368, 0.14, 0.87]] },
	{ side: 0.34, far: 0.15, notes: [
		[11.4, 2263, 2968, 2184, 0.14, 0.96], [11.6, 2976, 3589, 2609, 0.12, 0.67], [11.76, 3064, 3687, 2919, 0.23, 0.95], [12.04, 3098, 4155, 3135, 0.17, 0.78], [12.73, 2169, 2823, 2203, 0.11, 0.62],
		[12.86, 2300, 2659, 2399, 0.2, 0.98], [13.11, 2668, 3020, 2710, 0.22, 0.62], [13.78, 2998, 3567, 3071, 0.17, 0.89], [14, 3183, 3621, 3254, 0.12, 0.96]] },
	{ side: 0.45, far: 0.6, notes: [
		[18.6, 3113, 3282, 2683, 0.16, 0.69], [18.79, 3253, 3961, 3184, 0.17, 0.98], [19.33, 2471, 3239, 2109, 0.21, 0.61], [19.61, 2878, 3311, 2474, 0.23, 0.96], [20.31, 3055, 3630, 2650, 0.22, 0.61],
		[20.57, 3297, 3991, 2782, 0.15, 0.87], [20.79, 2468, 2794, 2189, 0.18, 0.62], [21.47, 2942, 3546, 2893, 0.16, 0.64], [21.69, 2432, 2603, 2277, 0.16, 0.9], [21.89, 2736, 3634, 2885, 0.19, 0.79]] },
];
function* birds(o: Out): Slices {
	const whistle = (at: number, pts: readonly Point[], s: number, side: number, gain: number) => {
		const f = line(pts), n = Math.round(s * o.sr), y = new Float32Array(n);
		for (let i = 0, ph = 0; i < n; i++) {
			ph += (2 * Math.PI * f(i / n)) / o.sr;
			y[i] = (Math.sin(ph) + 0.06 * Math.sin(2 * ph)) * Math.sin((Math.PI * i) / n) ** 0.6;
		}
		put(o, y, at, side, gain);
	};
	for (const { side, far, notes } of ROBINS) for (const [at, from, top, to, s, size] of notes) { whistle(at, [[0, from], [0.4, top], [1, to]], s, side, (1 - far) * size); yield; }
	for (const [from, side, far] of [[3, 0.8, 0.45], [14.4, 0.12, 0.6]] as const) for (let k = 0; k < 12; k++) {
		const hz = k % 2 ? 3350 : 4300;
		whistle(from + k * 0.17 + Math.floor(k / 2) * 0.06, [[0, hz], [1, hz * 0.98]], 0.12, side, (1 - far) * 0.7);
	}
	for (const [from, side, far, hz, of] of [[9.6, 0.2, 0.4, 4277, 14], [17.9, 0.75, 0.5, 4788, 18]] as const) for (let k = 0; k < of; k++)
		whistle(from + k * 0.062, [[0, hz * 1.12], [1, hz * 0.86]], 0.045, side, (1 - far) * 0.55);
	yield;
	for (const [from, far] of [[4.6, 0.5], [15.6, 0.55]] as const) for (const [at, s, hz] of [[0, 0.28, 470], [0.42, 0.55, 560], [1.1, 0.42, 490], [1.7, 0.42, 485]] as const)
		whistle(from + at, [[0, hz * 0.93], [0.3, hz], [1, hz * 0.94]], s, 0.6, (1 - far) * 0.8);
	yield;
	yield* space(o, 1.1, 0.22, 5000, 0.03, [[0.19, 0.05]]);
	yield* air(o, 300, 2600, 0.03, wander(0.3, 0.5, 1, o.sr, o.r));
}

// The train's own: its rumble and the wheels' rush, from inside it. What keeps time is in trainWheels()
const inside = (sr: number) => lp1(5000, sr);
function* train({ sr, n, L, R, r }: Out): Slices {
	const mk = () => chainOf(steep(35, 150, sr), band(300, 2200, sr), inside(sr));
	const chainOf = (low: (x: number) => number, rush: (x: number) => number, out: (x: number) => number) => (a: number, b: number) => out(low(noise(r)) * a + rush(noise(r)) * b);
	const l = mk(), rt = mk(), sway = wander(1.5, 0.7, 1, sr, r), rise = wander(0.3, 0.7, 1, sr, r);
	yield* each(n, (i) => { const a = 1.69 * sway(), b = 0.172 * rise(); L[i] = l(a, b); R[i] = rt(a, b); });
}
/** How many hits a pair of bogies makes, and how many such pairs there are before they come round again */
export const WHEELS = 4, PAIRS = 4;
const AXLES: readonly Point[] = [[1, 0.4], [0.78, 0.44], [0.9, 0.56], [0.7, 0.6]]; // [how hard, which side]
/** The wheels over the rails' joints, a hit each: a thud, a knock and the rail ringing, da-dum, da-dum; PAIRS times, no
 * two quite alike */
export function* trainWheels(sr: number, gain: number, r: Rng): Generator<void, [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>][]> {
	const hits: [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>][] = [], n = Math.round(0.93 * sr), m = Math.round(0.28 * sr);
	for (let h = 0; h < WHEELS * PAIRS; h++) {
		const [hard, side] = AXLES[h % WHEELS]!, knock = band(250, 1300, sr), tick = band(1500, 4200, sr), y = new Float32Array(m), g = hard * (0.85 + r() * 0.2) * 1.5;
		for (let i = 0; i < m; i++) {
			const t = i / sr;
			let v = Math.sin(2 * Math.PI * (62 + 40 * Math.exp(-t * 50)) * t) * Math.exp(-t * 26) + knock(noise(r)) * Math.exp(-t * 55) * 1.1 + tick(noise(r)) * Math.exp(-t * 120) * 0.7;
			for (const [hz, a] of [[812, 0.09], [1390, 0.06], [2240, 0.035]] as const) v += Math.sin(2 * Math.PI * hz * t) * Math.exp(-t * 20) * a;
			y[i] = v * Math.min(1, t / 0.002) * g;
		}
		const o: Out = { sr, n, L: new Float32Array(n), R: new Float32Array(n), r };
		put(o, y, 0, side);
		yield* space(o, 0.5, 0.35, 2500);
		hits.push([o.L, o.R].map((x) => x.map(chain(inside(sr), (v) => v * gain))) as [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>]);
	}
	return hits;
}

// (each gain as the five others' are: −23 LUFS, the train's with its wheels at 91 BPM, as it was heard)
export const OUTDOORS: SoundRecipes<'coyotes' | 'stream' | 'birds' | 'train'> = {
	coyotes: { make: coyotes, sr: 22050, loop: 24, gain: 0.1799, seed: 1181 },
	stream: { make: stream, sr: 32000, loop: 16, gain: 0.3548, seed: 1182 },
	birds: { make: birds, sr: 32000, loop: 22, gain: 0.2213, seed: 1183 },
	train: { make: train, sr: 22050, loop: 20, gain: 0.2541, seed: 1184 },
};
// The sounds END
