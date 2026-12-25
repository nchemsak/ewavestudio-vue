import { describe, expect, it } from 'vitest';
import { arrowTo, endsPress } from './press';

describe('a click with no press before it (item 86)', () => {
	it("is the press's own soon after a finger or a mouse let go", () => {
		expect(endsPress(1, 2)).toBe(true);
		// an old iPad's, 350 ms after the finger lifts; a double tap's second
		expect(endsPress(1, 350)).toBe(true);
		expect(endsPress(2, 10)).toBe(true);
	});
	it("is a press of its own from the keyboard or a program, and with no pointer near", () => {
		expect(endsPress(0, 2)).toBe(false);
		expect(endsPress(1, Infinity)).toBe(false);
		expect(endsPress(1, 1000)).toBe(false);
	});
});

describe('the arrow keys along a row', () => {
	const key = (k: string, more = {}) => ({ key: k, altKey: false, ctrlKey: false, metaKey: false, ...more });
	it('go one along and stop at the ends', () => {
		expect(arrowTo(key('ArrowRight'), 3, 0, 15)).toBe(4);
		expect(arrowTo(key('ArrowRight'), 15, 0, 15)).toBe(15);
		expect(arrowTo(key('ArrowLeft'), 8, 8, 15)).toBe(8);
		expect(arrowTo(key('Home'), 12, 8, 15)).toBe(8);
		expect(arrowTo(key('End'), 1, 0, 7)).toBe(7);
	});
	it('leave every other key alone, and a shortcut', () => {
		expect(arrowTo(key('ArrowUp'), 3, 0, 15)).toBeNull();
		expect(arrowTo(key('Enter'), 3, 0, 15)).toBeNull();
		expect(arrowTo(key('ArrowLeft', { metaKey: true }), 3, 0, 15)).toBeNull();
	});
});
