import { describe, it, expect } from 'vitest';
import { REST } from './cord';
import { cordBox, createGlow } from './cordLight';

describe('the light in a cord (item 109)', () => {
	const run = (glow: ReturnType<typeof createGlow>, most = 1000) => {
		const at: number[] = [];
		while (at.length < most && glow.step(1 / 60)) at.push(glow.at);
		return at;
	};

	it('a note makes it lighter within a few frames, and it fades on its own in under a second', () => {
		const glow = createGlow();
		expect(glow.step(1 / 60)).toBe(false); // (none at rest)
		glow.hit();
		const at = run(glow), top = Math.max(...at), when = at.indexOf(top);
		expect(top).toBeGreaterThan(0.6);
		expect(when).toBeLessThan(6);
		for (let i = when + 1; i < at.length; i++) expect(at[i]).toBeLessThan(at[i - 1]);
		expect(at.length).toBeGreaterThan(30);
		expect(at.length).toBeLessThan(60);
		expect(glow.at).toBe(0);
	});

	it('notes close together are no lighter than one, and hardly flicker', () => {
		const glow = createGlow(), at: number[] = [];
		for (let i = 0; i < 16; i++) { glow.hit(); at.push(...run(glow, 7)); } // (sixteenths at 128 BPM)
		const later = at.slice(28);
		expect(Math.max(...later)).toBeLessThanOrEqual(1);
		expect(Math.min(...later)).toBeGreaterThan(0.5);
	});

	it('knows the box a cord lies in, its sag and all', () => {
		const a = { x: 0, y: 100, dx: 0, dy: 0 }, b = { x: 200, y: 100, dx: 0, dy: 0 };
		expect(cordBox(a, b, { sagA: 80 }, REST)).toEqual({ x0: 0, y0: 100, x1: 200, y1: 160 });
		expect(cordBox(a, b, { sagA: 80 }, { x: 0, y: 40 }).y1).toBe(190);
	});
});
