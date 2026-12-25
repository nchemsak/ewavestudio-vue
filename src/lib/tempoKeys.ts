// src/lib/tempoKeys.ts
// Faster tempo and swing on a touch screen (item 72, note 17): the Simple view's and phone mode's
// − / + keys run while held, faster the longer they're held; the tempo's number drags up and
// down; tapped, it opens a dial of common tempos (TempoDial.vue); swing goes in 5 % steps.
// Pure, so it's unit-tested; the keys are wired in useHoldRepeat.ts and PhoneLayout.vue.

import { TRIPLET_SWING } from './knobDetents';

export const MIN_BPM = 20;
export const MAX_BPM = 300;

const clampBpm = (bpm: number) => Math.max(MIN_BPM, Math.min(MAX_BPM, Math.round(bpm)));

// ── Hold to repeat: a press steps once; held, it repeats after HOLD_START ms, then every
//    HOLD_FIRST ms, each gap 15 % shorter than the last, down to HOLD_FASTEST ms (about 33 a
//    second, reached in about 2 s) ──
export const HOLD_START = 400;
export const HOLD_FIRST = 150;
export const HOLD_FASTEST = 30;
export const HOLD_SPEEDUP = 0.85;

/** The wait (ms) before repeat `n` (0: the first repeat after the press's own step) */
export function holdDelay(n: number): number {
	if (n <= 0) return HOLD_START;
	return Math.max(HOLD_FASTEST, Math.round(HOLD_FIRST * HOLD_SPEEDUP ** (n - 1)));
}

// ── The number dragged: up is faster, a BPM every DRAG_PX pixels; a press that moves less than
//    DRAG_SLOP pixels is a tap ──
export const DRAG_PX = 5;
export const DRAG_SLOP = 4;

/** The tempo after a drag `dy` pixels down (negative: up) from the tempo it started at */
export function dragTempo(start: number, dy: number): number {
	return clampBpm(start - dy / DRAG_PX);
}

// ── Swing − / +: 5 % steps from none to half a step, and the triplet swing (33 %, the Swing
//    knob's notch) between 30 and 35 ──
export const SWING_STEPS: readonly number[] = [
	...Array.from({ length: 7 }, (_, i) => i * 0.05),
	TRIPLET_SWING,
	...Array.from({ length: 4 }, (_, i) => 0.35 + i * 0.05),
].map((s) => Math.round(s * 100) / 100);

/** Feel's readout (item 87, src/audio/feel.ts): its ends in words */
export const feelText = (feel: number): string => (feel <= 0.004 ? 'Tight' : feel >= 0.996 ? 'Loose' : `${Math.round(feel * 100)}%`);

// ── The dial of common tempos (9B): each tempo's usual style, as note 17 listed them ──
export const COMMON_TEMPOS: readonly { bpm: number; name: string }[] = [
	{ bpm: 70, name: 'Ambient' },
	{ bpm: 85, name: 'Lo-fi' },
	{ bpm: 90, name: 'Hip-hop' },
	{ bpm: 100, name: 'Pop' },
	{ bpm: 110, name: 'Disco' },
	{ bpm: 120, name: 'House' },
	{ bpm: 128, name: 'Club' },
	{ bpm: 140, name: 'Trap' },
	{ bpm: 160, name: 'Footwork' },
	{ bpm: 174, name: 'Drum & bass' },
];

/** The style a tempo is usual for, if it's one of the dial's (or within 2 BPM of one) */
export function tempoName(bpm: number): string | null {
	let best: { bpm: number; name: string } | null = null;
	for (const t of COMMON_TEMPOS) if (Math.abs(t.bpm - bpm) <= 2 && (!best || Math.abs(t.bpm - bpm) < Math.abs(best.bpm - bpm))) best = t;
	return best?.name ?? null;
}

// The dial's face: DIAL_LO to DIAL_HI BPM over 300°, from the bottom left round to the bottom
// right (as a knob turns), 120 straight up. Angles in degrees, clockwise from 3 o'clock (as
// an SVG's are, its y pointing down).
export const DIAL_LO = 60;
export const DIAL_HI = 180;
const DIAL_START = 120;
const DIAL_SWEEP = 300;

/** Where a tempo is on the dial (the ends hold tempos beyond them) */
export function dialAngle(bpm: number): number {
	const t = Math.min(1, Math.max(0, (bpm - DIAL_LO) / (DIAL_HI - DIAL_LO)));
	return DIAL_START + t * DIAL_SWEEP;
}

/** The tempo at an angle on the dial (a finger turning it), or null in the gap at the bottom */
export function dialTempo(angle: number): number | null {
	let a = ((angle % 360) + 360) % 360;
	if (a < DIAL_START) a += 360;
	const t = (a - DIAL_START) / DIAL_SWEEP;
	if (t > 1) {
		// the gap between the ends: the nearer end
		const past = (t - 1) * DIAL_SWEEP;
		if (past < (360 - DIAL_SWEEP) / 2) return DIAL_HI;
		return DIAL_LO;
	}
	return clampBpm(DIAL_LO + t * (DIAL_HI - DIAL_LO));
}

/** A point on the dial: the tempo's angle at radius `r` round the centre */
export function dialPoint(bpm: number, r: number): { x: number; y: number } {
	const a = (dialAngle(bpm) * Math.PI) / 180;
	return { x: Math.cos(a) * r, y: Math.sin(a) * r };
}
