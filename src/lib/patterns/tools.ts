// What each of Pattern Tools' keys does to the 16 steps shown (item 96). Pure, and one place for the
// deed and its preview: the Full view's screen shows what a key will do while the pointer is on it
// (PatternTools.vue; docs/patterns.md, "Tap tempo and Move").

import { moveList, notePitches, octavePitches, type MoveKind } from './move';
import { velocityShape, type VelocityShapeId } from './velocityShapes';
import type { KeyScale } from '../melody/theory';

export type FillId = 'all' | 'every2' | 'every4' | 'invert' | 'random' | 'clear';

/** Which steps are on after a fill; the dice's never leave the pattern empty */
export function fillSteps(id: FillId, steps: readonly boolean[], random: () => number = Math.random): boolean[] {
	switch (id) {
		case 'all': return steps.map(() => true);
		case 'every2': return steps.map((_, i) => i % 2 === 0);
		case 'every4': return steps.map((_, i) => i % 4 === 0);
		case 'invert': return steps.map((on) => !on);
		case 'random': {
			const out = steps.map(() => random() < 0.5);
			if (!out.some(Boolean)) out[Math.floor(random() * out.length)] = true;
			return out;
		}
		default: return steps.map(() => false);
	}
}

export type Lane = { steps: boolean[]; velocities: number[]; pitches: number[] };
export type Tool = { fill: FillId } | { shape: VelocityShapeId } | { move: MoveKind } | { octave: number } | { note: number };

/** The lane as a key would leave it; null for the dice, which nobody can tell beforehand */
export function preview(tool: Tool, now: Lane, tune: { root: string; scale: KeyScale; minHz: number; maxHz: number }): Lane | null {
	if ('fill' in tool) return tool.fill === 'random' ? null : { ...now, steps: fillSteps(tool.fill, now.steps) };
	if ('shape' in tool) return tool.shape === 'random' ? null : { ...now, velocities: velocityShape(tool.shape, now.steps.length) };
	if ('move' in tool) return { steps: moveList(now.steps, tool.move)!, velocities: moveList(now.velocities, tool.move)!, pitches: moveList(now.pitches, tool.move)! };
	if ('octave' in tool) return { ...now, pitches: octavePitches(now.pitches, tool.octave, tune.minHz, tune.maxHz) };
	return { ...now, pitches: notePitches(now.pitches, tool.note, tune.root, tune.scale, tune.minHz, tune.maxHz) };
}
