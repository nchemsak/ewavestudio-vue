// src/audio/drummer.ts
// The drummer (the plan's item 106; docs/drums.md, "The drummer"), for both engines: Drums' pattern
// played by a hand, a chunk of its own, fetched when one is first on (drummerKit.ts has its takes).
//
// The pattern stays the song's. drummerBar() is a bar as it's played: the kick's, the snare's and the
// hats' rows, each hit as hard as it's set, and round them what a drummer adds: soft snares between,
// a kick moved or doubled, a turn at the end of four bars, a fill where a part of the song ends (or
// every eighth bar). Nothing is random: each choice is a fixed sum of the bar (counted from Play, or
// from an export's start), the step and the pattern, as Chance's drumRoll() is, so a song plays the
// same each time, in an export, in every stem and in the MIDI file. Where a pattern has no beat of
// its own (no kick, or no snare: a break, an intro) or a snare roll in it (a build), only what's
// written is played. In a pattern with a drum solo (item 113) it's the solo's bars, solo.ts.
//
// createDrummer() sounds them: each hit a take as hard as the hit, never the same one twice running,
// by the close microphones and the room's, through a drive (Grit) and a worn record's missing highs.
import type { DrumRow } from './drums';
import { drumHitsForBar } from './drums';
import type { DrummerTakes, Take } from './drummerKit';
import { PART_LEVEL, drummerPart, type Drummer, type DrummerStyle, type SoloBar } from '../lib/machines/drummer';
import { SOLOS, SOLO_FAST_S } from './solo';

/** What the drummer can hit; which of its three (kick, snare, hats) has its knobs */
export type DrummerDrum = 'kick' | 'snare' | 'rimshot' | 'closed' | 'half' | 'open' | 'ride' | 'tom' | 'hitom';
const PART: Record<DrummerDrum, number> = { kick: 0, snare: 1, rimshot: 1, tom: 1, hitom: 1, closed: 2, half: 2, open: 2, ride: 2 };
const SLOT = [0, 1, 3];
/** `step`: where it's written (2.5: between two); `added`: the drummer's own, not the pattern's */
export type DrummerHit = { drum: DrummerDrum; step: number; time: number; vel: number; added: boolean };
export type DrummerPlay = Pick<Drummer, 'style' | 'busy' | 'room' | 'grit' | 'behind' | 'parts'>;

type Fill = readonly (readonly [step: number, drum: DrummerDrum, vel: number])[];
type How = {
	loose: number;       // ms its hands are off the grid, as a rule
	top: number;         // Hz: the highs cut above it
	fills: 'quick' | 'slow' | 'toms';
	ride?: boolean;      // the second half of eight bars on the ride
	half?: boolean;      // the hats half open
	eighths?: boolean;   // soft hats between, where the pattern has only the beats
	breaks?: boolean;    // a break's own moves: a doubled kick, the fourth bar's last snare late
	gain: number;        // as loud as the drums it was heard instead of
};
export const DRUMMER_HOW: Record<DrummerStyle, How> = {
	steady: { loose: 5, top: 18000, fills: 'toms', ride: true, eighths: true, gain: 1.42 },
	breaks: { loose: 3, top: 14000, fills: 'quick', breaks: true, gain: 0.82 },
	rolling: { loose: 2.5, top: 17000, fills: 'quick', ride: true, breaks: true, gain: 0.73 },
	dusty: { loose: 5, top: 7500, fills: 'slow', half: true, gain: 0.72 },
	lazy: { loose: 6, top: 9000, fills: 'slow', gain: 1.03 },
	heavy: { loose: 5, top: 16000, fills: 'toms', half: true, eighths: true, gain: 0.83 },
};

// What it plays START

/** 0..1, fixed for a bar, a step and what's asked (`seed`: the pattern's own, so two songs don't get the same fill in the same bar) */
function roll(seed: number, bar: number, step: number, salt: number): number {
	let h = Math.imul(bar + 1 + seed * 97, 374761393) ^ Math.imul(step + 1, 668265263) ^ Math.imul(salt + 1, 2246822519);
	h = Math.imul(h ^ (h >>> 13), 1274126177);
	h = Math.imul(h ^ (h >>> 16), 2654435761 | 0);
	return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
/** About −1..1, mostly near 0 */
const bell = (seed: number, b: number, s: number, k: number) => (roll(seed, b, s, k) + roll(seed, b, s, k + 50) + roll(seed, b, s, k + 100) - 1.5) * 1.6;

// What the pattern has from a fill's first step on makes way for it
const FILLS: Record<How['fills'], readonly Fill[]> = {
	quick: [
		[[10, 'snare', .55], [11, 'snare', .8], [12, 'kick', .9], [13, 'snare', .9], [14, 'kick', .8], [14.5, 'snare', .4], [15, 'snare', .95]],
		[[8, 'snare', .7], [9, 'snare', .35], [10, 'kick', .95], [11, 'snare', .85], [12, 'snare', .4], [13, 'snare', .9], [14, 'kick', .9], [15, 'snare', 1]],
		[[12, 'snare', .9], [12.5, 'snare', .35], [13, 'snare', .5], [13.5, 'snare', .55], [14, 'snare', .7], [14.5, 'snare', .8], [15, 'snare', 1]],
	],
	slow: [
		[[13, 'snare', .4], [14, 'snare', .75], [14.5, 'snare', .35], [15, 'kick', .8], [15, 'open', .7]],
		[[11, 'snare', .3], [12, 'snare', .95], [13.33, 'snare', .5], [14, 'hitom', .8], [15, 'tom', .9], [15, 'kick', .6]],
		[[12, 'snare', 1], [14, 'kick', .9], [14, 'open', .8], [15, 'snare', .25], [15.5, 'snare', .4]],
	],
	toms: [
		[[8, 'snare', .8], [9, 'snare', .6], [10, 'snare', .9], [11, 'hitom', .7], [12, 'hitom', .95], [13, 'hitom', .7], [14, 'tom', 1], [15, 'tom', .8], [8, 'kick', .9], [12, 'kick', .9]],
		[[12, 'hitom', .95], [13, 'hitom', .7], [14, 'tom', 1], [15, 'tom', .85], [12, 'kick', .9], [14, 'kick', .9]],
		[[10, 'snare', .7], [11, 'snare', .7], [12, 'snare', .95], [13, 'tom', .7], [14, 'tom', .95], [15, 'snare', 1], [14, 'kick', .9]],
	],
};
// Where a hand falls between the beats, and how often
const GHOSTS: readonly (readonly [step: number, chance: number])[] = [[1, .3], [3, .35], [6, .25], [7, .7], [9, .75], [11, .35], [14, .2], [15, .6]];
const ROLL_SNARES = 5; // more loud snares in a bar than this: a roll, a build's

/** Bar `bar` as the drummer plays it, from `barStart` (`stepS`: a step in seconds; `muted`: the slots'), in time order.
 * `place`: the bar's in the drummer's eight, 0 to 7, the last one with the fill (a song's: slots.ts, songPhrases(); missing:
 * every eighth from Play). `solo`: a bar of a drum solo in the pattern's place (item 113, solo.ts). The pattern's third row isn't
 * in it: the machine plays that one */
export function drummerBar(rows: DrumRow[], muted: readonly boolean[], n: number, barStart: number, stepS: number, swing: number, bar: number, play: DrummerPlay, place?: number | null, solo?: SoloBar | null): DrummerHit[] {
	const how = DRUMMER_HOW[play.style], busy = play.busy;
	const at = (step: number) => {
		const i = Math.floor(step), part = step - i;
		return barStart + step * stepS + (i % 2 ? swing * stepS * (1 - part) : part * swing * stepS) * (part ? .66 : 1);
	};
	const seed = rows.slice(0, 2).reduce((a, r, k) => r.steps.reduce((b, on, i) => b + (on ? (i + 1) * (k ? 3 : 7) : 0), a), 0);
	const r = (step: number, salt: number) => roll(seed, bar, step, salt), b = (step: number, salt: number) => bell(seed, bar, step, salt);
	if (solo && n === 16) {
		return SOLOS[solo.way][solo.bar % 4]!.filter(([step, drum]) => (stepS > SOLO_FAST_S || step % 1 === 0) && !muted[SLOT[PART[drum]]!])
			.map(([step, drum, vel]) => ({ drum, step, added: true, vel: Math.min(1, vel * (1 + .06 * b(Math.floor(step * 2), 3))),
				time: Math.max(barStart - .002, at(step) + (how.loose * .8 * b(Math.floor(step * 2), 5) + play.behind * .4) / 1000) }))
			.sort((x, y) => x.time - y.time);
	}
	const frame = drumHitsForBar(rows, muted.map((_, i) => i === 2), n, barStart, stepS, swing, bar);
	const out: DrummerHit[] = [];
	const put = (drum: DrummerDrum, step: number, vel: number, added = true, time = at(step)) => { if (step < n) out.push({ drum, step, vel, time, added }); };

	const kicks = new Set(frame.filter((h) => h.slot === 0).map((h) => h.step)), snares = new Set(frame.filter((h) => h.slot === 1 && h.vel > .45).map((h) => h.step));
	const beat = n === 16 && kicks.size > 0 && snares.size > 0 && snares.size <= ROLL_SNARES;
	const phrase = place ?? bar % 8, fill = beat && phrase === 7 ? FILLS[how.fills][Math.floor(r(0, 9) * 3)]! : null;
	const from = fill ? Math.min(...fill.map((f) => f[0])) : 99;
	const turn = beat && (phrase === 3 || (phrase === 5 && r(0, 10) < busy * .6)) ? 1 + Math.floor(r(0, 11) * 3) : 0;
	const late = beat && !!how.breaks && phrase === 3 && snares.has(12) && !kicks.has(14);

	// The pattern's own hits
	for (const h of frame) {
		if (h.step >= from || (late && h.slot === 1 && h.step > 10)) continue;
		if (h.slot === 0) {
			put('kick', h.step, h.vel * (h.step === 0 ? 1 : h.step % 4 ? .82 : .92) * (1 + .07 * b(h.step, 1)), false, h.time);
		} else if (h.slot === 1) {
			const loud = h.vel > .8;
			put(loud && play.grit > .5 && r(h.step, 13) < .3 ? 'rimshot' : 'snare', h.step, loud ? .95 + .07 * b(h.step, 2) : Math.min(h.vel, .6) * (.55 + .25 * r(h.step, 2)), false, h.time);
		} else if (h.slot === 3) {
			const on = h.step % 4 === 0 ? 1 : h.step % 2 === 0 ? .74 : .46;
			const wave = 1 + .1 * Math.sin((bar * n + h.step) / 11); // (the hand swells and eases over the bars)
			const open = beat && ((turn === 1 && h.step === 14 && !late) || (h.step % 4 === 2 && r(h.step, 14) < busy * .08));
			put(open ? 'open' : how.ride && phrase >= 4 ? 'ride' : how.half ? 'half' : 'closed', h.step,
				(.45 * h.vel + .55 * on) * wave * (1 + .16 * b(h.step, 3)) * (snares.has(h.step) ? .85 : 1), false, h.time);
		}
	}

	// What it adds
	if (beat) {
		const hats = (h: DrummerHit) => PART[h.drum] === 2;
		const even = how.ride && phrase >= 4 ? 'ride' : how.half ? 'half' : 'closed';
		if (how.breaks && (phrase % 4 === 1 || (phrase % 4 === 2 && r(3, 16) < .4)) && !kicks.has(2)) put('kick', 2, .8);
		if (late) { put('snare', 14, .95); if (!kicks.has(11)) put('kick', 11, .75); }
		if (how.eighths) for (const s of [2, 6, 10, 14]) if (s < from && !out.some((h) => h.step === s && hats(h))) put(even, s, .5 * (1 + .15 * b(s, 3)));
		// A kick moved or added, some bars
		const free = [14, 11, 3, 7, 9].filter((s) => !kicks.has(s) && !kicks.has(s + 1) && !snares.has(s));
		const moved = phrase > 0 && r(1, 12) < busy * (phrase % 2 ? .9 : .45) ? free[Math.floor(r(2, 12) * Math.min(3, free.length))] : undefined;
		if (moved !== undefined && moved < from) put('kick', moved, .62 + .12 * r(moved, 15));
		// The soft snares between, more of them as the phrase goes on
		for (const [step, chance] of GHOSTS) {
			if (step >= from || snares.has(step) || out.some((h) => h.step === step && (h.drum === 'open' || !hats(h)))) continue;
			const near = snares.has(step + 1) || snares.has(step - 1) ? .5 : 1;
			if (r(step, 4) >= chance * busy * near * (.75 + .1 * (phrase % 4))) continue;
			const v = .1 + .14 * r(step, 5);
			put('snare', step, v);
			if (r(step, 6) < .22 * busy) put('snare', step + .5, v * 1.25); // a drag
		}
		if (turn === 2 && !late) { put('snare', 14, .32); put('snare', 15, .6); }
		if (turn === 3 && !late && !kicks.has(15)) { put('kick', 15, .7); put('snare', 13, .28); }
		for (const [step, drum, vel] of fill ?? []) put(drum, step, vel * (1 + .06 * b(Math.floor(step * 2), 7)));
	}

	// The hands and the foot, a little off the grid; a muted slot's drum silent
	return out.filter((h) => !muted[SLOT[PART[h.drum]]!]).map((h) => {
		const off = how.loose * b(Math.floor(h.step * 2), h.drum.charCodeAt(0)) + (PART[h.drum] === 2 ? play.behind * .35 : h.drum === 'snare' || h.drum === 'rimshot' ? play.behind : 0);
		return { ...h, vel: Math.min(1, Math.max(.05, h.vel)), time: Math.max(barStart - .002, h.time + off / 1000) };
	}).sort((x, y) => x.time - y.time);
}

// What it plays END

// How it sounds START

// How loud each drum is beside the others, every take being as loud as the next; the room's share of each
const LEVELS: Record<DrummerDrum, number> = { kick: 1, snare: .85, rimshot: .85, closed: .2, half: .24, open: .26, ride: .2, tom: .8, hitom: .75 };
const ROOMS: Partial<Record<DrummerDrum, number>> = { kick: .55, closed: .7, half: .7, open: .7, ride: .7 };
const FULL = .055; // a hard snare then peaks at about 0.8
const CHOKE_S = .025;
// Grit: tanh(drive × x) / sqrt(drive), as a fixed curve between two gains, so the knob can turn while it plays
const CURVE_TO = 14.4;
const driveOf = (grit: number) => 1 + 5 * grit;

export type DrummerPlayer = {
	/** Its Grit, style and level (`at`: when; missing: at once) */
	set(play: DrummerPlay, level: number, at?: number): void;
	hit(h: Pick<DrummerHit, 'drum' | 'step' | 'time' | 'vel'>, bar: number, play: DrummerPlay): number;
	/** From the top: the first hits choose their takes as if nothing had been played */
	reset(): void;
};

/** `out`: the Drums machine's bus. `level`: the machine's Level over its usual (DRUMS_LEVEL_DEFAULT) */
export function createDrummer(ctx: BaseAudioContext, out: AudioNode): DrummerPlayer & { takes: DrummerTakes | null } {
	const bus = ctx.createGain(), crunch = ctx.createWaveShaper(), post = ctx.createGain(), top = ctx.createBiquadFilter(), level = ctx.createGain();
	crunch.curve = Float32Array.from({ length: 4097 }, (_, i) => Math.tanh(((i - 2048) / 2048) * CURVE_TO));
	top.type = 'lowpass';
	top.Q.value = .5;
	bus.connect(crunch).connect(post).connect(top).connect(level).connect(out);
	let was = '', last: Partial<Record<DrummerDrum, number>> = {}, hat: { g: GainNode; amp: number; end: number } | null = null;

	const player = {
		takes: null as DrummerTakes | null,
		set(play: DrummerPlay, loud: number, at = 0) {
			const key = `${play.style} ${play.grit} ${loud}`;
			if (key === was) return;
			const d = driveOf(play.grit), to = (p: AudioParam, v: number) => (was ? p.setTargetAtTime(v, at, .01) : p.setValueAtTime(v, at));
			to(bus.gain, (.8 * d) / CURVE_TO);
			to(post.gain, 1 / Math.sqrt(d));
			to(top.frequency, Math.min(DRUMMER_HOW[play.style].top, ctx.sampleRate * .45));
			to(level.gain, DRUMMER_HOW[play.style].gain * loud);
			was = key;
		},
		hit(h: Pick<DrummerHit, 'drum' | 'step' | 'time' | 'vel'>, bar: number, play: DrummerPlay) {
			const kit = player.takes, takes = kit?.drums[h.drum], part = play.parts[PART[h.drum]]!;
			if (!kit || !takes?.length) return h.time;
			const half = Math.floor(h.step * 2);
			// A take as hard as the hit (a soft hit's a softer one still), another than the last
			const want = 20 * Math.log10(h.vel) * 1.25;
			const near = takes.map((t: Take, i: number) => ({ i, d: Math.abs(t.hard - want) })).sort((a, b) => a.d - b.d).slice(0, 4)
				.filter((x, j) => x.i !== last[h.drum] && (j < 2 || x.d < 5));
			const i = near[Math.floor(roll(0, bar, half, 20 + h.drum.charCodeAt(0) + h.drum.length) * near.length)]?.i ?? 0, take = takes[i]!;
			last[h.drum] = i;
			const rate = 2 ** ((part.tune + .12 * bell(0, bar, half, 8)) / 12), amp = FULL * h.vel * LEVELS[h.drum] * (part.level / PART_LEVEL);
			const t = Math.max(0, h.time), full = Math.max(take.close.seconds, take.room.seconds) / rate, seconds = full * part.decay;
			const g = ctx.createGain();
			g.gain.setValueAtTime(amp, t);
			if (part.decay < 1) { g.gain.setValueAtTime(amp, t + seconds * .65); g.gain.linearRampToValueAtTime(0, t + seconds); }
			g.connect(bus);
			let left = 0;
			for (const [x, v] of [[take.close, 1], [take.room, play.room * (ROOMS[h.drum] ?? 1)]] as const) {
				if (v <= 0) continue;
				const src = ctx.createBufferSource(), a = ctx.createGain();
				src.buffer = kit.buffer;
				src.playbackRate.value = rate;
				a.gain.value = v * x.gain;
				src.connect(a).connect(g);
				src.start(t, x.at, Math.min(x.seconds, seconds * rate));
				left++;
				src.onended = () => { if (!--left) g.disconnect(); };
			}
			if (PART[h.drum] === 2 && h.drum !== 'ride') { // one pair of hats
				if (hat && hat.end > t) { hat.g.gain.cancelScheduledValues(t); hat.g.gain.setValueAtTime(hat.amp, t); hat.g.gain.linearRampToValueAtTime(0, t + CHOKE_S); }
				hat = { g, amp, end: t + seconds };
			}
			return t + seconds;
		},
		reset() { last = {}; hat = null; },
	};
	return player;
}
/** A drum of the drummer's to hear alone: what its three are, as a slot's picture plays them */
export const heardDrum = (slot: number, style: DrummerStyle): DrummerDrum => (['kick', 'snare', DRUMMER_HOW[style].half ? 'half' : 'closed'] as const)[drummerPart(slot) ?? 1];

// How it sounds END
