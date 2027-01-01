import { describe, expect, it } from 'vitest';
import {
	chordKeys, chordLabels, envelopePath, fadeDragged, fadeShare, fadeStops, keyName,
	KEYS_HI, KEYS_LO, midiOf, particleDash, pitchY, pulseView, railBarDots, railNamesFit, swarmLines,
} from './driftView';
import { DRIFT_DEFAULTS } from './machines/drift';

describe('the swarm\'s screen', () => {
	// (item 111: a ruler of 9 bars until then, half empty after a short sound)
	it('fills the screen, edge to edge, whatever Attack and Release are, something held between them', () => {
		for (const attack of [0.25, 1, 4]) for (const release of [0.25, 1, 4]) {
			const { inEnd, outStart } = fadeStops({ attack, release });
			expect(outStart - inEnd).toBeGreaterThan(0.07);
			expect(envelopePath({ attack, release }, 400, 150)).toMatch(/^M0 148 .* L400 148$/);
		}
		// Longer, wider; neither moves the other
		expect(fadeShare(1)).toBeCloseTo(0.23, 9);
		expect(fadeShare(4)).toBeCloseTo(0.46, 9);
		expect(fadeStops({ attack: 1, release: 4 }).inEnd).toBe(fadeStops({ attack: 1, release: 0.25 }).inEnd);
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

describe('Drift\'s Sound section (item 52)', () => {
	it('a grip dragged sets Attack or Release in quarter bars, 1/4 to 4, and stays where it was put', () => {
		const w = 400, at = (v: { attack: number; release: number }) => { const s = fadeStops(v); return [s.inEnd * w, s.outStart * w]; };
		for (let bars = 0.25; bars <= 4; bars += 0.25) {
			const [attack, release] = at({ attack: bars, release: bars });
			expect(fadeDragged('attack', attack, w)).toBe(bars);
			expect(fadeDragged('release', release, w)).toBe(bars);
		}
		// Past either end, or the middle
		expect([fadeDragged('attack', -30, w), fadeDragged('attack', w, w)]).toEqual([0.25, 4]);
		expect([fadeDragged('release', w + 30, w), fadeDragged('release', 0, w)]).toEqual([0.25, 4]);
	});

	it('the chord\'s keyboard: C1 to B6, the held notes lit in their colours, named', () => {
		expect(keyName(KEYS_LO)).toBe('C1');
		expect(keyName(KEYS_HI)).toBe('B6');
		expect(keyName(57)).toBe('A3');
		expect(keyName(61)).toBe('C♯4');
		expect(keyName(63)).toBe('E♭4');
		expect(midiOf(440)).toBe(69);
		const keys = chordKeys([{ hz: 220, hue: 200 }, { hz: 261.63, hue: 120 }], 420);
		expect(keys).toHaveLength(KEYS_HI - KEYS_LO + 1);
		expect(keys.filter((k) => !k.black)).toHaveLength(42);
		expect(keys.filter((k) => k.hue != null).map((k) => [k.m, k.hue])).toEqual([[57, 200], [60, 120]]);
		// The white keys side by side, filling it
		const whites = keys.filter((k) => !k.black);
		expect(whites[0].at).toBe(0);
		expect(whites[41].at + whites[41].size).toBeCloseTo(420, 6);
		// A note past the keyboard on its end key
		expect(chordKeys([{ hz: 20, hue: 1 }], 420).find((k) => k.hue != null)!.m).toBe(KEYS_LO);
	});

	it('the notes\' names, lowest first, pushed apart where two keys are close', () => {
		const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
		const labels = chordLabels([hz(72), hz(57), hz(71), hz(64)].map((f, i) => ({ hz: f, hue: i })), 300, 12);
		expect(labels.map((l) => l.name)).toEqual(['A3', 'E4', 'B4', 'C5']);
		for (let i = 1; i < labels.length; i++) expect(labels[i].pos - labels[i - 1].pos).toBeGreaterThanOrEqual(12 - 1e-9);
		// Far apart: each at its key
		const two = chordLabels([{ hz: hz(57), hue: 0 }, { hz: hz(76), hue: 1 }], 300, 12);
		expect(two.every((l) => l.pos === l.key)).toBe(true);
		// The same note twice is named once
		expect(chordLabels([{ hz: 220, hue: 0 }, { hz: 220.5, hue: 1 }], 300, 12)).toHaveLength(1);
	});

	it('Pulse\'s screen: a 1/4 gate opens and shuts four times a bar; Duck dips at slot 1\'s hits, ticked; Off a flat line', () => {
		const hits = Array.from({ length: 16 }, (_, i) => i === 0 || i === 6);
		const gate = pulseView('1/4', 1, hits, 0.125, 0, 320, 60);
		expect(gate.beats).toEqual([80, 160, 240]);
		expect(gate.ticks).toHaveLength(16);
		expect(gate.ticks.some((t) => t.on)).toBe(false);
		// A drop to the bottom (Depth 100 %) four times; from the level the bar ends at (shut), so
		// no spike at its start
		expect(gate.path.match(/ 54\.0/g)!.length).toBeGreaterThanOrEqual(4);
		expect(gate.path).toMatch(/^M0 54\.0 L0\.0 54\.0 L0\.0 54\.0 L[\d.]+ 6\.0/);
		const duck = pulseView('duck', 1, hits, 0.125, 0, 320, 60);
		expect(duck.ticks.filter((t) => t.on).map((t) => t.x)).toEqual([0, 120]);
		expect(pulseView('off', 1, hits, 0.125, 0, 320, 60).path).toBe('M0 6.0 L320 6.0');
	});
});
