// src/audio/drift.ts
// The Drift machine's voice (the plan's item 6), for the live engine and the export engine:
// held chords for strings and ambience, after the Elta Solar 42F's swarm voices. Six plates,
// one per note of the key's chord stacked in thirds (1 3 5 7 9 11), so the plates held in a bar
// spell a chord (A C E is Am, C E G is C...). Each held note is a small swarm of oscillators
// (Voices), spread in pitch and across the stereo field (Spread), each wandering slowly on its
// own (Drift); it fades in over Attack and out over Release, both in bars. A note held from one
// bar into the next carries on without starting again, so only the notes that change move.
// One slow low-pass (Filter) over the whole machine. No steps: a chord per bar, 4 or 8 bars,
// counted from Play across the pattern chain. Straight to the reverb (the machine's Pedals is
// its reverb send), skipping the overdrive and the delay.
//
// The pure parts (the plates' pitches, a bar's chord name, which notes a run of bars holds)
// are unit-tested.

import { seededRandom } from '../lib/random';
import { NOTE_TO_SEMITONE, SCALES, type KeyScale } from '../lib/melody/theory';
import type { MotionShape } from './driftMotion';
import type { PulseMode } from './driftPulse';
import type { SpinLength, SpinShape } from './driftSpin';
import type { DriftBody } from './guitar';

export const DRIFT_PLATES = 6;
export const DRIFT_MAX_BARS = 8;
export const DRIFT_LENGTHS = [4, 8] as const;

// The voice's sound (the Drift machine's settings as plain values: driftVoice() in
// src/lib/machines/drift.ts)
export type DriftVoice = {
	voices: number;   // oscillators per note, 3–7
	drift: number;    // 0..1: how far each voice wanders in pitch
	wave: number;     // 0..1: soft (few harmonics) to bright (a saw)
	spread: number;   // 0..1: the voices' detune and stereo width
	cutoff: number;   // Hz, the machine's low-pass
	attack: number;   // bars to fade in
	release: number;  // bars to fade out
	// Motion (the plan's item 19, src/audio/driftMotion.ts): the X/Y pad's dot moving by itself
	motionShape: MotionShape;
	motionRate: number;  // bars a cycle: 1, 2, 4, 8 or 16 (not Swell's)
	motionDepth: number; // 0..1, 0: off
	// Pulse (the plan's item 20, src/audio/driftPulse.ts): a gate on the level, or Duck
	pulseMode: PulseMode;
	pulseDepth: number;  // 0..1: how far the level drops
	// Octave and Voicing (the plan's item 21): where the chord sits, and how it's spread
	octave: number;      // −1, 0 or +1
	voicing: DriftVoicing;
	// Wave ↔ particle (the plan's item 36): the chord broken into short grains towards 1
	particle: number;    // 0..1, 0: the plain swarm
	grain: DriftGrain;   // Fine (short soft grains, many) or Drops (each a struck drop, in runs)
	// Drops' runs (the plan's item 39, src/audio/driftSpin.ts): their shape and length
	spinShape: SpinShape;
	spinLength: SpinLength;
	// What plays the chords (the plan's item 95, src/audio/guitar.ts): the swarm, or a guitar
	body: DriftBody;
};

// Wave ↔ particle's grains: Fine, 40 ms soft grains about 30 a second, evenly spread; Drops,
// 90 ms grains that start at once and fall away, in runs locked to the bars (driftSpin.ts)
export const DRIFT_GRAINS = ['fine', 'drops'] as const;
export type DriftGrain = typeof DRIFT_GRAINS[number];
export const GRAIN_NAMES: Record<DriftGrain, string> = { fine: 'Fine', drops: 'Drops' };
export const clampGrain = (x: unknown): DriftGrain => ((DRIFT_GRAINS as readonly unknown[]).includes(x) ? (x as DriftGrain) : 'fine');

// Voicing: Close (the plates as they are, stacked in thirds), Open (every other note of the
// chord, from the lowest, an octave up) or Low root (the chord's root doubled an octave down)
export const DRIFT_VOICINGS = ['close', 'open', 'lowroot'] as const;
export type DriftVoicing = typeof DRIFT_VOICINGS[number];
export const VOICING_NAMES: Record<DriftVoicing, string> = { close: 'Close', open: 'Open', lowroot: 'Low root' };
export const clampVoicing = (x: unknown): DriftVoicing => ((DRIFT_VOICINGS as readonly unknown[]).includes(x) ? (x as DriftVoicing) : 'close');
export const clampOctave = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) ? Math.max(-1, Math.min(1, Math.round(x))) : 0);

export const DRIFT_RANGES = {
	voices: [3, 7], drift: [0, 1], wave: [0, 1], spread: [0, 1], cutoff: [150, 8000], attack: [0.25, 4], release: [0.25, 4],
	motionRate: [1, 16], motionDepth: [0, 1], pulseDepth: [0, 1], octave: [-1, 1], particle: [0, 1],
} as const;

// The swarm: its widest detune (cents either side, at full Spread), its wander (cents at full
// Drift) and how fast each voice wanders (Hz, a range per voice)
const SPREAD_CENTS = 18;
const DRIFT_CENTS = 14;
const WANDER_HZ: readonly [number, number] = [0.06, 0.24];
// One note's loudness at the machine's full level, before the voices are summed (each voice
// gets 1/√voices of it), so a full chord stays under the limiter's ceiling
export const DRIFT_NOTE_GAIN = 0.22;
// The filter's resonance (gentle) and how slowly it follows a turn (time constant, s)
const FILTER_Q = 0.8;
export const FILTER_GLIDE_S = 0.12;

// The plates START

const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Semitones above the key's root of each plate: the scale's degrees 1 3 5 7 9 11 (no scale: major) */
export function plateSemitones(scale: KeyScale): number[] {
	const steps: readonly number[] = scale !== 'none' && SCALES[scale] ? SCALES[scale] : SCALES.major;
	return Array.from({ length: DRIFT_PLATES }, (_, k) => {
		const i = k * 2;
		return steps[i % steps.length] + 12 * Math.floor(i / steps.length);
	});
}

/** The key's root in Drift's octave (C3–B3: A3 is 220 Hz), as a MIDI note */
export function driftRootMidi(root: string): number {
	return 48 + mod(NOTE_TO_SEMITONE[root] ?? 9, 12);
}

/** Each plate's pitch (Hz) in the key */
export function plateHz(root: string, scale: KeyScale): number[] {
	const r = driftRootMidi(root);
	return plateSemitones(scale).map((st) => 440 * 2 ** ((r + st - 69) / 12));
}

/** Each plate's pitch class (0–11) in the key */
export function platePitchClasses(root: string, scale: KeyScale): number[] {
	const r = driftRootMidi(root);
	return plateSemitones(scale).map((st) => mod(r + st, 12));
}

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

/**
 * The note names to spell the plates with: stacked thirds take every other letter, so the
 * spelling (sharps or flats) whose plate names each have a letter of their own (C minor: C Eb G
 * Bb D F, not C D# G A# D F); when both or neither do, `prefer`'s.
 */
export function plateSpelling(pcs: number[], prefer: 'sharp' | 'flat'): string[] {
	const distinct = (names: string[]) => new Set(pcs.map((p) => names[mod(p, 12)][0])).size === new Set(pcs.map((p) => mod(p, 12))).size;
	const sharp = distinct(SHARP_NAMES), flat = distinct(FLAT_NAMES);
	if (sharp !== flat) return sharp ? SHARP_NAMES : FLAT_NAMES;
	return prefer === 'flat' ? FLAT_NAMES : SHARP_NAMES;
}

// Chord shapes, as intervals above their root, in the order a name is preferred
const SHAPES: { name: string; set: number[] }[] = [
	{ name: '', set: [0, 4, 7] },
	{ name: 'm', set: [0, 3, 7] },
	{ name: 'maj7', set: [0, 4, 7, 11] },
	{ name: 'm7', set: [0, 3, 7, 10] },
	{ name: '7', set: [0, 4, 7, 10] },
	{ name: 'dim', set: [0, 3, 6] },
	{ name: 'm7b5', set: [0, 3, 6, 10] },
	{ name: 'aug', set: [0, 4, 8] },
	{ name: 'sus2', set: [0, 2, 7] },
	{ name: 'sus4', set: [0, 5, 7] },
	{ name: 'add9', set: [0, 2, 4, 7] },
	{ name: 'madd9', set: [0, 2, 3, 7] },
	{ name: 'maj9', set: [0, 2, 4, 7, 11] },
	{ name: 'm9', set: [0, 2, 3, 7, 10] },
	{ name: '9', set: [0, 2, 4, 7, 10] },
	{ name: '5', set: [0, 7] },
	{ name: 'm11', set: [0, 2, 3, 5, 7, 10] },
	{ name: '11', set: [0, 2, 4, 5, 7, 10] },
	{ name: 'maj11', set: [0, 2, 4, 5, 7, 11] },
];

/**
 * A chord's name from the pitch classes held, lowest first ("Am", "Cmaj7", "Em7"): the lowest
 * note as the root when a shape fits it, else any held note; failing that, the notes' names
 * ("A·D"). `names` spells each pitch class (sharps or flats, as the key). Nothing held: ''.
 */
export function chordLabel(held: number[], names: readonly string[]): string {
	const pcs = [...new Set(held.map((p) => mod(p, 12)))];
	if (!pcs.length) return '';
	if (pcs.length === 1) return names[pcs[0]];
	for (const root of pcs) {
		const rel = pcs.map((p) => mod(p - root, 12)).sort((a, b) => a - b);
		const shape = SHAPES.find((s) => s.set.length === rel.length && s.set.every((x, i) => x === rel[i]));
		if (shape) return names[root] + shape.name;
	}
	return pcs.map((p) => names[p]).join('·');
}

/** The chord's root as chordLabel() names it (a pitch class), or the lowest note's when no
 * shape fits; null for nothing held */
export function chordRootPc(held: number[]): number | null {
	const pcs = [...new Set(held.map((p) => mod(p, 12)))];
	if (!pcs.length) return null;
	for (const root of pcs) {
		const rel = pcs.map((p) => mod(p - root, 12)).sort((a, b) => a - b);
		if (SHAPES.some((s) => s.set.length === rel.length && s.set.every((x, i) => x === rel[i]))) return root;
	}
	return pcs[0];
}

/**
 * The pitches (Hz, lowest first) a bar holds, voiced: `held` the bar's plates, `hz` each
 * plate's pitch. Open puts every other note, from the lowest, an octave up; Low root adds the
 * chord's root an octave under its lowest one; Octave moves them all.
 */
export function voicedBar(held: boolean[], hz: number[], voicing: DriftVoicing, octave: number): number[] {
	const notes = held.flatMap((on, k) => (on && hz[k] ? [hz[k]] : [])).sort((a, b) => a - b);
	if (!notes.length) return [];
	let out = notes;
	if (voicing === 'open') out = notes.map((f, i) => (i % 2 ? f * 2 : f));
	else if (voicing === 'lowroot') {
		const pcOf = (f: number) => mod(Math.round(12 * Math.log2(f / 440) + 69), 12);
		const root = chordRootPc(notes.map(pcOf));
		const r = notes.find((f) => pcOf(f) === root) ?? notes[0];
		out = [r / 2, ...notes];
	}
	const k = 2 ** clampOctave(octave);
	return out.map((f) => f * k).sort((a, b) => a - b);
}

// The plates END

// The bars START

/** A plate's run of bars: from `start` to `end` (bars, end not included) */
export type DriftRun = {
	plate: number;
	start: number;
	end: number;
	// A seamless loop: the run carries on from the loop's end (starts at full level), or into
	// its start (doesn't fade out at the end)
	carriedIn: boolean;
	carriedOut: boolean;
};

/**
 * How many bars a list of `count` bars repeats every: `length`, at most the 8 of Drift's own
 * bars, or more when the list has more. The export lays out a song's bars one by one when Drift
 * follows the patterns (item 53: a row per bar of the chain, `driftExport()`), and until PR 187
 * folded them to 8 too: an exported song played its first 8 bars' chords over and over, and one
 * that began with 8 bars without Drift had none at all.
 */
const barCycle = (count: number, length: number) => Math.max(1, Math.min(Math.max(DRIFT_MAX_BARS, count), length));

/** Which plates bar `bar` holds (bars counted from Play; the chords repeat every `length`) */
export function heldInBar(chords: boolean[][], length: number, bar: number): boolean[] {
	const n = barCycle(chords.length, length);
	const c = chords[mod(bar, n)] ?? [];
	return Array.from({ length: DRIFT_PLATES }, (_, k) => !!c[k]);
}

/**
 * Every note `bars` bars play, as runs: a plate held through several bars in a row is one note.
 * `loop`: the bars repeat (a seamless loop export), so a plate held both at the end and at the
 * start carries on round, starting at full level and not fading out at the end.
 */
export function driftRuns(chords: boolean[][], length: number, bars: number, loop: boolean): DriftRun[] {
	const runs: DriftRun[] = [];
	const held = (b: number) => heldInBar(chords, length, b);
	for (let k = 0; k < DRIFT_PLATES; k++) {
		let b = 0;
		while (b < bars) {
			if (!held(b)[k]) { b++; continue; }
			const start = b;
			while (b < bars && held(b)[k]) b++;
			runs.push({
				plate: k, start, end: b,
				carriedIn: loop && start === 0 && held(bars - 1)[k],
				carriedOut: loop && b === bars && held(0)[k],
			});
		}
	}
	return runs;
}

/**
 * Strike and Lift (the plan's item 43), a list each over Drift's own bars (they repeat every
 * `length`, as the chords): a struck bar starts its notes again, even those the bar before held;
 * a lifted bar plays an octave up. Saved with the bars (src/lib/machines/drift.ts).
 */
export type DriftBarMarks = { strikes?: readonly boolean[]; lifts?: readonly boolean[] };
const barOf = (list: readonly boolean[] | undefined, length: number, bar: number) => mod(bar, barCycle(list?.length ?? 0, length));
export const struckBar = (m: DriftBarMarks | undefined, length: number, bar: number) => !!m?.strikes?.[barOf(m.strikes, length, bar)];
export const liftedBar = (m: DriftBarMarks | undefined, length: number, bar: number) => !!m?.lifts?.[barOf(m.lifts, length, bar)];

/** The pitches bar `bar` (since Play) holds: its plates voiced (voicedBar()), an octave up if lifted */
export function barPitches(chords: boolean[][], length: number, bar: number, hz: number[],
	voicing: DriftVoicing = 'close', octave = 0, marks?: DriftBarMarks): number[] {
	const notes = voicedBar(heldInBar(chords, length, bar), hz, voicing, octave);
	return liftedBar(marks, length, bar) ? notes.map((f) => f * 2) : notes;
}

/**
 * What tells one bar's chord from the next, for Drops' runs at each new chord (item 39): its
 * plates, and since item 43 its Lift (another octave) and its Strike (its notes start again)
 */
export function barChordKey(chords: boolean[][], length: number, bar: number, marks?: DriftBarMarks): string {
	return JSON.stringify([heldInBar(chords, length, bar), liftedBar(marks, length, bar), struckBar(marks, length, bar) ? barOf(marks?.strikes, length, bar) : -1]);
}

/** A held pitch's run of bars (the voiced notes', `driftNoteRuns()`): as DriftRun, by pitch */
export type DriftNoteRun = Omit<DriftRun, 'plate'> & { hz: number };

/**
 * Every note `bars` bars play, voiced (voicedBar()), as runs: a pitch held through several bars
 * in a row is one note, as live, where notes are kept by pitch. `loop`: as driftRuns().
 */
export function driftNoteRuns(chords: boolean[][], length: number, bars: number, loop: boolean,
	hz: number[], voicing: DriftVoicing = 'close', octave = 0, marks?: DriftBarMarks): DriftNoteRun[] {
	const key = (f: number) => f.toFixed(2);
	const sets = Array.from({ length: bars }, (_, b) => new Map(barPitches(chords, length, b, hz, voicing, octave, marks).map((f) => [key(f), f])));
	const has = (b: number, k: string) => sets[mod(b, bars)].has(k);
	// Strike (item 43): a struck bar ends every run before it, so its notes start again; in a
	// seamless loop, a struck bar 1 carries nothing round from the last bar
	const struck = (b: number) => struckBar(marks, length, b);
	const keys = new Map<string, number>();
	for (const s of sets) for (const [k, f] of s) keys.set(k, f);
	const runs: DriftNoteRun[] = [];
	for (const [k, f] of [...keys].sort((a, b) => a[1] - b[1])) {
		let b = 0;
		while (b < bars) {
			if (!has(b, k)) { b++; continue; }
			const start = b;
			b++;
			while (b < bars && has(b, k) && !struck(b)) b++;
			const round = loop && !struck(0);
			runs.push({ hz: f, start, end: b, carriedIn: round && start === 0 && has(bars - 1, k), carriedOut: round && b === bars && has(0, k) });
		}
	}
	return runs;
}

/** Whether any bar of the first `length` holds a plate */
export function driftHasNotes(chords: boolean[][], length: number): boolean {
	for (let b = 0; b < Math.min(length, chords.length); b++) if (chords[b]?.some(Boolean)) return true;
	return false;
}

// The bars END

// The sound START

// Wave ↔ particle START

// Fine's grains: each 40 ms long, about 30 a second on each side
export const FINE_GRAIN = { length: 0.04, perSecond: 30 };
// How far a grain may move from its even place (a share of the spacing): they're spread evenly,
// each nudged a little, rather than at random times, which clumped and left gaps (item 39)
const FINE_JITTER = 0.8;
// The envelopes' own rate (an envelope has nothing above a few hundred Hz) and the loudness
// they're brought back to: as loud on average as the plain swarm, but a grain never more than
// GRAIN_MAKEUP_MAX times a voice's level
export const GRAIN_RATE = 8000;
export const GRAIN_MAKEUP_MAX = 3;
// Fine's streams' lengths, left and right (s): different, so they never line up
const GRAIN_LOOP_S = [7.3, 8.1];

/**
 * Fine's grains on one side as a gain envelope (0..GRAIN_MAKEUP_MAX), `frames` long at `rate`:
 * a Hann window every 1/30 s, each moved up to 40 % of the way to its neighbours (`random`, so
 * seeded it's the same every time), overlaps capped at full, then scaled so its average power is
 * the plain swarm's (at most GRAIN_MAKEUP_MAX). The stream loops, so a grain running off its end
 * comes round to its start.
 */
export function grainEnvelope(frames: number, rate: number, random: () => number): Float32Array {
	const { length, perSecond } = FINE_GRAIN;
	const L = Math.max(2, Math.round(length * rate));
	const w = Float32Array.from({ length: L }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (L - 1)));
	const env = new Float32Array(frames);
	const gap = 1 / perSecond, count = Math.max(1, Math.round(frames / rate / gap));
	for (let k = 0; k < count; k++) {
		const at = Math.floor(((k + 0.5 + FINE_JITTER * (random() - 0.5)) * gap * frames) / (count * gap));
		for (let i = 0; i < L; i++) env[(((at + i) % frames) + frames) % frames] += w[i];
	}
	let power = 0;
	for (let i = 0; i < frames; i++) {
		env[i] = Math.min(1, env[i]);
		power += env[i] * env[i];
	}
	const makeup = power > 0 ? Math.min(GRAIN_MAKEUP_MAX, 1 / Math.sqrt(power / frames)) : 1;
	for (let i = 0; i < frames; i++) env[i] *= makeup;
	return env;
}

const grainCache = new WeakMap<BaseAudioContext, AudioBuffer[]>();
/** Side `index`'s Fine stream (0 left, 1 right), made once per context (fixed random numbers, so
 * the grains are the same live and exported) */
function grainBuffer(ctx: BaseAudioContext, index: number): AudioBuffer {
	let m = grainCache.get(ctx);
	if (!m) grainCache.set(ctx, (m = []));
	if (!m[index]) {
		const frames = Math.round(GRAIN_LOOP_S[index % GRAIN_LOOP_S.length] * GRAIN_RATE);
		const b = ctx.createBuffer(1, frames, GRAIN_RATE);
		b.copyToChannel(grainEnvelope(frames, GRAIN_RATE, seededRandom(1000 + index * 17)) as Float32Array<ArrayBuffer>, 0);
		m[index] = b;
	}
	return m[index];
}

/**
 * Wave ↔ particle's gate, on the Drift machine's output (after its filter): the left and the
 * right each through a gain of 1 − particle plus particle times a grain envelope of its own, so
 * the whole chord breaks into grains, each side in its own. Fine: a looping stream per side,
 * running only while particle is above 0, from `start(at)` (Play's bar 1 live, the render's start
 * exported, so the grains fall the same; started where they'd be by then). Drops: each bar's
 * envelopes, which the engines lay with `spinBar()` (driftSpin.ts). At 0 nothing runs and the
 * gain is exactly 1.
 */
export function createParticleGate(ctx: BaseAudioContext) {
	const input = ctx.createChannelSplitter(2);
	const output = ctx.createChannelMerger(2);
	const sides = [0, 1].map((ch) => {
		const g = ctx.createGain();
		g.gain.value = 1;
		input.connect(g, ch).connect(output, 0, ch);
		return g;
	});
	type Run = { src: AudioBufferSourceNode; amount: GainNode };
	let running: Run[] = []; // Fine's streams
	let spins: Run[] = [];   // Drops' bars
	let origin = 0;
	let now = { particle: 0, grain: 'fine' as DriftGrain };
	const end = (r: Run, at: number, tc = 0.02) => {
		r.amount.gain.setTargetAtTime(0, at, tc);
		r.src.stop(at + 8 * tc);
	};
	const stopRuns = (at: number) => { for (const r of running) end(r, at); running = []; };
	const track = (r: Run, list: () => Run[], set: (l: Run[]) => void) => {
		r.src.onended = () => { try { r.amount.disconnect(); } catch { /* gone */ } set(list().filter((x) => x !== r)); };
	};
	const startRuns = (at: number, glide: boolean) => {
		sides.forEach((g, ch) => {
			const src = ctx.createBufferSource();
			src.buffer = grainBuffer(ctx, ch);
			src.loop = true;
			const amount = ctx.createGain();
			amount.gain.value = 0;
			if (glide) amount.gain.setTargetAtTime(now.particle, at, 0.02);
			else amount.gain.setValueAtTime(now.particle, at);
			src.connect(amount).connect(g.gain);
			src.start(at, Math.max(0, at - origin) % src.buffer.duration);
			const r = { src, amount };
			running.push(r);
			track(r, () => running, (l) => { running = l; });
		});
	};
	const stopSpin = (at: number) => { for (const r of spins) end(r, at, 0.005); spins = []; };
	return {
		input: input as AudioNode,
		output: output as AudioNode,
		/** Fine's streams begin at `at` (those running start again from there) */
		start(at: number) {
			origin = at;
			if (running.length) { stopRuns(at); startRuns(at, false); }
		},
		/** The amount and the grains at `at` (a 20 ms glide; `glide` false: at once, for a render) */
		set(v: Partial<Pick<DriftVoice, 'particle' | 'grain'>>, at: number, glide = true) {
			now = { particle: clampParticle(v.particle ?? now.particle), grain: clampGrain(v.grain ?? now.grain) };
			for (const g of sides) {
				if (glide) g.gain.setTargetAtTime(1 - now.particle, at, 0.02);
				else g.gain.setValueAtTime(1 - now.particle, at);
			}
			if (now.grain !== 'drops' || now.particle <= 0) stopSpin(at);
			else for (const r of spins) r.amount.gain.setTargetAtTime(now.particle, at, 0.02);
			if (now.grain !== 'fine' || now.particle <= 0) { stopRuns(at); return; }
			if (!running.length) { startRuns(at, glide); return; }
			for (const r of running) r.amount.gain.setTargetAtTime(now.particle, at, 0.02);
		},
		/** Drops: a bar's envelopes (left, right; at GRAIN_RATE), from `offset` s into them, at `at`
		 * (nothing while Fine or at 0) */
		spinBar(at: number, envs: Float32Array[], offset = 0) {
			if (now.grain !== 'drops' || now.particle <= 0) return;
			sides.forEach((g, ch) => {
				const e = envs[ch];
				if (!e || offset >= e.length / GRAIN_RATE) return;
				const b = ctx.createBuffer(1, e.length, GRAIN_RATE);
				b.copyToChannel(e as Float32Array<ArrayBuffer>, 0);
				const src = ctx.createBufferSource();
				src.buffer = b;
				const amount = ctx.createGain();
				amount.gain.value = now.particle;
				src.connect(amount).connect(g.gain);
				src.start(at, offset);
				const r = { src, amount };
				spins.push(r);
				track(r, () => spins, (l) => { spins = l; });
			});
		},
		/** Drops' bars laid so far end at `at` (a 5 ms fade), those not started yet never play */
		stopSpin,
	};
}
export const clampParticle = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0);

// Wave ↔ particle END

/** Each voice's detune (cents) and pan (−1..1) for `n` voices at `spread`: lowest on the left */
export function swarmLayout(n: number, spread: number): { cents: number; pan: number }[] {
	const s = Math.max(0, Math.min(1, spread));
	return Array.from({ length: n }, (_, i) => {
		const x = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
		return { cents: x * SPREAD_CENTS * s, pan: x * s };
	});
}

/** The wave's harmonics' amplitudes (1/n^p: p 3 when soft, 1, a saw, when bright) */
export function waveHarmonics(wave: number, count = 32): number[] {
	const p = 3 - 2 * Math.max(0, Math.min(1, wave));
	return Array.from({ length: count + 1 }, (_, n) => (n === 0 ? 0 : 1 / n ** p));
}

const waveCache = new WeakMap<BaseAudioContext, Map<number, PeriodicWave>>();
function periodicWave(ctx: BaseAudioContext, wave: number): PeriodicWave {
	const key = Math.round(Math.max(0, Math.min(1, wave)) * 50);
	let m = waveCache.get(ctx);
	if (!m) waveCache.set(ctx, (m = new Map()));
	let w = m.get(key);
	if (!w) {
		const real = new Float32Array(waveHarmonics(key / 50));
		w = ctx.createPeriodicWave(real.map(() => 0), real);
		m.set(key, w);
	}
	return w;
}

/** The machine's filter: the one slow low-pass every note goes through */
export function createDriftFilter(ctx: BaseAudioContext, cutoff: number): BiquadFilterNode {
	const f = ctx.createBiquadFilter();
	f.type = 'lowpass';
	f.Q.value = FILTER_Q;
	f.frequency.value = clampCutoff(cutoff);
	return f;
}
export const clampCutoff = (hz: number) => Math.max(DRIFT_RANGES.cutoff[0], Math.min(DRIFT_RANGES.cutoff[1], hz || 1000));

export type DriftNote = {
	freq: number;
	time: number;
	amp: number;       // the machine's level
	attackS: number;   // seconds to fade in (0: starts at full)
};

export type DriftSounding = {
	freq: number;
	/** Fades out from `at` over `seconds` (once; a later call does nothing) */
	release: (at: number, seconds: number) => void;
	/** Follows Spread and Drift while it sounds (the X/Y pad, the knob) */
	update: (v: Pick<DriftVoice, 'spread' | 'drift'>, at: number) => void;
	/** Every voice follows `mod`, a signal added to Spread (Motion's), from now on (once) */
	follow: (mod: AudioNode) => void;
	released: boolean;
};

/** One held note, a swarm of `voices` oscillators, into `out`; `random` places each voice's wander.
 * `spreadMod`: a signal added to Spread (Motion's, src/audio/driftMotion.ts), which every voice
 * follows: its detune and pan move with it as with the knob. Given only while it moves; one that
 * starts to move under a held note comes by follow(). */
export function playDriftNote(ctx: BaseAudioContext, voice: DriftVoice, note: DriftNote, out: AudioNode, random: () => number = Math.random,
	spreadMod?: AudioNode): DriftSounding {
	const t = note.time;
	const n = Math.round(Math.max(DRIFT_RANGES.voices[0], Math.min(DRIFT_RANGES.voices[1], voice.voices)));
	const env = ctx.createGain();
	const peak = DRIFT_NOTE_GAIN * Math.max(0, note.amp);
	const attack = Math.max(0, note.attackS);
	if (attack > 0) {
		env.gain.setValueAtTime(0, t);
		env.gain.linearRampToValueAtTime(peak, t + attack);
	} else {
		env.gain.setValueAtTime(peak, t);
	}
	env.connect(out);
	const wave = periodicWave(ctx, voice.wave);
	const layout = swarmLayout(n, voice.spread);
	const parts = layout.map((l) => {
		const osc = ctx.createOscillator();
		osc.setPeriodicWave(wave);
		osc.frequency.value = note.freq;
		osc.detune.value = l.cents;
		// Worked out once a block (2.9 ms), not for every sample: what moves it is slow, and a chord
		// of twenty voices costs a third less for it ("Smooth playback")
		osc.detune.automationRate = 'k-rate';
		// Each voice wanders on its own: a slow sine on its detune, from a random point of its cycle
		const wander = ctx.createOscillator();
		wander.frequency.value = WANDER_HZ[0] + random() * (WANDER_HZ[1] - WANDER_HZ[0]);
		const depth = ctx.createGain();
		depth.gain.value = DRIFT_CENTS * Math.max(0, Math.min(1, voice.drift));
		const pan = ctx.createStereoPanner();
		pan.pan.value = l.pan;
		const g = ctx.createGain();
		g.gain.value = 1 / Math.sqrt(n);
		wander.connect(depth).connect(osc.detune);
		osc.connect(g).connect(pan).connect(env);
		osc.start(t);
		wander.start(t);
		return { osc, wander, depth, pan };
	});
	// Motion's spread: each voice's share of it, in cents and in pan (as swarmLayout's). Only once
	// it moves: the taps cost as much as the voices
	let followed: AudioNode | null = null;
	const taps: GainNode[] = [];
	const follow = (mod: AudioNode) => {
		if (followed) return;
		followed = mod;
		swarmLayout(n, 1).forEach((unit, i) => {
			const toCents = ctx.createGain(), toPan = ctx.createGain();
			toCents.gain.value = unit.cents;
			toPan.gain.value = unit.pan;
			mod.connect(toCents).connect(parts[i].osc.detune);
			mod.connect(toPan).connect(parts[i].pan.pan);
			taps.push(toCents, toPan);
		});
	};
	if (spreadMod) follow(spreadMod);
	// Every other voice wanders the other way first, so the swarm spreads out from the start
	parts.forEach((p, i) => { if (i % 2) p.depth.gain.value *= -1; });

	let released = false;
	const sounding: DriftSounding = {
		freq: note.freq,
		get released() { return released; },
		follow,
		release(at: number, seconds: number) {
			if (released) return;
			released = true;
			const from = Math.max(at, t);
			// The level at `from`, worked out from the attack (no reading back from the param)
			const v = attack > 0 ? peak * Math.min(1, (from - t) / attack) : peak;
			const r = Math.max(0.005, seconds);
			env.gain.cancelScheduledValues(from);
			// Carry the fade-in's line on to `from`, then fade out from there. Cancelling removes
			// the fade-in's end too when it isn't before `from` (a 1-bar Attack ends on the bar
			// line), and a step to `v` at `from` would leave the level at the fade-in's start, 0,
			// until then: silence up to the bar line, its whole run in an export (until PR 133)
			if (from > t) env.gain.linearRampToValueAtTime(v, from);
			else env.gain.setValueAtTime(v, from);
			env.gain.linearRampToValueAtTime(0, from + r);
			for (const p of parts) {
				p.osc.stop(from + r + 0.05);
				p.wander.stop(from + r + 0.05);
			}
			// The spread's signal lives on: let go of this note's taps on it, so the note can go
			parts[0].osc.onended = () => {
				try { env.disconnect(); } catch { /* gone */ }
				if (followed) for (const m of taps) { try { followed.disconnect(m); } catch { /* gone */ } }
			};
		},
		update(v, at: number) {
			const lay = swarmLayout(n, v.spread);
			parts.forEach((p, i) => {
				p.osc.detune.setTargetAtTime(lay[i].cents, at, 0.08);
				p.pan.pan.setTargetAtTime(lay[i].pan, at, 0.08);
				p.depth.gain.setTargetAtTime((i % 2 ? -1 : 1) * DRIFT_CENTS * Math.max(0, Math.min(1, v.drift)), at, 0.08);
			});
		},
	};
	return sounding;
}

// The sound END
