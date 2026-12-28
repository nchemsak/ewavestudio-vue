import { describe, it, expect } from 'vitest';
import { cordPath } from './cord';
import { cordLine, createFlow, drawSand, grainsIn } from './sand';

/** A cubic's lowest point, both its ends at one height and both its handles at another */
const yMid = (d: string) => { const [, y0, , y1] = d.match(/-?\d+(\.\d+)?/g)!.map(Number); return .25 * y0 + .75 * y1; };

describe('the sand in a cord (item 100)', () => {
	const a = { x: 0, y: 100, dx: 0, dy: 0 }, b = { x: 200, y: 100, dx: 0, dy: 0 }, h = { sagA: 80 };

	it('knows the cord as points a few pixels apart, end to end, on its path, each with the way across it', () => {
		const d = cordPath(a, b, h), line = cordLine(a, b, h), last = line.at.length - 4;
		expect([...line.at.slice(0, 2)]).toEqual([0, 100]);
		expect([...line.at.slice(last, last + 2)].map((v) => expect.closeTo(v, 1))).toEqual([200, 100]);
		expect(line.length).toBeGreaterThan(200);
		for (let i = 0; i < last; i += 4) expect(Math.hypot(line.at[i + 4] - line.at[i], line.at[i + 5] - line.at[i + 1])).toBeCloseTo(line.step, 1);
		const lowest = Math.max(...line.at.filter((_, i) => i % 4 === 1));
		expect(lowest).toBeCloseTo(yMid(d), 1);
		for (let i = 0; i < last; i += 4) expect(Math.hypot(line.at[i + 2], line.at[i + 3])).toBeCloseTo(1, 5);
		// (a straight one goes along x, so the way across it is y)
		expect([...cordLine(a, b, { sagA: 0 }).at.slice(4, 8)].map((v) => expect.closeTo(v, 5))).toEqual([200 / 67, 100, 0, 1]);
	});

	it('a hit pushes it on, and it slows down and lies still; hits in a row go no faster than so', () => {
		const flow = createFlow(), seconds = .01;
		expect(flow.step(seconds, 100)).toBe(false);
		const run = (hits: number) => {
			const went: number[] = [];
			for (let i = 0; i < hits; i++) flow.hit();
			for (let was = flow.at; flow.step(seconds, 100) && went.length < 1000; was = flow.at) went.push(flow.at - was);
			return went;
		};
		const from = flow.at, went = run(1);
		expect(went.length).toBeGreaterThan(20);
		expect(went.length).toBeLessThan(120); // (about a second: at rest it takes no frames)
		for (let i = 1; i < went.length; i++) expect(went[i]).toBeLessThan(went[i - 1]);
		expect(Math.round((flow.at - from) * 100)).toBe(61); // (px, in a cord 100 long)
		expect(run(6)[0]).toBeCloseTo(run(2)[0], 5);
		expect(run(2)[0]).toBeLessThan(went[0] * 2);
	});

	it('hundreds of grains, each inside the cord and clear of its plugs, moving along it', () => {
		const line = cordLine(a, b, { sagA: 0 }), seen = (gone: number) => {
			const at: number[][] = [];
			drawSand({ fillRect: (x, y, w) => { at.push([x + w / 2, y + w / 2, w]); } }, line, 9, gone, 6);
			return at;
		};
		const rest = seen(0), on = seen(.02);
		expect(grainsIn(line.length, 9)).toBe(425);
		expect(rest.length).toBeGreaterThan(380);
		for (const [x, y, size] of rest) {
			expect(Math.abs(y - 100)).toBeLessThan(4.5);
			expect(x).toBeGreaterThan(5.9);
			expect(x).toBeLessThan(194.1);
			expect(size).toBeLessThan(1.5);
		}
		const mean = (l: number[][]) => l.reduce((n, [x]) => n + x, 0) / l.length;
		expect(seen(0)).toEqual(rest);
		expect(on).not.toEqual(rest);
		// (a grain near the start has gone 4 px on)
		const first = [...rest].sort((p, q) => p[0] - q[0])[40];
		expect(on.some(([x, y]) => Math.abs(x - first[0] - 4) < .2 && Math.abs(y - first[1]) < .01)).toBe(true);
		expect(mean(rest)).toBeGreaterThan(80);
	});
});
