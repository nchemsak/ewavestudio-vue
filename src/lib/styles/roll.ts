// src/lib/styles/roll.ts
// Styles for Roll a song (the plan's item 64): what a style's recipe makes. A recipe
// (styles.ts) says, for each machine, the sounds and rhythms a style uses: wave and knob
// ranges, the pedals, rhythms written as grids of 16 steps, the notes, the tempo and swing, the
// Song dice's forms. These functions roll within it, returning what the app's own dice return,
// so Roll a song applies them the same way (presets.ts's applyPreset, patterns.ts's
// applyPattern, Bass's, the Drums' and Drift's setters). Pure (no Vue).
//
// The grids, one character a step:
// - The Synth: `x` a hit, `X` an accented hit, `g` a soft one, `r` a hit repeated ×2, `R` ×3 (`4`
//   ×4), `u` a hit on every second bar alone, `e` on the 4th bar of 4 alone, `.` none.
// - Bass: `x` the root, `o` its octave, `f` the fifth, `l` the fifth below, `t` the third, `b` the
//   seventh, `?` a chord note at random; upper case accented; `s` the root sliding into the next
//   step's note, `z` the octave sliding; `-` the note before held through this step (a tie), `~`
//   held through it and sliding into the next step's note (an 808's long slide); `.` none.
// - Drums (a row each: kick, snare, slot 3, hat): `x` a hit, `h` softer, `l` soft, `g` a ghost,
//   `2` `3` `4` a roll of 2–4, `c` a crash on bar 1 of 4, `e` a hit on the 4th bar of 4 (a
//   fill), `n` on the other three, `o` a hit on odd bars, `u` on even ones, `!` one that plays 3
//   times in 4, `?` half the time, `.` none.
// The rows each style asks for (item 69, the maintainer's picks by ear): the Synth's accents,
// slides and noise, Bass's ties, the Drums' ghosts, chances and Every, Drift's Motion and Pulse,
// written beside the grids (SynthPatternRecipe's `accents`, `slides`, BassRecipe's `ties`...) and
// put into every flavour of a style by recipes.ts's STYLE_ROWS.

import type { SynthPreset, PresetFx, PresetSynth } from '../presets/presets';
import type { StepPattern, PatternStep } from '../patterns/patterns';
import type { PadWave, Wave } from '../../audio/waves';
import type { BassVoice, BassWave } from '../../audio/bass';
import { BASS_RANGES, bassBarPower } from '../../audio/bass';
import type { BassMove, MoveSpeed } from '../../audio/bassMove';
import { bassPatternFrom, type BassStep } from '../machines/bassPresets';
import type { DrumHit, DrumKitSlot } from '../machines/drumPresets';
import { hitSynth, type MadeHit } from '../machines/madeHits';
import { PUMP_DEFAULTS } from '../../audio/pump';
import type { DrummerKit, DrummerStyle, SoloWay } from '../machines/drummer';
import type { SongSweep, SweepSound } from '../machines/sweep';
import { DRUM_RANGES, type KitId } from '../../audio/drums';
import type { DriftVoice } from '../../audio/drift';
import type { MotionShape } from '../../audio/driftMotion';
import type { PulseMode } from '../../audio/driftPulse';
import type { DrumEvery } from '../../audio/drums';
import { DRIFT_RANGES } from '../../audio/drift';
import { DRIFT_SOUNDS } from '../machines/driftPresets';
import { SCALES, nearestInScale, type KeyScale } from '../melody/theory';
import { harmonyScale, type Energy, type SongLayoutRecipe, type SongOwn } from '../patterns/songParts';
import type { IntroKind, SongForm } from '../patterns/song';
import { CHAIN_LENGTH, type Chain } from '../patterns/slots';
import type { Chop, ChopCut, ChopEvery, ChopFill } from '../machines/chop';
import type { AmbientRecipe } from '../patterns/songAmbience';
import type { PartSoundRoll } from '../patterns/partSounds';
import type { BassLine } from '../patterns/partKinds';

export type Rng = () => number;
export type Range = readonly [number, number];

const pick = <T,>(r: Rng, list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(r() * list.length))];
const chance = (r: Rng, p: number | undefined) => p != null && p > 0 && r() < p;
const between = (r: Rng, [lo, hi]: Range, step = 1) => {
	const decimals = step >= 1 ? 0 : Math.ceil(-Math.log10(step) - 1e-9);
	return Number((Math.round((lo + r() * (hi - lo)) / step) * step).toFixed(decimals));
};
const logBetween = (r: Rng, [lo, hi]: Range) => Math.round(lo * (hi / lo) ** r());
const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

// The Synth's sound START

export type SynthRecipe = {
	waves: readonly PadWave[];
	attack?: Range;          // ms (1–5 when left out)
	decay: Range;            // ms, log
	cutoff: Range;           // Hz, log
	res: Range;
	pulseWidth?: Range;      // % for the pulse wave
	pitchEnv?: { chance: number; semis: Range; ms: Range };
	filterEnv?: { chance: number; amount: Range; ms: Range }; // closing (a pluck)
	noise?: { chance: number; amount: Range; color: Range; burst?: Range };
	fm?: { chance: number; ratios: readonly number[]; index: Range };
	unison?: { chance: number; voices: readonly (2 | 3)[]; detune: Range; spread: Range };
	lfo?: { chance: number; target: 'filter' | 'pitch' | 'pwm' | 'amp'; depth: Range; divisions: readonly string[] };
	// The pedals (every machine's, through its Pedals knob)
	reverb?: { chance: number; mix: Range; decay: Range; tone?: Range; reverse?: number };
	delay?: { chance: number; divisions: readonly string[]; mix: Range; pingPong?: number };
	drive?: { chance: number; amount: Range; mix: Range; crush?: number; tone?: Range };
	tape?: { chance: number; age: Range; wobble: Range; vinyl?: number };
};

export function styleSynthSound(rc: SynthRecipe, r: Rng): SynthPreset {
	const wave = pick(r, rc.waves);
	const decayMs = logBetween(r, rc.decay);
	const cutoff = logBetween(r, rc.cutoff);
	const synth: PresetSynth = {
		envelope: { attackMs: between(r, rc.attack ?? [1, 5]), decayMs },
		filter: { cutoff, resonance: between(r, rc.res, 0.1) },
	};
	const fx: PresetFx = {};
	if (wave === 'pulse') synth.pulse = { width: between(r, rc.pulseWidth ?? [15, 50]) };
	if (rc.pitchEnv && chance(r, rc.pitchEnv.chance)) {
		const semitones = between(r, rc.pitchEnv.semis);
		// A sweep from above Cutoff falls back quickly, or most of the note is filtered away
		let ms = logBetween(r, rc.pitchEnv.ms);
		if (220 * 2 ** (semitones / 12) > cutoff) ms = Math.max(15, Math.min(ms, Math.floor(decayMs * 0.3)));
		synth.pitchEnv = { semitones, decayMs: ms, mode: 'up' };
	}
	if (rc.filterEnv && chance(r, rc.filterEnv.chance)) {
		synth.filter!.envAmount = between(r, rc.filterEnv.amount, 0.1);
		synth.filter!.envDecayMs = logBetween(r, rc.filterEnv.ms);
	}
	if (rc.noise && chance(r, rc.noise.chance)) {
		synth.noise = {
			enabled: true, attackBurst: true,
			amount: between(r, rc.noise.amount, 0.01), color: between(r, rc.noise.color, 0.01), burstMs: between(r, rc.noise.burst ?? [20, 120]),
		};
	}
	if (rc.fm && chance(r, rc.fm.chance)) synth.fm = { enabled: true, ratio: pick(r, rc.fm.ratios), index: between(r, rc.fm.index, 0.1) };
	if (rc.unison && chance(r, rc.unison.chance)) {
		synth.unison = { enabled: true, voices: pick(r, rc.unison.voices), detuneCents: between(r, rc.unison.detune), stereoSpread: between(r, rc.unison.spread) };
	}
	if (rc.lfo && chance(r, rc.lfo.chance)) {
		const target = rc.lfo.target === 'pwm' && wave !== 'pulse' ? 'filter' : rc.lfo.target;
		const depth = target === rc.lfo.target ? rc.lfo.depth : ([300, 1200] as Range);
		synth.lfo = { target, depth: between(r, depth, target === 'filter' ? 10 : 1), division: pick(r, rc.lfo.divisions) };
	}
	if (rc.reverb && chance(r, rc.reverb.chance)) {
		fx.reverb = { enabled: true, mix: between(r, rc.reverb.mix, 0.01), decay: between(r, rc.reverb.decay, 0.05), tone: between(r, rc.reverb.tone ?? [0.3, 0.7], 0.01) };
		if (chance(r, rc.reverb.reverse)) { fx.reverb.reverse = true; fx.reverb.swell = pick(r, ['next', 'next', '1/8', '1/4']); }
	}
	if (rc.delay && chance(r, rc.delay.chance)) {
		fx.delay = { enabled: true, division: pick(r, rc.delay.divisions), mix: between(r, rc.delay.mix, 0.01), pingPong: chance(r, rc.delay.pingPong) };
	}
	if (rc.drive && chance(r, rc.drive.chance)) {
		fx.drive = { enabled: true, amount: between(r, rc.drive.amount, 0.01), tone: between(r, rc.drive.tone ?? [2000, 6000], 10), mix: between(r, rc.drive.mix, 0.01), crush: chance(r, rc.drive.crush) };
	}
	if (rc.tape && chance(r, rc.tape.chance)) {
		fx.tape = { enabled: true, age: between(r, rc.tape.age, 0.01), wobble: between(r, rc.tape.wobble, 0.01), mode: chance(r, rc.tape.vinyl) ? 'vinyl' : 'tape' };
	}
	return { id: 'style', label: 'Style', description: 'A sound rolled in a style', wave, synth, fx };
}

// The Synth's sound END

// Drums made of the Synth START
// Homemade's (the plan's item 90): a hit a slot, each a Synth sound at a note of its own, rolled as the
// Synth's sound is (madeHits.ts keeps how each is made)
// (`step`: the note of the song's scale the hit is tuned to, in the octave nearest the middle of `hz`: item
// 101's pots and glasses ring in tune)
export type HitRecipe = { name: string; sound: SynthRecipe & { waves: readonly Wave[] }; hz: Range; step?: number };
export function styleMadeHits(rc: readonly HitRecipe[], r: Rng, key?: { rootHz: number; scale: KeyScale }): MadeHit[] {
	const inKey = (h: HitRecipe, k: { rootHz: number; scale: KeyScale }) => {
		const hz = k.rootHz * 2 ** (degreeSemis(h.step!, k.scale) / 12);
		return Math.round(hz * 2 ** Math.round(Math.log2(Math.sqrt(h.hz[0] * h.hz[1]) / hz)) * 10) / 10;
	};
	return rc.map((h, k) => {
		const s = styleSynthSound(h.sound, r);
		return { id: `made:${k + 1}`, name: h.name, hz: key && h.step != null ? inKey(h, key) : logBetween(r, h.hz), wave: s.wave as Wave, synth: hitSynth(s.synth) };
	});
}
// Drums made of the Synth END

// Notes START

/** A step of the scale (0 the root, 2 its third, 4 its fifth, 7 the octave...) as semitones
 * above the key's root: along the scale's seven notes (harmonyScale), then onto the key's own
 * scale (a pentatonic one's nearest note) */
export function degreeSemis(degree: number, scale: KeyScale): number {
	const steps = harmonyScale(scale);
	const L = steps.length;
	const semis = steps[((degree % L) + L) % L] + 12 * Math.floor(degree / L);
	const own: readonly number[] | undefined = scale !== 'none' ? SCALES[scale] : undefined;
	return own && own.length !== 7 ? nearestInScale(semis + 60, 0, own) - 60 : semis;
}

// Notes END

// The Synth's pattern START

export type SynthPatternRecipe = {
	rhythms: readonly string[];
	// How its notes are chosen: `root` mostly the root (`degrees` the others); `arp` an arpeggio
	// of `arps` (steps of the scale) going round the hits; `riff` a short hook of `degrees`
	// repeated; `line` a melody along the scale within `span`, chord notes on the beats
	// (`bounce`, item 90: one note a ball, a ball starting at each `X`, its hits softer as it settles)
	notes: 'root' | 'arp' | 'riff' | 'line' | 'bounce';
	degrees?: readonly number[];
	arps?: readonly (readonly number[])[];
	cell?: number;           // an arp starting again every so many steps (item 90)
	span?: Range;            // steps of the scale, for a line
	octave?: number;         // octaves above the pads' (folded into their range)
	vel?: Range;             // the hits off the beat
	slide?: number;          // the chance of a slide up into a higher next note
	// Its rows (item 69): which hits are accented; how many slides into another note within a beat
	// (`slidesUp`: only up into a higher one); noise on the backbeat or the off-beats, else on the
	// hit nearest them (within `noiseNear` steps, 1 if left out), the sound's Noise card saying how
	accents?: 'beats' | 'offbeats' | 'all' | 'beats15';
	slides?: Range;
	slidesUp?: boolean;
	noise?: 'backbeat' | 'offbeat';
	noiseNear?: number;
	// A turn (item 76): the chance of a pickup into the next phrase, a note or two on the bar's
	// last free sixteenths (14–16) playing on the 4th bar of 4 alone (Every 4/4)
	turn?: number;
	climb?: number | 'wave'; // the chance that a repeated hit's quick hits climb or fall (item 87: Notes up or down); `wave`: towards the next hit's note (item 90)
	pulse?: readonly string[]; // item 90: where its accents fall (`x` a grid's), the other hits soft (`vel`)
	gain?: number;           // the flavour's trim (recipes.ts, LEVEL_DB): every velocity × it
};
/** A repeat's quick hits are at least this long (item 87): shorter, they are a buzz (×4 up to 150
 * BPM, ×3 up to 200, ×2 up to 300) */
export const QUICK_HIT_MS = 25;
const mostRepeats = (tempo: number) => Math.max(1, Math.floor(15000 / Math.max(1, tempo) / QUICK_HIT_MS + 1e-9));
// A turn's steps: one or two of the bar's last three free (none: no turn)
const TURN_STEPS = [13, 14, 15];
function turnSteps(r: Rng, free: (i: number) => boolean): number[] {
	const open = TURN_STEPS.filter(free);
	if (!open.length) return [];
	return someOf(r, open, Math.min(open.length, pick(r, [1, 2, 2])));
}
const ACCENTED: Record<NonNullable<SynthPatternRecipe['accents']>, (i: number) => boolean> = {
	beats: (i) => i % 4 === 0, offbeats: (i) => i % 4 >= 2, all: () => true, beats15: (i) => i % 4 === 0 || i === 14,
};
/** `count` of the list at random, in their order */
function someOf<T>(r: Rng, list: readonly T[], count: number): T[] {
	const keyed = list.map((x) => [r(), x] as const).sort((a, b) => a[0] - b[0]).slice(0, Math.max(0, count));
	return list.filter((x) => keyed.some(([, y]) => y === x));
}

// A velocity or a level trimmed by the flavour's gain, to the hundredth
const trimmed = (v: number, gain = 1) => Math.round(v * gain * 100) / 100;

/** `tempo`: the song's, so its quick hits aren't too quick (none: as written) */
export function styleSynthPattern(rc: SynthPatternRecipe, scale: KeyScale, r: Rng, tempo = 0): StepPattern {
	const grid = pick(r, rc.rhythms);
	const most = tempo ? mostRepeats(tempo) : 4;
	const hits = [...grid].map((c, i) => (c === '.' ? -1 : i)).filter((i) => i >= 0);
	const degrees = rc.degrees ?? [0, 4, 7];
	let line: number[];
	if (rc.notes === 'arp') {
		const arp = pick(r, rc.arps ?? [[0, 2, 4, 7]]);
		// (`cell`: the figure starts again every so many steps, Phase's)
		line = hits.map((i, k) => arp[(rc.cell ? hits.filter((h) => h < i && h >= i - (i % rc.cell!)).length : k) % arp.length]);
	} else if (rc.notes === 'riff') {
		const len = pick(r, [3, 4, 4, 5]);
		const hook = Array.from({ length: len }, (_, k) => (k === 0 ? 0 : pick(r, degrees)));
		line = hits.map((_, k) => hook[k % len]);
		// The hook's last time round changes its end (a call and its answer)
		if (hits.length > len + 1) line[hits.length - 1] = pick(r, degrees.filter((d) => d !== line[hits.length - 1]).concat([0]));
	} else if (rc.notes === 'line') {
		const [lo, hi] = rc.span ?? [0, 7];
		let at = 0;
		line = hits.map((i, k) => {
			if (k === 0) return 0;
			const strong = i % 4 === 0;
			let next = at + pick(r, [-2, -1, -1, 1, 1, 2, 0, 3, -3]);
			if (strong) next = [0, 2, 4, 7, -3, -5, 9].reduce((a, b) => (Math.abs(b - next) < Math.abs(a - next) ? b : a), 0);
			at = Math.max(lo, Math.min(hi, next));
			return at;
		});
		line[line.length - 1] = pick(r, [0, 0, 4, 7]); // home, or the fifth, to go round again
	} else if (rc.notes === 'bounce') {
		let at = 0;
		line = hits.map((i, k) => { if (k > 0 && grid[i] === 'X') at = pick(r, degrees.filter((d) => d !== at)); return at; });
	} else {
		line = hits.map((_, k) => (k === 0 || r() < 0.65 ? 0 : pick(r, degrees)));
	}
	const pulse = rc.pulse ? pick(r, rc.pulse) : null;
	let ball = 0; // (a ball's first step)
	const oct = 12 * (rc.octave ?? 0);
	const [vlo, vhi] = rc.vel ?? [0.55, 0.8];
	const steps: (PatternStep | null)[] = [...grid].map((c, i) => {
		if (c === '.') return null;
		const k = hits.indexOf(i);
		const note = degreeSemis(line[k], scale) + oct;
		const onBeat = i % 4 === 0;
		if (c === 'X') ball = i;
		const vel = trimmed(rc.notes === 'bounce' ? Math.max(vlo, 1 - (1 - vlo) * ((i - ball) / 14)) : pulse ? (pulse[i] === 'x' ? between(r, [0.9, 1], 0.05) : between(r, [vlo, vhi], 0.05))
			: c === 'g' ? 0.4 : c === 'X' || onBeat ? between(r, [0.85, 1], 0.05) : between(r, [vlo, vhi], 0.05), rc.gain);
		const repeats = Math.min(most, c === 'r' ? 2 : c === 'R' ? 3 : c === '4' ? 4 : 1);
		return { note, vel, repeats, ...(c === 'X' || pulse?.[i] === 'x' ? { accent: true } : {}), ...(c === 'u' ? { every: '2/2' as const } : c === 'e' ? { every: '4/4' as const } : {}),
			...(rc.climb === 'wave' && repeats > 1 ? { climb: line[(k + 1) % hits.length]! >= line[k]! ? 'up' as const : 'down' as const } : {}),
			...(typeof rc.climb === 'number' && repeats > 1 && chance(r, rc.climb) ? { climb: r() < 0.6 ? 'up' as const : 'down' as const } : {}) };
	});
	if (chance(r, rc.slide)) {
		const rising = steps.map((s, i) => i).filter((i) => i < 15 && steps[i] && steps[i + 1] && steps[i + 1]!.note > steps[i]!.note);
		if (rising.length) { const i = pick(r, rising); steps[i] = { ...steps[i]!, slide: true }; }
	}
	if (rc.accents) {
		const on = ACCENTED[rc.accents];
		steps.forEach((s, i) => { if (s && on(i)) steps[i] = { ...s, accent: true }; });
	}
	if (rc.slides) {
		const lit = steps.flatMap((s, i) => (s ? [i] : []));
		const pairs = lit.slice(0, -1).flatMap((i, k) => {
			const j = lit[k + 1], a = steps[i]!.note, b = steps[j]!.note;
			return j - i <= 4 && b !== a && (!rc.slidesUp || b > a) ? [i] : [];
		});
		for (const i of someOf(r, pairs, Math.round(between(r, rc.slides)))) steps[i] = { ...steps[i]!, slide: true };
	}
	if (rc.noise) {
		const at = rc.noise === 'backbeat' ? [4, 12] : [2, 6, 10, 14];
		const near = rc.noiseNear ?? 1;
		for (const p of at) {
			let h: number | undefined;
			for (let d = 0; d <= near && h == null; d++) h = [p + d, p - d].find((i) => i >= 0 && i < 16 && steps[i]);
			if (h != null) steps[h] = { ...steps[h]!, noise: true };
		}
	}
	// A turn (item 76): climbing into the next phrase on its 4th bar
	if (chance(r, rc.turn)) {
		const at = turnSteps(r, (i) => !steps[i] && !steps[i - 1]?.slide);
		const run = pick(r, [[4], [6], [2, 4], [4, 6], [5, 6], [7, 9]]);
		at.forEach((i, k) => {
			const d = run[Math.max(0, run.length - at.length + k)];
			steps[i] = { note: degreeSemis(d, scale) + oct, vel: trimmed(between(r, [0.7, 0.85], 0.05), rc.gain), repeats: 1, every: '4/4' };
		});
	}
	return { id: 'style', label: 'Style', description: 'A pattern rolled in a style', steps, trimmed: true };
}

// The Synth's pattern END

// Bass START

export type BassRecipe = {
	waves: readonly BassWave[];
	sub: Range; cutoff: Range; res: Range; env: Range; decay: Range; accent: Range; slide: Range;
	rhythms: readonly string[];
	vel?: Range;
	ties?: Range;            // its rows (item 69): how many notes held over into a free next step
	turn?: number;           // the chance of a turn (item 76): the fifth, octave or 7th into the next phrase, on its 4th bar
	gain?: number;           // the flavour's trim: every velocity × it
	twin?: boolean;          // item 90: it plays the Synth's own line, lower (Phase)
	move?: { sounds: readonly Exclude<BassMove, 'off'>[]; speeds: readonly MoveSpeed[]; depth: Range }; // item 105: it moves (a saw then)
};

/** Phase's (item 90): the Synth's own line, for the Bass to play lower */
export const twinBass = (synth: StepPattern, rc: BassRecipe): (BassStep | null)[] =>
	synth.steps.map((s) => (s ? { note: s.note, vel: trimmed(0.8, rc.gain) } : null));
export function styleBassSound(rc: BassRecipe, r: Rng): BassVoice {
	const v: BassVoice = {
		wave: pick(r, rc.waves),
		sub: between(r, rc.sub, 0.01),
		cutoff: logBetween(r, rc.cutoff),
		resonance: between(r, rc.res, 0.01),
		envAmount: between(r, rc.env, 0.1),
		decayMs: logBetween(r, rc.decay),
		accent: between(r, rc.accent, 0.01),
		slideMs: between(r, rc.slide),
	};
	for (const k of ['sub', 'cutoff', 'resonance', 'envAmount', 'decayMs', 'accent', 'slideMs'] as const) v[k] = clamp(v[k], BASS_RANGES[k]);
	if (rc.move) Object.assign(v, { wave: 'saw', move: pick(r, rc.move.sounds), moveSpeed: pick(r, rc.move.speeds), moveDepth: between(r, rc.move.depth, 0.05) });
	return v;
}

export function styleBassPattern(rc: BassRecipe, scale: KeyScale, r: Rng): BassStep[] {
	const grid = pick(r, rc.rhythms);
	const [vlo, vhi] = rc.vel ?? [0.7, 0.9];
	const semis = (c: string): number => {
		switch (c.toLowerCase()) {
			case 'o': case 'z': return 12;
			case 'f': return degreeSemis(4, scale);
			case 'l': return degreeSemis(4, scale) - 12;
			case 't': return degreeSemis(2, scale);
			case 'b': return degreeSemis(6, scale) - 12;
			case '?': return pick(r, [0, 0, 12, degreeSemis(4, scale), degreeSemis(2, scale)]);
			default: return 0;
		}
	};
	const steps: BassStep[] = Array(16).fill(null);
	let last: BassStep = null;
	[...grid].forEach((c, i) => {
		if (c === '.') { last = null; return; }
		if (c === '-' || c === '~') {
			if (!last) return;
			last.tie = true;
			last = { note: last.note, vel: last.vel, ...(c === '~' ? { slide: true } : {}) };
			steps[i] = last;
			return;
		}
		const upper = c !== c.toLowerCase();
		const step: BassStep = { note: semis(c), vel: trimmed(upper || i % 4 === 0 ? 1 : between(r, [vlo, vhi], 0.05), rc.gain) };
		if (upper) step.acc = true;
		if (c === 's' || c === 'z') step.slide = true;
		steps[i] = step;
		last = step;
	});
	// Ties (item 69): a note held over into the free step after it, not across a beat
	if (rc.ties) {
		const free = steps.flatMap((s, i) => (s && !s.tie && !s.slide && i < 15 && i % 4 !== 3 && !steps[i + 1] && (i === 0 || !steps[i - 1]?.tie) ? [i] : []));
		for (const i of someOf(r, free, Math.round(between(r, rc.ties)))) {
			if (steps[i + 1] || steps[i - 1]?.tie) continue; // the one before took it
			steps[i] = { ...steps[i]!, tie: true };
			steps[i + 1] = { note: steps[i]!.note, vel: steps[i]!.vel };
		}
	}
	// A turn (item 76): a note or two leading into the next phrase, on its 4th bar alone
	if (chance(r, rc.turn)) {
		const at = turnSteps(r, (i) => !steps[i] && !steps[i - 1]?.slide && !steps[i - 1]?.tie);
		const f = degreeSemis(4, scale), run = pick(r, [[f], [12], [f, 12], [degreeSemis(6, scale) - 12], [degreeSemis(2, scale), f]]);
		at.forEach((i, k) => { steps[i] = { note: run[Math.max(0, run.length - at.length + k)], vel: trimmed(0.85, rc.gain), every: '4/4' }; });
	}
	// A slide or tie on the bar's last step would join the next bar's first: dropped
	if (steps[15]) { delete steps[15]!.slide; delete steps[15]!.tie; }
	return steps;
}

/** A rolled line as loud as its flavour was balanced with (item 109): a held note settles to half its level
 * since (bass.ts's HELD), and the flavours' trims, and the maintainer's picks, were made with it held at its
 * peak. So a line with held notes plays a little harder, as loud over the bar as it was; full velocity at most */
export function evenHeld(steps: BassStep[], v: BassVoice, tempo: number): BassStep[] {
	const p = bassPatternFrom(steps, 55), loud = Math.max(0, ...steps.map((s) => s?.vel ?? 0)), power = (settles?: number) => bassBarPower(v, p, 16, 15 / tempo, settles);
	if (!loud || !steps.some((s) => s?.tie || s?.slide)) return steps;
	const by = Math.min(1 / loud, Math.sqrt(power(1) / power()));
	return steps.map((s) => s && { ...s, vel: Math.round(s.vel * by * 100) / 100 });
}

// Bass END

// Drums START

// A slot's sounds and its knobs' ranges; the chance of its Snap (item 76, the snap a snare's
// crack gets: docs/drums.md, "Snap")
export type DrumSlotRecipe = { sounds: readonly KitId[]; tune: Range; decay: Range; level: Range; snap?: number };
export type Groove = { k: string; s: string; p: string; h: string };
export type DrumsRecipe = {
	kit: readonly [DrumSlotRecipe, DrumSlotRecipe, DrumSlotRecipe, DrumSlotRecipe];
	grooves: readonly Groove[];
	// Its rows (item 69): ghost snares on the first free of `at`; hits off the beat on a row that
	// play some bars only (Chance); a hit on `step` of the open hat's row (the slot whose sounds
	// are an open hat, else slot 3) on some bars only (Every)
	ghosts?: { at: readonly number[]; count: Range };
	chances?: readonly { row: 'kick' | 'hat'; count: Range; pct: 75 | 50 }[];
	every?: { step: number; every: DrumEvery; vel: number };
	gain?: number;           // the flavour's trim: every slot's Level × it
};

export function styleDrumKit(rc: DrumsRecipe, r: Rng): DrumKitSlot[] {
	return rc.kit.map((s) => ({
		sound: pick(r, s.sounds),
		tune: clamp(Math.round(between(r, s.tune)), DRUM_RANGES.tune),
		decay: clamp(between(r, s.decay, 0.01), DRUM_RANGES.decay),
		level: clamp(trimmed(between(r, s.level, 0.01), rc.gain), DRUM_RANGES.level),
		...(chance(r, s.snap) ? { snap: true } : {}),
	}));
}

export function styleDrumPattern(rc: DrumsRecipe, r: Rng): DrumHit[][] {
	const g = pick(r, rc.grooves);
	const rows = [g.k, g.s, g.p, g.h].map((row) => {
		const hits: DrumHit[] = [];
		[...(row ?? '')].forEach((c, i) => {
			if (i >= 16) return;
			switch (c) {
				case 'x': case 'X': hits.push([i, 1]); break;
				case 'h': hits.push([i, 0.7]); break;
				case 'l': hits.push([i, 0.45]); break;
				case 'g': hits.push([i, 0.4, { ghost: true }]); break;
				case '2': case '3': case '4': hits.push([i, 0.6, { repeats: Number(c) }]); break;
				case 'c': hits.push([i, 0.9, { every: '1/4' }]); break;
				case 'e': hits.push([i, 0.8, { every: '4/4' }]); break;
				case 'n': hits.push([i, 1, { every: '1-3/4' }]); break;
				case 'o': hits.push([i, 1, { every: '1/2' }]); break;
				case 'u': hits.push([i, 1, { every: '2/2' }]); break;
				case '!': hits.push([i, 0.75, { chance: 75 }]); break;
				case '?': hits.push([i, 0.65, { chance: 50 }]); break;
				default: break;
			}
		});
		return hits;
	});
	return drumRows(rc, rows, r);
}

// The Drums' rows (item 69): ghosts on the snare's row (2), chances on the kick's (1) or the hats'
// (4, or 3 when 4 has no hits), Every on the open hat's
function drumRows(rc: DrumsRecipe, rows: DrumHit[][], r: Rng): DrumHit[][] {
	const at = (row: DrumHit[], i: number) => row.findIndex((h) => h[0] === i);
	if (rc.ghosts) {
		const free = rc.ghosts.at.filter((i) => at(rows[1], i) < 0);
		for (const i of someOf(r, free, Math.round(between(r, rc.ghosts.count)))) rows[1].push([i, 0.4, { ghost: true }]);
		rows[1].sort((a, b) => a[0] - b[0]);
	}
	for (const c of rc.chances ?? []) {
		const k = c.row === 'kick' ? 0 : rows[3].length ? 3 : 2;
		const off = rows[k].filter((h) => h[0] % 4 !== 0 && !h[2]?.ghost && !h[2]?.every).map((h) => h[0]);
		for (const i of someOf(r, off, Math.round(between(r, c.count)))) {
			const h = rows[k][at(rows[k], i)];
			rows[k][at(rows[k], i)] = [h[0], h[1], { ...h[2], chance: c.pct }];
		}
	}
	if (rc.every) {
		const open = rc.kit.findIndex((s) => s.sounds.every((x) => x === 'open'));
		const k = open >= 0 ? open : 2;
		const { step, every, vel } = rc.every;
		const i = at(rows[k], step);
		if (i >= 0) rows[k].splice(i, 1);
		rows[k].push([step, vel, { every }]);
		rows[k].sort((a, b) => a[0] - b[0]);
	}
	return rows;
}

// Drums END

// Drift START

/** Drift's Level in a flavour that sets none (Acid, Neuro and Industrial): what the flavours were
 * measured at, a new project's until item 87 */
export const DRIFT_FULL = 0.6;
export type DriftRecipe = {
	chance: number;                          // that Drift plays at all (else its bars are empty)
	sounds: readonly string[];               // DRIFT_SOUNDS ids to start from
	cutoff?: Range;                          // Hz, log (else the sound's own)
	more?: Partial<DriftVoice>;              // settings over the sound's
	// The newer sounds some of its songs have (item 101), each as it was heard: its own Motion, Octave and
	// Voicing (not the recipe's), its Cutoff here (else its own, as a guitar's), and its own Level in the rail
	own?: Readonly<Record<string, { cutoff?: number; level: number }>>;
	progression: 'random' | 'hold' | 'sway';
	// Its rows (item 69): Motion (a shape, its bars a cycle, its depth) and Pulse
	motion?: { shape: MotionShape; rates: readonly number[]; depth: Range };
	pulse?: { mode: PulseMode; depth: Range };
	// Drift's Level in the rail that Roll a song sets (item 69, recipes.ts's DRIFT_LEVEL; else
	// DRIFT_FULL)
	level?: number;
	// The chance that a rolled song strikes Drift's chords (item 76): each bar starts them again,
	// stabs instead of a held pad
	strike?: number;
	in?: readonly Energy[]; // the parts it plays in alone (item 87: a break's one big chord; else all but a groove)
};

/** A sound for Drift, and the Level that goes with it */
export function styleDrift(rc: DriftRecipe, r: Rng): { sound: DriftVoice; level: number } {
	const id = pick(r, rc.sounds), own = rc.own?.[id];
	const base = DRIFT_SOUNDS.find((s) => s.id === id)?.sound ?? DRIFT_SOUNDS[0].sound;
	const v: DriftVoice = own ? { ...base, cutoff: own.cutoff ?? base.cutoff } : { ...base, ...rc.more };
	if (rc.cutoff && !own) v.cutoff = clamp(logBetween(r, rc.cutoff), DRIFT_RANGES.cutoff);
	if (rc.motion && !own) Object.assign(v, { motionShape: rc.motion.shape, motionRate: pick(r, rc.motion.rates), motionDepth: between(r, rc.motion.depth, 0.05) });
	if (rc.pulse) Object.assign(v, { pulseMode: rc.pulse.mode, pulseDepth: between(r, rc.pulse.depth, 0.05) });
	return { sound: v, level: own?.level ?? rc.level ?? DRIFT_FULL };
}
export const styleDriftSound = (rc: DriftRecipe, r: Rng): DriftVoice => styleDrift(rc, r).sound;

// Drift's chords: plates (0–5, the key's chord in thirds)
const I = [0, 1, 2], III = [1, 2, 3], V = [2, 3, 4], VII = [3, 4, 5];
// Roll a song leaves Drift out of a song by the recipe's chance; its own die always plays (`always`)
export function styleDriftProgression(rc: DriftRecipe, random: () => { length: number; bars: number[][] }, r: Rng, always = false): { length: number; bars: number[][] } {
	if (!always && !(r() < rc.chance)) return { length: 4, bars: [[], [], [], []] };
	if (rc.progression === 'hold') return { length: 4, bars: [I, I, [0, 1, 2, 3], I] };
	if (rc.progression === 'sway') return { length: 4, bars: [I, pick(r, [III, VII]), I, pick(r, [V, III])] };
	return random();
}

// Drift END

// A whole recipe START

export type StyleRecipe = {
	tempo: Range;
	swing: Range;
	scale: KeyScale;          // the scale Roll a song sets (the key's root stays)
	scales?: readonly KeyScale[]; // or, in some of its songs, one of these (item 87; one draw among them all)
	forms: readonly SongForm[];
	layout?: SongLayoutRecipe; // how long each chord is held, and the song (item 87; else the Song dice's own)
	keeps?: readonly SongOwn[]; // what its songs' parts keep of the main pattern: its bass line, its beat (item 87)
	lines?: readonly BassLine[]; // the new bass lines its songs' parts may have (item 119; else any of the four)
	feel?: number;            // Feel, 0 (Tight) to 1 (Loose): src/audio/feel.ts (item 87; else 0)
	synth: SynthRecipe;
	synthPattern: SynthPatternRecipe;
	bass: BassRecipe | null;  // null: Bass rests
	drums: DrumsRecipe | null;
	drift: DriftRecipe;
	// How often its songs open with an intro, and which (item 76; else half of them, any); `sounds`: how
	// the intro sounds (item 87; else as any song's: partSounds.ts), the bold one only where it can
	intro?: { chance: number; kinds?: readonly IntroKind[]; sounds?: readonly PartSoundRoll['intro'][] };
	pump?: Range;             // Pump's Amount (item 105; else it's off): on the kick, in place of Drift's own Duck
	// A drummer plays its drums (item 106; else the machine): `level`, its three drums' (item 113; else as loud as
	// its style is), and `solos`, the drum solos some of its songs have one of (item 113: about one in three)
	drummer?: { style: DrummerStyle; kit: DrummerKit; level?: number; solos?: readonly SoloWay[] };
	sweep?: SweepSound | readonly SweepSound[]; // the song's sweep into its drop, or one of these (items 106 and 113; else none)
	chop?: ChopRecipe;
	soft?: boolean;           // nothing in its songs stops dead (item 90: no breaks)
	handmade?: readonly HitRecipe[]; // item 90: its four drums, made of the Synth
	ambient?: AmbientRecipe; // the ambient sounds under some of its songs (item 82; else none)
};

/** The scale a song in this recipe is in */
export const styleScale = (rc: Pick<StyleRecipe, 'scale' | 'scales'>, r: Rng): KeyScale => (rc.scales?.length ? pick(r, [rc.scale, ...rc.scales]) : rc.scale);

/** A song's Pump: the flavour's Amount, or off */
export const stylePump = (rc: Pick<StyleRecipe, 'pump'>, r: Rng) => (rc.pump ? { enabled: true, amount: between(r, rc.pump, 0.05) } : { ...PUMP_DEFAULTS });

/** A song's sweep: the flavour's, as every song's starts otherwise */
export const styleSweep = (rc: Pick<StyleRecipe, 'sweep'>, r: Rng): Partial<SongSweep> =>
	(!rc.sweep ? {} : { sound: typeof rc.sweep === 'string' ? rc.sweep : pick(r, rc.sweep) });

// A whole recipe END

// Chop START

// Chop in a rolled song (item 76): the chance it's on, its Cut, Fill, Every and Depth, and where
// in the song it plays (styleChopSong()). Off when the chance fails: Roll a song in a style sets
// Chop, as it sets the tempo. An emphasis, not an effect all through (the maintainer, after the
// audition: "not as an overused effect that repeats 10x per song")
export type ChopRecipe = {
	chance: number;
	cut: readonly ChopCut[];
	fill: readonly ChopFill[];
	every: readonly ChopEvery[];
	depth: Range;
	in?: readonly Energy[];  // with a Cut: the parts it cuts (a build), its fill at their end
	most?: number;           // with fills alone: at most this many of the song's turning points (2)
};

/** Chop in a rolled song: the flavour's, or off (null: its knobs left as they are) */
export function styleChop(rc: ChopRecipe | undefined, r: Rng): Chop | null {
	if (!rc || !chance(r, rc.chance)) return null;
	return { enabled: true, cut: pick(r, rc.cut), fill: pick(r, rc.fill), every: pick(r, rc.every), depth: between(r, rc.depth, 0.05) };
}

/**
 * Where Chop plays in a rolled song: the chain's marks (item 75's), and its Cut.
 * - A Cut with `in`: the cells of those parts (a build); a song without them: no Cut, as below.
 * - A Cut without `in`: every cell (none marked).
 * - Fills alone: at most `most` (2) of the song's turning points, each a cell that ends a change
 *   (At change fills its last bar): a build's end (the drop) first, then the bar into a breakdown,
 *   the intro's end, a phrase of 2 bars or more ending in a drum fill, the song's end; a tie at
 *   random.
 */
export function styleChopSong(rc: ChopRecipe, cut: ChopCut, chain: Chain, repeats: readonly number[],
	parts: readonly ({ energy: Energy; fill?: string } | null)[], r: Rng): { marks: boolean[]; cut: ChopCut } {
	const none = () => Array(CHAIN_LENGTH).fill(false) as boolean[];
	const partAt = (i: number) => (chain[i] == null ? null : parts[chain[i]!] ?? null);
	if (cut !== 'off' && !rc.in) return { marks: none(), cut };
	if (cut !== 'off') {
		const marks = Array.from({ length: CHAIN_LENGTH }, (_, i) => rc.in!.includes(partAt(i)?.energy as Energy));
		if (marks.some(Boolean)) return { marks, cut };
	}
	const cells = Array.from({ length: CHAIN_LENGTH }, (_, i) => i).filter((i) => chain[i] != null);
	const scored = cells.flatMap((i, k) => {
		const next = cells[k + 1];
		if (next != null && chain[next] === chain[i]) return []; // no change after it
		const p = partAt(i), q = next == null ? null : partAt(next);
		const score = p?.energy === 'build' ? 5
			: q?.energy === 'breakdown' && p?.energy !== 'breakdown' ? 4
			: p?.energy === 'break' || q?.energy === 'break' || p?.energy === 'solo' || q?.energy === 'solo' ? 0
			: q?.energy === 'bridge' || q?.energy === 'ending' ? 3.5
			: p?.energy === 'intro' && q?.energy !== 'intro' ? 3
			: p?.fill && p.fill !== 'none' && (repeats[i] ?? 1) >= 2 ? 2
			: next == null ? 1 : 0;
		return score ? [{ i, score: score + r() * 0.5 }] : [];
	});
	const marks = none();
	scored.sort((a, b) => b.score - a.score).slice(0, rc.most ?? 2).forEach(({ i }) => { marks[i] = true; });
	return { marks, cut: 'off' };
}

// Chop END
