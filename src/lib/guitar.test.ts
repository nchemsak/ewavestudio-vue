import { describe, expect, it } from 'vitest';
import { SIMPLER, STRINGS, bestCapo, chordOf, isEasy, shapeFor, soloNotes } from './guitar';

const mod12 = (n: number) => ((n % 12) + 12) % 12;
const NOTES: Record<string, number[]> = {
	'': [0, 4, 7], m: [0, 3, 7], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], dim: [0, 3, 6], m7b5: [0, 3, 6, 10], aug: [0, 4, 8],
	sus2: [0, 2, 7], sus4: [0, 5, 7], add9: [0, 2, 4, 7], madd9: [0, 2, 3, 7], maj9: [0, 2, 4, 7, 11], m9: [0, 2, 3, 7, 10], 9: [0, 2, 4, 7, 10],
	5: [0, 7], m11: [0, 2, 3, 5, 7, 10], 11: [0, 2, 4, 5, 7, 10], maj11: [0, 2, 4, 5, 7, 11],
};

describe('the guitar helper', () => {
	it('reads the chords the app names', () => {
		expect(chordOf('Am')).toEqual({ pc: 9, quality: 'm' });
		expect(chordOf('Bbmaj7')).toEqual({ pc: 10, quality: 'maj7' });
		expect(chordOf('F#m7b5')).toEqual({ pc: 6, quality: 'm7b5' });
		expect(chordOf('B°')).toEqual({ pc: 11, quality: 'dim' });
		expect(chordOf('Cb')).toEqual({ pc: 11, quality: '' });
		for (const none of ['', 'A·D', 'A5·B', 'H']) expect(chordOf(none), none).toBeNull();
	});

	it('has a shape for every chord in every key and with every capo: its own notes, a hand can hold it', () => {
		for (const quality of Object.keys(NOTES)) for (let pc = 0; pc < 12; pc++) for (let capo = 0; capo <= 5; capo++) {
			const at = `${pc} ${quality} capo ${capo}`, s = shapeFor({ pc, quality }, capo)!;
			expect(s, at).toBeTruthy();
			const played = s.frets.flatMap((f, i) => (f == null ? [] : [mod12(STRINGS[i]! + capo + f - pc)]));
			const plays = NOTES[SIMPLER[quality] ?? quality]!;
			const got = [...new Set(played)].sort((a, b) => a - b);
			// all of the chord's notes, no other (a songbook's C7 leaves the fifth out)
			expect(got, at).toEqual(plays.filter((n) => n !== 7 || quality === '5' || got.includes(7)));
			if (!got.includes(7) && plays.includes(7)) expect(s.frets, at).toEqual([null, 3, 2, 3, 1, 0]);
			for (const n of plays) expect(NOTES[quality], at).toContain(n); // and a simpler one's are the chord's
			expect(played[0], at).toBe(0); // the root the lowest
			// four frets at most, no finger in two places, a finger where a string is pressed
			const down = s.frets.filter((f): f is number => !!f);
			expect(Math.max(...down) - Math.min(...down), at).toBeLessThanOrEqual(3);
			expect(Math.max(...down), at).toBeLessThanOrEqual(9); // never far up the neck
			for (let i = 0; i < 6; i++) {
				expect(!!s.fingers[i], at).toBe(!!s.frets[i]);
				for (let j = i + 1; j < 6; j++) if (s.fingers[i] && s.fingers[i] === s.fingers[j]) expect(s.frets[i], at).toBe(s.frets[j]);
			}
			if (s.barre) for (let i = s.barre.from; i <= s.barre.to; i++) expect(s.frets[i], at).toBeGreaterThanOrEqual(s.barre.fret);
		}
	});

	it('puts the capo where a song is easiest, and none where it already is', () => {
		const song = (...names: string[]) => names.map((n) => chordOf(n)!);
		expect(bestCapo(song('Am', 'C', 'G', 'Em'))).toBe(0);
		expect(bestCapo(song('Bbm', 'Db', 'Ab', 'Fm'))).toBe(1); // Am C G Em
		expect(bestCapo(song('Cm', 'Eb', 'Bb', 'Gm'))).toBe(3); // Am C G Em
		for (const c of song('Cm', 'Eb', 'Bb', 'Gm')) expect(isEasy(shapeFor(c, 3))).toBe(true);
	});

	it('shows the notes to solo with: the key\'s, the chord\'s marked', () => {
		const notes = soloNotes(9, 'pentMinor', [9, 0, 4]);
		expect(new Set(notes.map((n) => n.pc))).toEqual(new Set([9, 0, 2, 4, 7]));
		expect(new Set(notes.filter((n) => n.chord).map((n) => n.pc))).toEqual(new Set([9, 0, 4]));
		expect(notes.filter((n) => n.string === 0).map((n) => n.fret)).toEqual([0, 3, 5, 8, 10, 12]);
		expect(notes.find((n) => n.string === 0 && n.fret === 5)).toMatchObject({ root: true });
		// a chord from outside the key: its notes are there too
		expect(new Set(soloNotes(9, 'pentMinor', [5, 9, 0]).map((n) => n.pc))).toContain(5);
	});
});
