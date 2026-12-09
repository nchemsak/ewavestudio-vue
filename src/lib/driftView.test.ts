import { describe, expect, it } from 'vitest';
import {
	chordKeys, chordLabels, envelopePath, FADE_BARS, fadeBarLines, fadeBarsAt, fadeCorners, fadeDragged, fadeRulerStops, fadeStops, fadeX, keyName,
	KEYS_HI, KEYS_LO, midiOf, particleDash, pitchY, pulseView, railBarDots, railNamesFit, swarmLines,
} from './driftView';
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

describe('Drift\'s Sound section (item 52)', () => {
	it('the fades\' ruler: 9 bars spaced as the Synth\'s Envelope card spaces time, and back', () => {
		expect(FADE_BARS).toBe(9);
		expect(fadeX(0, 300)).toBe(0);
		expect(fadeX(9, 300)).toBe(300);
		expect(fadeX(20, 300)).toBe(300);
		// In 1 bar and out 1 bar: over half the screen (a third on an even ruler)
		expect(fadeX(3, 300) / 300).toBeCloseTo(Math.sqrt(1 / 3), 6);
		for (const b of [0.25, 1, 2.5, 6, 9]) expect(fadeBarsAt(fadeX(b, 400), 400)).toBeCloseTo(b, 9);
		expect(fadeBarsAt(-20, 400)).toBe(0);
		expect(fadeBarsAt(900, 400)).toBe(9);
		// The bar lines: 0 to 9, each narrower than the one before
		const lines = fadeBarLines(400);
		expect(lines).toHaveLength(10);
		expect(lines[0]).toBe(0);
		expect(lines[9]).toBe(400);
		for (let b = 2; b < 10; b++) expect(lines[b] - lines[b - 1]).toBeLessThan(lines[b - 1] - lines[b - 2]);
	});

	it('the fades\' corners, and the swarm\'s fade under them', () => {
		const c = fadeCorners({ attack: 1, release: 2 }, 300);
		expect(c).toEqual({ peak: fadeX(1, 300), hold: fadeX(2, 300), end: fadeX(4, 300) });
		const s = fadeRulerStops({ attack: 1, release: 2 });
		expect(s.inEnd).toBeCloseTo(c.peak / c.end, 9);
		expect(s.outStart).toBeCloseTo(c.hold / c.end, 9);
	});

	it('a grip dragged sets Attack or Release in quarter bars, 1/4 to 4', () => {
		const w = 400;
		expect(fadeDragged('attack', fadeX(2, w), w, 1)).toBe(2);
		expect(fadeDragged('attack', fadeX(1.1, w), w, 1)).toBe(1);
		expect(fadeDragged('attack', 0, w, 1)).toBe(0.25);
		expect(fadeDragged('attack', w, w, 1)).toBe(4);
		// Release from the bar held's end: Attack 1, so the end at 4 bars is Release 2
		expect(fadeDragged('release', fadeX(4, w), w, 1)).toBe(2);
		expect(fadeDragged('release', fadeX(1.5, w), w, 1)).toBe(0.25);
		expect(fadeDragged('release', w * 2, w, 1)).toBe(4);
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
