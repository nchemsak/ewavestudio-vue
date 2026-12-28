import { describe, it, expect } from 'vitest';
import { rollY, rootOctavesHz, rollNotes, ghostNotes, rollSegments, soundingKey, ROLL_MIN_STEPS, rollWindow, ROLL_MIN_SPAN, pianoLow, foldTo, pianoColumn } from './roll';

describe("the Melody Maker's screen", () => {
	it('puts low notes at the bottom and high notes at the top, an octave the same distance anywhere', () => {
		const y = (hz: number) => rollY(hz, 100, 1600, 120, 16, 10);
		expect(y(100)).toBe(110);
		expect(y(1600)).toBe(16);
		expect(y(200) - y(400)).toBeCloseTo(y(400) - y(800));
		// outside the range: held at the edges
		expect(y(50)).toBe(110);
		expect(y(5000)).toBe(16);
	});

	it("has a guide line for every octave of the key's root in range", () => {
		const a = rootOctavesHz(9, 100, 2000); // A
		expect(a.map((hz) => Math.round(hz))).toEqual([110, 220, 440, 880, 1760]);
		expect(rootOctavesHz(0, 100, 2000).map((hz) => Math.round(hz))).toEqual([131, 262, 523, 1047]); // C
	});

	it('draws the steps that are on, at their pitches', () => {
		expect(rollNotes([220, 330, 440], [true, false, true])).toEqual([{ i: 0, hz: 220 }, { i: 2, hz: 440 }]);
	});

	it("previews only what Generate would change", () => {
		const now = rollNotes([220, 220, 220, 220], [true, false, true, true]);
		const next = [{ i: 0, hz: 220 }, { i: 1, hz: 262 }, { i: 2, hz: 330 }, { i: 3, hz: 220.2 }];
		// step 1 is off now, step 3 moves; steps 1 and 4 stay (within 5 cents)
		expect(ghostNotes(now, next).map((n) => n.i)).toEqual([1, 2]);
		expect(ghostNotes(next, next)).toEqual([]);
	});
});

describe("the Melody Maker's screen's range (item 61)", () => {
	const midi = (hz: number) => 69 + 12 * Math.log2(hz / 440);
	const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
	const span = (w: { lo: number; hi: number }) => [midi(w.lo), midi(w.hi)].map((m) => Math.round(m * 1000) / 1000);

	it("is the pads' whole range when there's nothing to show", () => {
		expect(rollWindow([], 100, 2000)).toEqual({ lo: 100, hi: 2000 });
		expect(rollWindow([0, -1], 30, 250)).toEqual({ lo: 30, hi: 250 });
	});

	it('fits the notes, a whole tone spare above and below', () => {
		// A minor's Narrow pool, C3–B4: a tone under C3 and over B4
		expect(span(rollWindow([hz(48), hz(57), hz(71)], 100, 2000))).toEqual([46, 73]);
		// Wide on the Synth: about the pads' range, as before
		expect(span(rollWindow([hz(45), hz(95)], 100, 2000))).toEqual([43, 97]);
	});

	it('is at least an octave and a half tall, around the notes', () => {
		// one note: centred
		expect(span(rollWindow([220], 100, 2000))).toEqual([57 - ROLL_MIN_SPAN / 2, 57 + ROLL_MIN_SPAN / 2]);
		// an arpeggio within an octave: A4–A5 grows evenly to 18 semitones
		expect(span(rollWindow([hz(69), hz(72), hz(76), hz(81)], 100, 2000))).toEqual([66, 84]);
	});

	it('draws the lowest note at the bottom and the highest at the top, with room to spare', () => {
		const notes = [130.81, 220, 493.88];
		const w = rollWindow(notes, 100, 2000);
		const y = (h: number) => rollY(h, w.lo, w.hi, 120);
		// 16 at the top to 110 at the bottom: the notes take most of it, and none sits on an edge
		expect(y(130.81) - y(493.88)).toBeGreaterThan(0.8 * (110 - 16));
		expect(y(493.88)).toBeGreaterThan(16);
		expect(y(130.81)).toBeLessThan(110);
		// before item 61 (the pads' range) the same notes took under half
		const old = (h: number) => rollY(h, 100, 2000, 120);
		expect(old(130.81) - old(493.88)).toBeLessThan(0.5 * (110 - 16));
	});
});

describe("the Melody Maker's screen while playing", () => {
	const steps = (...on: number[]) => Array.from({ length: 16 }, (_, i) => on.includes(i));
	const freqs = Array(16).fill(220);

	it('draws a note as long as it sounds, cut where the next hit begins', () => {
		const segs = rollSegments({ freqs, steps: steps(0, 2, 8), noteSteps: 3.5 });
		expect(segs.map((s) => [s.start, s.end])).toEqual([[0, 2], [2, 5.5], [8, 11.5]]);
		// a cut note would have faded later than it ends; one that rings out fades where it ends
		expect(segs.map((s) => s.fadeEnd)).toEqual([3.5, 5.5, 11.5]);
	});

	it('cuts the last note at the next bar\'s first hit, and a lone note at itself a bar later', () => {
		expect(rollSegments({ freqs, steps: steps(4, 14), noteSteps: 10 }).map((s) => [s.start, s.end])).toEqual([[4, 14], [14, 20]]);
		expect(rollSegments({ freqs, steps: steps(4), noteSteps: 40 })[0].end).toBe(20);
	});

	it('keeps a very short note wide enough to see', () => {
		expect(rollSegments({ freqs, steps: steps(0), noteSteps: 0.05 })[0].end).toBe(ROLL_MIN_STEPS);
	});

	it('starts a swung step late, as the engine does', () => {
		const segs = rollSegments({ freqs, steps: steps(0, 1, 2), noteSteps: 1, swing: 0.5 });
		expect(segs.map((s) => s.start)).toEqual([0, 1.5, 2]);
		expect(segs[1].end).toBe(2); // cut by step 3, half a step later
	});

	it('draws repeats as 2–4 hits splitting the step, climbing the chord for Up', () => {
		const ratchets = Array(16).fill(1); ratchets[4] = 4;
		const repeatNotes = Array(16).fill('same'); repeatNotes[4] = 'up';
		const segs = rollSegments({ freqs, steps: steps(4, 8), ratchets, repeatNotes, chord: [9, 0, 4], noteSteps: 2 });
		const hits = segs.filter((s) => s.i === 4);
		expect(hits.map((s) => s.start)).toEqual([4, 4.25, 4.5, 4.75]);
		expect(hits.slice(0, 3).map((s) => s.end)).toEqual([4.25, 4.5, 4.75]); // each ends where the next begins
		expect(hits[3].end).toBe(6.75); // the last rings out
		const semis = hits.map((s) => Math.round(12 * Math.log2(s.hz / 220)));
		expect(semis).toEqual([0, 3, 7, 12]); // A minor: 1-3-5-8
		// Same: every hit at the pad's pitch
		expect(rollSegments({ freqs, steps: steps(4), ratchets, noteSteps: 2 }).map((s) => s.hz)).toEqual([220, 220, 220, 220]);
	});

	it('finds the hit the playhead is in, round the bar\'s end too', () => {
		const segs = rollSegments({ freqs, steps: steps(2, 14), noteSteps: 3 });
		expect(soundingKey(segs, null)).toBe(null);
		expect(soundingKey(segs, 1.9)).toBe(null);
		expect(soundingKey(segs, 2)).toBe('2:0');
		expect(soundingKey(segs, 4.99)).toBe('2:0');
		expect(soundingKey(segs, 5)).toBe(null);
		expect(soundingKey(segs, 15.5)).toBe('14:0');
		expect(soundingKey(segs, 0.5)).toBe('14:0'); // still ringing from the bar before
		expect(soundingKey(segs, 1)).toBe(null);
	});
});

describe('the piano under the screen (item 99)', () => {
	const hz = (...midi: number[]) => midi.map((m) => 440 * 2 ** ((m - 69) / 12));

	it('stays in its own octaves while they hold as much of the pattern as any', () => {
		expect(pianoLow([], 48, 2)).toBe(48);
		expect(pianoLow(hz(48, 60, 71), 48, 2)).toBe(48); // C3 to B4
		expect(pianoLow(hz(60, 64, 67), 48, 2)).toBe(48); // C4 to C5 would do too: it doesn't move for it
	});

	it('goes where most of the pattern is', () => {
		expect(pianoLow(hz(72, 76, 79, 60), 48, 2)).toBe(60); // C4 to B5 has all four
		expect(pianoLow(hz(24, 28, 31), 48, 2)).toBe(24); // Bass low down: the nearest that has them all
		expect(pianoLow(hz(60, 64, 67, 50), 48, 1)).toBe(60); // one octave: C4's three notes
	});

	it("plays a note it hasn't in its nearest octave", () => {
		expect(foldTo(60, 48, 24)).toBe(60);
		expect(foldTo(48 + 24, 48, 24)).toBe(60); // C5: its higher C
		expect(foldTo(98, 48, 24)).toBe(62); // D7: its higher D
		expect(foldTo(47, 48, 24)).toBe(59); // B2: its lower B
		expect(foldTo(24, 48, 12)).toBe(48);
	});

	it('puts a note over its key', () => {
		expect([0, 2, 4, 5, 7, 9, 11].map((s) => pianoColumn(s).x)).toEqual([0, 1, 2, 3, 4, 5, 6]);
		expect(pianoColumn(12)).toEqual({ x: 7, w: 1, black: false }); // the second octave's C
		expect(pianoColumn(1)).toEqual({ x: 0.7, w: 0.6, black: true }); // C# over the line from C to D
		expect(pianoColumn(22).x).toBeCloseTo(12.7); // the second A#
	});
});
