import { describe, it, expect } from 'vitest';
import { notePitches, octavePitches } from './move';
import { fillSteps, preview, type FillId } from './tools';
import { velocityShape } from './velocityShapes';

const lane = () => ({
	steps: Array.from({ length: 16 }, (_, i) => i === 0 || i === 3),
	velocities: Array.from({ length: 16 }, (_, i) => (i === 3 ? 0.5 : 1)),
	pitches: Array.from({ length: 16 }, (_, i) => (i === 3 ? 440 : 220)),
});
const tune = { root: 'A', scale: 'naturalMinor' as const, minHz: 100, maxHz: 2000 };
const lit = (steps: boolean[]) => steps.flatMap((on, i) => (on ? [i + 1] : []));

describe('Pattern Tools: what a key does, and what its screen shows it will do', () => {
	it('the fills', () => {
		const of = (id: FillId) => lit(fillSteps(id, lane().steps));
		expect(of('all')).toHaveLength(16);
		expect(of('every2')).toEqual([1, 3, 5, 7, 9, 11, 13, 15]);
		expect(of('every4')).toEqual([1, 5, 9, 13]);
		expect(of('invert')).toEqual([2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
		expect(of('clear')).toEqual([]);
	});
	it('the dice never leave the pattern empty', () => {
		expect(lit(fillSteps('random', lane().steps, () => 0.99))).toEqual([16]);
		expect(lit(fillSteps('random', lane().steps, () => 0))).toHaveLength(16);
	});
	it('an octave moves what stays in the range, and leaves the rest', () => {
		expect(octavePitches([220, 1500, 110], 1, 100, 2000)).toEqual([440, 1500, 220]);
		expect(octavePitches([220, 110], -1, 100, 2000)).toEqual([110, 110]);
	});
	it('a note moves along the key, and comes back', () => {
		const up = notePitches([220, 440], 1, 'A', 'naturalMinor', 100, 2000);
		expect(up[0]).toBeCloseTo(246.94, 1); // B
		expect(notePitches(up, -1, 'A', 'naturalMinor', 100, 2000)[1]).toBeCloseTo(440, 6);
		expect(notePitches([220], 1, 'A', 'none', 100, 2000)[0]).toBeCloseTo(233.08, 1); // no scale: a semitone
	});
	it('a preview is what the key does, and changes nothing', () => {
		const now = lane(), before = JSON.stringify(now);
		expect(lit(preview({ fill: 'every4' }, now, tune)!.steps)).toEqual([1, 5, 9, 13]);
		expect(preview({ shape: 'peaks' }, now, tune)!.velocities).toEqual(velocityShape('peaks', 16));
		// A move takes each step's loudness and note with it
		const later = preview({ move: 'right' }, now, tune)!;
		expect(lit(later.steps)).toEqual([2, 5]);
		expect([later.velocities[4], later.pitches[4]]).toEqual([0.5, 440]);
		expect(preview({ octave: 1 }, now, tune)!.pitches[3]).toBe(880);
		expect(preview({ note: 1 }, now, tune)!.steps).toEqual(now.steps);
		expect(JSON.stringify(now)).toBe(before);
	});
	it("the dice can't be shown beforehand", () => {
		expect(preview({ fill: 'random' }, lane(), tune)).toBeNull();
		expect(preview({ shape: 'random' }, lane(), tune)).toBeNull();
	});
});
