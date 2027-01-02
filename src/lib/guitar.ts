// The guitar helper's music (item 98; pure, unit-tested): where the fingers go for a chord the app
// can name, which fret a capo makes a song easiest on, and the notes to play along with.
// A standard guitar: E A D G B E, the lowest string first; a fret is a semitone. A shape's frets are
// counted from the capo (0: the string as it is), as a guitarist reads them.

import { SCALES, type KeyScale } from './melody/theory';

const mod12 = (n: number) => ((n % 12) + 12) % 12;

/** The open strings as MIDI notes, the lowest first (E2 A2 D3 G3 B3 E4) */
export const STRINGS = [40, 45, 50, 55, 59, 64] as const;

const LETTER: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export type ChordAt = { pc: number; quality: string };

/** A chord's name as its root and what follows it ("Bbmaj7": 10, "maj7"); null for one that isn't
 * a chord's (nothing held, or notes that make none: "A·D") */
export function chordOf(name: string): ChordAt | null {
	const m = /^([A-G])([#b]?)(|m|maj7|m7|7|dim|°|m7b5|aug|sus2|sus4|add9|madd9|maj9|m9|9|5|m11|11|maj11)$/.exec(name);
	return m ? { pc: mod12(LETTER[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0)), quality: m[3] === '°' ? 'dim' : m[3]! } : null;
}

/** Each kind of chord's notes, above its root */
export const CHORD_NOTES: Record<string, readonly number[]> = {
	'': [0, 4, 7], m: [0, 3, 7], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], dim: [0, 3, 6], m7b5: [0, 3, 6, 10], aug: [0, 4, 8],
	sus2: [0, 2, 7], sus4: [0, 5, 7], add9: [0, 2, 4, 7], madd9: [0, 2, 3, 7], maj9: [0, 2, 4, 7, 11], m9: [0, 2, 3, 7, 10], 9: [0, 2, 4, 7, 10],
	5: [0, 7], m11: [0, 2, 3, 5, 7, 10], 11: [0, 2, 4, 5, 7, 10], maj11: [0, 2, 4, 5, 7, 11],
};
/** A chord's notes as pitch classes, its root first */
export const chordNotes = (c: ChordAt) => CHORD_NOTES[c.quality]!.map((n) => mod12(c.pc + n));

// Shapes START

/** Where the fingers go: a fret a string (null: don't play it), and which finger (0: none) */
export type GuitarShape = { frets: (number | null)[]; fingers: number[]; barre?: { fret: number; from: number; to: number } };

// (the frets and fingers a string, the lowest first: x not played)
const read = (frets: string, fingers: string): GuitarShape => ({
	frets: [...frets].map((c) => (c === 'x' ? null : Number(c))),
	fingers: [...fingers].map(Number),
});
// At the neck's end, as every songbook has them: "0m" is C minor... by the root's pitch class
const OPEN: Record<string, GuitarShape> = {
	'0': read('x32010', '032010'), '0 7': read('x32310', '032410'), '0 maj7': read('x32000', '032000'),
	'2': read('xx0232', '000132'), '2 m': read('xx0231', '000231'), '2 7': read('xx0212', '000213'), '2 maj7': read('xx0222', '000123'),
	'2 m7': read('xx0211', '000211'), '2 sus4': read('xx0233', '000134'), '2 sus2': read('xx0230', '000130'),
	'4': read('022100', '023100'), '4 m': read('022000', '023000'), '4 7': read('020100', '020100'), '4 maj7': read('021100', '031200'),
	'4 m7': read('020000', '020000'), '4 sus4': read('022200', '023400'), '4 5': read('022xxx', '012000'),
	'5': read('xx3211', '003211'), '5 maj7': read('xx3210', '003210'),
	'7': read('320003', '210003'), '7 7': read('320001', '320001'), '7 maj7': read('320002', '210003'),
	'9': read('x02220', '001230'), '9 m': read('x02210', '002310'), '9 7': read('x02020', '002030'), '9 maj7': read('x02120', '002130'),
	'9 m7': read('x02010', '002010'), '9 sus4': read('x02230', '001240'), '9 sus2': read('x02200', '001200'), '9 5': read('x022xx', '001200'),
	'11 7': read('x21202', '021304'),
};
// Shapes that slide along the neck, the frets above the first finger's: the root on the lowest string (E's
// shape), on the next (A's) or the one after (D's)
type Slide = { frets: (number | null)[]; fingers: number[]; barre?: [number, number] };
const slide = (frets: (number | null)[], fingers: string, barre?: [number, number]): Slide => ({ frets, fingers: [...fingers].map(Number), barre });
const x = null;
const ON_E: Record<string, Slide> = {
	'': slide([0, 2, 2, 1, 0, 0], '134211', [0, 5]), m: slide([0, 2, 2, 0, 0, 0], '134111', [0, 5]), 7: slide([0, 2, 0, 1, 0, 0], '131211', [0, 5]),
	m7: slide([0, 2, 0, 0, 0, 0], '131111', [0, 5]), maj7: slide([0, x, 1, 1, 0, x], '103420'), sus4: slide([0, 2, 2, 2, 0, 0], '123411', [0, 5]),
	5: slide([0, 2, 2, x, x, x], '134000'), aug: slide([0, x, 2, 1, 1, x], '104230'),
};
const ON_A: Record<string, Slide> = {
	'': slide([x, 0, 2, 2, 2, 0], '012341', [1, 5]), m: slide([x, 0, 2, 2, 1, 0], '013421', [1, 5]), 7: slide([x, 0, 2, 0, 2, 0], '013141', [1, 5]),
	m7: slide([x, 0, 2, 0, 1, 0], '013121', [1, 5]), maj7: slide([x, 0, 2, 1, 2, 0], '013241', [1, 5]), sus4: slide([x, 0, 2, 2, 3, 0], '012341', [1, 5]),
	sus2: slide([x, 0, 2, 2, 0, 0], '013411', [1, 5]), 5: slide([x, 0, 2, 2, x, x], '013400'),
	dim: slide([x, 0, 1, 2, 1, x], '012430'), m7b5: slide([x, 0, 1, 0, 1, x], '013240'), aug: slide([x, 2, 1, 0, 0, x], '032110', [3, 4]),
};
const ON_D: Record<string, Slide> = {
	dim: slide([x, x, 0, 1, 3, 1], '001243'), m7b5: slide([x, x, 0, 1, 1, 1], '001234'), aug: slide([x, x, 0, 3, 3, 2], '001342'), sus2: slide([x, x, 0, 2, 3, 0], '001341', [2, 5]),
};
// Small shapes (item 118): three or four strings, a finger laid over two to four of them at the most, for the chords whose
// usual shape is a hard one. First those with a string left open, by the root's pitch class as OPEN is ("3 aug" serves
// the three augmented chords with its notes, "4 sus2" Bsus4 too: the same three notes)
const SMALL_OPEN: Record<string, GuitarShape> = {
	'0 m': read('xx1013', '001024'), '1 m': read('xx2120', '002130'), '7 m': read('xx0333', '000111'), '11 m': read('xx0432', '000321'),
	'10': read('xx0331', '000231'), '3 7': read('xx1023', '001023'), '6 7': read('xx4320', '003210'), '10 7': read('xx0334', '000112'),
	'1 m7': read('xxx420', '000310'), '8 m7': read('xxx102', '000102'), '11 m7': read('xx0202', '000102'),
	'3 maj7': read('xx1033', '001033'), '10 maj7': read('xx0335', '000113'), '11 maj7': read('xx1302', '001302'),
	'0 sus2': read('xx0013', '000013'), '4 sus2': read('xx4400', '001200'), '5 sus2': read('xxx011', '000011'), '7 sus2': read('xx0233', '000123'),
	'1 dim': read('xx2020', '001020'), '5 dim': read('xxx101', '000102'), '10 dim': read('xxx320', '000210'),
	'5 m7b5': read('xx1101', '001203'), '8 m7b5': read('xx0102', '000102'), '11 m7b5': read('xx0201', '000201'),
	'0 aug': read('xxx110', '000120'), '1 aug': read('xxx221', '000231'), '2 aug': read('xx0332', '000231'), '3 aug': read('xx1003', '001002'),
};
// ...then those that slide, each with the string its root is on (they have no barre: one finger over its neighbours)
type SmallSlide = Slide & { root: number };
const small = (root: number, frets: (number | null)[], fingers: string): SmallSlide => ({ ...slide(frets, fingers), root });
const SMALL: Record<string, SmallSlide[]> = {
	'': [small(5, [x, x, x, 1, 0, 0], '000211'), small(4, [x, x, x, 0, 1, 0], '000132'), small(3, [x, x, x, 2, 2, 0], '000231')],
	m: [small(5, [x, x, x, 0, 0, 0], '000111'), small(4, [x, x, x, 1, 2, 0], '000231'), small(3, [x, x, x, 2, 1, 0], '000321')],
	7: [small(3, [x, x, x, 0, 0, 1], '000112'), small(2, [x, x, 1, 0, 2, x], '002130')],
	m7: [small(5, [x, x, 0, 0, 0, 0], '001111'), small(2, [x, x, 0, 2, 1, 1], '001322'), small(3, [x, x, x, 1, 0, 2], '000213')],
	maj7: [small(3, [x, x, x, 0, 0, 2], '000113'), small(5, [x, x, 1, 1, 0, 0], '002311')],
	sus2: [small(3, [x, x, x, 2, 0, 0], '000311'), small(5, [x, x, x, 0, 1, 1], '000133')],
	dim: [small(5, [x, x, x, 1, 0, 1], '000213'), small(4, [x, x, x, 0, 2, 0], '000132'), small(3, [x, x, 0, 1, 0, x], '001320')],
	m7b5: [small(2, [x, x, 0, 1, 1, 1], '001333')],
};

/** What's strummed for a chord with more notes than a hand wants: the same chord with fewer (each of
 * its notes is one of the chord's), so it always fits */
export const SIMPLER: Record<string, string> = { maj9: 'maj7', maj11: 'maj7', 9: '7', 11: '7', m9: 'm7', m11: 'm7', add9: '', madd9: 'm' };

function slid(c: ChordAt, s: Slide | undefined, open: number, string = s?.frets.findIndex((f) => f != null) ?? 0): GuitarShape | null {
	if (!s) return null;
	// (the root's string is the first one played, but in a small shape; its own fret in the shape comes off)
	let at = mod12(c.pc - open) - s.frets[string]!;
	if (at < 0) at += 12;
	const frets = s.frets.map((f) => (f == null ? null : f + at));
	// (at the neck's end an open string wants no finger, and the first fingers take the others)
	const fingers = s.fingers.map((f, i) => (frets[i] ? f : 0)), used = [0, ...new Set(fingers.filter(Boolean))].sort();
	return {
		frets, fingers: at ? fingers : fingers.map((f) => used.indexOf(f)),
		...(s.barre && at ? { barre: { fret: at, from: s.barre[0], to: s.barre[1] } } : {}),
	};
}

const nearest = (ways: (GuitarShape | null)[]) => {
	const top = (s: GuitarShape) => Math.max(...s.frets.map((f) => f ?? 0));
	return ways.filter((s): s is GuitarShape => !!s).sort((a, b) => top(a) - top(b))[0] ?? null;
};
const called = (pc: number, quality: string) => `${pc}${quality ? ` ${quality}` : ''}`;
const plain = (chord: ChordAt, capo: number): ChordAt => ({ pc: mod12(chord.pc - capo), quality: SIMPLER[chord.quality] ?? chord.quality });

/** A chord's usual shape, with a capo on `capo`: at the neck's end where a songbook has it, else the one that
 * slides, wherever it's nearest the end */
function usualShape(chord: ChordAt, capo: number): GuitarShape | null {
	const c = plain(chord, capo);
	return OPEN[called(c.pc, c.quality)] ?? nearest([slid(c, ON_A[c.quality], 9), slid(c, ON_E[c.quality], 4), slid(c, ON_D[c.quality], 2)]);
}
/** Where the fingers go for a chord, with a capo on `capo`: its usual shape where that's an easy one (or a power
 * chord's: two fingers), else a small one (item 118: no barre chord is needed for any song) */
export function shapeFor(chord: ChordAt, capo = 0): GuitarShape | null {
	const usual = usualShape(chord, capo), { pc, quality: q } = plain(chord, capo);
	if (isEasy(usual) || q === '5') return usual;
	// (a sus4 is the sus2 of its fourth, the same three notes; an augmented chord comes round every four frets)
	const c = q === 'sus4' ? { pc: mod12(pc + 5), quality: 'sus2' } : { pc: q === 'aug' ? pc % 4 : pc, quality: q };
	return SMALL_OPEN[called(c.pc, c.quality)] ?? nearest([...(SMALL[c.quality] ?? []).map((s) => slid(c, s, STRINGS[s.root]!, s.root)), ...(q === 'm7b5' ? [usual] : [])]) ?? usual;
}

/** Whether a shape is an easy one: open strings, no barre */
export const isEasy = (s: GuitarShape | null) => !!s && !s.barre && s.frets.includes(0);
const isF = (s: GuitarShape) => s === OPEN['5'];

/** The fret (0, none, to 5) a capo makes most of a song's usual chords easy on, the lowest when several do; only
 * where it saves at least a barre chord (an F's alone isn't worth one). By the usual shapes, not the small ones: what
 * it's for is the full, open chords */
export function bestCapo(chords: readonly ChordAt[]): number {
	const hard = (capo: number) => chords.reduce((n, c) => {
		const s = usualShape(c, capo);
		return n + (isEasy(s) ? 0 : s && isF(s) ? 0.5 : 1);
	}, 0);
	let best = 0;
	for (let capo = 1; capo <= 5; capo++) if (hard(capo) <= hard(0) - 1 && hard(capo) < hard(best)) best = capo;
	return best;
}

/** What a guitarist plays for a chord: the shape's own name (with a capo the shape's, not the sound's; Am7 for Am9)
 * and its fingers. (Until item 116 in words as well what it stood for, "sounds as A", "for Am9": they confused) */
export type PlayedChord = { name: string; shape: GuitarShape };
const AS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
export function playedChord(name: string, capo = 0): PlayedChord | null {
	const c = chordOf(name), shape = c && shapeFor(c, capo);
	if (!c || !shape) return null;
	const quality = SIMPLER[c.quality] ?? c.quality;
	if (!capo && quality === c.quality) return { name, shape };
	return { name: (capo ? AS[mod12(c.pc - capo)]! : /^[A-G][#b]?/.exec(name)![0]) + quality, shape };
}

/** A shape read out, the lowest string first: "3, 2, open, open, open, 3" */
export const shapeWords = (s: GuitarShape) => s.frets.map((f) => (f == null ? 'not played' : f || 'open')).join(', ');

// Shapes END

// Play along START

/** A note on the neck: its string (0 the lowest), its fret, whether it's one of the chord's, or the key's own (home) */
export type NeckNote = { string: number; fret: number; pc: number; chord: boolean; home: boolean };
/** One place for the hand: its first and last fret, and the notes there */
export type HandPlace = { from: number; to: number; notes: NeckNote[] };

/** The five notes of a key that fit whatever it plays: the major's or the minor's five (the pentatonic), one
 * that isn't in the scale giving way to its second (harmonic minor has no flat seventh) */
export function fiveNotes(rootPc: number, scale: KeyScale): number[] {
	const steps: readonly number[] = scale !== 'none' && SCALES[scale] ? SCALES[scale] : SCALES.major;
	const five = steps.includes(3) ? SCALES.pentMinor : SCALES.pentMajor;
	return five.map((n) => mod12(rootPc + (steps.includes(n) ? n : 2)));
}

/** Where the hand stays for a key: four frets, a finger each, with two of the five notes on every string, the
 * place nearest the fifth fret (past the capo, and never the open strings), so nothing but the green moves as
 * the chords change. The frets are the neck's own, whatever the capo */
export function handPlace(rootPc: number, scale: KeyScale, chordPcs: readonly number[], capo = 0): HandPlace {
	const five = fiveNotes(rootPc, scale);
	const at = (from: number) => STRINGS.map((open) => [0, 1, 2, 3].map((i) => from + i).filter((fret) => five.includes(mod12(open + fret))));
	const places = Array.from({ length: 12 }, (_, i) => capo + 1 + i).map((from) => {
		const strings = at(from);
		return { from, strings, short: strings.reduce((n, s) => n + Math.max(0, 2 - s.length), 0) };
	});
	const { from, strings } = places.sort((a, b) => a.short - b.short || Math.abs(a.from - 5) - Math.abs(b.from - 5) || a.from - b.from)[0]!;
	return {
		from, to: from + 3,
		notes: strings.flatMap((frets, string) => frets.map((fret) => {
			const pc = mod12(STRINGS[string]! + fret);
			return { string, fret, pc, chord: chordPcs.includes(pc), home: pc === mod12(rootPc) };
		})),
	};
}

// Play along END
