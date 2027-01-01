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
/** What's strummed for a chord with more notes than a hand wants: the same chord with fewer (each of
 * its notes is one of the chord's), so it always fits */
export const SIMPLER: Record<string, string> = { maj9: 'maj7', maj11: 'maj7', 9: '7', 11: '7', m9: 'm7', m11: 'm7', add9: '', madd9: 'm' };

function slid(c: ChordAt, shapes: Record<string, Slide>, open: number): GuitarShape | null {
	const s = shapes[c.quality];
	if (!s) return null;
	// (the root's string is the first one played; its own fret in the shape comes off)
	const string = s.frets.findIndex((f) => f != null);
	let at = mod12(c.pc - open) - s.frets[string]!;
	if (at < 0) at += 12;
	const frets = s.frets.map((f) => (f == null ? null : f + at));
	return {
		frets, fingers: s.fingers.map((f, i) => (frets[i] ? f : 0)), // (at the neck's end, an open string wants no finger)
		...(s.barre && at ? { barre: { fret: at, from: s.barre[0], to: s.barre[1] } } : {}),
	};
}

/** Where the fingers go for a chord, with a capo on `capo`: at the neck's end where a songbook has it, else
 * the shape that slides, wherever it's nearest the end */
export function shapeFor(chord: ChordAt, capo = 0): GuitarShape | null {
	const c = { pc: mod12(chord.pc - capo), quality: SIMPLER[chord.quality] ?? chord.quality };
	const open = OPEN[`${c.pc}${c.quality ? ` ${c.quality}` : ''}`];
	if (open) return open;
	const ways = [slid(c, ON_A, 9), slid(c, ON_E, 4), slid(c, ON_D, 2)].filter((s): s is GuitarShape => !!s);
	const top = (s: GuitarShape) => Math.max(...s.frets.map((f) => f ?? 0));
	return ways.sort((a, b) => top(a) - top(b))[0] ?? null;
}

/** Whether a shape is an easy one: open strings, no barre */
export const isEasy = (s: GuitarShape | null) => !!s && !s.barre && s.frets.includes(0);
const isF = (s: GuitarShape) => s === OPEN['5'];

/** The fret (0, none, to 5) a capo makes most of a song's chords easy on, the lowest when several do; only
 * where it saves at least a barre chord (an F's small shape alone isn't worth one) */
export function bestCapo(chords: readonly ChordAt[]): number {
	const hard = (capo: number) => chords.reduce((n, c) => {
		const s = shapeFor(c, capo);
		return n + (isEasy(s) ? 0 : s && isF(s) ? 0.5 : 1);
	}, 0);
	let best = 0;
	for (let capo = 1; capo <= 5; capo++) if (hard(capo) <= hard(0) - 1 && hard(capo) < hard(best)) best = capo;
	return best;
}

/** What a guitarist plays for a chord: the shape's own name (with a capo the shape's, not the sound's), its
 * fingers, and in words what it stands for where that isn't its name */
export type PlayedChord = { name: string; words: string; shape: GuitarShape };
const AS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
export function playedChord(name: string, capo = 0): PlayedChord | null {
	const c = chordOf(name), shape = c && shapeFor(c, capo);
	if (!c || !shape) return null;
	const quality = SIMPLER[c.quality] ?? c.quality, simpler = quality !== c.quality;
	if (!capo && !simpler) return { name, words: '', shape };
	const root = capo ? AS[mod12(c.pc - capo)]! : /^[A-G][#b]?/.exec(name)![0];
	const said = name.replace('#', '♯').replace(/b/g, '♭');
	return { name: root + quality, words: `${capo && !simpler ? 'sounds as' : 'for'} ${said}`, shape };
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
