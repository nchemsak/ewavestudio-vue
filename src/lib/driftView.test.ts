import { describe, expect, it } from 'vitest';
import { envelopePath, fadeStops, particleDash, pitchY, railBarDots, railNamesFit, swarmLines } from './driftView';
import { DRIFT_DEFAULTS } from './machines/drift';

describe('the swarm\'s screen', () => {
	it('shows Attack, a bar held and Release across', () => {
		expect(fadeStops({ attack: 1, release: 2 })).toEqual({ inEnd: 0.25, outStart: 0.5 });
		expect(envelopePath({ attack: 1, release: 1 })).toMatch(/^M0 /);
	});

	it('draws a line per voice of each note, higher notes higher', () => {
		const lines = swarmLines({ ...DRIFT_DEFAULTS, voices: 4 }, [{ hz: 220, hue: 200 }, { hz: 440, hue: 10 }]);
		expect(lines).toHaveLength(8);
		expect(pitchY(440)).toBeLessThan(pitchY(220));
		// Deterministic: the same picture for the same sound
		expect(swarmLines(DRIFT_DEFAULTS, [{ hz: 220, hue: 1 }])).toEqual(swarmLines(DRIFT_DEFAULTS, [{ hz: 220, hue: 1 }]));
	});
});

describe('Wave ↔ particle on the swarm\'s screen', () => {
	it('a whole line at 0, dots as Particle goes up, Drops further apart than Fine', () => {
		expect(particleDash({ particle: 0, grain: 'drops' })).toBeUndefined();
		const gap = (s: string) => Number(s.split(' ')[1]);
		const dash = (s: string) => Number(s.split(' ')[0]);
		const half = particleDash({ particle: 0.5, grain: 'fine' })!, full = particleDash({ particle: 1, grain: 'fine' })!;
		expect(dash(full)).toBeLessThan(dash(half));
		expect(gap(full)).toBeGreaterThan(gap(half));
		expect(gap(particleDash({ particle: 1, grain: 'drops' })!)).toBeGreaterThan(gap(full));
	});
});

describe('the rail\'s Drift row (item 37)', () => {
	// 5 px a letter, as the cells' 8 px monospace font at most
	const w = (s: string) => [...s].length * 5;

	it('names the bars while every name fits its cell, else none', () => {
		// 4 bars across 145 px: cells of about 35 px, "Cmaj9" (25 + 4) fits
		expect(railNamesFit(['Am', 'Cmaj9', 'Em', 'G'], 145, w)).toBe(true);
		// 8 bars: cells of about 16 px; "Am" fits, "Cmaj9" doesn't, so no bar is named
		expect(railNamesFit(['Am', 'C', '', 'G', 'Am', 'C', 'Em', 'G'], 145, w)).toBe(true);
		expect(railNamesFit(['Am', 'Cmaj9', '', 'G', 'Am', 'C', 'Em', 'G'], 145, w)).toBe(false);
		// A narrow rail (about 111 px): "Asus2" no longer fits at 4 bars
		expect(railNamesFit(['Am', 'Asus2', 'C', 'G'], 111, w)).toBe(false);
		// Not measured yet: the names
		expect(railNamesFit(['Cmaj9'], 0, w)).toBe(true);
	});

	it('draws a bar\'s held plates lowest first, in their colours', () => {
		expect(railBarDots([true, false, true, false, true, false], [200, 190, 180, 170, 160, 150])).toEqual([200, 180, 160]);
		expect(railBarDots([false, false, false, false, false, false], [1, 2, 3, 4, 5, 6])).toEqual([]);
	});
});
