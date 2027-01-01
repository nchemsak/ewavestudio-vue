import { describe, expect, it } from 'vitest';
import { layPump, pumpEvents, pumpHits, pumpRise, pumps, type PumpEvent } from './pump';
import { drumRow } from './drums';

const four = drumRow(16, Array.from({ length: 16 }, (_, i) => i % 4 === 0));
const STEP = 0.125;
/** The level `s` seconds after a step's start, along its straight lines */
function levelAt(events: readonly PumpEvent[], s: number) {
	let at = -1, v = 1;
	for (const e of events) {
		if (e.at > s) return e.set ? v : v + ((e.v - v) * (s - at)) / (e.at - at);
		at = e.at; v = e.v;
	}
	return v;
}

describe('Pump (item 105)', () => {
	it('needs its switch and an Amount', () => {
		expect([undefined, { enabled: false, amount: 1 }, { enabled: true, amount: 0 }, { enabled: true, amount: 0.3 }].map(pumps)).toEqual([false, false, false, true]);
	});

	it('dips by Amount on a kick, and is back, always rising, before the next', () => {
		const e = pumpEvents({ enabled: true, amount: 0.8 }, 4, 16, STEP, 0, pumpHits(four, 16));
		expect(e[0]).toEqual({ at: 0, v: 1, set: true });
		expect(e[1].v).toBeCloseTo(0.2);
		expect(e[1].at).toBeLessThan(0.006);
		for (let i = 2; i < e.length; i++) { expect(e[i].v).toBeGreaterThan(e[i - 1].v); expect(e[i].at).toBeGreaterThan(e[i - 1].at); }
		expect(e.at(-1)!.v).toBeCloseTo(1);
		expect(e.at(-1)!.at).toBeLessThan(4 * STEP);
		// Steady, the maintainer's pick: a third of the dip back halfway there
		expect(pumpRise(0.5)).toBeCloseTo(0.33, 2);
		expect(levelAt(e, 0.5 * e.at(-1)!.at)).toBeCloseTo(0.2 + 0.8 * 0.33, 1);
	});

	it('kicks close together: back before the next one, however close', () => {
		const hits = pumpHits(drumRow(16, [true, true, true]), 16);
		for (const i of [0, 1]) expect(pumpEvents({ enabled: true, amount: 1 }, i, 16, STEP, 0, hits).at(-1)!.at).toBeLessThan(STEP);
		// With swing too: an off-beat's kick is late, and so is its dip
		const swung = pumpEvents({ enabled: true, amount: 1 }, 1, 16, STEP, 0.5, hits);
		expect(swung[0].at).toBeGreaterThan(0.01);
		expect(swung.at(-1)!.at).toBeLessThan(STEP);
	});

	it('does nothing where no kick hits, with none in the pattern, or off', () => {
		const on = { enabled: true, amount: 1 };
		expect(pumpEvents(on, 1, 16, STEP, 0, pumpHits(four, 16))).toEqual([]);
		expect(pumpHits(undefined, 16).some(Boolean)).toBe(false);
		expect(pumpEvents(on, 0, 16, STEP, 0, pumpHits(undefined, 16))).toEqual([]);
		expect(pumpEvents({ enabled: false, amount: 1 }, 0, 16, STEP, 0, pumpHits(four, 16))).toEqual([]);
	});

	it('follows the kick\'s Every, so a bar the kick leaves out doesn\'t pump', () => {
		const row = { ...drumRow(16, [true]), every: ['1/2', ...Array(15).fill('all')] } as any;
		expect([0, 1, 2, 3].map((bar) => pumpHits(row, 16, bar)[0])).toEqual([true, false, true, false]);
	});

	it('is laid in time order, never behind what\'s there: 0 is at rest, -1 silent', () => {
		const calls: [string, number, number][] = [];
		const param = { setValueAtTime: (v: number, t: number) => calls.push(['set', v, t]), linearRampToValueAtTime: (v: number, t: number) => calls.push(['ramp', v, t]) } as any;
		const e = pumpEvents({ enabled: true, amount: 1 }, 0, 16, STEP, 0, pumpHits(four, 16));
		const last = layPump(param, 2, e, 0);
		expect(calls[0]).toEqual(['set', 0, 2]);
		expect(calls[1][1]).toBeCloseTo(-1);
		expect(last).toBeCloseTo(2 + e.at(-1)!.at);
		const n = calls.length;
		layPump(param, 2, e, last); // the same step again: already there
		expect(calls).toHaveLength(n);
	});
});
