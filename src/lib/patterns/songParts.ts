// src/lib/patterns/songParts.ts
// What a pattern is in its song: the types song.ts's rolls make, the places saved with the patterns
// (`songParts`), and the few things the page needs before a song is rolled (a drum sound's kind, the
// key's chords, the place's name). The rest (song.ts, arrange.ts, changes.ts) is a chunk of its own,
// fetched soon after the page opens (songKit.ts), so it doesn't slow the first load (item 90).
// Pure (no Vue), unit-tested in song.test.ts.

import { NOTE_TO_SEMITONE, SCALES, freqToMidiExact, midiToFreq, nearestInScale, type KeyScale } from '../melody/theory';
import { chordLabel, plateSpelling } from '../../audio/drift';
import type { BassVoice } from '../../audio/bass';
import type { DrumRow, KitId } from '../../audio/drums';
import { SLOT_COUNT } from './slots';
import { BASS_LINES, GROOVES, SYNTH_VARIATIONS, partKey, type BassLine, type DrumRoles, type Groove, type PartKey, type SynthVariation } from './partKinds';

const mod = (n: number, m: number) => ((n % m) + m) % m;

// What a part is START

/** What a slot does besides its chord; a groove (item 69) is the drums and bass alone, an intro
 * (item 70) the main pattern with only some instruments (`keep`) */
// 'drop' (item 79): the main pattern's first bar after a build, in F (withDrop())
// Item 90's (arrange.ts): a 'bridge' (another chord, softer, the beat thinner), a 'break' (one bar where the
// band stops, the drums answer, the Synth runs or everybody plays one rhythm: `how`) and an 'ending' (the
// chord struck once and left to ring). Item 113's 'solo': the drummer's four bars, with the bass or alone (`how`:
// 0, 1, as SOLO_WAYS in src/lib/machines/drummer.ts)
export type Energy = 'main' | 'answer' | 'lift' | 'breakdown' | 'build' | 'groove' | 'intro' | 'drop' | 'bridge' | 'break' | 'ending' | 'solo';
export const ENERGIES: readonly Energy[] = ['main', 'answer', 'lift', 'breakdown', 'build', 'groove', 'intro', 'drop', 'bridge', 'break', 'ending', 'solo'];

/** What a part is in its song, where its energy doesn't say (item 90): for the pattern die's caption */
export const SONG_ROLES = ['chorus', 'verse2', 'bridge', 'turn', 'break', 'interlude', 'ending', 'keychange'] as const;
export type SongRole = typeof SONG_ROLES[number];

/** Where a form's parts are while a song is being made: its four, the main one first, then two more
 * (an intro and a building intro's second step, the drop, or what arrange.ts makes of them).
 * letters() then names all six in the order they're heard (item 90): no letter has a job of its own */
export const SONG_SLOTS = 4;
export const INTRO_SLOT = 4;
export const INTRO_SLOT_2 = 5;

/** The instruments an intro can keep */
export type IntroMachine = 'rhythm' | 'bass' | 'drums' | 'drift';
export const INTRO_MACHINES: readonly IntroMachine[] = ['rhythm', 'bass', 'drums', 'drift'];
/** Which instruments play in the main pattern (Drift: it holds a chord) */
export type SongHas = Record<IntroMachine, boolean>;

/** A chord's colour, for Drift's plates and the chord's name: a triad, or with its 7th, 9th or
 * 11th from the scale, or its 3rd swapped for the 4th */
export type ChordColor = 'triad' | 'seventh' | 'ninth' | 'eleventh' | 'sus4';

// What a repeated pattern can change (item 82; changes.ts makes them). Saved: never rename one
export const CHANGE_KINDS = ['beat', 'layer', 'ending'] as const;
export type ChangeKind = typeof CHANGE_KINDS[number];

export type SongPart = {
	degree: number;          // the chord: steps of the scale above the key's root (0 I, 3 IV, 4 V, 5 vi)
	energy: Energy;
	fill: 'none' | 'snare' | 'toms'; // a drum fill on the bar's last beat
	// Which of the part's bars its fill plays on (item 76): the last of each 4 or 2 where the
	// song's cells of it end there (a D ×4 one fill, not four), the groove playing on under it;
	// left out, every bar, the beat cleared for it (as before)
	fillEvery?: '2/2' | '4/4';
	openHats: boolean;       // the hats on the off-beats (a lift has them always)
	// a breakdown: the kick out, every drum, or every drum but the kick (item 87: a Slow swell's, building)
	drumsOut: 'kick' | 'all' | 'rest';
	bassHold: boolean;       // a breakdown's bass: one held note (else out)
	answerStep: 1 | -1;      // an answer's second half, a step of the scale up or down
	push?: boolean;          // syncopated: the Synth's and Bass's hits on beats 2–4 a sixteenth early
	color?: ChordColor;      // (a triad without)
	// A borrowed chord, from outside the key (♭VI, ♭VII, a secondary dominant): the parts moved
	// by `shift` semitones (the nearer way) instead of along the scale, its notes `quality`
	// (intervals above its root: [0, 4, 7] a major triad). `degree` is then only the nearest
	shift?: number;
	quality?: number[];
	// Parts that differ (item 63): the Synth's pattern varied, a new bass line, a new groove, and
	// the random numbers the variations draw from (rollSong() sets them on the full slots but A)
	vary?: SynthVariation;
	bassLine?: BassLine;
	groove?: Groove;
	seed?: number;
	// What it plays as the main pattern has it (item 87), in a kind of song known by it: its bass line
	// (Drill's slides), its beat (Jersey's kicks: no new groove, no open hats over its own), its
	// tune (Arp storm's runs: no variation, only the chord)
	keeps?: readonly SongOwn[];
	// An intro (item 70): the instruments that play in it
	keep?: IntroMachine[];
	// A build before a drop (item 79): thin in the low end, its bass out
	thin?: boolean;
	// What changes on some of its bars as it repeats (item 82, changes.ts), in a song that keeps
	// changing, and the seed they're drawn from (not saved: the pattern die rolls new ones)
	changes?: ChangeKind[];
	changeSeed?: number;
	// Item 90 (arrange.ts): its key, so many semitones above the song's (a key change: everything in it
	// moved, its chord and notes); which way a break or an ending is made; what it is in the song
	key?: number;
	how?: number;
	role?: SongRole;
	// Phase (item 90): the notes stay as they are, whatever the chord under them, and the Bass's (and slot 3's
	// of the Drums) fall this many steps behind the Synth's
	offset?: number;
	metre?: number;          // another of the kind's beats (Homemade: threes, fives, sevens): which of the context's (not saved)
	flip?: boolean;          // Marbles (item 90): its bounces play backwards, falling up
};

export const SONG_OWNS = ['bass', 'beat', 'tune'] as const;
export type SongOwn = typeof SONG_OWNS[number];

export function part(degree: number, energy: Energy, more: Partial<SongPart> = {}): SongPart {
	return { degree, energy, fill: 'none', openHats: false, drumsOut: 'kick', bassHold: false, answerStep: 1, ...more };
}

/** A song's layout of its own (item 87): the speeds tried (each time round the form, its bars a
 * chord) and the bars it may come to */
export type SongLayoutRecipe = { speeds: number[][]; bars: readonly [number, number] };

/**
 * Slow songs (item 87, the musician's: "a chord for four bars at 70 BPM lasts 14 seconds"): under 90
 * BPM each chord is held two bars, not four, the song about 32 bars (some 1¾ minutes at 70). Not
 * Ambient's, which are slow on purpose.
 */
export const SOON_UNDER_BPM = 90;
export const SOON: SongLayoutRecipe = { speeds: [[2, 2, 2, 2], [2, 2, 2], [2, 2], [2, -2]], bars: [24, 40] };

// What a part is END

// Chords and notes START

/** Whether a scale is minor (its third is minor): the forms pick their minor chords */
export function isMinorScale(scale: KeyScale): boolean {
	const s: readonly number[] = scale !== 'none' && SCALES[scale] ? SCALES[scale] : SCALES.major;
	return s.includes(3) && !s.includes(4);
}

/** The seven notes the chords are built on and the parts move along: the Melody Maker's scale
 * when it has seven, else major or natural minor (a pentatonic scale's or no scale's) */
export function harmonyScale(scale: KeyScale): readonly number[] {
	if (scale !== 'none' && SCALES[scale]?.length === 7) return SCALES[scale];
	return isMinorScale(scale) ? SCALES.naturalMinor : SCALES.major;
}

export const MAJOR = [0, 4, 7]; // a major triad, above its root

/** A pitch moved `k` steps along the scale (from `rootPc`), keeping its fine tuning and any
 * offset of a note that isn't in the scale */
export function stepHz(hz: number, k: number, rootPc: number, steps: readonly number[]): number {
	const exact = freqToMidiExact(hz);
	const m = Math.round(exact);
	const cents = exact - m;
	const base = nearestInScale(m, rootPc, steps);
	const rel = base - rootPc;
	const L = steps.length;
	const idx = steps.indexOf(mod(rel, 12));
	const at = Math.floor(rel / 12) * L + idx + k;
	return midiToFreq(rootPc + 12 * Math.floor(at / L) + steps[mod(at, L)] + (m - base) + cents);
}

/** The chord's notes (pitch classes): the triad on `degree` of the harmony scale */
export function chordPcs(degree: number, root: string, scale: KeyScale): number[] {
	const steps = harmonyScale(scale);
	const r = NOTE_TO_SEMITONE[root] ?? 9;
	return [0, 2, 4].map((k) => mod(r + steps[mod(degree + k, 7)], 12));
}

const COLOR_STEPS: Record<ChordColor, number[]> = {
	triad: [0, 2, 4], seventh: [0, 2, 4, 6], ninth: [0, 2, 4, 6, 8], eleventh: [0, 2, 4, 6, 8, 10], sus4: [0, 3, 4],
};
// The colours tried in turn when one doesn't make a named chord (a ♭9, a ♯4...)
const FALLBACK: Record<ChordColor, ChordColor[]> = {
	triad: ['triad'], seventh: ['seventh', 'triad'], ninth: ['ninth', 'seventh', 'triad'],
	eleventh: ['eleventh', 'ninth', 'seventh', 'triad'], sus4: ['sus4', 'seventh', 'triad'],
};

/** A part's chord (pitch classes, its root first): the scale's triad on its degree in its
 * colour, or a borrowed chord's notes */
export function partPcs(p: Pick<SongPart, 'degree' | 'color' | 'shift' | 'quality'>, root: string, scale: KeyScale): number[] {
	const r = NOTE_TO_SEMITONE[root] ?? 9;
	if (p.shift != null) return (p.quality ?? MAJOR).map((i) => mod(r + p.shift! + i, 12));
	const steps = harmonyScale(scale);
	const names = plateSpelling([], 'sharp');
	for (const c of FALLBACK[p.color ?? 'triad']) {
		const pcs = COLOR_STEPS[c].map((k) => mod(r + steps[mod(p.degree + k, 7)], 12));
		if (c === 'triad' || !chordLabel(pcs, names).includes('·')) return pcs;
	}
	return chordPcs(p.degree, root, scale);
}

// Chords and notes END

// Its instruments START

export type DrumKind = 'kick' | 'snare' | 'perc' | 'hat' | 'open' | 'crash';
const KINDS: Partial<Record<KitId, DrumKind>> = {
	kick: 'kick', sub: 'kick', subclick: 'kick', round: 'kick',
	snare: 'snare', clap: 'snare', rim: 'snare', pang: 'snare', crack: 'snare',
	tom: 'perc', conga: 'perc', wood: 'perc',
	closed: 'hat', shaker: 'hat', hat: 'hat', metal: 'hat',
	open: 'open', crash: 'crash', china: 'crash', sizzle: 'crash',
};

/** What a Drums slot's sound is ('kit:snare' a snare); a kept sound's is unknown (null) */
export function drumKind(ref: string): DrumKind | null {
	return ref.startsWith('kit:') ? KINDS[ref.slice(4) as KitId] ?? null : null;
}

/** Which Drums slot is the kick, the snare, the hats... by their sounds (else by position: the
 * kick 1, the snare 2, the hats 4) */
export function drumRoles(kinds: readonly (DrumKind | null)[]): DrumRoles & { crash: number | null } {
	const find = (k: DrumKind, fallback: number | null) => { const i = kinds.indexOf(k); return i >= 0 ? i : fallback; };
	const hat = find('hat', 3)!;
	return {
		kick: find('kick', 0)!, snare: find('snare', 1)!, hat, open: kinds.findIndex((k, i) => k === 'open' && i !== hat),
		perc: find('perc', null), crash: find('crash', null),
	};
}

export type SongContext = {
	root: string;
	scale: KeyScale;
	n: number;                  // steps
	padRange: [number, number]; // the Synth's pads (100–2000 Hz)
	bassRange?: [number, number];
	bass: BassVoice;            // Bass's sound and the tempo: how loud its line is, for the drop's long note
	tempo: number;
	drumKinds: (DrumKind | null)[]; // each Drums slot's sound, to find the kick, the snare...
	metres?: DrumRow[][];       // item 90: the beats a part's `metre` picks from
	drifting?: boolean;         // the Drift machine holds a chord (its Pulse then follows the energies)
	pumping?: boolean;          // Pump is on (item 105): a drop's Duck would dip Drift twice
};

/** What a part's variations play in: the key's own scale (a pentatonic one's five notes), the
 * part's chord, the range */
export function partKeyOf(p: SongPart, ctx: SongContext, range: [number, number]): PartKey {
	const own = ctx.scale !== 'none' && SCALES[ctx.scale] ? SCALES[ctx.scale] : harmonyScale(ctx.scale);
	return partKey(ctx.root, own, partPcs(p, ctx.root, ctx.scale), range[0], range[1]);
}

/** The key a pattern evolves in (Copy pressed twice, item 63): the key's own scale, its I chord */
export function evolveKey(root: string, scale: KeyScale, range: [number, number]): PartKey {
	return partKeyOf({ degree: 0 } as SongPart, { root, scale } as SongContext, range);
}

// Its instruments END

// The places START

// Each slot's place in the song (item 69): the part the Song dice made it as (its chord and
// energy, its variation and seed...), the main pattern's marked `main`. Saved with the patterns
// (`songParts`), so the pattern die rolls a slot again for its place; null where the Song dice
// made nothing (a slot copied into since, or a project from before)
export type SlotPart = SongPart & { main?: true };
const COLORS: readonly ChordColor[] = ['triad', 'seventh', 'ninth', 'eleventh', 'sus4'];
export const FILLS = ['none', 'snare', 'toms'] as const;

/** The places as saved: a part's fields at their defaults left out (slotPartsFrom() fills them
 * in), so a share link grows less. Written as they'd be read back (an intro's instruments in one
 * order, no `push: false`), so a rolled song saved and opened again is the same text (undo and the
 * dot compare that) */
export function slotPartsSaved(list: readonly (SlotPart | null)[]): (Partial<SlotPart> | null)[] {
	const plain = part(0, 'main');
	return list.map(slotPartFrom).map((p) => (p ? Object.fromEntries(Object.entries(p).filter(([k, v]) => v !== undefined && k !== 'changeSeed'
		&& (k === 'degree' || k === 'energy' || JSON.stringify(v) !== JSON.stringify((plain as any)[k])))) as Partial<SlotPart> : null));
}

/** Saved places, checked: six (an older project's four, E and F none), each a part or null, one
 * main at most (an older project: none) */
export function slotPartsFrom(v: unknown): (SlotPart | null)[] {
	const list = Array.isArray(v) ? v : [];
	let main = false;
	return Array.from({ length: SLOT_COUNT }, (_, s) => {
		const p = slotPartFrom(list[s]);
		if (p?.main) { if (main) delete p.main; main = true; }
		return p;
	});
}

function slotPartFrom(x: any): SlotPart | null {
	if (!x || typeof x !== 'object' || !ENERGIES.includes(x.energy) || !Number.isInteger(x.degree)) return null;
	const p: SlotPart = part(mod(x.degree, 7), x.energy, {
		fill: FILLS.includes(x.fill) ? x.fill : 'none',
		openHats: x.openHats === true,
		drumsOut: x.drumsOut === 'all' || x.drumsOut === 'rest' ? x.drumsOut : 'kick',
		bassHold: x.bassHold === true,
		answerStep: x.answerStep === -1 ? -1 : 1,
	});
	if (x.push === true) p.push = true;
	if (x.fillEvery === '2/2' || x.fillEvery === '4/4') p.fillEvery = x.fillEvery;
	if (COLORS.includes(x.color)) p.color = x.color;
	if (Number.isFinite(x.shift)) p.shift = mod(Math.round(x.shift), 12);
	if (Array.isArray(x.quality) && x.quality.length && x.quality.every((i: unknown) => Number.isInteger(i))) p.quality = x.quality.map((i: number) => mod(i, 12));
	if ((SYNTH_VARIATIONS as readonly unknown[]).includes(x.vary)) p.vary = x.vary;
	if ((BASS_LINES as readonly unknown[]).includes(x.bassLine)) p.bassLine = x.bassLine;
	if ((GROOVES as readonly unknown[]).includes(x.groove)) p.groove = x.groove;
	if (Number.isInteger(x.seed)) p.seed = x.seed;
	if (Array.isArray(x.keeps)) { const k = SONG_OWNS.filter((o) => x.keeps.includes(o)); if (k.length) p.keeps = k; }
	if (Array.isArray(x.keep)) p.keep = INTRO_MACHINES.filter((m) => x.keep.includes(m));
	if (x.thin === true) p.thin = true;
	if (Array.isArray(x.changes)) { const c = CHANGE_KINDS.filter((k) => x.changes.includes(k)); if (c.length) p.changes = c; }
	if (Number.isInteger(x.key) && x.key > 0 && x.key < 12) p.key = x.key;
	if (Number.isInteger(x.how) && x.how >= 0 && x.how < 4) p.how = x.how;
	if (SONG_ROLES.includes(x.role)) p.role = x.role;
	if (Number.isInteger(x.offset) && x.offset >= 0 && x.offset < 16) p.offset = x.offset;
	if (x.flip === true) p.flip = true;
	if (x.main === true) p.main = true;
	return p;
}

const ROLE_NAMES: Readonly<Record<SongRole, string>> = { chorus: 'chorus', verse2: 'second tune', bridge: 'bridge', turn: 'new ending', break: 'break',
	interlude: 'interlude', ending: 'ending', keychange: 'higher key' };
/** A slot's place in a word, for the pattern die's caption ("Roll C · breakdown") */
export function placeName(p: SlotPart | null, opening = false): string {
	if (!p) return 'variation';
	if (p.main) return 'main';
	if (p.role) return ROLE_NAMES[p.role];
	if (p.energy === 'intro') return 'intro';
	if (p.energy === 'groove') return opening ? 'intro' : 'groove';
	if (p.energy === 'breakdown') return 'breakdown';
	if (p.energy === 'build') return 'build';
	if (p.energy === 'drop') return 'drop';
	if (p.energy === 'solo') return 'drum solo';
	return 'variation';
}

// The places END
