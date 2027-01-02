import { describe, expect, it } from 'vitest';
import { CHORD_NOTES, SIMPLER, STRINGS, bestCapo, chordNotes, chordOf, isEasy, fiveNotes, handPlace, playedChord, shapeFor, shapeWords } from './guitar';
import { chordLabel } from '../audio/drift';
import { SCALES, type ScaleName } from './melody/theory';

const mod12 = (n: number) => ((n % 12) + 12) % 12;
describe('the guitar helper', () => {
	it('reads the chords the app names', () => {
		expect(chordOf('Am')).toEqual({ pc: 9, quality: 'm' });
		expect(chordOf('Bbmaj7')).toEqual({ pc: 10, quality: 'maj7' });
		expect(chordOf('F#m7b5')).toEqual({ pc: 6, quality: 'm7b5' });
		expect(chordOf('B°')).toEqual({ pc: 11, quality: 'dim' });
		expect(chordOf('Cb')).toEqual({ pc: 11, quality: '' });
		for (const none of ['', 'A·D', 'A5·B', 'H']) expect(chordOf(none), none).toBeNull();
	});

	it('knows each kind of chord\'s notes as Drift names them', () => {
		const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
		for (const quality of Object.keys(CHORD_NOTES)) expect(chordLabel(chordNotes({ pc: 0, quality }), names), quality).toBe(`C${quality}`);
		expect(chordNotes(chordOf('Bm')!)).toEqual([11, 2, 6]);
	});

	it('names what\'s played: the shape, and the chord it stands for', () => {
		expect(playedChord('Am')).toMatchObject({ name: 'Am' });
		expect(playedChord('A', 2)).toMatchObject({ name: 'G' });
		expect(playedChord('Bbm9')).toMatchObject({ name: 'Bbm7' });
		expect(playedChord('A9', 2)).toMatchObject({ name: 'G7' });
		expect(playedChord('B°')).toMatchObject({ name: 'B°' });
		expect(playedChord('A·D')).toBeNull();
		expect(shapeWords(playedChord('C')!.shape)).toBe('not played, 3, 2, open, 1, open');
	});

	it('has a shape for every chord in every key and with every capo: its own notes, a hand can hold it, and no barre', () => {
		for (const quality of Object.keys(CHORD_NOTES)) for (let pc = 0; pc < 12; pc++) for (let capo = 0; capo <= 5; capo++) {
			const at = `${pc} ${quality} capo ${capo}`, s = shapeFor({ pc, quality }, capo)!;
			expect(s, at).toBeTruthy();
			expect(s.barre, at).toBeUndefined(); // (item 118)
			const q = SIMPLER[quality] ?? quality, plays = CHORD_NOTES[q]!;
			const played = s.frets.flatMap((f, i) => (f == null ? [] : [mod12(STRINGS[i]! + capo + f - pc)]));
			const got = [...new Set(played)].sort((a, b) => a - b);
			// all of the chord's notes, no other (but a seventh's fifth, as a songbook's C7 leaves it out)
			expect(got, at).toEqual(plays.filter((n) => n !== 7 || plays.length < 4 || got.includes(7)));
			for (const n of plays) expect(CHORD_NOTES[quality], at).toContain(n); // and a simpler one's are the chord's
			// three strings or more, next to each other but where an easy one leaves one out
			const on = s.frets.flatMap((f, i) => (f == null ? [] : [i]));
			expect(on.length, at).toBeGreaterThanOrEqual(3);
			if (!s.frets.includes(0)) expect(on[on.length - 1]! - on[0]!, at).toBe(on.length - 1);
			// three frets wide at most (a power chord's, and the easy ones', are as songbooks have them), no finger in two
			// places, a finger where a string is pressed, the first ones first
			const down = s.frets.filter((f): f is number => !!f);
			expect(Math.max(...down) - Math.min(...down), at).toBeLessThanOrEqual(2);
			expect(Math.max(...down), at).toBeLessThanOrEqual(8); // never far up the neck
			for (let i = 0; i < 6; i++) {
				expect(!!s.fingers[i], at).toBe(!!s.frets[i]);
				for (let j = i + 1; j < 6; j++) if (s.fingers[i] && s.fingers[i] === s.fingers[j]) {
					expect(s.frets[i], at).toBe(s.frets[j]);
					// (one finger over several strings: none of those between is left open, or pressed nearer the neck's end)
					for (let k = i; k < j; k++) expect(s.frets[k], at).toBeGreaterThanOrEqual(s.frets[i]!);
				}
			}
			if (q !== '5' && !isEasy(s)) expect(new Set(s.fingers.filter(Boolean)).size, at).toBeLessThanOrEqual(q === 'm7b5' ? 4 : 3);
		}
	});

	it('a hard chord gets a small shape, three or four strings; an easy one stays as songbooks have it (item 118)', () => {
		const frets = (name: string, capo = 0) => playedChord(name, capo)!.shape.frets.map((f) => f ?? 'x').join('');
		expect(['G', 'C', 'Am', 'E', 'Dm', 'B7'].map((n) => frets(n))).toEqual(['320003', 'x32010', 'x02210', '022100', 'xx0231', 'x21202']);
		expect(['F', 'Bm', 'Gm', 'Cm', 'F#m', 'Bb', 'Ebm', 'F7', 'Gm7', 'Bbmaj7', 'Bdim', 'F#m7b5'].map((n) => frets(n)))
			.toEqual(['xxx211', 'xx0432', 'xx0333', 'xx1013', 'xxx222', 'xx0331', 'xxx342', 'xx324x', 'xx3333', 'xx0335', 'xx343x', 'xx4555']);
		expect(frets('Bm', 2)).toBe('x02210'); // with the capo on, the open shape it makes
		expect(frets('A5')).toBe('x022xx');
		expect(frets('D5')).toBe('x577xx'); // (two fingers as it is)
	});

	it('puts the capo where a song is easiest, and none where it already is', () => {
		const song = (...names: string[]) => names.map((n) => chordOf(n)!);
		expect(bestCapo(song('Am', 'C', 'G', 'Em'))).toBe(0);
		expect(bestCapo(song('Am', 'F', 'C', 'G'))).toBe(0); // F alone: its small shape
		expect(bestCapo(song('Bbm', 'Db', 'Ab', 'Fm'))).toBe(1); // Am C G Em
		expect(bestCapo(song('Cm', 'Eb', 'Bb', 'Gm'))).toBe(3); // Am C G Em
		for (const c of song('Cm', 'Eb', 'Bb', 'Gm')) expect(isEasy(shapeFor(c, 3))).toBe(true);
	});

	it('plays along with five notes that are in the key: the major\'s or the minor\'s', () => {
		expect(fiveNotes(9, 'naturalMinor')).toEqual([9, 0, 2, 4, 7]);
		expect(fiveNotes(9, 'lydian')).toEqual([9, 11, 1, 4, 6]);
		expect(fiveNotes(0, 'none')).toEqual([0, 2, 4, 7, 9]);
		for (const [scale, steps] of Object.entries(SCALES)) {
			const five = fiveNotes(0, scale as ScaleName);
			expect(new Set(five).size, scale).toBe(5);
			expect(five.filter((n) => !(steps as readonly number[]).includes(n)), scale).toEqual([]);
		}
	});

	it('keeps the hand in one place: four frets near the fifth, notes on every string, past the capo', () => {
		// A minor: its best-known place
		const am = handPlace(9, 'naturalMinor', [9, 0, 4]);
		expect([am.from, am.to]).toEqual([5, 8]);
		expect(am.notes.filter((n) => n.string === 0).map((n) => n.fret)).toEqual([5, 8]);
		expect(am.notes.find((n) => n.string === 0 && n.fret === 5)).toEqual({ string: 0, fret: 5, pc: 9, chord: true, home: true });
		expect(new Set(am.notes.filter((n) => n.chord).map((n) => n.pc))).toEqual(new Set([9, 0, 4]));
		for (const scale of Object.keys(SCALES) as ScaleName[]) for (let root = 0; root < 12; root++) for (const capo of [0, 3, 5]) {
			const hand = handPlace(root, scale, [root], capo), says = `${scale} ${root}, capo ${capo}`;
			expect(hand.from, says).toBeGreaterThan(capo);
			if (!capo) expect(Math.abs(hand.from - 5), says).toBeLessThanOrEqual(scale === 'harmonicMinor' ? 3 : 2);
			expect(hand.to, says).toBeLessThanOrEqual(15);
			for (let string = 0; string < 6; string++) expect(hand.notes.filter((n) => n.string === string).length, says).toBeGreaterThanOrEqual(scale === 'harmonicMinor' ? 1 : 2);
			expect(new Set(hand.notes.map((n) => n.pc)), says).toEqual(new Set(fiveNotes(root, scale)));
			expect(hand.notes.some((n) => n.home), says).toBe(true);
			// The chord changes, the hand doesn't
			expect(handPlace(root, scale, [root + 5], capo).from, says).toBe(hand.from);
		}
	});
});
