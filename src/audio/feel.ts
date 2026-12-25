// src/audio/feel.ts
// Feel (the plan's item 87; the maintainer's note 6 after PR 206, "what can be added as a feature
// that could help the music sound more human and less robotic?"): a knob beside Swing, from Tight
// (0) to Loose (1). At Tight every note plays just as its step says, as before Feel. Towards Loose:
// - the kick stays on the beat; the snare (and toms) come a touch late, later the looser;
// - the hats and small percussion are softer between the beats, as a hand plays them, and drift
//   slowly round the beat; a soft hit is duller too;
// - no two hits are quite alike in loudness, tune and length;
// - the Bass lands with the kick where they share a step, else a few thousandths of a second off;
//   the Synth likewise, their filters a touch more or less open.
// Drift, the delay, the LFO, Chop and the ambient sounds keep the tempo's own time.
// It isn't random: each amount is a fixed sum of the bar, the instrument and the step (as Chance's
// drumRoll()), so a bar plays the same live, in an export, in every stem and in the MIDI file. The
// bars count from Play, or from the export's start. A bar's first step is never early (the bar line
// changes what plays), a snare never. Repeats move with their step. Pure, unit-tested.

import { drumRoll, drumStepPlays, type DrumRow } from './drums';

/** What a drum is to Feel: the kick, what a snare's hand plays, the hats' hand, a tom, a cymbal */
export type FeelKind = 'kick' | 'snare' | 'hat' | 'tom' | 'cymbal';

/** How a step plays: seconds late (early: below 0), its loudness times `gain`, its tune in cents,
 * its length times `length`, and `tone`: a drum's highs in dB, a note's cutoff times */
export type Felt = { late: number; gain: number; cents: number; length: number; tone: number };

const KINDS: Record<string, FeelKind> = {
	kick: 'kick', sub: 'kick', subclick: 'kick', round: 'kick',
	snare: 'snare', clap: 'snare', crack: 'snare', pang: 'snare',
	tom: 'tom',
	conga: 'hat', wood: 'hat', rim: 'hat', shaker: 'hat', closed: 'hat', open: 'hat', metal: 'hat', hat: 'hat',
	crash: 'cymbal', china: 'cymbal', sizzle: 'cymbal',
};
const BY_SLOT: readonly FeelKind[] = ['kick', 'snare', 'tom', 'hat'];
/** A Drums slot's kind, by its sound ('kit:snare'); a rim in the snare's slot plays the snare's
 * part; a kept sound's by its slot */
export function feelKind(sound: string, slot: number): FeelKind {
	const id = sound.startsWith('kit:') ? sound.slice(4) : '';
	if (id === 'rim' && slot === 1) return 'snare';
	return KINDS[id] ?? BY_SLOT[slot] ?? 'hat';
}

// At Loose:
const LATE_S = 0.014;        // the snare behind the beat (it grows as Feel squared: at half, a quarter)
const GHOST_S = 0.006;       // a ghost either side of its step
const WANDER_S = 0.005;      // the hats' slow drift round the beat
const NOTE_S = 0.004;        // a Bass or Synth note either side of its step
const LATE_MOST = 0.08;      // never further than this share of a step (a fast song's steps are short)
const OFFBEAT_DB = [0, -3.2, -1.2, -3.2] as const; // a hat on the beat, its "e", "and", "a"
const DULL = 0.3;            // dB of highs off, for each dB softer than full
const DULL_MOST = 4;

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const db = (x: number) => 10 ** (x / 20);
/** Feel as a number from 0 to 1 (missing: Tight) */
export const feelAmount = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) ? clamp(x, 0, 1) : 0);

// Who asks for a roll: the four Drums slots, then Bass and the Synth
const BASS = 4, SYNTH = 5;
/** −1 to 1, mostly near 0: the step's own, one for each thing it moves */
const wobble = (bar: number, who: number, step: number, what: number) =>
	drumRoll(bar, 64 + who * 16 + what * 2, step) + drumRoll(bar, 65 + who * 16 + what * 2, step) - 1;
/** The hats' hand, wandering round the beat over a few bars, −1 to 1 */
const wander = (bars: number) => 0.6 * Math.sin((2 * Math.PI * bars) / 2.7 + 0.8) + 0.4 * Math.sin((2 * Math.PI * bars) / 1.3 + 2.1);

const AS_IT_IS: Felt = { late: 0, gain: 1, cents: 0, length: 1, tone: 0 };
const NOTE_AS_IT_IS: Felt = { ...AS_IT_IS, tone: 1 };
const inTime = (late: number, step: number, stepS: number) =>
	clamp(late, step === 0 ? 0 : -LATE_MOST * stepS, LATE_MOST * stepS);

/** A Drums step in bar `bar`: `vel` its velocity (a soft hit is duller), `n` steps a bar, `stepS`
 * a step in seconds */
export function feltDrum(feel: number, kind: FeelKind, at: { bar: number; slot: number; step: number; vel: number; ghost?: boolean; n: number; stepS: number }): Felt {
	const f = feelAmount(feel);
	if (!f) return AS_IT_IS;
	const { bar, slot, step, stepS } = at;
	const w = (what: number) => wobble(bar, slot, step, what);
	const ghost = !!at.ghost && kind !== 'kick';
	const level = f * (kind === 'kick' ? 0.5 * w(0) : ghost ? 2 * w(0) : kind === 'hat' ? OFFBEAT_DB[step % 4]! + 1.5 * w(0) : w(0));
	const late = kind === 'kick' || kind === 'cymbal' ? 0
		: ghost ? f * GHOST_S * w(1)
		: kind === 'hat' ? f * WANDER_S * wander(bar + step / at.n)
		: f * f * LATE_S * (0.85 + 0.15 * w(1));
	const cents = kind === 'kick' ? 0 : f * (kind === 'hat' ? 12 : 8) * w(2);
	const length = kind === 'kick' || kind === 'cymbal' ? 1 : 1 + f * (kind === 'hat' ? 0.08 : 0.05) * w(3);
	const softer = Math.max(0, -20 * Math.log10(Math.max(0.01, at.vel)) - level);
	return { late: inTime(late, step, stepS), gain: db(level), cents, length, tone: kind === 'kick' ? 0 : -f * Math.min(DULL_MOST, DULL * softer) };
}

/** A Bass note's step; `kick`: the kick plays on it too */
export function feltBass(feel: number, bar: number, step: number, stepS: number, kick: boolean): Felt {
	const f = feelAmount(feel);
	if (!f) return NOTE_AS_IT_IS;
	const w = (what: number) => wobble(bar, BASS, step, what);
	return { late: kick ? 0 : inTime(f * NOTE_S * w(1), step, stepS), gain: db(f * w(0)), cents: 0, length: 1, tone: 1 + 0.05 * f * w(2) };
}

/** A Synth step */
export function feltSynth(feel: number, bar: number, step: number, stepS: number): Felt {
	const f = feelAmount(feel);
	if (!f) return NOTE_AS_IT_IS;
	const w = (what: number) => wobble(bar, SYNTH, step, what);
	return { late: inTime(f * NOTE_S * w(1), step, stepS), gain: db(1.5 * f * w(0)), cents: 0, length: 1, tone: 1 + 0.05 * f * w(2) };
}

/** Drum hits (drums.ts: a step's or a bar's, each with its slot and step) as Feel plays them, in
 * time order; at Tight, the hits themselves. `stepS`: a step in seconds, `unit`: a second in the
 * hits' own time (a MIDI file's are in steps) */
export function feltDrums<T extends { slot: number; step: number; time: number; vel: number }>(hits: T[], rows: readonly (DrumRow | undefined)[],
	feel: { amount: number; kinds: readonly FeelKind[] }, at: { bar: number; n: number; stepS: number; unit?: number }): (T & Partial<Felt>)[] {
	if (!feelAmount(feel.amount)) return hits;
	return hits.map((h) => {
		const x = feltDrum(feel.amount, feel.kinds[h.slot] ?? 'hat', { ...at, slot: h.slot, step: h.step, vel: h.vel, ghost: rows[h.slot]?.ghosts?.[h.step] });
		return { ...h, ...x, time: h.time + x.late * (at.unit ?? 1), vel: h.vel * x.gain };
	}).sort((a, b) => a.time - b.time);
}

/** Whether the kick (the Drums' first slot) plays on this step in bar `bar` */
export const kickPlays = (kick: DrumRow | undefined, step: number, bar: number): boolean => !!kick?.steps[step] && drumStepPlays(kick, step, 0, bar);
