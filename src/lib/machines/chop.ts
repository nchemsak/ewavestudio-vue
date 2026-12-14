// src/lib/machines/chop.ts
// Chop (the plan's item 65): the rail's row under the machines, a fifth pedal that cuts the sound
// in time before it goes into the other pedals (src/audio/chop.ts lays it). Its settings: on or
// off, a Cut through every bar, a Fill at the end of every 1, 2, 4 or 8 bars, and Depth (how much
// of the sound is cut; the rest plays as it comes). Each machine's Pedals decides how much of it
// is chopped, and a machine whose FX is off isn't (src/lib/machines/mix.ts).
// Saved as the snapshot's `chop` group ({ enabled, cut, fill, every, depth }); a project from
// before has it off (File → New the same). Not part of a sound: presets and the dice leave it.
import { reactive } from 'vue';

export const CHOP_CUTS = ['off', '1/16', '1/8', 'trance', 'scatter'] as const;
export const CHOP_FILLS = ['off', 'roll', 'stop', 'brake', 'spin'] as const;
export const CHOP_EVERY = [1, 2, 4, 8] as const;
export type ChopCut = (typeof CHOP_CUTS)[number];
export type ChopFill = (typeof CHOP_FILLS)[number];
export type ChopEvery = (typeof CHOP_EVERY)[number];

export type Chop = { enabled: boolean; cut: ChopCut; fill: ChopFill; every: ChopEvery; depth: number };

/** Off; switched on, half of each 16th and a roll every 4 bars, at full depth */
export const CHOP_DEFAULTS: Readonly<Chop> = Object.freeze({ enabled: false, cut: '1/16', fill: 'roll', every: 4, depth: 1 });

/** What the Cut and Fill windows read */
export const CHOP_CUT_WORDS: Record<ChopCut, string> = { off: 'Off', '1/16': '1/16', '1/8': '1/8', trance: 'Trance', scatter: 'Scatter' };
export const CHOP_FILL_WORDS: Record<ChopFill, string> = { off: 'Off', roll: 'Roll', stop: 'Stop', brake: 'Brake', spin: 'Spin' };
/** Each one in a few words (the list's second line, the window's title) */
export const CHOP_CUT_TIPS: Record<ChopCut, string> = {
	off: 'Nothing cut: the fills alone',
	'1/16': 'Open for half of each 16th',
	'1/8': 'Open for most of each 8th, softer edges',
	trance: 'A trance gate: a pattern of 16ths',
	scatter: 'Now and then a beat repeats its first slice',
};
export const CHOP_FILL_TIPS: Record<ChopFill, string> = {
	off: 'No fill',
	roll: 'The last half bar repeats faster and faster',
	stop: 'A tape stop over the last beat',
	brake: 'A sudden brake over the last 8th',
	spin: 'Stops over the last beat, then spins back up',
};

export function createChop(): Chop {
	return reactive({ ...CHOP_DEFAULTS });
}

export function resetChop(c: Chop) {
	Object.assign(c, CHOP_DEFAULTS);
}

/** Whether Chop changes the sound at all: on, Depth above 0, and a Cut or a Fill */
export function chopActive(c: Pick<Chop, 'enabled' | 'cut' | 'fill' | 'depth'> | null | undefined): boolean {
	return !!c && c.enabled && c.depth > 0 && (c.cut !== 'off' || c.fill !== 'off');
}

/** For the snapshot's `chop` group */
export function chopSnapshot(c: Chop) {
	return { enabled: c.enabled, cut: c.cut, fill: c.fill, every: c.every, depth: c.depth };
}

/** From a saved `chop` group: each field that's valid; the rest as a fresh page has them */
export function applyChop(c: Chop, s: unknown) {
	const o = s && typeof s === 'object' ? (s as Record<string, unknown>) : {};
	const pick = <T>(list: readonly T[], v: unknown, d: T): T => (list.includes(v as T) ? (v as T) : d);
	c.enabled = o.enabled === true;
	c.cut = pick(CHOP_CUTS, o.cut, CHOP_DEFAULTS.cut);
	c.fill = pick(CHOP_FILLS, o.fill, CHOP_DEFAULTS.fill);
	c.every = pick(CHOP_EVERY, o.every, CHOP_DEFAULTS.every);
	c.depth = typeof o.depth === 'number' && Number.isFinite(o.depth) ? Math.min(1, Math.max(0, o.depth)) : CHOP_DEFAULTS.depth;
}

/** The next (or previous) in a list, round its ends: the steppers' arrows */
export function stepIn<T>(list: readonly T[], v: T, dir: 1 | -1): T {
	const i = list.indexOf(v);
	return list[(((i < 0 ? 0 : i) + dir) % list.length + list.length) % list.length]!;
}
