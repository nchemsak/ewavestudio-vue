// src/audio/bass.ts
// The Bass machine's voice (the plan's item 4), for the live engine and the export engine:
// one note at a time, a saw or a square with a sine an octave down (Sub), through one
// resonant low-pass whose cutoff starts Env octaves up and falls back within Decay, as on a
// classic monosynth. Per step: Accent (louder, and the filter opens further and closes
// sooner), Slide (the note glides into the next step's, which doesn't start again) and Tie
// (the note holds through the next step, which isn't played).
//
// What the steps play is worked out here too (`bassPlan()`, pure, unit-tested), so both
// engines read a pattern the same way. A note is cut where the next one starts
// (`cut()`), as a single-voice synth retriggers.

import { buildMove, type BassMove, type MoveGrid, type MoveSpeed } from './bassMove';
import { everyPlays, everyUsed, type DrumEvery } from './drums';

export type BassWave = 'saw' | 'square';
export const BASS_WAVES: readonly BassWave[] = ['saw', 'square'];

// The pads' range for Bass (A0 is 27.5 Hz; B2 247 Hz)
export const BASS_MIN_HZ = 30;
export const BASS_MAX_HZ = 250;

// The voice's sound (the Bass machine's settings as plain values: bassVoice() in
// src/lib/machines/bass.ts)
export type BassVoice = {
	wave: BassWave;
	sub: number;        // 0..1, the sine an octave down
	cutoff: number;     // Hz
	resonance: number;  // 0..1
	envAmount: number;  // octaves the cutoff starts above Cutoff, 0..5
	decayMs: number;    // the note's and the filter's decay
	accent: number;     // 0..1: how much an accented step stands out
	slideMs: number;    // how long a slide takes
	// Move (the plan's item 105, bassMove.ts; missing: off): what moves, how fast, how far (0..1)
	move?: BassMove; moveSpeed?: MoveSpeed; moveDepth?: number;
};

export const BASS_RANGES = {
	sub: [0, 1], cutoff: [40, 4000], resonance: [0, 1], envAmount: [0, 5],
	decayMs: [30, 2000], accent: [0, 1], slideMs: [10, 400],
} as const;

export function clampBassWave(x: unknown): BassWave {
	return x === 'square' ? 'square' : 'saw';
}

// The plan START

/** The parts of a Bass pattern the plan reads (per step) */
export type BassPattern = {
	steps: boolean[];
	pitches: number[];
	velocities: number[];
	accents: boolean[];
	slides: boolean[];
	ties: boolean[];
	// Per step, the bars it plays in (item 75, as a drum step's Every; missing: every bar)
	every?: DrumEvery[];
};

/** A note that starts on a step: how many steps it lasts, and where it glides */
export type BassHit = {
	step: number;
	freq: number;
	vel: number;
	accent: boolean;
	steps: number; // 1: its own step; more while tied or slid into the next ones
	// Each step it slides into: how many steps after its own (1, 2...), to what pitch
	glides: { at: number; freq: number }[];
};

// Does the note sounding on step k carry on into the step after it?
function carries(p: BassPattern, k: number, n: number) {
	if (p.ties[k]) return true;
	return !!p.slides[k] && !!p.steps[(k + 1) % n];
}

/**
 * Per step, the note that starts there, or null (no note, or the step is part of a note
 * that started before it: tied into, or slid into). Tie holds the note through the next step
 * whether or not that step is on; Slide glides into the next step's note, if it's on. Both on
 * one step: Tie. Round the bar's end, as the pattern loops.
 */
export function bassPlan(p: BassPattern, n: number): (BassHit | null)[] {
	// Which steps a note already sounding carries into (two passes: round the end)
	const sounding = Array.from({ length: n }, (_, i) => !!p.steps[i]);
	const absorbed = Array(n).fill(false);
	for (let pass = 0; pass < 2; pass++) {
		for (let i = 0; i < n; i++) {
			const k = (i - 1 + n) % n;
			absorbed[i] = sounding[k] && carries(p, k, n);
			sounding[i] = !!p.steps[i] || absorbed[i];
		}
	}
	// A bar tied all the way round has no start: the first step that's on starts it
	if (!absorbed.some((a, i) => !a && p.steps[i])) {
		const first = p.steps.findIndex(Boolean);
		if (first >= 0 && first < n) absorbed[first] = false;
	}
	return Array.from({ length: n }, (_, i) => {
		if (!p.steps[i] || absorbed[i]) return null;
		const hit: BassHit = {
			step: i, freq: p.pitches[i], vel: p.velocities[i] ?? 1, accent: !!p.accents[i], steps: 1, glides: [],
		};
		// Follow it while it carries on (at most round the bar)
		for (let k = i; hit.steps < n && carries(p, k % n, n); k++) {
			const next = (k + 1) % n;
			if (!p.ties[k % n]) hit.glides.push({ at: hit.steps, freq: p.pitches[next] });
			hit.steps++;
			if (next === i) break;
		}
		return hit;
	});
}

/** The plan of bar `bar` (0 = the first, counted from Play live and from the export's start):
 * a step whose Every leaves this bar out is off (item 75), so a note tied or slid into it plays
 * as into a step that's off. Without Every, `bassPlan()` */
export function bassBarPlan(p: BassPattern, n: number, bar: number): (BassHit | null)[] {
	if (!everyUsed(p.every)) return bassPlan(p, n);
	return bassPlan({ ...p, steps: p.steps.map((on, i) => !!on && everyPlays(p.every![i], bar)) }, n);
}

/** Seconds from step `i`'s start to the start of the step `k` steps later, swing included */
export function stepOffset(i: number, k: number, stepS: number, swing: number) {
	const shift = (j: number) => (j % 2 === 1 ? stepS * swing : 0);
	return k * stepS + shift(i + k) - shift(i);
}

// The plan END

// The note START

export type BassNote = {
	freq: number;
	amp: number;        // the step's velocity × the machine's level
	accent?: boolean;
	time: number;       // when it starts
	holdUntil?: number; // a tied or slid note holds until then, settled to HELD, before it dies away (missing: time)
	glides?: { time: number; freq: number }[];
	tone?: number;      // the filter's cutoff, times (Feel's, feel.ts; missing: 1)
	grid?: MoveGrid;    // where it is in the song, for Move (missing: played by hand)
};

export type BassWiring = {
	ctx: BaseAudioContext;
	out: AudioNode[]; // the tone's ways out (the drive's dry and shaper, or driveSum)
};

export type BassSounding = {
	end: number;               // when it ends by itself
	cut: (at: number) => void; // ends it at `at`, quickly (the next note starts)
};

// The note's level at full velocity (a saw at full scale; a square is louder for its RMS)
const BASS_LEVEL = 0.5;
const SQUARE_BALANCE = 0.6;
const ATTACK_S = 0.003;
const CUT_S = 0.005;
// What a held note settles to, of its peak (item 109, the maintainer's note 18 after PR 229: "when using the
// TIE in bass, it makes the bass volume much louder"). It stayed at its peak until its last step while every
// other note dies away: 5.5 to 11.5 dB louder than the same notes untied. At half it's as loud as every pad played
const HELD = 0.5;

/** Pure: the note's numbers (unit-tested). `settles`: what a held note dies away to, of its peak */
export function bassNoteShape(v: BassVoice, note: Pick<BassNote, 'time' | 'holdUntil' | 'accent'>, settles = HELD) {
	const decay = Math.max(0.03, (Number.isFinite(v.decayMs) ? v.decayMs : 260) / 1000);
	const acc = note.accent ? Math.max(0, Math.min(1, v.accent)) : 0;
	const from = note.time + ATTACK_S, hold = Math.max(from, note.holdUntil ?? note.time);
	const ampTc = decay / 3;
	return {
		peak: BASS_LEVEL * (1 + acc),                 // up to +6 dB
		envOct: Math.max(0, v.envAmount) + 2 * acc,   // the filter opens further...
		envTc: (decay * (1 - 0.5 * acc)) / 4,         // ...and closes sooner
		ampTc,
		from,                                         // its peak is then
		hold,
		held: settles + (1 - settles) * Math.exp(-(hold - from) / ampTc), // its level as the hold ends, of its peak (1: not held)
		end: hold + decay * 1.6,
	};
}

/** How loud a bar of a pattern is: the mean square of its notes' levels, each settling while it's held, dying away and cut by
 * the next one (item 88: a drop's long note, as loud as the short ones around it; song.ts). Its filter isn't
 * counted: measured on 23 songs' exports, it's within about 3 dB of the ear's measure (LUFS), half of them within 1½.
 * `settles` 1: as if a held note stayed at its peak (Roll a song's, evenHeld()) */
export function bassBarPower(v: BassVoice, p: BassPattern, n: number, stepS: number, settles = HELD): number {
	const hits = bassPlan(p, n).filter((h) => !!h);
	return hits.reduce((sum, h, k) => {
		const lasts = ((hits[k + 1]?.step ?? hits[0].step + n) - h.step) * stepS;
		const s = bassNoteShape(v, { time: 0, holdUntil: (h.steps - 1) * stepS, accent: h.accent }, settles);
		// (the square of a level that falls from 1 to `settles`, summed over the hold)
		const holds = Math.min(s.hold, lasts) - s.from, fell = (k: number) => (s.ampTc / k) * (1 - Math.exp((-k * holds) / s.ampTc));
		const held = s.from + settles ** 2 * holds + 2 * settles * (1 - settles) * fell(1) + (1 - settles) ** 2 * fell(2);
		const fades = Math.max(0, Math.min(s.end, lasts) - s.hold);
		return sum + (h.vel * s.peak) ** 2 * (held + s.held ** 2 * (s.ampTc / 2) * (1 - Math.exp((-2 * fades) / s.ampTc)));
	}, 0) / (n * stepS);
}

/** Resonance 0..1 as the filter's Q */
export function bassQ(resonance: number) {
	const r = Math.max(0, Math.min(1, resonance));
	return 0.7 + r * r * 14;
}

/** The plain voice, into `out` (the note's envelope): the wave and Sub through the one filter */
function plainBass(ctx: BaseAudioContext, v: BassVoice, n: { freq: number; t: number; glides: { time: number; freq: number }[]; slideTc: number; cutoff: number; envCents: number; envTc: number }, out: AudioNode): OscillatorNode[] {
	const { t } = n;
	const osc = ctx.createOscillator();
	osc.type = v.wave === 'square' ? 'square' : 'sawtooth';
	const sub = ctx.createOscillator();
	sub.type = 'sine';
	for (const [o, m] of [[osc, 1], [sub, 0.5]] as const) {
		o.frequency.setValueAtTime(n.freq * m, t);
		for (const g of n.glides) o.frequency.setTargetAtTime(g.freq * m, g.time, n.slideTc);
	}
	const oscGain = ctx.createGain();
	oscGain.gain.value = v.wave === 'square' ? SQUARE_BALANCE : 1;
	const subGain = ctx.createGain();
	subGain.gain.value = Math.max(0, Math.min(1, v.sub)) * 0.9;

	const filter = ctx.createBiquadFilter();
	filter.type = 'lowpass';
	filter.frequency.setValueAtTime(n.cutoff, t);
	filter.Q.setValueAtTime(bassQ(v.resonance), t);
	// The envelope: an offset in cents on detune, kept under 18 kHz
	filter.detune.setValueAtTime(n.envCents, t);
	filter.detune.setTargetAtTime(0, t + ATTACK_S, n.envTc);
	osc.connect(oscGain).connect(filter);
	sub.connect(subGain).connect(filter);
	filter.connect(out);
	osc.start(t);
	sub.start(t);
	return [osc, sub];
}

/** Plays one note; returns when it ends and a way to cut it short */
export function playBassNote(v: BassVoice, note: BassNote, w: BassWiring): BassSounding {
	const { ctx } = w;
	const t = note.time;
	const shape = bassNoteShape(v, note);
	const slideTc = Math.max(0.01, v.slideMs / 1000) / 3;

	const cutoff = Math.max(20, Math.min(18000, v.cutoff * (note.tone ?? 1)));
	const envCents = 1200 * Math.min(shape.envOct, Math.log2(18000 / cutoff));
	const env = ctx.createGain();
	const peak = Math.max(0.0001, note.amp * shape.peak);
	env.gain.value = 0; // (Move's saws start a little before the note)
	env.gain.setValueAtTime(0, t);
	env.gain.linearRampToValueAtTime(peak, shape.from);
	if (shape.hold > shape.from) env.gain.setTargetAtTime(peak * HELD, shape.from, shape.ampTc);
	const held = peak * shape.held;
	env.gain.setValueAtTime(held, shape.hold);
	env.gain.setTargetAtTime(0, shape.hold, shape.ampTc);
	env.gain.setValueAtTime(held * Math.exp(-(shape.end - 0.01 - shape.hold) / shape.ampTc), shape.end - 0.01);
	env.gain.linearRampToValueAtTime(0, shape.end);

	// The cut: a gain of its own, so cutting needs no knowledge of where the envelope is
	const cutGain = ctx.createGain();
	env.connect(cutGain);
	for (const o of w.out) cutGain.connect(o);
	const glides = note.glides ?? [];
	const sources = v.move && v.move !== 'off'
		? buildMove(ctx, { move: v.move, speed: v.moveSpeed ?? '1/4', depth: v.moveDepth ?? 1 }, {
			freq: note.freq, time: t, hold: shape.hold, end: shape.end, glides, slideTc, envCents, envTc: shape.envTc, cutoff, q: bassQ(v.resonance),
			wave: v.wave === 'square' ? 'square' : 'sawtooth', sub: Math.max(0, Math.min(1, v.sub)), grid: note.grid,
		}, env)
		: plainBass(ctx, v, { freq: note.freq, t, glides, slideTc, cutoff, envCents, envTc: shape.envTc }, env);
	for (const x of sources) x.stop(shape.end + 0.01);
	sources[0]!.onended = () => { try { cutGain.disconnect(); } catch { /* gone */ } };

	let end = shape.end;
	return {
		get end() { return end; },
		cut(at: number) {
			if (at >= end) return;
			const from = Math.max(at, t);
			cutGain.gain.setValueAtTime(1, from);
			cutGain.gain.linearRampToValueAtTime(0, from + CUT_S);
			for (const x of sources) x.stop(from + CUT_S + 0.005);
			end = from + CUT_S;
		},
	};
}

/** The steps of bar `bar` as notes on the context's clock: what both engines play. `felt`: how
 * Feel plays each step (feel.ts, feltBass; missing: as it is) */
export function bassNotesForBar(p: BassPattern, n: number, barStart: number, stepS: number, swing: number, level: number, bar = 0,
	felt?: (step: number) => FeltNote): BassNote[] {
	const notes: BassNote[] = [];
	bassBarPlan(p, n, bar).forEach((hit) => {
		if (!hit || hit.vel <= 0) return;
		const t = barStart + stepOffset(0, hit.step, stepS, swing);
		notes.push(bassNoteFromHit(hit, t, stepS, swing, level, felt?.(hit.step), bar * n));
	});
	return notes;
}

type FeltNote = { late: number; gain: number; tone: number };
/** One hit as a note starting at `t`; `at0`: its bar's first step, counted from the song's start (Move) */
export function bassNoteFromHit(hit: BassHit, t: number, stepS: number, swing: number, level: number, felt?: FeltNote, at0 = 0): BassNote {
	const at = t + (felt?.late ?? 0); // (the whole note, its hold and glides, as late or early)
	return {
		freq: hit.freq,
		amp: Math.max(0, Math.min(1, hit.vel * level)) * (felt?.gain ?? 1),
		accent: hit.accent,
		time: at,
		holdUntil: at + stepOffset(hit.step, hit.steps - 1, stepS, swing),
		glides: hit.glides.map((g) => ({ time: at + stepOffset(hit.step, g.at, stepS, swing), freq: g.freq })),
		...(felt && felt.tone !== 1 ? { tone: felt.tone } : {}),
		grid: { at: at0 + hit.step, stepS },
	};
}

// The note END
