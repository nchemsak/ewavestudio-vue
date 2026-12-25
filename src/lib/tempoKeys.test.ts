import { describe, it, expect } from 'vitest';
import {
	holdDelay, HOLD_START, HOLD_FIRST, HOLD_FASTEST, dragTempo, DRAG_PX, SWING_STEPS,
	COMMON_TEMPOS, tempoName, dialAngle, dialTempo, dialPoint, DIAL_LO, DIAL_HI, feelText,
} from './tempoKeys';
import { nextStop, TRIPLET_SWING } from './knobDetents';

describe('hold to repeat (item 72, note 17)', () => {
	it('waits, then repeats faster and faster down to its fastest', () => {
		expect(holdDelay(0)).toBe(HOLD_START);
		expect(holdDelay(1)).toBe(HOLD_FIRST);
		for (let n = 2; n < 40; n++) expect(holdDelay(n)).toBeLessThanOrEqual(holdDelay(n - 1));
		expect(holdDelay(12)).toBe(HOLD_FASTEST);
		expect(holdDelay(100)).toBe(HOLD_FASTEST);
	});

	it('reaches its fastest within about two seconds of holding', () => {
		let t = 0, n = 0;
		while (holdDelay(n) > HOLD_FASTEST) t += holdDelay(n++);
		expect(t).toBeLessThan(2000);
	});
});

describe('the tempo dragged', () => {
	it('goes up as the finger goes up, a BPM every few pixels, within 20–300', () => {
		expect(dragTempo(120, 0)).toBe(120);
		expect(dragTempo(120, -10 * DRAG_PX)).toBe(130);
		expect(dragTempo(120, 4 * DRAG_PX)).toBe(116);
		expect(dragTempo(120, 10000)).toBe(20);
		expect(dragTempo(120, -10000)).toBe(300);
		expect(Number.isInteger(dragTempo(120, -7))).toBe(true);
	});
});

describe('Feel in words (item 87)', () => {
	it('is Tight at nought and Loose at the top, a percentage between', () => {
		expect([0, 0.004, 0.005, 0.5, 0.99, 1].map(feelText)).toEqual(['Tight', 'Tight', '1%', '50%', '99%', 'Loose']);
	});
});

describe('swing in 5 % steps', () => {
	it('goes from none to half a step by 5 %, with the triplet swing between 30 and 35', () => {
		expect(SWING_STEPS[0]).toBe(0);
		expect(SWING_STEPS[SWING_STEPS.length - 1]).toBe(0.5);
		expect(SWING_STEPS).toContain(TRIPLET_SWING);
		expect(SWING_STEPS.filter((s) => s !== TRIPLET_SWING).map((s) => Math.round(s * 100)))
			.toEqual([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50]);
		for (let i = 1; i < SWING_STEPS.length; i++) expect(SWING_STEPS[i]).toBeGreaterThan(SWING_STEPS[i - 1]);
	});

	it('steps from a swing that isn\'t on a step (a style\'s or the knob\'s)', () => {
		expect(nextStop(0.16, SWING_STEPS, 1)).toBe(0.2);
		expect(nextStop(0.16, SWING_STEPS, -1)).toBe(0.15);
		expect(nextStop(0.3, SWING_STEPS, 1)).toBe(TRIPLET_SWING);
		expect(nextStop(0.5, SWING_STEPS, 1)).toBe(0.5);
	});
});

describe('the dial of common tempos (9B)', () => {
	it('names the tempos note 17 listed, slowest first', () => {
		expect(COMMON_TEMPOS.map((t) => t.bpm)).toEqual([70, 85, 90, 100, 110, 120, 128, 140, 160, 174]);
		expect(tempoName(120)).toBe('House');
		expect(tempoName(174)).toBe('Drum & bass');
		expect(tempoName(141)).toBe('Trap');
		expect(tempoName(150)).toBeNull();
	});

	it('has 120 straight up and its ends at the bottom', () => {
		expect(dialAngle(120)).toBe(270);
		expect(dialPoint(120, 10).x).toBeCloseTo(0);
		expect(dialPoint(120, 10).y).toBeCloseTo(-10);
		expect(dialAngle(DIAL_LO)).toBe(120);
		expect(dialAngle(DIAL_HI)).toBe(420);
		expect(dialAngle(20)).toBe(dialAngle(DIAL_LO));
	});

	it('reads a tempo back from where a finger is on it', () => {
		for (const bpm of [60, 75, 120, 133, 180]) expect(dialTempo(dialAngle(bpm))).toBe(bpm);
		// The gap at the bottom (90° is straight down): the nearer end
		expect(dialTempo(70)).toBe(DIAL_HI);
		expect(dialTempo(110)).toBe(DIAL_LO);
		expect(dialTempo(95)).toBe(DIAL_LO);
		expect(dialTempo(-90)).toBe(120);
	});
});
