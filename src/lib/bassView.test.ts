import { describe, it, expect } from 'vitest';
import { ampAt, envOctAt, moveView, noteSamples, viewSeconds } from './bassView';
import { BASS_DEFAULTS } from './machines/bass';

describe("the Bass screen's picture", () => {
	it('the level rises in 3 ms then falls; the cutoff falls back from Env octaves up', () => {
		expect(ampAt(BASS_DEFAULTS, 0.003)).toBeCloseTo(1, 1);
		expect(ampAt(BASS_DEFAULTS, 0.3)).toBeLessThan(0.1);
		expect(envOctAt(BASS_DEFAULTS, 0)).toBeCloseTo(3);
		expect(envOctAt(BASS_DEFAULTS, 0.3)).toBeLessThan(0.1);
	});

	it('the samples are finite, scaled to ±1, and fade out', () => {
		const s = noteSamples({ ...BASS_DEFAULTS, resonance: 1 }, 400, 55);
		expect(s.every(Number.isFinite)).toBe(true);
		expect(Math.max(...s.map(Math.abs))).toBeCloseTo(1);
		expect(Math.max(...s.slice(-40).map(Math.abs))).toBeLessThan(0.2);
	});

	it('a longer Decay shows a longer stretch', () => {
		expect(viewSeconds({ ...BASS_DEFAULTS, decayMs: 1000 })).toBeGreaterThan(viewSeconds(BASS_DEFAULTS));
	});

	it('one that moves has its Sub beside it: as tall as the knob, and the same height all along (item 115)', () => {
		for (const move of ['churn', 'growl', 'wobble'] as const) {
			const view = (sub: number) => moveView({ ...BASS_DEFAULTS, move, sub }, 400);
			expect(view(0).sub).toEqual([]);
			const most = (s: number[]) => Math.max(...s.map(Math.abs));
			for (const sub of [0.3, 1]) expect(most(view(sub).sub)).toBeCloseTo(sub, 1);
			const s = view(1).sub, n = s.length;
			for (let k = 1; k < 8; k++) expect(most(s.slice((n * k) / 8, (n * (k + 1)) / 8))).toBeGreaterThan(0.97);
			expect(view(1).wave).toEqual(view(0).wave); // (the wave's own picture stays)
		}
	});
});
