import { describe, it, expect } from 'vitest';
import { drumHitShape, drumHitsForBar, drumRoll, drumRow, drumStepPlays, drumStepRepeats, everyBars, everyPlays, everyUsed, fitDrumRow, fitEvery, clampChance, hitPeaks, savedDrumRow, snapCurve, snapTrimOf, kWeighted, DRUM_DECAY_FADE, GHOST_VEL, SNAP_GAIN, SNAP_S, type DrumRow } from './drums';

const row = (on: number[], v = 1): DrumRow => drumRow(16, Array.from({ length: 16 }, (_, i) => on.includes(i)), Array(16).fill(v));

describe('a drum hit', () => {
	it('plays the whole recording at Tune 0 and Decay 100%, with a short fade', () => {
		const s = drumHitShape(0.4, 0, 1);
		expect(s.rate).toBe(1);
		expect(s.seconds).toBeCloseTo(0.4, 6);
		expect(s.fade).toBeLessThanOrEqual(0.005);
	});

	it('Tune plays it faster and higher, or slower and lower, as a sampler plays a key', () => {
		expect(drumHitShape(0.4, 12, 1).rate).toBeCloseTo(2, 6);
		expect(drumHitShape(0.4, 12, 1).seconds).toBeCloseTo(0.2, 6);
		expect(drumHitShape(0.4, -12, 1).seconds).toBeCloseTo(0.8, 6);
		expect(drumHitShape(0.4, 7, 1).rate).toBeCloseTo(2 ** (7 / 12), 6);
	});

	it('Decay plays that share of it, fading over its last part', () => {
		const s = drumHitShape(0.4, 0, 0.5);
		expect(s.seconds).toBeCloseTo(0.2, 6);
		expect(s.fade).toBeCloseTo(0.2 * DRUM_DECAY_FADE, 6);
	});

	it('keeps Tune and Decay within their ranges, and a missing one at its default', () => {
		expect(drumHitShape(0.4, 40, 1).rate).toBeCloseTo(2, 6);
		expect(drumHitShape(0.4, 0, 0).seconds).toBeCloseTo(0.4 * 0.05, 6);
		expect(drumHitShape(0.4, NaN, NaN).seconds).toBeCloseTo(0.4, 6);
	});

	it('Snap: the hit\'s first moment louder (+9.5 dB), falling smoothly back to its level by 30 ms', () => {
		const c = snapCurve(0.5, SNAP_S);
		expect(c[0]).toBeCloseTo(0.5 * SNAP_GAIN, 6);
		expect(20 * Math.log10(c[0] / 0.5)).toBeCloseTo(9.5, 1);
		expect(c[c.length - 1]).toBeCloseTo(0.5, 6); // the hit's own level carries on without a step
		for (let i = 1; i < c.length; i++) expect(c[i]).toBeLessThanOrEqual(c[i - 1]);
		// Most of it in the first 6 ms: two-thirds of the way down by a fifth of the curve
		expect(c[Math.round((c.length - 1) / 5)]).toBeLessThan(0.5 * (1 + (SNAP_GAIN - 1) * 0.4));
		// A shorter hit gets a shorter curve, still from SNAP_GAIN × to its level
		const short = snapCurve(1, 0.01, 16);
		expect(short[0]).toBeCloseTo(SNAP_GAIN, 6);
		expect(short[15]).toBeCloseTo(1, 6);
	});

	it('Snap evened (item 79): a snapped hit trimmed to be as loud as without, by its own amount', () => {
		// Hits of noise: a sharp one (most of it in the first milliseconds) and a long one
		let seed = 1;
		const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
		const sr = 44100;
		const hitOf = (tau: number, secs: number) => Float32Array.from({ length: Math.round(secs * sr) }, (_, i) => rnd() * Math.exp(-i / sr / tau));
		const sharp = hitOf(0.01, 0.2), long = hitOf(0.4, 1);
		// The energy as heard, with Snap's curve (× the trim) and without, as snapTrimOf() weighs it
		const energy = (x: Float32Array, gain: (t: number) => number) => {
			const k = kWeighted(x, sr), { seconds, fade } = drumHitShape(x.length / sr, 0, 1);
			let e = 0;
			for (let i = 0; i < k.length; i++) { const t = i / sr, f = t > seconds - fade ? (seconds - t) / fade : 1; e += (k[i]! * f * gain(t)) ** 2; }
			return e;
		};
		for (const x of [sharp, long]) {
			const trim = snapTrimOf(x, sr);
			expect(trim).toBeLessThan(1);
			const s = Math.min(SNAP_S, x.length / sr - 0.005 - 0.0001), end = Math.exp(-s / 0.006);
			const curve = (t: number) => trim * (t < s ? 1 + (SNAP_GAIN - 1) * Math.max(0, (Math.exp(-t / 0.006) - end) / (1 - end)) : 1);
			expect(10 * Math.log10(energy(x, curve) / energy(x, () => 1))).toBeCloseTo(0, 2);
		}
		// The sharp hit is trimmed more (Snap makes more of it louder)
		expect(snapTrimOf(sharp, sr)).toBeLessThan(snapTrimOf(long, sr));
		expect(20 * Math.log10(snapTrimOf(long, sr))).toBeGreaterThan(-1);
		// Decay shortens the hit: a larger share of it is snapped, so the trim is deeper
		expect(snapTrimOf(long, sr, 0, 0.1)).toBeLessThan(snapTrimOf(long, sr, 0, 1));
		// Nothing to snap: no trim; a blip (it plays 10 ms at the least), most of it snapped
		expect(snapTrimOf(new Float32Array(0), sr)).toBe(1);
		expect(snapTrimOf(Float32Array.from({ length: 40 }, () => 0.5), sr)).toBeLessThan(0.5);
	});
});

describe('a bar of drums', () => {
	it('is every row\'s steps that are on, in time order, at their velocity, swing delaying the second step of each pair', () => {
		const hits = drumHitsForBar([row([0, 8]), row([4], 0.5), row([1]), row([])], [false, false, false, false], 16, 10, 0.125, 0.5);
		expect(hits.map((h) => [h.slot, h.step, h.vel])).toEqual([[0, 0, 1], [2, 1, 1], [1, 4, 0.5], [0, 8, 1]]);
		expect(hits[0].time).toBe(10);
		expect(hits[1].time).toBeCloseTo(10 + 0.125 + 0.0625, 9); // step 2, swung half a step
		expect(hits[2].time).toBeCloseTo(10 + 4 * 0.125, 9);
	});

	it('leaves out a muted slot and a step at velocity 0', () => {
		const hits = drumHitsForBar([row([0]), row([0], 0), row([0]), row([0])], [false, false, true, false], 16, 0, 0.1, 0);
		expect(hits.map((h) => h.slot)).toEqual([0, 3]);
	});
});

// The plan's item 34: Repeats, Chance, Every and Ghost
describe('a step\'s variations', () => {
	const vary = (r: DrumRow, i: number, v: Partial<{ repeats: number; chance: number; every: DrumRow['every'][number]; ghost: boolean }>) => {
		if (v.repeats != null) r.repeats[i] = v.repeats;
		if (v.chance != null) r.chances[i] = v.chance;
		if (v.every != null) r.every[i] = v.every;
		if (v.ghost != null) r.ghosts[i] = v.ghost;
		return r;
	};

	it('a roll is fixed for a bar, a slot and a step, and spread evenly', () => {
		expect(drumRoll(3, 1, 4)).toBe(drumRoll(3, 1, 4));
		expect(drumRoll(3, 1, 4)).not.toBe(drumRoll(4, 1, 4));
		expect(drumRoll(3, 1, 4)).not.toBe(drumRoll(3, 2, 4));
		const rolls = Array.from({ length: 4000 }, (_, k) => drumRoll(k % 100, k % 4, Math.floor(k / 400)));
		expect(Math.min(...rolls)).toBeGreaterThanOrEqual(0);
		expect(Math.max(...rolls)).toBeLessThan(1);
		for (const p of [0.25, 0.5, 0.75]) {
			const share = rolls.filter((x) => x < p).length / rolls.length;
			expect(Math.abs(share - p)).toBeLessThan(0.03);
		}
	});

	it('Every: one bar of every 2 or 4, counted from the first (0)', () => {
		expect([0, 1, 2, 3, 4, 5, 6, 7].map((b) => everyPlays('all', b))).toEqual(Array(8).fill(true));
		expect([0, 1, 2, 3].map((b) => everyPlays('1/2', b))).toEqual([true, false, true, false]);
		expect([0, 1, 2, 3].map((b) => everyPlays('2/2', b))).toEqual([false, true, false, true]);
		expect([0, 1, 2, 3, 4, 5, 6, 7].map((b) => everyPlays('1/4', b))).toEqual([true, false, false, false, true, false, false, false]);
		expect([0, 1, 2, 3, 4, 5, 6, 7].map((b) => everyPlays('4/4', b))).toEqual([false, false, false, true, false, false, false, true]);
		// item 82's: a hit that stops for the 4th bar, a part that joins for the last two
		expect([0, 1, 2, 3, 4, 5, 6, 7].map((b) => everyPlays('1-3/4', b))).toEqual([true, true, true, false, true, true, true, false]);
		expect([0, 1, 2, 3, 4, 5, 6, 7].map((b) => everyPlays('3-4/4', b))).toEqual([false, false, true, true, false, false, true, true]);
	});

	it('Every\'s helpers (item 75): an unknown value plays every bar; a list fitted, saved only when used; its squares', () => {
		expect([0, 1, 2, 3].map((b) => everyPlays('3/7', b))).toEqual(Array(4).fill(true));
		expect(everyPlays(undefined, 3)).toBe(true);
		expect(fitEvery(['1/2', 'x', '4/4'], 4)).toEqual(['1/2', 'all', '4/4', 'all']);
		expect(fitEvery(undefined, 2)).toEqual(['all', 'all']);
		expect(everyUsed(['all', 'all'])).toBe(false);
		expect(everyUsed(undefined)).toBe(false);
		expect(everyUsed(['all', '2/2'])).toBe(true);
		expect(everyBars('all')).toBeNull();
		expect(everyBars('2/2')).toEqual([false, true]);
		expect(everyBars('4/4')).toEqual([false, false, false, true]);
		expect(everyBars('1-3/4')).toEqual([true, true, true, false]);
		expect(everyBars('3-4/4')).toEqual([false, false, true, true]);
	});

	it('Chance plays about that share of bars; a ghost half of them, at 30 %', () => {
		const half = vary(row([2]), 2, { chance: 50 });
		const plays = Array.from({ length: 400 }, (_, b) => drumStepPlays(half, 2, 1, b)).filter(Boolean).length;
		expect(Math.abs(plays / 400 - 0.5)).toBeLessThan(0.08);
		const quarter = vary(row([2]), 2, { chance: 25 });
		expect(Math.abs(Array.from({ length: 400 }, (_, b) => drumStepPlays(quarter, 2, 1, b)).filter(Boolean).length / 400 - 0.25)).toBeLessThan(0.08);
		// A ghost plays half the time whatever its own chance, softly; its own velocity is kept
		const ghost = vary(row([2], 0.9), 2, { ghost: true, chance: 100 });
		const ghostPlays = Array.from({ length: 400 }, (_, b) => drumStepPlays(ghost, 2, 1, b)).filter(Boolean).length;
		expect(Math.abs(ghostPlays / 400 - 0.5)).toBeLessThan(0.08);
		expect(drumStepRepeats(ghost, 2, 0, 1)[0].vel).toBe(GHOST_VEL);
		expect(ghost.velocities[2]).toBe(0.9);
		// Every first, then the chance: a step on bar 4 of 4 never plays on the other bars
		const fill = vary(row([2]), 2, { every: '4/4', chance: 50 });
		expect(Array.from({ length: 40 }, (_, b) => b).filter((b) => drumStepPlays(fill, 2, 0, b)).every((b) => b % 4 === 3)).toBe(true);
	});

	it('Repeats: evenly from the step to the next (swing included), each lasting until the next', () => {
		const r = vary(row([1]), 1, { repeats: 3 });
		const hits = drumHitsForBar([r, row([]), row([]), row([])], [false, false, false, false], 16, 0, 0.12, 0.5);
		// Step 2 is swung half a step late, and lasts until step 3: 0.06 s
		expect(hits.map((h) => +h.time.toFixed(4))).toEqual([0.18, 0.2, 0.22]);
		expect(hits.every((h) => Math.abs(h.len - 0.02) < 1e-9)).toBe(true);
		expect(hits.every((h) => h.vel === 1 && h.step === 1)).toBe(true);
	});

	it('a bar\'s hits follow its number: Every, Chance and Ghost, the same however often asked', () => {
		const rows = [vary(row([0]), 0, { every: '2/2' }), vary(row([4]), 4, { chance: 50 }), vary(row([8]), 8, { ghost: true }), row([12])];
		const bars = [0, 1, 2, 3, 4, 5].map((b) => drumHitsForBar(rows, [false, false, false, false], 16, 0, 0.1, 0, b));
		expect(bars.map((h) => h.some((x) => x.slot === 0))).toEqual([false, true, false, true, false, true]);
		expect(bars.every((h) => h.some((x) => x.slot === 3))).toBe(true);
		expect(bars.map((h) => h.some((x) => x.slot === 1))).toEqual([0, 1, 2, 3, 4, 5].map((b) => drumRoll(b, 1, 4) < 0.5));
		expect(drumHitsForBar(rows, [false, false, false, false], 16, 0, 0.1, 0, 3)).toEqual(drumHitsForBar(rows, [false, false, false, false], 16, 0, 0.1, 0, 3));
	});

	it('a saved row: its lists fitted and kept in range; only the lists in use are saved', () => {
		const r = fitDrumRow({ steps: [true], velocities: [2], repeats: [9, 0, 2.6], chances: [60, 'x', 20], every: ['4/4', '3/4'], ghosts: [true, 1] }, 4);
		expect(r.velocities).toEqual([1, 1, 1, 1]);
		expect(r.repeats).toEqual([4, 1, 3, 1]);
		expect(r.chances).toEqual([50, 100, 25, 100]);
		expect(r.every).toEqual(['4/4', 'all', 'all', 'all']);
		expect(r.ghosts).toEqual([true, false, false, false]);
		expect([clampChance(80), clampChance(100), clampChance(-5)]).toEqual([75, 100, 25]);
		// An older row (steps and velocities only) has none
		expect(fitDrumRow({ steps: [true], velocities: [0.5] }, 2)).toEqual({ ...drumRow(2, [true], [0.5]) });
		expect(Object.keys(savedDrumRow(drumRow(4)))).toEqual(['steps', 'velocities']);
		expect(Object.keys(savedDrumRow(r))).toEqual(['steps', 'velocities', 'repeats', 'chances', 'every', 'ghosts']);
		expect(fitDrumRow(savedDrumRow(r), 4)).toEqual(r);
	});

	it('a hit\'s picture: the part a slot plays, in columns, its fade drawn in', () => {
		const x = Float32Array.from({ length: 1000 }, (_, i) => Math.sin(i / 3) * Math.exp(-i / 300));
		const full = hitPeaks(x, 1000, 0, 1, 10);
		expect(full).toHaveLength(10);
		expect(full[0]).toBeCloseTo(1, 1);
		expect(full[9]).toBeLessThan(full[0]);
		// Half its Decay: the first half, fading out at its end
		const half = hitPeaks(x, 1000, 0, 0.5, 10);
		expect(half[9]).toBeLessThan(0.15);
		expect(hitPeaks(new Float32Array(0), 1000)).toEqual([]);
	});
});
