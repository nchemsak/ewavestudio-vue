// src/lib/machines/drumPresets.ts
// The Drums machine's built-in kits and patterns, and their dice (the plan's item 5, part 2):
// what the transport card's boxes offer while Drums is chosen. Like Bass's (bassPresets.ts):
// a kit sets the four slots' sounds (the frozen kit's only), Tune, Decay and Level, nothing
// else (not the mutes, not the kept sounds); a pattern sets the four rows only. Pure (no Vue),
// unit-tested.

import { DRUM_RANGES, DRUM_SLOTS, FACTORY_KIT, clampChance, drumRow, hasVariation, type DrumEvery, type DrumRow, type KitId } from '../../audio/drums';
import type { DrumSlot } from './drums';
import { bassPlan, type BassPattern } from '../../audio/bass';

// A kit: per slot, its kit sound, Tune (semitones), Decay and Level
export type DrumKitSlot = { sound: KitId; tune: number; decay: number; level: number; snap?: boolean }; // snap: Roll a song's (item 76)
export type DrumKitPreset = { id: string; label: string; description: string; slots: DrumKitSlot[] };

const k = (sound: KitId, tune: number, decay: number, level: number): DrumKitSlot => ({ sound, tune, decay, level });

export const DRUM_KITS: readonly DrumKitPreset[] = [
	{ id: 'kit', label: 'Kit', description: 'Kit: the kit as it comes, Kick, Snare, Tom and Hat.',
		slots: [k('kick', 0, 1, 0.9), k('snare', 0, 1, 0.7), k('tom', 0, 1, 0.6), k('closed', 0, 1, 0.5)] },
	{ id: 'sub', label: 'Sub', description: 'Sub: a long, deep sub kick, a clap, and open and closed hats, for trap and half-time.',
		slots: [k('sub', 0, 1, 1), k('clap', 0, 1, 0.65), k('open', 0, 1, 0.4), k('closed', 0, 1, 0.5)] },
	{ id: 'deep', label: 'Deep', description: 'Deep: tuned down, a long low kick, a fat snare and a deep tom.',
		slots: [k('kick', -5, 1, 1), k('snare', -4, 1, 0.7), k('tom', -5, 1, 0.6), k('closed', -2, 1, 0.45)] },
	{ id: 'tin', label: 'Tin', description: 'Tin: everything high and small, like a toy drum machine, with a wood block.',
		slots: [k('kick', 7, 0.5, 0.8), k('snare', 7, 0.6, 0.6), k('wood', 5, 0.6, 0.5), k('closed', 5, 0.6, 0.5)] },
	{ id: 'boom', label: 'Boom', description: 'Boom: a big low kick, a low snare and a low conga.',
		slots: [k('kick', -9, 1, 1), k('snare', -7, 1, 0.75), k('conga', -7, 1, 0.55), k('closed', 0, 0.8, 0.35)] },
	{ id: 'dub', label: 'Dub', description: 'Dub: a round, deep kick, a rim, a low tom and a shaker, for dub techno and house.',
		slots: [k('round', 0, 1, 1), k('rim', 0, 1, 0.55), k('tom', -3, 1, 0.55), k('shaker', 0, 1, 0.45)] },
];

/** A kit's slots as the machine's (each slot's own mute kept; Snap as the kit has it, item 68:
 * it's part of a slot's sound; off in every preset kit, on in some of Roll a song's, item 76) */
export function kitSlots(p: DrumKitPreset, current: DrumSlot[]): DrumSlot[] {
	return p.slots.map((s, i) => ({ sound: `kit:${s.sound}`, tune: s.tune, decay: s.decay, level: s.level, muted: current[i]?.muted ?? false, snap: s.snap ?? false }));
}

/** A key to compare the slots' sounds by (the mutes left out; a slot's Snap in, so a kit isn't
 * lit while a slot snaps) */
export function drumKitKey(slots: (Pick<DrumSlot, 'sound' | 'tune' | 'decay' | 'level'> & { snap?: boolean })[]): string {
	return JSON.stringify(slots.map((s) => [s.sound, Math.round(s.tune), Math.round(s.decay * 1000), Math.round(s.level * 1000), s.snap ? 1 : 0]));
}

// A hit: its step and velocity, and its variations if it has any (item 49: the patterns and the
// dice use them; item 34 made them): repeats (a roll of 2 or 3 hits in the step), a ghost (soft,
// half the bars), which bars (a snare roll ending the 4th bar of 4, a crash on the 1st). Never a
// Chance: a random pattern with random hits on top doesn't loop as it was heard.
export type DrumHitExtra = { repeats?: number; ghost?: boolean; every?: DrumEvery; chance?: number }; // chance: % of bars (item 69)
export type DrumHit = [number, number] | [number, number, DrumHitExtra];
// A pattern: per row, its hits
export type DrumPatternPreset = { id: string; label: string; description: string; rows: DrumHit[][] };

// Hits on these steps at velocity v
const at = (steps: number[], v = 1): DrumHit[] => steps.map((s) => [s, v]);
// A snare roll ending the 4th bar of every 4: three snares getting louder, the last a ×2
const ROLL_4TH: DrumHit[] = [[13, 0.55, { every: '4/4' }], [14, 0.7, { every: '4/4' }], [15, 0.85, { every: '4/4', repeats: 2 }]];
// The hat's eighth notes: on the beat loud, off it softer
const EIGHTHS: [number, number][] = [0, 2, 4, 6, 8, 10, 12, 14].map((s) => [s, s % 4 === 0 ? 0.9 : 0.6]);

export const DRUM_PATTERNS: readonly DrumPatternPreset[] = [
	{ id: 'four', label: 'Four', description: 'Four: a kick on every beat, the snare on 2 and 4, the hat between the beats.',
		rows: [at([0, 4, 8, 12]), at([4, 12]), [], at([2, 6, 10, 14], 0.8)] },
	// Item 49: ghost snares on the 16ths before beats 3 and 4, and a snare roll ending every 4th bar
	{ id: 'backbeat', label: 'Backbeat', description: 'Backbeat: kick on 1 and the "and" of 3, snare on 2 and 4 with ghost notes, eighth-note hats, a snare roll every 4th bar.',
		rows: [at([0, 8, 10]), [[4, 1], [7, 0.4, { ghost: true }], [11, 0.4, { ghost: true }], [12, 1], ...ROLL_4TH], [], EIGHTHS] },
	// Item 49: hat rolls, ×2 before the snare on 3 and ×3 into the next bar
	{ id: 'halftime', label: 'Halftime', description: 'Halftime: the snare on beat 3, a slow, heavy groove, with hat rolls before the beats.',
		rows: [at([0, 7, 10]), at([8]), at([14], 0.5), [...EIGHTHS, [7, 0.55, { repeats: 2 }], [15, 0.55, { repeats: 3 }]]] },
	// Item 49: its soft snares are Ghost snares, heard in half the bars
	{ id: 'breaks', label: 'Breaks', description: 'Breaks: a broken kick, snares on 2 and 4 with ghost notes, busy hats.',
		rows: [[[0, 1], [10, 1], [11, 0.7]], [[4, 1], [7, 0.35, { ghost: true }], [12, 1], [15, 0.4, { ghost: true }]], [],
			[0, 2, 3, 4, 6, 8, 10, 11, 12, 14].map((s): DrumHit => [s, s % 4 === 0 ? 0.9 : s % 2 ? 0.45 : 0.65])] },
	// Item 49: a ×2 hat roll into the next bar, and a snare roll ending every 2nd bar
	{ id: 'electro', label: 'Electro', description: 'Electro: a syncopated kick, the metal on the off-beats, a steady hat with a roll, a snare roll every 2nd bar.',
		rows: [at([0, 6, 10]), [[4, 1], [12, 1], [14, 0.7, { every: '2/2' }], [15, 0.85, { every: '2/2', repeats: 2 }]], [[3, 0.7], [11, 0.7], [14, 0.6]],
			[...[0, 2, 4, 6, 8, 10, 12, 14].map((s): DrumHit => [s, 0.7]), [15, 0.55, { repeats: 2 }]]] },
	// Worked out from the Bass machine's pattern when pressed (followBass()): its rows here are
	// only what an empty Bass gives. It replaced Gallop (PR 147)
	{ id: 'follow', label: 'Follow', description: 'Follow: a beat from the Bass machine\'s pattern: the kick on its notes, the snare on 2 and 4, hats in the gaps.',
		rows: [at([0, 8]), at([4, 12]), [], EIGHTHS] },
];

/**
 * Follow (the plan's item 30): a drum pattern from Bass's. The kick plays with the bass's notes
 * on beats 1 and 3 (on 2 and 4 the snare has them), and on any downbeat a rolling or off-beat
 * bass leaves empty (four on the floor under it); off the beat, on an eighth whose note is accented or held when the beat before has no
 * kick, and on an accented sixteenth with no kick beside it. Step 1 always has a kick. The snare
 * on 2 and 4, the hat on the eighths the kick leaves, and a full hat wherever an accented bass
 * note pushes off the beat. An empty Bass gives the preset's own rows (kick on 1 and 3, eighths).
 */
export function followBass(p: BassPattern, n = 16): DrumHit[][] {
	const plan = bassPlan(p, n);
	const starts = plan.map((h) => h !== null);
	if (!starts.some(Boolean)) return DRUM_PATTERNS.find((x) => x.id === 'follow')!.rows.map((r) => r.slice());
	const kick = new Map<number, number>();
	const pushes = new Set<number>();
	const vel = (i: number) => (plan[i]!.accent ? 1 : Math.max(0.7, Math.min(1, plan[i]!.vel)));
	for (let d = 0; d < n; d += 4) {
		const later = [1, 2, 3].filter((k) => d + k < n && starts[d + k]);
		// The bass leaves the downbeat to the kick: two notes or more in the beat (rolling), or
		// one short note on its off-beat eighth (house)
		const leaves = !starts[d] && (later.length >= 2 || (later.length === 1 && later[0] === 2 && plan[d + 2]!.steps === 1));
		if (leaves) kick.set(d, 0.9);
		// On 1 and 3 with the bass's note; on 2 and 4 the snare has it
		else if (starts[d] && d % 8 === 0) kick.set(d, vel(d));
	}
	const has = (i: number) => kick.has((i + n) % n);
	for (let i = 0; i < n; i++) {
		const h = plan[i];
		if (!h || i % 4 === 0) continue;
		if (h.accent) pushes.add(i);
		if (i % 2 === 1 ? h.accent && !has(i - 1) && !has(i + 1) : (h.accent || h.steps >= 2) && !has(i - 2)) kick.set(i, vel(i));
	}
	if (!kick.has(0)) kick.set(0, 1);
	const snare: [number, number][] = [4, 12].filter((s) => s < n).map((s) => [s, 1]);
	const hat: [number, number][] = [];
	for (let i = 0; i < n; i++) {
		if (pushes.has(i)) hat.push([i, 1]);
		else if (i % 2 === 0 && !kick.has(i)) hat.push([i, i % 4 === 0 ? 0.9 : 0.6]);
	}
	return [[...kick].sort((a, b) => a[0] - b[0]), snare, [], hat];
}

/** A pattern's rows, n steps each, with their hits' variations */
export function drumRowsFrom(rows: DrumHit[][], n = 16): DrumRow[] {
	return Array.from({ length: DRUM_SLOTS }, (_, k) => {
		const hits = new Map((rows[k] ?? []).filter(([s]) => s >= 0 && s < n).map((h) => [h[0], h] as const));
		const row = drumRow(n, Array.from({ length: n }, (_, i) => hits.has(i)), Array.from({ length: n }, (_, i) => hits.get(i)?.[1] ?? 1));
		for (const [i, h] of hits) {
			const extra = h[2];
			if (!extra) continue;
			if (extra.repeats) row.repeats[i] = Math.max(1, Math.min(4, Math.round(extra.repeats)));
			if (extra.ghost) row.ghosts[i] = true;
			if (extra.every) row.every[i] = extra.every;
			if (extra.chance != null) row.chances[i] = clampChance(extra.chance);
		}
		return row;
	});
}

/** A key to compare rows by (rounded, so a saved pattern matches the one applied); a step's
 * variations count (item 34), so a pattern with some isn't the preset any more */
export function drumRowsKey(rows: DrumRow[]): string {
	return JSON.stringify(rows.map((r) => r.steps.map((on, i) => (!on ? 0
		: hasVariation(r, i) ? `${Math.round((r.velocities[i] ?? 1) * 1000)}:${r.repeats[i]}:${r.chances[i]}:${r.every[i]}:${r.ghosts[i] ? 1 : 0}`
			: Math.round((r.velocities[i] ?? 1) * 1000)))));
}

// The dice START

const pick = <T,>(r: () => number, list: readonly T[]) => list[Math.floor(r() * list.length)];
const between = (r: () => number, lo: number, hi: number, step: number) => Math.round((lo + r() * (hi - lo)) / step) * step;

// The sounds the dice draws from for each slot: the slot's own kind (kicks; snares, the Crack
// since item 68, claps and rims; toms, percussion and an open hat; hats and a shaker). Not the old
// Metal and Tin hat.
const DICE_POOLS: readonly (readonly KitId[])[] = [
	['kick', 'sub', 'subclick', 'round'],
	['snare', 'crack', 'clap', 'rim'],
	['tom', 'conga', 'wood', 'rim', 'open'],
	['closed', 'open', 'shaker'],
];

/** A random kit: each slot its factory sound half the time, else another of its kind, tuned
 * within a fifth, its decay and level within ranges that keep it heard; values on the knobs'
 * steps */
export function randomDrumKit(r: () => number = Math.random): DrumKitSlot[] {
	return FACTORY_KIT.map((id, i) => {
		const sound = r() < 0.5 ? id : pick(r, DICE_POOLS[i]);
		const tune = Math.round(-7 + r() * 14) + (i === 0 ? -2 : 0);
		return {
			sound,
			tune: Math.max(DRUM_RANGES.tune[0], Math.min(DRUM_RANGES.tune[1], tune)),
			decay: Math.round(between(r, 0.25, 1, 0.01) * 100) / 100,
			level: Math.round(between(r, i === 0 ? 0.75 : 0.4, i === 0 ? 1 : 0.8, 0.01) * 100) / 100,
		};
	});
}

/** What a slot's sound is, for the dice: a cymbal (an Open hat, a Crash or a China) can take a
 * crash (src/lib/patterns/song.ts's drumKind(), passed in so this file stays free of it) */
export type DrumSlotKind = 'kick' | 'snare' | 'perc' | 'hat' | 'open' | 'crash' | null;

// How often a roll has each of item 49's touches
export const DICE_HAT_ROLL = 0.5;   // a ×2 or ×3 hat roll on the 16th before a beat (or two)
export const DICE_SNARE_ROLL = 0.35; // a snare roll ending the bar (most often the 4th of 4)
export const DICE_GHOST = 0.2;      // each place a ghost snare can go
export const DICE_CRASH = 0.4;      // a crash on bar 1 of 4, where slot 3 holds a cymbal

/** A random drum pattern, built like a beat: a kick on step 1 and a one-bar idea around it, the
 * snare on the backbeat (or beat 3, half-time) with the odd Ghost snare, the hat in eighths or
 * sixteenths accented on the beat, slot 3 (the tom, once the metal) now and then on an off-beat.
 * Item 49: now and then a ×2 or ×3 hat roll before a beat, a snare roll ending the bar (most often
 * only the 4th of 4: a fill on the phrase's last bar), and, where slot 3 holds a cymbal (`kinds`,
 * its sound's kind), a crash on bar 1 of 4. Never a Chance. */
export function randomDrumPattern(r: () => number = Math.random, kinds: readonly DrumSlotKind[] = []): DrumHit[][] {
	const kickIdeas = [[0, 8], [0, 8, 10], [0, 6, 10], [0, 3, 8, 11], [0, 4, 8, 12], [0, 10], [0, 7, 10], [0, 2, 8, 10]];
	const kick: DrumHit[] = pick(r, kickIdeas).map((s) => [s, s === 0 ? 1 : pick(r, [1, 0.85, 0.7])]);
	const half = r() < 0.2;
	const snare = new Map<number, DrumHit>((half ? [8] : [4, 12]).map((s) => [s, [s, 1]]));
	// Ghost snares (soft, heard in half the bars), off the snare's own steps
	for (const g of [7, 9, 15, 14]) {
		if (r() < DICE_GHOST && !snare.has(g)) snare.set(g, [g, Math.round(between(r, 0.3, 0.5, 0.05) * 100) / 100, { ghost: true }]);
	}
	const hatMode = pick(r, ['eighths', 'eighths', 'sixteenths', 'offbeats'] as const);
	const hatSteps = hatMode === 'sixteenths' ? Array.from({ length: 16 }, (_, i) => i)
		: hatMode === 'offbeats' ? [2, 6, 10, 14] : [0, 2, 4, 6, 8, 10, 12, 14];
	const hat = new Map<number, DrumHit>(hatSteps.map((s) => [s, [s, s % 4 === 0 ? 0.9 : s % 2 ? 0.45 : 0.65]]));
	// Slot 3: a cymbal there takes the crash and nothing else; a tom or the like its off-beat hits
	const cymbal = kinds[2] === 'crash' || kinds[2] === 'open';
	const metal: DrumHit[] = [];
	const metalHits = kinds[2] === 'crash' ? 0 : pick(r, [0, 0, 1, 2, 3]);
	for (let i = 0; i < metalHits; i++) {
		const s = pick(r, [3, 7, 11, 14, 15, 6]);
		if (!metal.some(([x]) => x === s)) metal.push([s, Math.round(between(r, 0.5, 0.8, 0.05) * 100) / 100]);
	}

	// A hat roll: ×2 or ×3 on the 16th before a beat, the downbeat's most often; now and then a second
	if (r() < DICE_HAT_ROLL) {
		const before = [15, 15, 7, 11, 3];
		const rolls = new Set([pick(r, before)]);
		if (r() < 0.3) rolls.add(pick(r, before));
		for (const s of rolls) hat.set(s, [s, 0.55, { repeats: r() < 0.65 ? 2 : 3 }]);
	}
	// A snare roll ending the bar: the last three 16ths getting louder, the last a ×2 (or ×3); on
	// the 4th bar of 4 most often, the 2nd of 2 or every bar now and then
	if (r() < DICE_SNARE_ROLL) {
		const every = pick(r, ['4/4', '4/4', '4/4', '2/2', '2/2', 'all'] as const);
		const last = r() < 0.75 ? 2 : 3;
		[[13, 0.55], [14, 0.7], [15, 0.85]].forEach(([s, v]) => {
			snare.set(s, [s, v, { every, ...(s === 15 ? { repeats: last } : {}) }]);
		});
	}
	// A crash on the phrase's first downbeat (bar 1 of 4), where slot 3 holds a cymbal
	if (cymbal && r() < DICE_CRASH) {
		for (let k = metal.length - 1; k >= 0; k--) if (metal[k][0] === 0) metal.splice(k, 1);
		metal.push([0, 0.9, { every: '1/4' }]);
	}
	const sorted = (hits: Iterable<DrumHit>) => [...hits].sort((a, b) => a[0] - b[0]);
	return [kick, sorted(snare.values()), sorted(metal), sorted(hat.values())];
}

// The dice END
