import { describe, it, expect } from 'vitest';
import {
	ACCENT_GAIN, accentAmp, accentFilterOctaves, accentSemitones, slideStartCents, lastHitHz, slideFromHz,
	type SlidePattern,
} from './accent';
import { patternToMidi } from '../lib/export/midi';

const pat = (over: Partial<SlidePattern> = {}): SlidePattern => ({
	active: Array(16).fill(true),
	pitches: Array.from({ length: 16 }, (_, i) => 220 * 2 ** (i / 12)),
	slides: Array(16).fill(false),
	...over,
});

describe('Accent', () => {
	it('is 3 dB louder, and nothing without it', () => {
		expect(20 * Math.log10(ACCENT_GAIN)).toBeCloseTo(3, 1);
		expect(accentAmp(0.5, true)).toBeCloseTo(0.5 * ACCENT_GAIN);
		expect(accentAmp(0.5, false)).toBe(0.5);
	});

	it('takes the filter envelope an octave further the way it goes, within ±5', () => {
		expect(accentFilterOctaves(2, true)).toBe(3);
		expect(accentFilterOctaves(-2, true)).toBe(-3);
		// none: an octave above, closing (a brighter strike)
		expect(accentFilterOctaves(0, true)).toBe(1);
		expect(accentFilterOctaves(4.5, true)).toBe(5);
		expect(accentFilterOctaves(-5, true)).toBe(-5);
		expect(accentFilterOctaves(2, false)).toBe(2);
	});

	it('takes the pitch sweep half as far again, within 48 semitones; no sweep stays none', () => {
		expect(accentSemitones(12, true)).toBe(18);
		expect(accentSemitones(40, true)).toBe(48);
		expect(accentSemitones(0, true)).toBe(0);
		expect(accentSemitones(12, false)).toBe(12);
	});
});

describe('Slide', () => {
	it('starts the note at the last note, in cents from its own', () => {
		expect(slideStartCents(220, 440)).toBeCloseTo(-1200);
		expect(slideStartCents(330, 220)).toBeCloseTo(1200 * Math.log2(1.5));
		expect(slideStartCents(220, 220)).toBe(0);
		expect(slideStartCents(null, 220)).toBe(0);
	});

	it('slides from the step before when it\'s on with Slide, into a step that\'s on', () => {
		const p = pat({ slides: Array.from({ length: 16 }, (_, i) => i === 4) });
		const at = () => p;
		expect(slideFromHz(at, 0, 5, 16, 1)).toBeCloseTo(p.pitches[4]);
		expect(slideFromHz(at, 0, 6, 16, 1)).toBeNull();
		expect(slideFromHz(at, 0, 4, 16, 1)).toBeNull();
		// into a step that's off: nothing
		const off = pat({ slides: p.slides, active: Array.from({ length: 16 }, (_, i) => i !== 5) });
		expect(slideFromHz(() => off, 0, 5, 16, 1)).toBeNull();
		// from a step that's off: nothing
		const fromOff = pat({ slides: p.slides, active: Array.from({ length: 16 }, (_, i) => i !== 4) });
		expect(slideFromHz(() => fromOff, 0, 5, 16, 1)).toBeNull();
	});

	it('slides round the bar\'s end from the bar before (its pattern, with the chain); bar 0 only in a loop', () => {
		const a = pat({ slides: Array.from({ length: 16 }, (_, i) => i === 15), pitches: Array(16).fill(110) });
		const b = pat({ pitches: Array(16).fill(440) });
		const at = (bar: number) => (bar % 2 ? b : a);
		expect(slideFromHz(at, 1, 0, 16, 2)).toBe(110);  // bar 2's first step from bar 1's last (A's slide)
		expect(slideFromHz(at, 2, 0, 16, 3)).toBeNull(); // bar 3's from bar 2's (B has none)
		expect(slideFromHz(at, 0, 0, 16, 2)).toBeNull(); // bar 0: nothing before it
		const loopA = (bar: number) => (bar === 1 ? a : b);
		expect(slideFromHz(loopA, 0, 0, 16, 2, true)).toBe(110); // a loop: bar 0 follows the last bar
	});

	it('slides from the last repeat of a step with Up repeats', () => {
		const p = pat({ pitches: Array(16).fill(220), ratchets: Array(16).fill(3), repeatNotes: Array(16).fill('up'), repeatChord: [9, 0, 4] });
		// A3, C4, E4: the last hit is E4
		expect(lastHitHz(p, 0)).toBeCloseTo(220 * 2 ** (7 / 12), 1);
	});
});

describe('Accent in the MIDI file', () => {
	it('plays an accented step at velocity 127, the others as before', () => {
		const midi = patternToMidi({
			bpm: 120, swing: 0, stepsCount: 16, bars: 1,
			active: Array.from({ length: 16 }, (_, i) => i === 0 || i === 4),
			velocities: Array(16).fill(0.5), pitches: Array(16).fill(220),
			accents: Array.from({ length: 16 }, (_, i) => i === 4),
		});
		const ons: number[] = [];
		for (let i = 0; i < midi.length - 2; i++) if (midi[i] === 0x90 && midi[i + 1] === 57) ons.push(midi[i + 2]);
		expect(ons).toEqual([64, 127]);
	});
});
