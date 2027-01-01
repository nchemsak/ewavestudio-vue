// src/lib/machines/chop.ts
// Chop (the plan's item 65): the rail's row under the machines, a fifth pedal that cuts the sound
// in time before it goes into the other pedals (src/audio/chop.ts lays it). Its settings: on or
// off, a Cut through every bar, a Fill at the end of every 1, 2, 4 or 8 bars or at each change
// (item 75: the last bar before the chain moves to another pattern, and the song's last), and
// Depth (how much of the sound is cut; the rest plays as it comes). Each machine's Pedals decides how much of it
// is chopped, and a machine whose FX is off isn't (src/lib/machines/mix.ts).
// Saved as the snapshot's `chop` group ({ enabled, cut, fill, every, depth }); a project from
// before has it off (File → New the same). Not part of a sound: presets and the dice leave it.
// Chop in the song (item 75): the chain's cells can be marked (patterns.chainChop, slots.ts);
// with any marked, Chop plays only in those (chopMoves() below).
import { reactive } from 'vue';

// In the list's order: what repeats (Skip and Spread since item 79, beside Scatter), then the gates. The two
// plain ones, 1/16 and 1/8, are no longer offered (item 115; item 105 had left out the other three by mistake);
// a project saved with one still plays it, and shows it in its list (cutsOffered())
export const CHOP_CUTS = ['off', 'skip', 'spread', 'scatter', 'trance', '1/16', '1/8'] as const;
// Climb (item 94) beside Roll: the two that build up, then the three that stop; Echo out and Half speed (item 101)
// leave a gap, or room
export const CHOP_FILLS = ['off', 'roll', 'climb', 'stop', 'brake', 'spin', 'echo', 'half'] as const;
// 'change': at each change of pattern in the song (item 75), saved as the word
export const CHOP_EVERY = [1, 2, 4, 8, 'change'] as const;
export type ChopCut = (typeof CHOP_CUTS)[number];
export type ChopFill = (typeof CHOP_FILLS)[number];
export type ChopEvery = (typeof CHOP_EVERY)[number];

export type Chop = { enabled: boolean; cut: ChopCut; fill: ChopFill; every: ChopEvery; depth: number };

/** Off; switched on, Scatter and a roll every 4 bars, at full depth (1/16 until item 115, which took it off the list) */
export const CHOP_DEFAULTS: Readonly<Chop> = Object.freeze({ enabled: false, cut: 'scatter', fill: 'roll', every: 4, depth: 1 });

/** The Cuts the list offers, and a project's own where it's one of the two that left it */
const LEFT_OUT: readonly ChopCut[] = ['1/16', '1/8'];
export const cutsOffered = (now: ChopCut): readonly ChopCut[] => CHOP_CUTS.filter((c) => c === now || !LEFT_OUT.includes(c));

/** What the Cut and Fill lists read, and their windows (with chopFillWindow) */
export const CHOP_CUT_WORDS: Record<ChopCut, string> = { off: 'Off', '1/16': '1/16', '1/8': '1/8', trance: 'Trance', skip: 'Skip', spread: 'Spread', scatter: 'Scatter' };
export const CHOP_FILL_WORDS: Record<ChopFill, string> = { off: 'Off', roll: 'Roll', climb: 'Climb', stop: 'Stop', brake: 'Brake', spin: 'Spin', echo: 'Echo out', half: 'Half speed' };
/** ...the window itself: its shorter word where the whole one is wider than it (a rail under 1200 px gives it 34 px) */
export const chopFillWindow = (f: ChopFill): string => (f === 'echo' ? 'Echo' : f === 'half' ? 'Half' : CHOP_FILL_WORDS[f]);
/** Each one in a few words (the list's second line, the window's title) */
export const CHOP_CUT_TIPS: Record<ChopCut, string> = {
	off: 'Nothing cut: the fills alone',
	'1/16': 'Open for half of each 16th',
	'1/8': 'Open for most of each 8th, softer edges',
	trance: 'A trance gate: a pattern of 16ths',
	skip: 'Now and then a 16th plays twice, a record catching',
	spread: 'Now and then a beat plays its first 16th or 8th twice',
	scatter: 'Now and then a beat repeats its first slice',
};
export const CHOP_FILL_TIPS: Record<ChopFill, string> = {
	off: 'No fill',
	roll: 'The last half bar repeats faster and faster',
	climb: 'The last half bar repeats a 16th, higher each time',
	stop: 'A tape stop over the last beat',
	brake: 'A sudden brake over the last 8th',
	spin: 'Stops over the last beat, then spins back up',
	echo: 'The music stops on beat 3, which echoes away',
	half: 'The last bar at half speed, an octave lower',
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

/** What one bar of the song asks of Chop (item 75; slots.ts, chopSongBar): whether it plays
 * there (its cell marked, or none marked) and whether the bar ends a change of pattern */
export type ChopSongBar = { on: boolean; change: boolean };

/** A bar's Cut and Fill, as chopBarPlan() lays them: nothing where the song's marks leave Chop
 * out; At change, the fill only on a bar that ends a change (none with the Chain off, `song`
 * null); otherwise as set, the fill every 1, 2, 4 or 8 bars */
export function chopMoves(c: Pick<Chop, 'cut' | 'fill' | 'every'>, song?: ChopSongBar | null): { cut: ChopCut; fill: ChopFill; every: number } {
	if (song && !song.on) return { cut: 'off', fill: 'off', every: 1 };
	if (c.every === 'change') return { cut: c.cut, fill: song?.change ? c.fill : 'off', every: 1 };
	return { cut: c.cut, fill: c.fill, every: c.every };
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
