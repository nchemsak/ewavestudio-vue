import { describe, expect, it } from 'vitest';
import { clampSpinLength, clampSpinShape, DROP_S, spinBarEnvelopes, spinCycleBars, spinDrops, SPIN_MAKEUP_MAX, SPIN_POWER, spinRun, spinStarts } from './driftSpin';

const BAR = 2; // a bar at 120 BPM
const RATE = 8000;
const gaps = (at: number[]) => at.slice(1).map((t, i) => t - at[i]);

describe('Drift\'s Drops: runs on the bars (item 39)', () => {
	it('Spin: 16 drops a bar, fast at first and slowing, all inside the run, left and right in turn', () => {
		for (const bars of [1, 2, 4]) {
			const d = spinDrops('spin', bars, BAR);
			expect(d).toHaveLength(16 * bars);
			expect(d[0].at).toBe(0);
			expect(d[d.length - 1].at).toBeLessThan(bars * BAR);
			const g = gaps(d.map((x) => x.at));
			for (let i = 1; i < g.length; i++) expect(g[i]).toBeGreaterThan(g[i - 1]);
			expect(d.map((x) => x.side).slice(0, 4)).toEqual([0, 1, 0, 1]);
			expect(d.every((x) => x.level === 1)).toBe(true);
		}
		// Over 2 bars: three quarters of the drops in the first bar
		expect(spinDrops('spin', 2, BAR).filter((x) => x.at < BAR)).toHaveLength(24);
	});

	it('Bounce: a drop on the bar line, then each bounce sooner and softer, until it rests', () => {
		const d = spinDrops('bounce', 2, BAR);
		expect(d[0]).toEqual({ at: 0, side: 0, level: 1 });
		const g = gaps(d.map((x) => x.at));
		expect(g[0]).toBeCloseTo(0.2 * 2 * BAR);
		for (let i = 1; i < g.length; i++) expect(g[i]).toBeCloseTo(0.8 * g[i - 1]);
		for (let i = 1; i < d.length; i++) expect(d[i].level).toBeCloseTo(0.8 * d[i - 1].level);
		expect(d[d.length - 1].at).toBeLessThan(2 * BAR);
	});

	it('Rise: slow at first, then faster and louder', () => {
		const d = spinDrops('rise', 1, BAR);
		const g = gaps(d.map((x) => x.at));
		for (let i = 1; i < g.length; i++) expect(g[i]).toBeLessThan(g[i - 1]);
		for (let i = 1; i < d.length; i++) expect(d[i].level).toBeGreaterThan(d[i - 1].level);
		expect(d[0].level).toBeCloseTo(0.4);
	});

	it('a run\'s bars hold its drops, each in the bar it starts in, as loud on average as Drops were', () => {
		for (const shape of ['spin', 'bounce', 'rise'] as const) {
			const bars = 2;
			const envs = [0, 1].map((pos) => spinBarEnvelopes(shape, bars, pos, BAR, RATE));
			const frames = Math.ceil((BAR + DROP_S) * RATE) + 1;
			for (const e of envs) for (const side of e) {
				expect(side).toHaveLength(frames);
				expect(Math.max(...side)).toBeLessThanOrEqual(SPIN_MAKEUP_MAX + 1e-6);
			}
			// both sides' power over the run, the bars laid end to end (a drop ringing past its bar
			// onto the next's start)
			const run = [0, 1].map(() => new Float32Array(bars * BAR * RATE + frames));
			envs.forEach((e, pos) => e.forEach((side, ch) => side.forEach((x, i) => { run[ch][pos * BAR * RATE + i] += x; })));
			let p = 0;
			for (const side of run) for (const x of side) p += x * x;
			const power = p / (2 * bars * BAR * RATE);
			// Spin as loud on average as Drops were; Rise, whose first drops are softer, as near as
			// the cap on a drop's level lets it (about 3 dB under); Bounce's bounces die away, so it's
			// mostly quiet, but its first drop is at the cap, as loud as Spin's drops
			if (shape === 'spin') expect(power, shape).toBeCloseTo(SPIN_POWER, 1);
			if (shape === 'rise') {
				expect(power, shape).toBeLessThan(SPIN_POWER);
				expect(power, shape).toBeGreaterThan(SPIN_POWER / 2.5);
			}
		}
		const peak = (shape: 'spin' | 'bounce') => Math.max(...spinBarEnvelopes(shape, 2, 0, BAR, RATE)[0]);
		expect(peak('bounce')).toBeGreaterThanOrEqual(peak('spin'));
		// Spin over 2 bars: the first bar busier than the second
		const busy = (pos: number) => spinBarEnvelopes('spin', 2, pos, BAR, RATE)[0].filter((x) => x > 0.01).length;
		expect(busy(0)).toBeGreaterThan(2 * busy(1));
	});

	it('a run starts every 1, 2 or 4 bars from Play\'s bar 1', () => {
		const starts = (l: 1 | 2 | 4) => [0, 1, 2, 3, 4, 5, 6, 7].filter((b) => spinStarts(l, b));
		expect(starts(1)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
		expect(starts(2)).toEqual([0, 2, 4, 6]);
		expect(starts(4)).toEqual([0, 4]);
		expect(spinRun(5, (b) => spinStarts(4, b))).toEqual({ start: 4, bars: 4 });
		expect(spinRun(3, (b) => spinStarts(2, b))).toEqual({ start: 2, bars: 2 });
	});

	it('Chord: a run at each new chord; one chord held all round starts one each time round', () => {
		const prog = ['Am', 'Am', 'C', 'G'];
		const key = (b: number) => prog[((b % 4) + 4) % 4];
		expect([0, 1, 2, 3, 4, 5, 6, 7].filter((b) => spinStarts('chord', b, key, 4))).toEqual([0, 2, 3, 4, 6, 7]);
		expect(spinRun(1, (b) => spinStarts('chord', b, key, 4))).toEqual({ start: 0, bars: 2 });
		const hold = () => 'Am';
		expect([0, 1, 2, 3, 4, 5, 6, 7].filter((b) => spinStarts('chord', b, hold, 4))).toEqual([0, 4]);
		// A seamless loop: its bar 0 follows its last, so G → Am starts one there, Am → Am wouldn't
		expect(spinStarts('chord', 0, key, 4, false)).toBe(true);
		const amAtEnd = (b: number) => ['Am', 'C', 'G', 'Am'][((b % 4) + 4) % 4];
		expect(spinStarts('chord', 0, amAtEnd, 4, false)).toBe(false);
		expect(spinRun(0, (b) => spinStarts('chord', b, amAtEnd, 4, false))).toEqual({ start: -1, bars: 2 });
	});

	it('the choices are saved as they are, anything else is Spin over 2 bars', () => {
		expect(clampSpinShape('bounce')).toBe('bounce');
		expect(clampSpinShape('roll')).toBe('spin');
		expect(clampSpinLength(4)).toBe(4);
		expect(clampSpinLength('chord')).toBe('chord');
		expect(clampSpinLength(3)).toBe(2);
		expect(spinCycleBars('chord', 8)).toBe(8);
		expect(spinCycleBars(2, 8)).toBe(2);
	});
});
