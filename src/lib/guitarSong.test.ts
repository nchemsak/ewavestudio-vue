import { describe, expect, it } from 'vitest';
import { guitarBars, heardNotes, patternChord, songCapo, songPlace, type GuitarBar, type GuitarSource } from './guitarSong';
import { playedChord } from './guitar';
import { part } from './patterns/songParts';
import { partPlates } from './patterns/song';
import { midiToFreq } from './melody/theory';

const plates = (...on: number[]) => Array.from({ length: 6 }, (_, k) => on.includes(k));
const line = (...midi: (number | null)[]) => ({ steps: midi.map((m) => m != null), pitches: midi.map((m) => midiToFreq(m ?? 60)) });
const source = (more: Partial<GuitarSource>): GuitarSource => ({ root: 'A', scale: 'naturalMinor', patterns: [], drift: null, song: null, showing: 0, ...more });
const bars = (...names: string[]): GuitarBar[] => names.map((name) => ({ name, root: 'A' }));

describe('the guitar helper\'s song', () => {
	it('takes a rolled pattern\'s own chord, and its key', () => {
		const p = { part: part(5, 'answer'), notes: [] };
		expect(patternChord(p, null, 'A', 'naturalMinor')).toEqual({ name: 'F', root: 'A' });
		// Drift as the roll set it: its plates may spell less of the chord, or more
		expect(patternChord(p, partPlates(p.part, 'A', 'naturalMinor'), 'A', 'naturalMinor').name).toBe('F');
		// a key change, two semitones up
		expect(patternChord({ part: part(0, 'lift', { key: 2 }), notes: [] }, null, 'A', 'naturalMinor')).toEqual({ name: 'Bm', root: 'B' });
	});

	it('follows Drift\'s plates once they\'re changed, or where nothing was rolled', () => {
		const p = { part: part(0, 'main'), notes: [] };
		expect(patternChord(p, plates(1, 2, 3), 'A', 'naturalMinor').name).toBe('C');
		expect(patternChord({ part: null, notes: [] }, plates(0, 1, 2, 3), 'A', 'naturalMinor').name).toBe('Am7');
		expect(patternChord({ part: null, notes: [] }, plates(2, 3, 4), 'A', 'naturalMinor').name).toBe('Em');
		// one plate is no chord: the rolled one stays, or the triad that fits
		expect(patternChord(p, plates(4), 'A', 'naturalMinor').name).toBe('Am');
		expect(patternChord({ part: null, notes: heardNotes(line(41, null, 41, 45), true) }, plates(1), 'A', 'naturalMinor').name).toBe('F');
	});

	it('hears a pattern made by hand: the key\'s triad its notes fit, Bass\'s root first', () => {
		const hear = (notes: ReturnType<typeof heardNotes>) => patternChord({ part: null, notes }, null, 'A', 'naturalMinor').name;
		expect(hear([])).toBe('Am');
		expect(hear(heardNotes(line(60, 64, 67, 72)))).toBe('C');
		expect(hear([...heardNotes(line(69, 72, 69, 72)), ...heardNotes(line(41, 41, 41, 41), true)])).toBe('F');
	});

	it('goes bar by bar: the song\'s patterns, or Drift\'s bars under the one showing', () => {
		const patterns = [0, 5, 2, 6].map((d) => ({ part: part(d, 'main'), notes: [] }));
		expect(guitarBars(source({ patterns, song: [0, 0, 1, 3] })).map((b) => b.name)).toEqual(['Am', 'Am', 'F', 'G']);
		expect(guitarBars(source({ patterns, showing: 2 })).map((b) => b.name)).toEqual(['C']);
		expect(guitarBars(source({ patterns: [{ part: part(1, 'main'), notes: [] }] }))[0]!.name).toBe('Bdim');
		const drift = { chords: [plates(0, 1, 2), plates(1, 2, 3), plates(), plates(2, 3, 4)], length: 4, follow: false };
		expect(guitarBars(source({ patterns: [{ part: null, notes: [] }], drift })).map((b) => b.name)).toEqual(['Am', 'C', 'Am', 'Em']);
		expect(guitarBars(source({ patterns: [{ part: null, notes: [] }], drift, song: [0, 0], shift: 1 })).map((b) => b.name)).toEqual(['C', 'Am']);
		// following the patterns: B bar 2
		expect(guitarBars(source({ patterns: patterns.map(() => ({ part: null, notes: [] })), drift: { ...drift, follow: true }, song: [1, 3] })).map((b) => b.name)).toEqual(['C', 'Em']);
	});

	it('says which chord is next and counts the beats to it, round the song\'s end', () => {
		const song = bars('Am', 'Am', 'F', 'G', 'Am');
		expect(songPlace(song, 0, 0)).toMatchObject({ now: { name: 'Am' }, next: { name: 'F' }, lamps: 8, lit: 8 });
		expect(songPlace(song, 1, 3)).toMatchObject({ now: { name: 'Am' }, next: { name: 'F' }, lamps: 8, lit: 1 });
		expect(songPlace(song, 3, 2)).toMatchObject({ now: { name: 'G' }, next: { name: 'Am' }, lamps: 4, lit: 2 });
		expect(songPlace(song, 4, 0)).toMatchObject({ now: { name: 'Am' }, next: { name: 'F' }, lamps: 12, lit: 12 }); // round the end
		expect(songPlace(bars('Am', 'Am'), 1, 1)).toMatchObject({ next: null, lamps: 4, lit: 3 });
		expect(songPlace(bars(...Array(8).fill('C'), 'G'), 0, 0)).toMatchObject({ lamps: 16, lit: 16 });
		expect(songPlace(bars(...Array(8).fill('C'), 'G'), 7, 1)).toMatchObject({ lamps: 16, lit: 3 });
		expect(songPlace(song, 99, 9)).toMatchObject({ now: { name: 'Am' } });
		// two chords the fingers play alike are one
		const alike = bars('Am11', 'Am7', 'F'), called = (name: string) => playedChord(name)!.name;
		expect(songPlace(alike, 0, 0)).toMatchObject({ next: { name: 'Am7' }, lamps: 4 });
		expect(songPlace(alike, 0, 0, called)).toMatchObject({ now: { name: 'Am11' }, next: { name: 'F' }, lamps: 8, lit: 8 });
		expect(songPlace(bars('Am11', 'Am7'), 1, 0, called)).toMatchObject({ now: { name: 'Am7' }, next: null });
	});

	it('looks at every chord for the capo', () => {
		expect(songCapo(bars('A', 'Em', 'F#m', 'D'))).toBe(2);
		expect(songCapo(bars('Am', 'F', 'C', 'G'))).toBe(0);
	});
});
