import { describe, it, expect } from 'vitest';
import { bassBarPlan, bassBarPower, bassNoteFromHit, bassNoteShape, bassNotesForBar, bassPlan, bassQ, playBassNote, stepOffset, type BassPattern } from './bass';
import { BASS_DEFAULTS } from '../lib/machines/bass';

function pattern(n: number, on: number[], extra: Partial<Record<'accents' | 'slides' | 'ties', number[]>> = {}): BassPattern {
	const set = (list: number[] = []) => Array.from({ length: n }, (_, i) => list.includes(i));
	return {
		steps: set(on), pitches: Array.from({ length: n }, (_, i) => 50 + i), velocities: Array(n).fill(1),
		accents: set(extra.accents), slides: set(extra.slides), ties: set(extra.ties),
	};
}

describe('bassPlan: what the steps play', () => {
	it('a note on every step that is on, one step long', () => {
		const plan = bassPlan(pattern(8, [0, 3, 5]), 8);
		expect(plan.map((h) => h?.step ?? null)).toEqual([0, null, null, 3, null, 5, null, null]);
		expect(plan[3]).toMatchObject({ freq: 53, steps: 1, glides: [] });
	});

	it('Slide glides into the next step, which does not start again', () => {
		const plan = bassPlan(pattern(8, [0, 1, 4], { slides: [0] }), 8);
		expect(plan[1]).toBeNull();
		expect(plan[0]).toMatchObject({ steps: 2, glides: [{ at: 1, freq: 51 }] });
		expect(plan[4]).toMatchObject({ steps: 1 });
	});

	it('Slide into a step that is off does nothing', () => {
		expect(bassPlan(pattern(8, [0, 4], { slides: [0] }), 8)[0]).toMatchObject({ steps: 1, glides: [] });
	});

	it('Tie holds through the next step, on or off, at the same pitch', () => {
		const plan = bassPlan(pattern(8, [0, 1], { ties: [0] }), 8);
		expect(plan[0]).toMatchObject({ steps: 2, glides: [] });
		expect(plan[1]).toBeNull();
		expect(bassPlan(pattern(8, [2], { ties: [2] }), 8)[2]).toMatchObject({ steps: 2 });
	});

	it('slides and ties chain, and carry round the end of the bar', () => {
		const plan = bassPlan(pattern(8, [6, 7, 0, 3], { slides: [6, 7], ties: [0] }), 8);
		expect(plan[6]).toMatchObject({ steps: 4, glides: [{ at: 1, freq: 57 }, { at: 2, freq: 50 }] });
		expect(plan[7]).toBeNull();
		expect(plan[0]).toBeNull();
		expect(plan[3]).toMatchObject({ steps: 1 });
	});

	it('Tie wins over Slide on one step; accents and velocities ride along', () => {
		const p = pattern(4, [0, 1], { slides: [0], ties: [0], accents: [0] });
		p.velocities[0] = 0.5;
		expect(bassPlan(p, 4)[0]).toMatchObject({ steps: 2, glides: [], accent: true, vel: 0.5 });
	});

	it('a bar tied all the way round still starts on its first step', () => {
		const plan = bassPlan(pattern(4, [1, 2], { ties: [0, 1, 2, 3] }), 4);
		expect(plan.filter(Boolean)).toHaveLength(1);
		expect(plan[1]).toMatchObject({ steps: 4 });
	});
});

describe('Every on Bass\'s steps (item 75)', () => {
	it('a step plays only in the bars it names; a tie or slide into a step left out ends there', () => {
		const p = { ...pattern(8, [0, 1, 6], { slides: [0] }), every: ['all', '1/2', 'all', 'all', 'all', 'all', '4/4', 'all'] as BassPattern['every'] };
		// bar 1 (0): the slide into step 2 glides, step 7 out
		expect(bassBarPlan(p, 8, 0).map((h) => h?.step ?? null)).toEqual([0, null, null, null, null, null, null, null]);
		expect(bassBarPlan(p, 8, 0)[0]).toMatchObject({ steps: 2 });
		// bar 2: step 2 out, so step 1 is one step long
		expect(bassBarPlan(p, 8, 1)[0]).toMatchObject({ steps: 1, glides: [] });
		// bar 4: step 7, the turn before the loop repeats
		expect(bassBarPlan(p, 8, 3)[6]).toMatchObject({ step: 6 });
		// without Every, the plan as ever
		expect(bassBarPlan(pattern(8, [0, 3]), 8, 5)).toEqual(bassPlan(pattern(8, [0, 3]), 8));
	});
	it('the notes of a bar follow it', () => {
		const p = { ...pattern(4, [0, 2]), every: ['all', 'all', '2/2', 'all'] as BassPattern['every'] };
		expect(bassNotesForBar(p, 4, 0, 0.1, 0, 1, 0)).toHaveLength(1);
		expect(bassNotesForBar(p, 4, 0, 0.1, 0, 1, 1)).toHaveLength(2);
	});
});

describe('timing', () => {
	it('stepOffset counts swing on the swung steps', () => {
		expect(stepOffset(0, 1, 0.1, 0.5)).toBeCloseTo(0.15);
		expect(stepOffset(1, 1, 0.1, 0.5)).toBeCloseTo(0.05);
		expect(stepOffset(0, 2, 0.1, 0.5)).toBeCloseTo(0.2);
	});

	it('a held note holds until its last step starts, and glides there', () => {
		const p = pattern(8, [0, 1, 2], { slides: [0], ties: [1] });
		const [note] = bassNotesForBar(p, 8, 10, 0.125, 0, 0.5);
		expect(note).toMatchObject({ time: 10, freq: 50, amp: 0.5, holdUntil: 10.25 });
		expect(note.glides).toEqual([{ time: 10.125, freq: 51 }]);
	});

	it('bassNoteFromHit: loudness is velocity × level, at most 1', () => {
		const hit = bassPlan(pattern(4, [0]), 4)[0]!;
		expect(bassNoteFromHit({ ...hit, vel: 0.5 }, 0, 0.1, 0, 0.8).amp).toBeCloseTo(0.4);
	});
});

describe('the note', () => {
	it('Accent is louder, opens the filter further and closes it sooner', () => {
		const plain = bassNoteShape(BASS_DEFAULTS, { time: 0 });
		const acc = bassNoteShape(BASS_DEFAULTS, { time: 0, accent: true });
		expect(acc.peak).toBeGreaterThan(plain.peak);
		expect(acc.envOct).toBeGreaterThan(plain.envOct);
		expect(acc.envTc).toBeLessThan(plain.envTc);
	});

	it('a held note ends Decay × 1.6 after its hold', () => {
		const s = bassNoteShape({ ...BASS_DEFAULTS, decayMs: 500 }, { time: 1, holdUntil: 2 });
		expect(s.hold).toBe(2);
		expect(s.end).toBeCloseTo(2.8);
	});

	// Item 109 (the maintainer's note 18 after PR 229): a tie made the bass much louder
	it('a held note settles to half its peak, as quickly as it dies away; one that isn\'t held has its peak', () => {
		const v = { ...BASS_DEFAULTS, decayMs: 300 }, at = (s: number) => bassNoteShape(v, { time: 1, holdUntil: 1 + s }).held;
		expect(bassNoteShape(v, { time: 1 }).held).toBe(1);
		expect(at(0.103)).toBeCloseTo(0.5 + 0.5 / Math.E); // (a third of Decay after the attack)
		expect(at(0.3)).toBeLessThan(at(0.103));
		expect(at(4)).toBeCloseTo(0.5);
	});

	// What both engines play: the level's own automation
	it('tied, its level eases to half and dies away from there; untied, it dies away from its peak at once', () => {
		const level = (holdUntil?: number) => {
			const gains: { calls: [string, number, number][] }[] = [];
			const param = () => {
				const calls: [string, number, number][] = [], does = (name: string) => (v: number, t: number) => { calls.push([name, v, t]); };
				return { calls, value: 0, setValueAtTime: does('set'), linearRampToValueAtTime: does('line'), setTargetAtTime: does('to'), cancelScheduledValues() {}, cancelAndHoldAtTime() {} };
			};
			const node = (more = {}) => ({ connect: (to: unknown) => to, disconnect() {}, start() {}, stop() {}, addEventListener() {}, ...more });
			const ctx: any = {
				currentTime: 0, sampleRate: 48000,
				createGain: () => { const gain = param(); gains.push(gain); return node({ gain }); },
				createOscillator: () => node({ frequency: param(), detune: param() }),
				createBiquadFilter: () => node({ frequency: param(), detune: param(), Q: param() }),
			};
			playBassNote({ ...BASS_DEFAULTS, decayMs: 300 }, { time: 1, freq: 55, amp: 1, glides: [], holdUntil } as any, { ctx, out: [node() as any] });
			return gains.find((g) => g.calls.some(([name]) => name === 'line'))!.calls.map(([name, v, t]) => [name, +v.toFixed(3), +t.toFixed(3)]);
		};
		const end = (t: number) => +(t + 0.48).toFixed(3);
		expect(level()).toEqual([['set', 0, 1], ['line', 0.5, 1.003], ['set', 0.5, 1.003], ['to', 0, 1.003], ['set', expect.closeTo(0.005, 2), end(0.993)], ['line', 0, end(1.003)]]);
		expect(level(2)).toEqual([['set', 0, 1], ['line', 0.5, 1.003], ['to', 0.25, 1.003], ['set', 0.25, 2], ['to', 0, 2], ['set', expect.closeTo(0.002, 2), end(1.99)], ['line', 0, end(2)]]);
	});

	it('resonance maps to a rising Q', () => {
		expect(bassQ(0)).toBeCloseTo(0.7);
		expect(bassQ(1)).toBeGreaterThan(bassQ(0.5));
	});
});

describe('how loud a bar is (item 88)', () => {
	const db = (x: number) => 10 * Math.log10(x);
	const line = (on: (i: number) => boolean, vel = 1, tied = false): BassPattern => ({
		steps: Array.from({ length: 16 }, (_, i) => on(i)), velocities: Array(16).fill(vel), pitches: Array(16).fill(55),
		accents: Array(16).fill(false), slides: Array(16).fill(false), ties: Array.from({ length: 16 }, (_, i) => tied && i < 15),
	});
	const power = (p: BassPattern, v = BASS_DEFAULTS, settles?: number) => bassBarPower(v, p, 16, 0.125, settles);

	it('a note held all bar is as loud as its level; short ones are far under it, the shorter the more', () => {
		const held = power(line((i) => i === 0, 1, true));
		// (a level of 0.5, settling to half of it)
		expect(db(held)).toBeGreaterThan(db(0.25) - 6);
		expect(db(held)).toBeLessThan(db(0.25) - 4.5);
		const two = (decayMs: number) => power(line((i) => i % 8 === 0), { ...BASS_DEFAULTS, decayMs });
		expect(db(held / two(260))).toBeGreaterThan(4);
		expect(two(80)).toBeLessThan(two(260));
		expect(power(line((i) => i % 4 === 0))).toBeGreaterThan(two(260));
	});

	// Item 109: what the maintainer heard. Held at its peak it was 5 to 10 dB over the same pads untied
	it('four pads tied are about as loud as the four untied', () => {
		for (const decayMs of [120, 260, 600, 1500]) {
			const four = (tied: boolean): BassPattern => ({ ...line((i) => i < 4), ties: Array.from({ length: 16 }, (_, i) => tied && i < 3) });
			const v = { ...BASS_DEFAULTS, decayMs }, over = db(power(four(true), v) / power(four(false), v));
			expect(over, `Decay ${decayMs}`).toBeGreaterThan(-5);
			expect(over, `Decay ${decayMs}`).toBeLessThan(2);
		}
	});

	it('goes with the velocity, an accent, and no louder than its next note lets it', () => {
		expect(db(power(line(() => true)) / power(line(() => true, 0.5)))).toBeCloseTo(6.02, 1);
		const accented = { ...line((i) => i === 0), accents: Array(16).fill(true) };
		expect(power(accented)).toBeGreaterThan(power(line((i) => i === 0)));
		// a long decay on every step: cut by the next, so never over one held at its peak
		expect(power(line(() => true), { ...BASS_DEFAULTS, decayMs: 2000 })).toBeLessThanOrEqual(power(line((i) => i === 0, 1, true), BASS_DEFAULTS, 1) * 1.001);
		expect(power(line(() => false))).toBe(0);
	});
});
