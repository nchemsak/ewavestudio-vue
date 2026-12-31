// src/audio/pump.ts
// Pump (the plan's item 105): everything but the drums dips on each kick and comes back before the
// next, the pumping of a compressor keyed from the kick, planned from the hits the app already
// knows (Drums' slot 1), as Drift's Duck is (driftPulse.ts): on time, the same live and exported.
// One moving source feeds every gain it dips (the Synth, its noise, Bass, Drift, and what comes back
// from the delay and the reverb), so they move together, and each part of an export still adds up.
// Pure but for createPump(); unit-tested.

import { drumStepPlays, drumStepRepeats, type DrumRow } from './drums';
import { nextHitGaps, stepTime } from './reverb/reverse';

export const PUMP_SHAPES = ['pump', 'swoop', 'tight'] as const;
export type PumpShape = typeof PUMP_SHAPES[number];
export type Pump = { amount: number; shape?: PumpShape };

const DOWN_S = 0.004;
const POINTS = 8;
/** One change: a straight line to `v` by `at` (seconds after the step's unswung start); `set`: a jump */
export type PumpEvent = { at: number; v: number; set?: boolean };

/** The way back up, 0 (down) to 1 (full), `x` of the way (0..1): Pump rises at once, Swoop waits
 * and then rushes back (Drift's Duck's), Tight is back in the first half */
export function pumpRise(shape: PumpShape, x: number): number {
	if (shape === 'swoop') return x <= 0.3 ? 0 : ((x - 0.3) / 0.7) ** 2;
	if (shape === 'tight') return Math.min(1, x / 0.55) ** 1.3;
	return x ** 1.6;
}

/** Slot 1's hits in bar `bar`: its steps that play it (Every, Chance, Ghost), its mute or the
 * machine's aside (a "ghost kick" pumps too). With none on, none: nothing pumps without a kick */
export const pumpHits = (row: DrumRow | undefined, len: number, bar = 0): boolean[] =>
	Array.from({ length: len }, (_, i) => !!row?.steps[i] && drumStepRepeats(row, i, 0, 1).length > 0 && drumStepPlays(row, i, 0, bar));

/** The events of step `i`: a dip where the kick hits, back within nine tenths of a beat, or just
 * before the next kick */
export function pumpEvents(p: Pump, i: number, len: number, stepS: number, swing: number, hits: readonly boolean[]): PumpEvent[] {
	const d = Math.max(0, Math.min(1, p.amount));
	if (!d || !hits[i]) return [];
	const s = stepTime(i, stepS, swing) - i * stepS, gap = nextHitGaps(hits as boolean[], stepS, swing)[i] ?? len * stepS;
	const back = Math.min(3.6 * stepS, gap - Math.min(0.012, 0.1 * gap)), low = 1 - d;
	return [{ at: s, v: 1, set: true }, { at: s + DOWN_S, v: low },
		...Array.from({ length: POINTS }, (_, k) => {
			const x = (k + 1) / POINTS;
			return { at: s + DOWN_S + (back - DOWN_S) * x, v: low + d * pumpRise(p.shape ?? 'pump', x) };
		})];
}

/** Adds events to the moving source, in time order; returns the last one's time */
export function layPump(param: AudioParam, base: number, events: readonly PumpEvent[], last: number): number {
	for (const e of events) {
		const at = base + e.at;
		if (at <= last) continue;
		if (e.set) param.setValueAtTime(e.v - 1, at);
		else param.linearRampToValueAtTime(e.v - 1, at);
		last = at;
	}
	return last;
}

export type PumpNode = { move: AudioParam; gate: () => GainNode };
/** The source and its gains: each `gate()` is one more part that dips, at full while it rests */
export function createPump(ctx: BaseAudioContext, at: number): PumpNode {
	const src = ctx.createConstantSource();
	src.offset.setValueAtTime(0, at);
	src.start(at);
	return { move: src.offset, gate: () => { const g = ctx.createGain(); src.connect(g.gain); return g; } };
}
