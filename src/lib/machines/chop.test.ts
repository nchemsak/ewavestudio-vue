import { describe, expect, it } from 'vitest';
import { applyChop, chopActive, chopSnapshot, CHOP_DEFAULTS, createChop, resetChop, stepIn, CHOP_EVERY, CHOP_CUTS } from './chop';

describe('Chop\'s settings', () => {
	it('start off; switched on, 1/16 and a roll every 4 bars at full depth', () => {
		const c = createChop();
		expect(chopSnapshot(c)).toEqual({ enabled: false, cut: '1/16', fill: 'roll', every: 4, depth: 1 });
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

	it('step round their lists', () => {
		expect(stepIn(CHOP_EVERY, 8, 1)).toBe(1);
		expect(stepIn(CHOP_EVERY, 1, -1)).toBe(8);
		expect(stepIn(CHOP_CUTS, '1/16', 1)).toBe('1/8');
	});
});
