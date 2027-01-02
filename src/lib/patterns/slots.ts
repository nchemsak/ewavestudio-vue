// Patterns A–F (the plan's item 2, part 1; E and F since item 70): six pattern slots per
// project, four until item 70 (a project saved with four loads E and F empty). A slot holds the
// pattern, not the sound: which steps are on, their velocities, pitches, repeats and what the
// repeats play, and since the plan's item 13 the pads' waves and which pads get noise (the
// noise mask), so a slot can be a different groove of the same sound. A sound preset sets
// every slot's waves (setSlotWaves()); the Noise card's other settings stay shared. Since the
// plan's item 40 a slot keeps the Drift machine's Pulse too (its mode and Depth: Drift's rhythm;
// its chords stay the project's), which a Drift sound sets on every slot (setSlotPulse()).
//
// Saved as `patterns: { current, slots }` beside the lane, each slot a list of tracks from the
// start ({ machine: 'rhythm', ... }), so the machines to come (Bass, Drums, Drift) add a track
// to a slot without a second change to saved projects. A slot never used is null.
//
// The synth lane (instruments' 'synth-voice') is always the current slot's pattern as it's
// being edited: the engines, the pads and the export read the lane, as before. A slot's own
// copy of the current pattern is only brought up to date when another slot is picked, and
// buildSnapshot() writes the lane into it, so a saved project's current slot always matches.
// Pure (no Vue), unit-tested.

import { clampRatchet, clampRepeatNotes, type RepeatNotes } from '../../audio/ratchet';
import type { BassPattern } from '../../audio/bass';
import { DRUM_SLOTS, drumRow, everyUsed, fitDrumRow, fitEvery, savedDrumRow, type DrumEvery, type DrumRow, type SavedDrumRow } from '../../audio/drums';
import { clampPulseMode, type PulseMode } from '../../audio/driftPulse';
import { soloBarIn, type PatternSolos, type SoloBar } from '../machines/drummer';

export const SLOT_NAMES = ['A', 'B', 'C', 'D', 'E', 'F'] as const;
export const SLOT_COUNT = SLOT_NAMES.length;

/** A pattern's colour (item 70): `--slot` for its key, its chain cells and the display's strip
 * (the palette is in _themes.scss, --slot-0 to --slot-5); none for an empty cell */
export function slotColour(i: number | null | undefined): Record<string, string> | undefined {
	return i == null || i < 0 || i >= SLOT_COUNT ? undefined : { '--slot': `var(--slot-${i})` };
}

/** The synth lane's per-step lists a slot keeps (with the noise mask, which isn't the lane's) */
export const SLOT_FIELDS = ['steps', 'velocities', 'pitches', 'ratchets', 'repeatNotes', 'waveforms', 'accents', 'slides', 'every'] as const;

export type RhythmTrack = {
	machine: 'rhythm';
	steps: boolean[];
	velocities: number[];
	pitches: number[];
	ratchets: number[];
	repeatNotes: RepeatNotes[];
	// Per step Accent and Slide (the plan's item 42; a slot saved before has none: all off)
	accents: boolean[];
	slides: boolean[];
	// Per step, the bars it plays in (item 75, a drum step's Every): saved only when a step has
	// one (missing: every bar)
	every?: DrumEvery[];
	// The pads' waves and their noise switches (the plan's item 13; a slot saved before has
	// none until loaded: slotsFrom() gives it the project's)
	waveforms?: string[];
	noise?: boolean[];
};
// The Bass machine's track (the plan's item 4): its steps, velocities, pitches, and per step
// Accent, Slide and Tie (src/audio/bass.ts); its Every (item 75) is saved only when a step has one
export const BASS_FIELDS = ['steps', 'velocities', 'pitches', 'accents', 'slides', 'ties'] as const;
export type BassTrack = BassPattern & { machine: 'bass' };
// The Drums machine's track (the plan's item 5): a row per slot, its steps and velocities
export type DrumsTrack = { machine: 'drums'; rows: SavedDrumRow[] };
// The Drift machine's Pulse (the plan's item 40): its mode and Depth (src/audio/driftPulse.ts),
// as Drift's settings name them
export type DriftPulse = { pulseMode: PulseMode; pulseDepth: number };
export type DriftTrack = DriftPulse & { machine: 'drift' };
export type PatternTrack = RhythmTrack | BassTrack | DrumsTrack | DriftTrack; // more machines join this union
export type PatternSlot = { tracks: PatternTrack[] };
export type Slots = (PatternSlot | null)[];

/** The parts of a lane a slot reads and writes */
export type LaneLike = {
	steps: boolean[];
	velocities: number[];
	pitches?: number[];
	ratchets?: number[];
	repeatNotes?: string[];
	waveforms?: string[];
	accents?: boolean[];
	slides?: boolean[];
	every?: string[];
};

export function emptySlots(): Slots {
	return Array(SLOT_COUNT).fill(null);
}

/** An empty pattern: every step off, at full velocity, on the default note, one hit, Same;
 * with `wave`, every pad on it with noise */
export function emptyRhythm(n: number, hz: number, wave?: string): RhythmTrack {
	return {
		machine: 'rhythm',
		steps: Array(n).fill(false),
		velocities: Array(n).fill(1),
		pitches: Array(n).fill(hz),
		ratchets: Array(n).fill(1),
		repeatNotes: Array(n).fill('same'),
		accents: Array(n).fill(false),
		slides: Array(n).fill(false),
		...(wave ? { waveforms: Array(n).fill(wave), noise: Array(n).fill(true) } : {}),
	};
}

/** The Bass lane's pattern as a track (copies) */
export function bassTrackFrom(b: BassPattern): BassTrack {
	return {
		machine: 'bass', steps: [...b.steps], velocities: [...b.velocities], pitches: [...b.pitches],
		accents: [...b.accents], slides: [...b.slides], ties: [...b.ties],
		...(everyUsed(b.every) ? { every: [...b.every!] } : {}),
	};
}

/** The Drums rows as a track (copies, as saved: a variation's list only when it's used) */
export function drumsTrackFrom(rows: readonly SavedDrumRow[]): DrumsTrack {
	return { machine: 'drums', rows: rows.map(savedDrumRow) };
}

/** Drift's Pulse as a track (a copy of its two settings) */
export function driftTrackFrom(p: DriftPulse): DriftTrack {
	return { machine: 'drift', pulseMode: p.pulseMode, pulseDepth: p.pulseDepth };
}

/** The lane's pattern as a slot (copies, so editing the lane later doesn't change it), with
 * the Bass lane's, the Drums rows, the noise mask and Drift's Pulse when given */
export function slotFromLane(lane: LaneLike, hz: number, bass?: BassPattern | null, drums?: DrumRow[] | null,
	noise?: boolean[] | null, drift?: DriftPulse | null): PatternSlot {
	const n = lane.steps.length;
	return {
		tracks: [{
			machine: 'rhythm',
			steps: [...lane.steps],
			velocities: [...lane.velocities],
			pitches: lane.pitches ? [...lane.pitches] : Array(n).fill(hz),
			ratchets: lane.ratchets ? [...lane.ratchets] : Array(n).fill(1),
			repeatNotes: lane.repeatNotes ? [...lane.repeatNotes] as RepeatNotes[] : Array(n).fill('same'),
			accents: lane.accents ? [...lane.accents] : Array(n).fill(false),
			slides: lane.slides ? [...lane.slides] : Array(n).fill(false),
			...(everyUsed(lane.every) ? { every: fitEvery(lane.every, n) } : {}),
			...(Array.isArray(lane.waveforms) ? { waveforms: [...lane.waveforms] } : {}),
			...(Array.isArray(noise) ? { noise: [...noise] } : {}),
		} as PatternTrack, ...(bass ? [bassTrackFrom(bass)] : []), ...(drums ? [drumsTrackFrom(drums)] : []),
		...(drift ? [driftTrackFrom(drift)] : [])],
	};
}

/** A slot's Rhythm track, or null */
export function rhythmOf(slot: PatternSlot | null | undefined): RhythmTrack | null {
	return (slot?.tracks.find((t) => t.machine === 'rhythm') as RhythmTrack | undefined) ?? null;
}

/** A slot's Bass track, or null */
export function bassOf(slot: PatternSlot | null | undefined): BassTrack | null {
	return (slot?.tracks.find((t) => t.machine === 'bass') as BassTrack | undefined) ?? null;
}

/** A slot's Drums track, or null */
export function drumsOf(slot: PatternSlot | null | undefined): DrumsTrack | null {
	return (slot?.tracks.find((t) => t.machine === 'drums') as DrumsTrack | undefined) ?? null;
}

/** A slot's Drift track, or null */
export function driftOf(slot: PatternSlot | null | undefined): DriftTrack | null {
	return (slot?.tracks.find((t) => t.machine === 'drift') as DriftTrack | undefined) ?? null;
}

/** The Pulse a slot plays: its own, or for a slot without one (never used) Off, Depth kept at
 * `depth` (the knob doesn't jump; Off's Depth plays nothing) */
export function driftPulseOf(slot: PatternSlot | null | undefined, depth: number): DriftPulse {
	const t = driftOf(slot);
	return t ? { pulseMode: t.pulseMode, pulseDepth: t.pulseDepth } : { pulseMode: 'off', pulseDepth: depth };
}

/** Every slot on one Pulse (a Drift sound sets it on every pattern, the plan's item 40); a slot
 * never used gets a Drift track of its own, unless the Pulse is Off (it loads Off anyway) */
export function setSlotPulse(slots: Slots, p: DriftPulse): Slots {
	return slots.map((slot) => {
		if (!slot) return p.pulseMode === 'off' ? null : { tracks: [driftTrackFrom(p)] };
		const others = slot.tracks.filter((t) => t.machine !== 'drift');
		return { tracks: [...others, driftTrackFrom(p)] };
	});
}

/** Empty Drums rows: every step off, at full velocity, no variations */
export function emptyDrumRows(n: number): DrumRow[] {
	return Array.from({ length: DRUM_SLOTS }, () => drumRow(n));
}

/** A slot's Drums rows (copies; empty ones for a slot without them) */
export function drumRowsOf(slot: PatternSlot | null | undefined, n: number): DrumRow[] {
	const t = drumsOf(slot);
	return t ? Array.from({ length: DRUM_SLOTS }, (_, i) => fitDrumRow(t.rows[i], n)) : emptyDrumRows(n);
}

/** An empty Bass track */
export function emptyBass(n: number, hz: number): BassTrack {
	return {
		machine: 'bass', steps: Array(n).fill(false), velocities: Array(n).fill(1), pitches: Array(n).fill(hz),
		accents: Array(n).fill(false), slides: Array(n).fill(false), ties: Array(n).fill(false),
	};
}

/** Writes a slot's Bass pattern into the Bass lane (an empty one for a slot without it) */
export function loadBassIntoLane(lane: BassPattern, slot: PatternSlot | null | undefined, n: number, hz: number) {
	const t = bassOf(slot) ?? emptyBass(n, hz);
	for (const f of BASS_FIELDS) (lane as any)[f] = [...(t as any)[f]];
	lane.every = fitEvery(t.every, t.steps.length);
}

/** Writes a slot's pattern into the lane (an empty pattern for a slot never used, its pads on
 * `wave`, the main wave, with noise); returns the slot's noise mask (null: keep the mask) */
export function loadIntoLane(lane: LaneLike, slot: PatternSlot | null | undefined, n: number, hz: number,
	wave = 'sine'): boolean[] | null {
	const t = rhythmOf(slot) ?? emptyRhythm(n, hz, wave);
	lane.steps = [...t.steps];
	lane.velocities = [...t.velocities];
	if (lane.pitches) lane.pitches = [...t.pitches];
	if (lane.ratchets) lane.ratchets = [...t.ratchets];
	if (lane.repeatNotes) lane.repeatNotes = [...t.repeatNotes];
	if (lane.accents) lane.accents = [...t.accents];
	if (lane.slides) lane.slides = [...t.slides];
	if (lane.every) lane.every = fitEvery(t.every, t.steps.length);
	if (t.waveforms) lane.waveforms = [...t.waveforms];
	return t.noise ? [...t.noise] : null;
}

/** Every slot's pads on one wave (a sound preset sets it on every slot, the plan's item 13);
 * a slot never used stays so (it loads on the main wave) */
export function setSlotWaves(slots: Slots, wave: string, n: number): Slots {
	return slots.map((slot) => (slot ? {
		tracks: slot.tracks.map((t) => (t.machine === 'rhythm' ? { ...t, waveforms: Array(n).fill(wave) } : t)),
	} : slot));
}

/** Whether a slot has any step on (its button shows it holds something) */
export function slotHasSteps(slot: PatternSlot | null | undefined): boolean {
	return !!slot?.tracks.some((t) => (t.machine === 'drums' ? t.rows.some((r) => r.steps.some(Boolean))
		: t.machine === 'drift' ? false : t.steps.some(Boolean)));
}

/** A slot with every Rhythm pitch passed through `f` (a key or scale change moves every slot) */
export function mapSlotPitches(slot: PatternSlot | null, f: (pitches: number[]) => number[],
	fBass?: (pitches: number[]) => number[]): PatternSlot | null {
	if (!slot) return slot;
	return {
		tracks: slot.tracks.map((t) => (t.machine === 'rhythm' ? { ...t, pitches: f([...t.pitches]) }
			: t.machine === 'bass' && fBass ? { ...t, pitches: fBass([...t.pitches]) } : t)),
	};
}

// Loading START

function list<T>(from: unknown, n: number, fill: T, each: (x: unknown) => T): T[] {
	const a = Array.isArray(from) ? from : [];
	return Array.from({ length: n }, (_, i) => (i < a.length ? each(a[i]) : fill));
}

/** What every slot shared before slots kept their own (the plan's item 13; Drift's Pulse, item
 * 40): an older slot gets these */
export type SharedPads = { waveforms?: string[] | null; noise?: boolean[] | null; pulse?: DriftPulse | null };

function trackFrom(t: any, n: number, hz: number, bassHz: number, shared?: SharedPads): PatternTrack | null {
	const num = (d: number) => (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : d);
	// A note's pitch: as high as anyone hears at most, as the lane's (snapshot.ts)
	const pitch = (d: number) => (x: unknown) => { const v = num(d)(x); return v > 0 ? Math.min(20000, v) : d; };
	if (t && typeof t === 'object' && t.machine === 'drift') {
		const depth = num(0.7)(t.pulseDepth);
		return { machine: 'drift', pulseMode: clampPulseMode(t.pulseMode), pulseDepth: Math.min(1, Math.max(0, depth)) };
	}
	if (t && typeof t === 'object' && t.machine === 'drums') {
		if (!Array.isArray(t.rows)) return null;
		return {
			machine: 'drums',
			// Each row's lists fitted to n steps, its variations too (item 34; none in an older slot)
			rows: Array.from({ length: DRUM_SLOTS }, (_, i) => savedDrumRow(fitDrumRow(t.rows[i], n))),
		};
	}
	if (!t || typeof t !== 'object' || !Array.isArray(t.steps)) return null;
	if (t.machine === 'bass') {
		const bool = (x: unknown) => x === true;
		return {
			machine: 'bass',
			steps: list(t.steps, n, false, bool),
			velocities: list(t.velocities, n, 1, (x) => Math.min(1, Math.max(0, num(1)(x)))),
			pitches: list(t.pitches, n, bassHz, pitch(bassHz)),
			accents: list(t.accents, n, false, bool),
			slides: list(t.slides, n, false, bool),
			ties: list(t.ties, n, false, bool),
			...(everyUsed(t.every) ? { every: fitEvery(t.every, n) } : {}),
		};
	}
	if (t.machine !== 'rhythm') return null;
	// The waves and noise: the slot's own, else (saved before item 13) the project's shared ones
	const waves = Array.isArray(t.waveforms) ? t.waveforms : shared?.waveforms;
	const noise = Array.isArray(t.noise) ? t.noise : shared?.noise;
	return {
		machine: 'rhythm',
		steps: list(t.steps, n, false, (x) => x === true),
		velocities: list(t.velocities, n, 1, (x) => Math.min(1, Math.max(0, num(1)(x)))),
		pitches: list(t.pitches, n, hz, pitch(hz)),
		ratchets: list(t.ratchets, n, 1, (x) => clampRatchet(x as number)),
		repeatNotes: list(t.repeatNotes, n, 'same' as RepeatNotes, (x) => clampRepeatNotes(x as string)),
		// Accent and Slide (item 42): a slot saved before has none
		accents: list(t.accents, n, false, (x) => x === true),
		slides: list(t.slides, n, false, (x) => x === true),
		// Every (item 75): a slot saved before has none
		...(everyUsed(t.every) ? { every: fitEvery(t.every, n) } : {}),
		...(Array.isArray(waves) ? { waveforms: list(waves, n, 'sine', (x) => (typeof x === 'string' && x ? x : 'sine')) } : {}),
		...(Array.isArray(noise) ? { noise: list(noise, n, true, (x) => x !== false) } : {}),
	};
}

/** A saved project's slots, checked: a damaged slot is dropped (null), lists fitted to n steps;
 * a Rhythm track without waves or noise (saved before item 13) gets `shared`'s. A project saved
 * before slots kept Drift's Pulse (item 40: no slot has a Drift track) gets `shared.pulse` in
 * every slot, so each plays as it did */
export function slotsFrom(saved: unknown, n: number, hz: number, bassHz = hz / 4, shared?: SharedPads): Slots {
	const a = Array.isArray(saved) ? saved : [];
	const slots: Slots = Array.from({ length: SLOT_COUNT }, (_, i) => {
		const s: any = a[i];
		if (!s || typeof s !== 'object' || !Array.isArray(s.tracks)) return null;
		const tracks = s.tracks.map((t: any) => trackFrom(t, n, hz, bassHz, shared)).filter(Boolean) as PatternTrack[];
		return tracks.length ? { tracks } : null;
	});
	const before40 = !slots.some((slot) => driftOf(slot));
	return before40 && shared?.pulse ? setSlotPulse(slots, shared.pulse) : slots;
}

/** A saved current slot, 0–5 (anything else: A) */
export function slotIndexFrom(x: unknown): number {
	return Number.isInteger(x) && (x as number) >= 0 && (x as number) < SLOT_COUNT ? (x as number) : 0;
}

// Loading END

// Chain START
// The chain (the plan's item 2, part 2): cells under the slots, each a slot or empty. While it's
// on, playing follows the filled cells in order, round again at the end. Eight cells a bar each
// until item 53; since then 16, each played ×1, ×2, ×4 or ×8 (its repeats): up to 128 bars, a
// whole song. A project saved with eight cells loads them as the first eight, ×1.

export const CHAIN_LENGTH = 16;
/** What a cell can repeat: 1, 2, 4 or 8 bars */
export const CHAIN_REPEATS = [1, 2, 4, 8] as const;

export type Chain = (number | null)[];

export function emptyChain(): Chain {
	return Array(CHAIN_LENGTH).fill(null);
}

/** A saved chain, checked: 16 cells, each a slot 0–5 or null (a project's 8 as the first 8) */
export function chainFrom(saved: unknown): Chain {
	const a = Array.isArray(saved) ? saved : [];
	return Array.from({ length: CHAIN_LENGTH }, (_, i) => {
		const x = a[i];
		return Number.isInteger(x) && x >= 0 && x < SLOT_COUNT ? x : null;
	});
}

/** Every cell ×1 */
export function emptyRepeats(): number[] {
	return Array(CHAIN_LENGTH).fill(1);
}

/** Saved repeats, checked: 16 of 1, 2, 4 or 8 (anything else, and a project from before them, ×1) */
export function repeatsFrom(saved: unknown): number[] {
	const a = Array.isArray(saved) ? saved : [];
	return Array.from({ length: CHAIN_LENGTH }, (_, i) => ((CHAIN_REPEATS as readonly number[]).includes(a[i]) ? a[i] : 1));
}

/** The filled cells, in order: their positions in the chain */
export function chainCells(chain: Chain): number[] {
	return chain.flatMap((s, i) => (s == null ? [] : [i]));
}

/** The cell after `cell` (a position in the chain; −1: before the first), round the end; null with none */
export function nextChainCell(chain: Chain, cell: number): number | null {
	const cells = chainCells(chain);
	if (!cells.length) return null;
	return cells.find((i) => i > cell) ?? cells[0];
}

/** Where the chain is: a cell, and which of its repeats (0 the first) */
export type ChainPos = { cell: number; rep: number };

/** The bar after `pos` (cell −1: before the first): the cell's next repeat, else the next filled
 * cell's first, round the end; null with none */
export function nextChainPos(chain: Chain, repeats: readonly number[], pos: ChainPos): ChainPos | null {
	if (pos.cell >= 0 && chain[pos.cell] != null && pos.rep + 1 < (repeats[pos.cell] ?? 1)) return { cell: pos.cell, rep: pos.rep + 1 };
	const cell = nextChainCell(chain, pos.cell);
	return cell == null ? null : { cell, rep: 0 };
}

/** The bar after `pos` with a jump asked for (item 80): the jump's cell from its first bar, if it's
 * still filled; else the bar after `pos` as always */
export function jumpChainPos(chain: Chain, repeats: readonly number[], pos: ChainPos, jump: number | null): ChainPos | null {
	if (jump != null && chain[jump] != null) return { cell: jump, rep: 0 };
	return nextChainPos(chain, repeats, pos);
}

/** The song's bars: each filled cell's slot as many times as it repeats */
export function chainBarSlots(chain: Chain, repeats: readonly number[]): number[] {
	return chainCells(chain).flatMap((i) => Array(repeats[i] ?? 1).fill(chain[i]));
}

/** How many bars the song is */
export function chainLength(chain: Chain, repeats: readonly number[]): number {
	return chainCells(chain).reduce((n, i) => n + (repeats[i] ?? 1), 0);
}

/** Which bar of the song `pos` is, from 0 (−1 before the first) */
export function chainBarAt(chain: Chain, repeats: readonly number[], pos: ChainPos): number {
	if (pos.cell < 0 || chain[pos.cell] == null) return -1;
	return chainCells(chain).filter((i) => i < pos.cell).reduce((n, i) => n + (repeats[i] ?? 1), 0) + pos.rep;
}

/** Chop in the song (item 75): no cell marked; the saved marks, checked (16 booleans; a project
 * from before them, none) */
export function emptyChainChop(): boolean[] {
	return Array(CHAIN_LENGTH).fill(false);
}
export function chainChopFrom(saved: unknown): boolean[] {
	const a = Array.isArray(saved) ? saved : [];
	return Array.from({ length: CHAIN_LENGTH }, (_, i) => a[i] === true);
}

/** What the song's bar at `pos` asks of Chop (item 75): it plays there when its cell is marked,
 * or no filled cell is (an emptied cell's mark is kept, hidden, as its repeats are); the bar
 * ends a change when the next bar plays another pattern, or it's the song's last (round again
 * after it). Null before the first bar. */
export function chopSongBar(chain: Chain, repeats: readonly number[], marks: readonly boolean[], pos: ChainPos): { on: boolean; change: boolean } | null {
	if (pos.cell < 0 || chain[pos.cell] == null) return null;
	const marked = chainCells(chain).some((i) => marks[i]);
	const next = nextChainPos(chain, repeats, pos);
	const last = !next || chainBarAt(chain, repeats, next) === 0;
	return { on: !marked || !!marks[pos.cell], change: last || chain[next!.cell] !== chain[pos.cell] };
}

/** chopSongBar() for each bar of the song, in order (the export's) */
export function chopSongBars(chain: Chain, repeats: readonly number[], marks: readonly boolean[]): { on: boolean; change: boolean }[] {
	return chainCells(chain).flatMap((cell) =>
		Array.from({ length: repeats[cell] ?? 1 }, (_, rep) => chopSongBar(chain, repeats, marks, { cell, rep })!));
}

/** The crash marks (item 79): a marked cell starts with the Sizzle, a cymbal on its first bar's
 * beat 1, whatever the kit (both engines play it through the Drums machine: its level, mute and
 * pedals). Saved as `patterns.chainCrash` (16 booleans) where any is marked; a project from
 * before them has none. Roll a song marks its drop's cell. */
export const emptyChainCrash = emptyChainChop;
export const chainCrashFrom = chainChopFrom;
/** Whether the song's bar at `pos` starts with a crash: its cell's first bar, the cell marked */
export function crashSongBar(chain: Chain, marks: readonly boolean[], pos: ChainPos): boolean {
	return pos.cell >= 0 && chain[pos.cell] != null && pos.rep === 0 && !!marks[pos.cell];
}
/** crashSongBar() for each bar of the song, in order (the export's) */
export function crashSongBars(chain: Chain, repeats: readonly number[], marks: readonly boolean[]): boolean[] {
	return chainCells(chain).flatMap((cell) => Array.from({ length: repeats[cell] ?? 1 }, (_, rep) => crashSongBar(chain, marks, { cell, rep })));
}

/** The sweep's marks (item 106): a marked cell is swept into, and landed on (src/audio/sweep.ts). Saved as
 * `patterns.chainSweep` (16 booleans) where any is marked. */
export const emptyChainSweep = emptyChainChop;
export const chainSweepFrom = chainChopFrom;
/** How many bars after the one at `pos` the next marked cell starts (1: with the next bar), looking `most` bars
 * ahead and round the end; 0 with none that near. `jump`: a cell asked for at the next bar (jumpChainPos). */
export function barsToMark(chain: Chain, repeats: readonly number[], marks: readonly boolean[], pos: ChainPos, most: number, jump: number | null = null): number {
	let at: ChainPos | null = pos;
	for (let k = 1; k <= most; k++) {
		at = jumpChainPos(chain, repeats, at, k === 1 ? jump : null);
		if (!at) return 0;
		if (at.rep === 0 && marks[at.cell]) return k;
	}
	return 0;
}
/** For each bar of the song, in order (the export's): how many bars to the next marked cell (0: none within `most`),
 * going round the end only where the song does, and whether it's a marked cell's first */
export function sweepSongBars(chain: Chain, repeats: readonly number[], marks: readonly boolean[], most: number, loop: boolean): { ahead: number; lands: boolean }[] {
	const total = chainLength(chain, repeats);
	return chainCells(chain).flatMap((cell) => Array.from({ length: repeats[cell] ?? 1 }, (_, rep) => {
		const ahead = barsToMark(chain, repeats, marks, { cell, rep }, most);
		return { ahead: ahead && (loop || chainBarAt(chain, repeats, { cell, rep }) + ahead < total) ? ahead : 0, lands: crashSongBar(chain, marks, { cell, rep }) };
	}));
}

/** Each bar of the song, in order (the export's): the drum solo's it is (item 113), or null. `solos`: each pattern's */
export function soloSongBars(chain: Chain, repeats: readonly number[], solos: PatternSolos): (SoloBar | null)[] {
	return chainCells(chain).flatMap((c) => Array.from({ length: repeats[c] ?? 1 }, (_, rep) => { const way = solos[chain[c]!]; return way ? { way, bar: soloBarIn(repeats[c] ?? 1, rep) } : null; }));
}

/** Where each bar of the song, in order, is in a drummer's eight, 0 to 7 (item 106, src/audio/drummer.ts): the eighth
 * has the fill. It leads out of a part (the cells in a row that play one pattern), or comes every eighth bar of a
 * longer one, and never within eight bars of the last; the song's last bar has one after four, for it goes round.
 * `solos`: each pattern's drum solo (item 113), which is a fill in itself: the count starts again after it. */
export function songPhrases(chain: Chain, repeats: readonly number[], solos: readonly unknown[] = []): number[] {
	const parts: number[] = [], solo: boolean[] = [];
	let was: number | null = null;
	for (const c of chainCells(chain)) {
		const bars = repeats[c] ?? 1;
		if (chain[c] === was) parts[parts.length - 1]! += bars;
		else { parts.push(bars); solo.push(!!solos[chain[c]!]); }
		was = chain[c]!;
	}
	let since = 0;
	return parts.flatMap((of, p) => Array.from({ length: of }, (_, at) => {
		if (solo[p]) { since = 0; return at % 8; }
		const last = at === of - 1, fill = (last || at % 8 === 7) && since >= (last && p === parts.length - 1 ? 3 : 7);
		const phrase = fill ? 7 : since % 8 === 7 ? 3 : since % 8;
		since = fill ? 0 : since + 1;
		return phrase;
	}));
}

/** A cell clicked: — → A → B → … → F → — (back: the other way) */
export function cycleCell(value: number | null, back = false): number | null {
	const order = [null, ...SLOT_NAMES.map((_, i) => i)];
	const at = order.indexOf(value);
	return order[(at + (back ? order.length - 1 : 1)) % order.length];
}

/** A cell's repeats clicked: ×1 → ×2 → ×4 → ×8 → ×1 (back: the other way) */
export function cycleRepeat(value: number, back = false): number {
	const order = CHAIN_REPEATS as readonly number[];
	const at = Math.max(0, order.indexOf(value));
	return order[(at + (back ? order.length - 1 : 1)) % order.length];
}

/** A chain as words: "A×4 B C×2" */
export function chainText(chain: Chain, repeats: readonly number[], names: readonly string[] = SLOT_NAMES): string {
	return chainCells(chain).map((i) => `${names[chain[i]!]}${(repeats[i] ?? 1) > 1 ? `×${repeats[i]}` : ''}`).join(' ');
}

// Chain END

// Comparing projects START
// Which slot is showing is not an edit: picking one, or the chain playing through them, mustn't
// make an undo step or the unsaved dot. So undo and the dot compare this form of a snapshot:
// without the current slot's index, without the synth lane's pattern, its waves and the noise
// mask, the Bass lane's and the Drums rows, and Drift's Pulse (they're in its slot too:
// buildSnapshot writes them there), and with an empty pattern the same as a slot never used
// (which loads with every pad on one wave, with noise, and Pulse Off).

function blankTrack(t: any): boolean {
	if (t?.machine === 'drums') return Array.isArray(t.rows) && t.rows.every(blankTrack);
	// Drift's Pulse: Off is as a slot never used (its Depth plays nothing)
	if (t?.machine === 'drift') return t.pulseMode === 'off';
	return !!t && Array.isArray(t.steps) && t.steps.every((s: unknown) => !s)
		&& (t.velocities ?? []).every((v: unknown) => v === 1)
		&& (t.ratchets ?? []).every((r: unknown) => r === 1)
		&& (t.repeatNotes ?? []).every((n: unknown) => n === 'same')
		&& ['accents', 'slides', 'ties', 'ghosts'].every((f) => (t[f] ?? []).every((x: unknown) => !x))
		&& (t.repeats ?? []).every((r: unknown) => r === 1)
		&& (t.chances ?? []).every((c: unknown) => c === 100)
		&& (t.every ?? []).every((e: unknown) => e === 'all')
		&& new Set(t.pitches ?? []).size <= 1
		&& new Set(t.waveforms ?? []).size <= 1
		&& (t.noise ?? []).every((x: unknown) => x === true);
}

// Undo, the dot and a backup compare text, so every field goes in one order: a rolled song's
// patterns, a change's, the lanes' and what's read from a save are written in orders of their own,
// and a song only played, or undone to where it was saved, isn't an edit
function inOrder(x: any): any {
	if (!x || typeof x !== 'object') return x;
	if (Array.isArray(x)) return x.some((v) => v && typeof v === 'object') ? x.map(inOrder) : x;
	return Object.fromEntries(Object.keys(x).sort().map((k) => [k, inOrder(x[k])]));
}

export function comparableProject(data: any): any {
	if (!data || typeof data !== 'object' || !data.patterns || !Array.isArray(data.patterns.slots)) return data;
	const c = JSON.parse(JSON.stringify(data));
	const { current, ...patterns } = c.patterns;
	void current;
	// Six slots since item 70: a project saved with four has E and F empty
	patterns.slots = Array.from({ length: Math.max(SLOT_COUNT, patterns.slots.length) }, (_, i) => patterns.slots[i] ?? null).map((s: any) => {
		if (!s || (Array.isArray(s.tracks) && s.tracks.every(blankTrack))) return null;
		// An empty Bass or Drums track, or Pulse Off, is the same as none (a slot from before them, or
		// one they never played in); so is an empty Synth track (item 70: an intro without the Synth
		// has none, and gets an empty one once it has been played). And Every written out as every bar
		// on each step is the same as none: a rolled song's break has it until it has shown (item 90's)
		if (!Array.isArray(s.tracks)) return s;
		return { ...s, tracks: s.tracks.filter((t: any) => !blankTrack(t)).map((t: any) => (Array.isArray(t.every) && !everyUsed(t.every) ? { ...t, every: undefined } : t)) };
	});
	if (Array.isArray(patterns.songParts)) patterns.songParts = Array.from({ length: Math.max(SLOT_COUNT, patterns.songParts.length) }, (_, i) => patterns.songParts[i] ?? null);
	c.patterns = patterns;
	const lane = Array.isArray(c.instruments) ? c.instruments.find((i: any) => i?.name === 'synth-voice') : null;
	if (lane) for (const f of SLOT_FIELDS) delete lane[f];
	// The noise mask is the current slot's too
	if (c.synth?.noise) delete c.synth.noise.mask;
	// The Bass lane's pattern is in its slot too
	if (c.bass?.lane) { for (const f of BASS_FIELDS) delete c.bass.lane[f]; delete c.bass.lane.every; }
	// So are the Drums rows
	if (c.drums?.lane) delete c.drums.lane.rows;
	// And Drift's Pulse (the plan's item 40)
	if (c.drift?.sound) { delete c.drift.sound.pulseMode; delete c.drift.sound.pulseDepth; }
	return inOrder(c);
}

// Comparing projects END
