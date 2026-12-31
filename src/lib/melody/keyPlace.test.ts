// The key's place on the piano, and the song moved to another (item 102)
import { describe, expect, it } from 'vitest';
import { createKeyMover, KEY_HOME, landing, pianoAt, placeOfKey, reaches, songNotes, type Pads } from './keyPlace';

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const midi = (f: number) => Math.round(69 + 12 * Math.log2(f / 440));
const pads = (...ms: number[]): Pads => ({ pitches: ms.map(hz), steps: ms.map(() => true) });
const MIN = 100, MAX = 2000, HOME = KEY_HOME.rhythm; // C3
const A = 9, C = 0, F = 5;

describe('where the key is', () => {
	it("is the root of the piano's lower octave, or its upper one if every note is over that", () => {
		expect(placeOfKey([hz(57)], A, HOME)).toBe(57); // a new project's A3
		expect(placeOfKey([57, 60, 76].map(hz), A, HOME)).toBe(57);
		expect(placeOfKey([69, 72, 76].map(hz), A, HOME)).toBe(69);
		expect(placeOfKey([48, 55, 71].map(hz), F, HOME)).toBe(53);
		expect(placeOfKey([44, 45, 50, 50].map(hz), A, HOME)).toBe(45); // a low song: C2 to B3
		expect(placeOfKey([], A, HOME)).toBe(57);
	});
	it('stays where it was put while the song plays around it, and in that key', () => {
		expect(placeOfKey([60, 65, 71].map(hz), F, HOME, 65)).toBe(65);
		expect(placeOfKey([60, 65, 71].map(hz), F, HOME)).toBe(53);
		expect(placeOfKey([60, 65, 71].map(hz), A, HOME, 65)).toBe(57); // another key since
		expect(placeOfKey([77, 80].map(hz), F, HOME, 53)).toBe(77); // its pattern moved up two octaves since (Pattern Tools)
	});
	it('counts the notes that are on, in every pattern; every pad while none is', () => {
		const some: Pads = { pitches: [hz(57), hz(60)], steps: [false, true] };
		expect(songNotes([some, pads(64)]).map(midi)).toEqual([60, 64]);
		expect(songNotes([{ ...some, steps: [false, false] }]).map(midi)).toEqual([57, 60]);
	});
});

describe('the piano under the screen', () => {
	it('stays put once a key is picked on it, so the way back is on it too', () => {
		const song = [57, 64, 71], up = song.map((m) => hz(m + 12));
		expect(pianoAt(song.map(hz), 57, HOME, 2, false)).toBe(48);
		expect(pianoAt(up, 69, HOME, 2, true, 48)).toBe(48);
		expect(pianoAt(up, 69, HOME, 2, true)).toBe(48); // the same after the page is opened again
		expect(pianoAt([hz(45), hz(52)], 45, HOME, 2, true, 48)).toBe(36); // its key isn't on it: it moves
	});
	it('is where the notes are until then, and on one octave', () => {
		expect(pianoAt([76, 79, 83].map(hz), 72, HOME, 2, false)).toBe(60);
		expect(pianoAt([76, 79, 83].map(hz), 72, HOME, 1, true, 48)).toBe(72);
	});
});

describe('a song moved to a key', () => {
	it('goes as far as the key: an octave is an octave', () => {
		const move = createKeyMover(MIN, MAX);
		const to = move([pads(57, 60, 64), pads(57)], 12, true);
		expect(to.by).toBe(12);
		expect(to.pitches.map((l) => l.map(midi))).toEqual([[69, 72, 76], [69]]);
	});
	it('a note out of reach plays an octave nearer, and is itself again on the way back', () => {
		const move = createKeyMover(MIN, MAX);
		const up = move([pads(57, 60, 88)], 12, true);
		expect(up.pitches[0].map(midi)).toEqual([69, 72, 88]);
		const back = move([{ pitches: up.pitches[0], steps: [true, true, true] }], -12, true);
		expect(back.pitches[0].map(midi)).toEqual([57, 60, 88]);
		const down = move([{ pitches: back.pitches[0], steps: [true, true, true] }], -12, true);
		expect(down.pitches[0].map(midi)).toEqual([45, 48, 76]);
	});
	it('a note edited in between keeps its edit; undone or another song, nothing is remembered', () => {
		const move = createKeyMover(MIN, MAX), on = [true, true, true];
		const up = move([pads(57, 60, 88)], 12, true).pitches[0];
		expect(move([{ pitches: [up[0], hz(74), up[2]], steps: on }], -12, true).pitches[0].map(midi)).toEqual([57, 62, 88]);
		move([pads(57, 60, 88)], 12, true);
		expect(move([pads(57, 60, 88)], -12, true).pitches[0].map(midi)).toEqual([45, 48, 76]);
	});
	it('the other instrument follows as a whole, or stays in its octave, and comes back with it', () => {
		const move = createKeyMover(30, 250); // Bass: B0 to B3
		const at = (r: { pitches: number[][] }) => r.pitches.map((l) => ({ pitches: l, steps: l.map(() => true) }));
		const low = pads(33, 45), high = pads(33, 50); // A1 and A2: both fit an octave up. A1 and D3: they don't
		expect(move([low], 12, false)).toMatchObject({ by: 12 });
		const stay = move([high], 12, false);
		expect(stay.by).toBe(0);
		expect(move(at(stay), -12, false).by).toBe(0); // back where it began, not an octave lower
		const bFlat = move([high], -11, false); // B♭0 is too low for it: up to B♭1
		expect(bFlat.pitches[0].map(midi)).toEqual([34, 51]);
		expect(move(at(bFlat), 11, false).pitches[0].map(midi)).toEqual([33, 50]);
	});
	// One octave of keys (a narrow card, phone mode): the shorter way, moved by theory.ts's tests until item 102
	it('keeps the melody and the fine tuning; goes the other way round where only that fits', () => {
		const by = (ms: number[], semis: number) => createKeyMover(MIN, MAX)([pads(...ms)], semis, false).pitches[0].map(midi);
		expect(by([57, 60, 64, 62, 57], 3)).toEqual([60, 63, 67, 65, 60]);
		expect(by([57, 60, 64, 62, 57], -5)).toEqual([52, 55, 59, 57, 52]);
		expect(by([95, 93], 3)).toEqual([86, 84]); // B6 is 1976 Hz: up 3 would pass 2000, so down 9
		expect(by([44], -3)).toEqual([53]); // G#2 is 104 Hz: down 3 would go under 100, so up 9
		expect(by([44, 94], 5)).toEqual([49, 87]); // neither way fits both: up 5, the high one an octave nearer
		const detuned = hz(60) * 2 ** (25 / 1200); // C4 and 25 cents
		const [to] = createKeyMover(MIN, MAX)([{ pitches: [detuned], steps: [true] }], 2, false).pitches[0];
		expect(1200 * Math.log2(to / hz(62))).toBeCloseTo(25, 3);
	});
	it('tells how much of it the pads can play there', () => {
		const song = [57, 64, 81, 86].map(hz);
		expect(landing(song, 12, MIN, MAX)).toBe(0.75);
		expect(reaches(song, 12, MIN, MAX)).toBe(true);
		expect(reaches([44, 45, 50].map(hz), -9, MIN, MAX)).toBe(false); // a low bass line, down again
		expect(placeOfKey([hz(48)], C, HOME)).toBe(48);
	});
});
