import { describe, expect, it } from 'vitest';
import { applyChop, chopActive, chopMoves, chopSnapshot, CHOP_DEFAULTS, createChop, resetChop, stepIn, CHOP_EVERY, CHOP_CUTS, cutsOffered } from './chop';

describe('Chop\'s settings', () => {
	it('start off; switched on, Scatter and a roll every 4 bars at full depth', () => {
		const c = createChop();
		expect(chopSnapshot(c)).toEqual({ enabled: false, cut: 'scatter', fill: 'roll', every: 4, depth: 1 });
		expect(chopActive(c)).toBe(false);
		c.enabled = true;
		expect(chopActive(c)).toBe(true);
	});

	it('change nothing with no Cut and no Fill, or at no Depth', () => {
		const c = createChop();
		c.enabled = true;
		Object.assign(c, { cut: 'off', fill: 'off' });
		expect(chopActive(c)).toBe(false);
		Object.assign(c, { fill: 'stop', depth: 0 });
		expect(chopActive(c)).toBe(false);
		c.depth = 0.1;
		expect(chopActive(c)).toBe(true);
	});

	it('the Cut list has what repeats, then Trance; not the two plain gates (item 115), but it shows a project\'s own', () => {
		expect(cutsOffered('off')).toEqual(['off', 'skip', 'spread', 'scatter', 'trance']);
		for (const cut of ['1/16', '1/8'] as const) {
			expect(cutsOffered(cut).filter((c) => !cutsOffered('off').includes(c))).toEqual([cut]);
			const c = createChop();
			applyChop(c, { enabled: true, cut }); // a project saved with one still has it
			expect(c.cut).toBe(cut);
		}
	});

	it('load what\'s valid, and the defaults for the rest', () => {
		const c = createChop();
		applyChop(c, { enabled: true, cut: 'trance', fill: 'spin', every: 8, depth: 0.4 });
		expect(chopSnapshot(c)).toEqual({ enabled: true, cut: 'trance', fill: 'spin', every: 8, depth: 0.4 });
		applyChop(c, { enabled: 'yes', cut: '1/32', fill: 7, every: 3, depth: 4 });
		expect(chopSnapshot(c)).toEqual({ ...CHOP_DEFAULTS, depth: 1 });
		applyChop(c, null);
		expect(chopSnapshot(c)).toEqual(CHOP_DEFAULTS);
		Object.assign(c, { enabled: true, depth: 0.2 });
		resetChop(c);
		expect(chopSnapshot(c)).toEqual(CHOP_DEFAULTS);
	});

	it('step round their lists: Every\'s fifth step At change (item 75), then 1 again', () => {
		expect(stepIn(CHOP_EVERY, 8, 1)).toBe('change');
		expect(stepIn(CHOP_EVERY, 'change', 1)).toBe(1);
		expect(stepIn(CHOP_EVERY, 1, -1)).toBe('change');
		expect(stepIn(cutsOffered('off'), 'scatter', 1)).toBe('trance');
	});

	it('save and load At change as its word (item 75)', () => {
		const c = createChop();
		applyChop(c, { enabled: true, cut: '1/8', fill: 'stop', every: 'change', depth: 0.5 });
		expect(chopSnapshot(c)).toEqual({ enabled: true, cut: '1/8', fill: 'stop', every: 'change', depth: 0.5 });
		expect(JSON.parse(JSON.stringify(chopSnapshot(c))).every).toBe('change');
	});
});

describe('Chop in the song (item 75): a bar\'s Cut and Fill', () => {
	const set = { cut: 'trance', fill: 'roll', every: 4 } as const;
	it('as set with the Chain off, or in a bar Chop plays in', () => {
		expect(chopMoves(set)).toEqual({ cut: 'trance', fill: 'roll', every: 4 });
		expect(chopMoves(set, null)).toEqual({ cut: 'trance', fill: 'roll', every: 4 });
		expect(chopMoves(set, { on: true, change: true })).toEqual({ cut: 'trance', fill: 'roll', every: 4 });
	});
	it('nothing in a cell that isn\'t marked while others are', () => {
		expect(chopMoves(set, { on: false, change: true })).toEqual({ cut: 'off', fill: 'off', every: 1 });
		expect(chopMoves({ ...set, every: 'change' }, { on: false, change: true })).toEqual({ cut: 'off', fill: 'off', every: 1 });
	});
	it('At change: the fill on a bar that ends a change, the Cut everywhere; no fill with the Chain off', () => {
		const at = { ...set, every: 'change' } as const;
		expect(chopMoves(at, { on: true, change: true })).toEqual({ cut: 'trance', fill: 'roll', every: 1 });
		expect(chopMoves(at, { on: true, change: false })).toEqual({ cut: 'trance', fill: 'off', every: 1 });
		expect(chopMoves(at, null)).toEqual({ cut: 'trance', fill: 'off', every: 1 });
	});
});
