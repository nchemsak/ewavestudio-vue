import { describe, it, expect } from 'vitest';
import { BELLY, cordBack, cordPath, createSway, lightDash } from './cord';

const numbers = (d: string) => d.match(/-?\d+(\.\d+)?/g)!.map(Number);
/** The height of a cubic at `t` */
const yAt = (d: string, t: number) => {
	const [, y0, , y1, , y2, , y3] = numbers(d);
	return (1 - t) ** 3 * y0 + 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t * t * y2 + t ** 3 * y3;
};

describe('a patch cord (item 83)', () => {
	const a = { x: 0, y: 100, dx: 0, dy: 0 }, b = { x: 200, y: 100, dx: 0, dy: 0 };

	it('runs from one end to the other, and hangs below them by three quarters of its sag', () => {
		const d = cordPath(a, b, { sagA: 80 });
		expect(numbers(d).slice(0, 2)).toEqual([0, 100]);
		expect(numbers(d).slice(-2)).toEqual([200, 100]);
		expect(yAt(d, 0.5)).toBeCloseTo(100 + 80 * BELLY, 5);
	});

	it('leaves a plug the way the plug points', () => {
		const [x0, y0, x1, y1] = numbers(cordPath({ x: 50, y: 10, dx: 0, dy: 1 }, b, { reach: 30, sagA: 0 }));
		expect([x1 - x0, y1 - y0]).toEqual([0, 30]);
	});

	it('is the same line drawn from its other end', () => {
		const h = { reach: 20, sagA: 60, sagB: 10 };
		const there = numbers(cordPath({ ...a, dy: 1 }, { ...b, dy: -1 }, h, { x: 7, y: 3 }));
		const back = numbers(cordBack({ ...a, dy: 1 }, { ...b, dy: -1 }, h, { x: 7, y: 3 }));
		const pairs = (n: number[]) => n.reduce<number[][]>((p, v, i) => { if (i % 2) p[p.length - 1].push(v); else p.push([v]); return p; }, []);
		expect(pairs(back)).toEqual(pairs(there).reverse());
	});

	it('sways when pushed and comes to rest, also after a long wait between two frames', () => {
		const s = createSway();
		expect(s.step(0.016)).toBe(false);
		s.push(300, 0);
		let widest = 0, frames = 0;
		while (s.step(0.016)) { widest = Math.max(widest, Math.abs(s.at.x)); frames++; }
		expect(widest).toBeGreaterThan(5);
		expect(frames * 0.016).toBeLessThan(4);
		expect(s.at).toMatchObject({ x: 0, y: 0 });
		// A tab that was out of sight: the next frame is seconds later, and it doesn't fly off
		s.push(300, 0);
		for (let i = 0; i < 20; i++) s.step(5);
		expect(Math.abs(s.at.x)).toBeLessThan(60);
	});

	it('a light starts just before a cord\'s first end and leaves by its last', () => {
		const offset = (t: number) => Number(lightDash(t).offset);
		const long = Number(lightDash(0).array.split(' ')[0]);
		expect(offset(0)).toBe(long);      // all of it before the start
		expect(offset(1)).toBe(-100);      // all of it past the end
		expect(offset(0.5)).toBeLessThan(offset(0.4));
	});
});
