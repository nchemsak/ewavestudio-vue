// src/audio/driftPulse.ts
// The Drift machine's Pulse (the plan's item 20): rhythm for the held chords, a gain after
// Drift's level that both engines move from the same events, step by step.
// - A gate (a "trance gate"): 1/4, 1/8, 1/16 or 1/32 (item 39), open for the first half of each,
//   then down; each edge a 4 ms ramp, so it doesn't click. It opens on the steps as they're
//   played, swing included.
// - Duck: a dip at every hit of the Drums machine's slot 1 (its first row; with no step on there,
//   on every beat), the pumping of a compressor keyed from a kick, but planned from the hits the
//   app already knows rather than listening: on time, the same live and exported. Down in 5 ms,
//   held there for 30 % of the way to the next hit (or a beat, whichever is sooner), then back up
//   on an ease-in, slow and then faster, full just before the next hit (item 39, picked by ear
//   over PR 138's, which was most of the way back within 180 ms). The engines dip the reverb's
//   return with it (every machine's reverb), so its tail doesn't fill the dip.
// Depth in dB (item 39): the level goes down to (1 − Depth)², so 25 % is −5 dB, 50 % −12, 75 %
// −24 and 100 % silent (it was 1 − Depth: 50 % only −6 dB, which a kick hid).
// Linear (a gain), so Drift's stems still add up. Pure, unit-tested.

import { drumStepPlays, drumStepRepeats, type DrumRow } from './drums';
import { stepSpan } from './ratchet';
import { nextHitGaps, stepTime } from './reverb/reverse';

export const PULSE_MODES = ['off', '1/4', '1/8', '1/16', '1/32', 'duck'] as const;
export type PulseMode = typeof PULSE_MODES[number];
export const PULSE_NAMES: Record<PulseMode, string> = { off: 'Off', '1/4': '1/4', '1/8': '1/8', '1/16': '1/16', '1/32': '1/32', duck: 'Duck' };
export const clampPulseMode = (x: unknown): PulseMode => ((PULSE_MODES as readonly unknown[]).includes(x) ? (x as PulseMode) : 'off');

// A gate's edge, and Duck's way down
export const PULSE_EDGE_S = 0.004;
export const DUCK_ATTACK_S = 0.005;
// A gate's length in steps (1/32: half a step)
const GATE_STEPS: Record<string, number> = { '1/4': 4, '1/8': 2, '1/16': 1, '1/32': 0.5 };

/** One change of the gain: `set` jumps to `v` at `at`, else a straight line to `v` by `at`;
 * `at` in seconds after the step's own (unswung) start */
export type PulseEvent = { at: number; v: number; set?: boolean };

/** Whether Pulse does anything */
export const pulseOn = (mode: PulseMode, depth: number) => mode !== 'off' && depth > 0;

/** Where Depth takes the level: (1 − Depth)², so 25 % is −5 dB, 50 % −12, 75 % −24, 100 % silent */
export const pulseLow = (depth: number) => (1 - Math.max(0, Math.min(1, depth))) ** 2;
// Duck's pump: down in 5 ms, held for 30 % of the way to the next hit (or a beat), then back up
// on an ease-in (slow, then faster), full 20 ms before the next hit
const DUCK_HOLD = 0.3;
const DUCK_RELEASE_POINTS = 6;
function duckEvents(s: number, r: number, low: number): PulseEvent[] {
	const hold = Math.max(DUCK_ATTACK_S + 0.001, DUCK_HOLD * r);
	const end = Math.max(hold + 0.002, r - Math.min(0.02, 0.15 * r));
	const ev: PulseEvent[] = [{ at: s, v: 1, set: true }, { at: s + DUCK_ATTACK_S, v: low }, { at: s + hold, v: low }];
	for (let k = 1; k <= DUCK_RELEASE_POINTS; k++) {
		const x = k / DUCK_RELEASE_POINTS;
		ev.push({ at: s + hold + (end - hold) * x, v: low + (1 - low) * x * x });
	}
	return ev;
}

/**
 * The events of step `i` of `len`: a gate's edges that start in it, or Duck's dip at a slot 1
 * hit (`hits`: slot 1's steps that sound, this bar's). Nothing for Off or Depth 0.
 */
export function pulseStepEvents(mode: PulseMode, depth: number, i: number, len: number, stepS: number, swing: number,
	hits?: readonly boolean[]): PulseEvent[] {
	const d = Math.max(0, Math.min(1, depth));
	if (!pulseOn(mode, d)) return [];
	const low = pulseLow(d);
	const s = stepTime(i, stepS, swing) - i * stepS; // where the step sounds (swung)
	if (mode === 'duck') {
		if (!hits?.[i]) return [];
		const gap = nextHitGaps(hits, stepS, swing)[i] ?? len * stepS;
		return duckEvents(s, Math.min(gap, 4 * stepS), low);
	}
	const p = GATE_STEPS[mode] ?? 1;
	if (p < 1) {
		// Shorter than a step: 1/p gates in it, each open for its first half
		const span = stepSpan(i, len, stepS, swing), n = Math.round(1 / p);
		return Array.from({ length: n }, (_, k) => {
			const open = s + (k * span) / n, close = s + ((k + 0.5) * span) / n;
			return [{ at: open, v: low, set: true }, { at: open + PULSE_EDGE_S, v: 1 }, { at: close, v: 1, set: true }, { at: close + PULSE_EDGE_S, v: low }];
		}).flat();
	}
	if (i % p !== 0) return [];
	// Closes halfway through the gate: half the step for 1/16, else where its middle step sounds
	const close = p === 1 ? s + stepSpan(i, len, stepS, swing) / 2 : stepTime(i + p / 2, stepS, swing) - i * stepS;
	return [
		{ at: s, v: low, set: true },
		{ at: s + PULSE_EDGE_S, v: 1 },
		{ at: close, v: 1, set: true },
		{ at: close + PULSE_EDGE_S, v: low },
	];
}

/** Slot 1's hits in bar `bar` (0 = the first): its steps that are on and play that bar (their
 * Every, Chance and Ghost: item 34), at a velocity above 0, while it's unmuted. With no step on
 * in the row (or no Drums machine), every beat (item 39), so Duck always pumps */
export function duckHits(row: DrumRow | undefined, muted: boolean, len: number, bar = 0): boolean[] {
	if (!row?.steps.some((on, i) => on && i < len)) return Array.from({ length: len }, (_, i) => !muted && i % 4 === 0);
	return Array.from({ length: len }, (_, i) => !muted && !!row?.steps[i] && drumStepRepeats(row, i, 0, 1).length > 0 && drumStepPlays(row, i, 0, bar));
}

/**
 * Applies events to a gain, keeping them in time order: an event before the last one applied
 * (a mode changed while a gate's edge was already planned) is skipped. Returns the last time and
 * value, for the next call.
 */
export function applyPulse(param: AudioParam, base: number, events: PulseEvent[], last: { t: number; v: number }): { t: number; v: number } {
	let { t, v } = last;
	for (const e of events) {
		const at = base + e.at;
		if (at <= t) continue;
		if (e.set) param.setValueAtTime(e.v, at);
		else param.linearRampToValueAtTime(e.v, at);
		t = at;
		v = e.v;
	}
	return { t, v };
}

/** Back to full (Off, or Depth turned to 0, while a gate had it down): a 4 ms ramp from `at` */
export function releasePulse(param: AudioParam, at: number, last: { t: number; v: number }): { t: number; v: number } {
	if (last.v === 1) return last;
	const from = Math.max(at, last.t);
	param.setValueAtTime(last.v, from);
	param.linearRampToValueAtTime(1, from + PULSE_EDGE_S);
	return { t: from + PULSE_EDGE_S, v: 1 };
}
