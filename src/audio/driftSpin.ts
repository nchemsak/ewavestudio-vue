// src/audio/driftSpin.ts
// Wave ↔ particle's Drops (the plan's item 39, picked by ear from an audition): runs of drops
// locked to the bars instead of at random times. A run starts every 1, 2 or 4 bars from Play's bar
// 1, or at each new chord (Length), and its Shape says how the drops fall in it:
// - Spin: a roulette wheel's ball, fast at first and slowing to rest before the next run (a ball
//   decelerating evenly past evenly spaced pockets: t = T(1 − √(1 − k/N)), 16 pockets a bar)
// - Bounce: a dropped ball: a drop on the bar line, then each bounce sooner and softer than the
//   last until it rests
// - Rise: Spin backwards, slow at first, then faster and louder, crowding into the next run
// The drops take turns left and right. Both engines lay each bar's drops as a gain envelope on
// Drift's grain gate (createParticleGate() in drift.ts), the same live and exported. Pure, unit-tested.

export const SPIN_SHAPES = ['spin', 'bounce', 'rise'] as const;
export type SpinShape = typeof SPIN_SHAPES[number];
export const SPIN_SHAPE_NAMES: Record<SpinShape, string> = { spin: 'Spin', bounce: 'Bounce', rise: 'Rise' };
export const clampSpinShape = (x: unknown): SpinShape => ((SPIN_SHAPES as readonly unknown[]).includes(x) ? (x as SpinShape) : 'spin');

// A run's length: bars, or 'chord' (from one new chord to the next)
export const SPIN_LENGTHS = [1, 2, 4, 'chord'] as const;
export type SpinLength = typeof SPIN_LENGTHS[number];
export const clampSpinLength = (x: unknown): SpinLength => ((SPIN_LENGTHS as readonly unknown[]).includes(x) ? (x as SpinLength) : 2);
export const spinLengthName = (l: SpinLength) => (l === 'chord' ? 'each chord' : l === 1 ? '1 bar' : `${l} bars`);

// A drop: 90 ms, in within 3 ms, then falling away (time constant 18 ms)
export const DROP_S = 0.09;
const DROP_ATTACK_S = 0.003;
// Spin's and Rise's pockets a bar; Bounce's first bounce (a share of the run) and how much sooner
// and softer each next one is; a bounce sooner than 20 ms is the ball at rest
const POCKETS_PER_BAR = 16;
const BOUNCE_FIRST = 0.2;
const BOUNCE_RATIO = 0.8;
const BOUNCE_REST_S = 0.02;
// How loud: on average as loud as Drops used to be (their random drops: about 0.45 of the plain
// chord's power, −3.4 dB), but a drop never more than SPIN_MAKEUP_MAX times the chord's level
export const SPIN_POWER = 0.45;
export const SPIN_MAKEUP_MAX = 4;
// The longest run (Drift's 8 bars)
const MAX_RUN_BARS = 8;

export type Drop = { at: number; side: number; level: number };

/** A run's drops over `bars` bars of `barS` seconds: when (from the run's start), which side, how loud */
export function spinDrops(shape: SpinShape, bars: number, barS: number): Drop[] {
	const T = bars * barS;
	const out: Drop[] = [];
	if (shape === 'bounce') {
		let t = 0, gap = BOUNCE_FIRST * T, level = 1;
		for (let k = 0; gap > BOUNCE_REST_S && t < 0.97 * T; k++, t += gap, gap *= BOUNCE_RATIO, level *= BOUNCE_RATIO) out.push({ at: t, side: k % 2, level });
		return out;
	}
	const N = Math.max(1, Math.round(POCKETS_PER_BAR * bars));
	for (let k = 0; k < N; k++) {
		if (shape === 'rise') out.push({ at: T * Math.sqrt(k / N), side: k % 2, level: 0.4 + 0.6 * (k / N) });
		else out.push({ at: T * (1 - Math.sqrt(1 - k / N)), side: k % 2, level: 1 });
	}
	return out;
}

/** A drop's envelope at `rate` */
export function dropShape(rate: number): Float32Array {
	const L = Math.max(2, Math.round(DROP_S * rate));
	const a = Math.max(1, Math.round(DROP_ATTACK_S * rate));
	return Float32Array.from({ length: L }, (_, i) => Math.exp(-i / (L / 5)) * Math.min(1, i / a));
}

/** The gain a run's drops get, so the run is on average as loud as SPIN_POWER (each side) */
export function spinMakeup(drops: readonly Drop[], runS: number, rate: number): number {
	const w = dropShape(rate);
	let e = 0;
	for (const x of w) e += x * x;
	let power = 0;
	for (const d of drops) power += d.level * d.level * e;
	power /= 2 * runS * rate; // two sides
	return power > 0 ? Math.min(SPIN_MAKEUP_MAX, Math.sqrt(SPIN_POWER / power)) : 1;
}

/**
 * Bar `pos` (0 = the first) of a run of `bars`: its two sides' envelopes from the bar's start,
 * a bar and a drop long (a drop starting near the bar's end rings on past it), 0..SPIN_MAKEUP_MAX.
 * Each drop is in the bar it starts in.
 */
export function spinBarEnvelopes(shape: SpinShape, bars: number, pos: number, barS: number, rate: number): [Float32Array, Float32Array] {
	const frames = Math.ceil((barS + DROP_S) * rate) + 1;
	const env: [Float32Array, Float32Array] = [new Float32Array(frames), new Float32Array(frames)];
	const drops = spinDrops(shape, bars, barS);
	const makeup = spinMakeup(drops, bars * barS, rate);
	const w = dropShape(rate);
	const from = pos * barS, to = (pos + 1) * barS;
	for (const d of drops) {
		if (d.at < from - 1e-9 || d.at >= to - 1e-9) continue;
		const a = Math.round((d.at - from) * rate);
		const e = env[d.side];
		for (let i = 0; i < w.length && a + i < frames; i++) e[a + i] += w[i] * d.level;
	}
	for (const e of env) for (let i = 0; i < frames; i++) e[i] = Math.min(1, e[i]) * makeup;
	return env;
}

/**
 * Whether a run starts on bar `bar` (Drift's bars from Play, 0 = the first): every `length` bars,
 * or ('chord') where the bar's chord (`chordKey`) differs from the bar before's; a progression
 * that holds one chord all through its `cycle` bars starts a run each time round. `fromPlay`:
 * bar 0 always starts one (live, and an export with its tail); false for a seamless loop, whose
 * bar 0 follows its last bar (bars before 0 are the loop's last ones).
 */
export function spinStarts(length: SpinLength, bar: number, chordKey?: (bar: number) => string, cycle = 4, fromPlay = true): boolean {
	if (fromPlay && bar === 0) return true;
	if (length !== 'chord') return ((bar % length) + length) % length === 0;
	if (!chordKey) return bar === 0;
	if (chordKey(bar) !== chordKey(bar - 1)) return true;
	const n = Math.max(1, cycle);
	if (((bar % n) + n) % n !== 0) return false;
	for (let k = 1; k < n; k++) if (chordKey(bar + k) !== chordKey(bar)) return false;
	return true; // one chord all round
}

/** The run bar `bar` is in: its first bar and how many bars it lasts (at most 8) */
export function spinRun(bar: number, starts: (bar: number) => boolean): { start: number; bars: number } {
	let start = bar;
	while (!starts(start) && bar - start < MAX_RUN_BARS - 1) start--;
	let bars = 1;
	while (bars < MAX_RUN_BARS && !starts(start + bars)) bars++;
	return { start, bars };
}

/** How many bars a seamless loop needs to hold whole runs (a chord's runs: Drift's own bars) */
export const spinCycleBars = (length: SpinLength, driftBars: number) => (length === 'chord' ? Math.max(1, driftBars) : length);
