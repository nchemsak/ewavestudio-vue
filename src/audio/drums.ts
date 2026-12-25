// src/audio/drums.ts
// The Drums machine's voice (the plan's item 5), for the live engine and the export engine:
// four slots, each a recording of one hit (the frozen kit's, or a sound kept from Rhythm),
// played as a sampler plays it. Per slot: Tune (−12…+12 semitones: faster and higher, or slower
// and lower, as a sampler plays a key), Decay (how much of the hit plays, fading over its last
// part as a gate closing) and Level. A slot plays one hit at a time: a new hit on the same slot
// cuts the one before (5 ms), as a drum machine's voice retriggers.
//
// What a bar plays is worked out here too (`drumHitsForBar()`, pure, unit-tested), so both
// engines read a pattern the same way.
//
// Each step can vary (the plan's item 34): Repeats (2–4 quick hits within the step, as the
// Synth's ratchets), Chance (it plays 75, 50 or 25 % of the bars), Every (only on bar 1 or 2 of
// every 2, or bar 1 or 4 of every 4: a crash on a phrase's downbeat, a fill on its last bar) and
// Ghost (a soft hit, 30 %, that plays half the time; the step keeps its own velocity and chance
// for when it's turned off). A chance is rolled from the bar (counted from Play across the
// chain, or the export's bar), the slot and the step (`drumRoll()`), so every Play goes the same
// way and an export, its stems and its MIDI file play what was heard from Play.
//
// Snap (the plan's item 68; the maintainer's pick by ear, the audition's Snap A over a crack of
// noise laid on top): a slot's switch that sharpens the start of whatever it plays, the hit's own
// attack made louder: ×3 (+9.5 dB) at its first sample, back to the sound with a 6 ms time
// constant (`snapCurve()`). Nothing is added, so a kept sound or the Clap keeps its character.
// Snap evened (item 79; the maintainer's pick, the audition's Matched): the louder start made the
// hit louder too (the Snare +4.2 dB alone, the Crack +3.6, the Clap +1), so a hit with Snap on is
// trimmed by its own amount, as loud as without Snap (`snapTrimOf()`: its energy as heard, with
// the curve and without, for its sound, Tune and Decay). Snap sharpens the start alone; a song
// saved with Snap on has a quieter snare than before.

// The slots, and the kit's sounds: their ids (saved in projects as 'kit:<id>', so never renamed)
// in the order a slot's ◂ ▸ steps through them, and their names. Kick, Snare, Metal and Hat were
// the first kit (PR 119); the others came with PR 135 (the plan's item 17), and the factory
// slots moved to the Tom and the new Hat (`closed`), so the old Hat reads "Tin hat" now; item 29
// added the Crash, China and Pang, item 68 the Crack (a snare with a sharp crack), item 79 the
// Sizzle (a cymbal with rivets: the drop's, and the chain's crash marks). Saved
// projects keep whatever their slots name.
export const DRUM_SLOTS = 4;
export const KIT_IDS = [
	'kick', 'sub', 'subclick', 'round',
	'snare', 'clap', 'rim',
	'tom', 'conga', 'wood', 'shaker',
	'closed', 'open',
	'metal', 'hat',
	'crash', 'china', 'pang',
	'crack',
	'sizzle',
] as const;
export type KitId = (typeof KIT_IDS)[number];
// The kit's sounds by kind (the plan's item 29): the Sounds shelf shows a row per kind, and a
// slot's ◂ ▸ and its list step through them in this order. Metal and Tin hat aren't offered (the
// maintainer's call): they stay in KIT_IDS and the kit's data, so a project that uses them plays
// as saved, and its slot names them until another sound is picked.
export const KIT_ROWS: readonly { kind: string; ids: readonly KitId[] }[] = [
	{ kind: 'Kicks', ids: ['kick', 'sub', 'subclick', 'round'] },
	{ kind: 'Snares', ids: ['snare', 'crack', 'clap', 'rim', 'pang'] },
	{ kind: 'Percussion', ids: ['tom', 'conga', 'wood', 'shaker'] },
	{ kind: 'Cymbals', ids: ['closed', 'open', 'crash', 'china', 'sizzle'] },
];
export const OFFERED_KIT: readonly KitId[] = KIT_ROWS.flatMap((r) => r.ids);
export const KIT_NAMES: Record<KitId, string> = {
	kick: 'Kick', sub: 'Sub', subclick: 'Sub click', round: 'Round',
	snare: 'Snare', clap: 'Clap', rim: 'Rim',
	tom: 'Tom', conga: 'Conga', wood: 'Wood', shaker: 'Shaker',
	closed: 'Hat', open: 'Open hat',
	metal: 'Metal', hat: 'Tin hat',
	crash: 'Crash', china: 'China', pang: 'Pang',
	crack: 'Crack',
	sizzle: 'Sizzle',
};
// The song's crash (item 79; slots.ts, crashSongBar): a chain cell marked starts with this kit
// sound on its first beat, whatever the kit, through the Drums machine (its level, its mute and
// solo, its pedals), at CRASH_LEVEL of a full hit. Each engine keeps one sounding: a new crash
// cuts the last, as a slot's hits do. The MIDI file plays it as CRASH_NOTE (General MIDI's Crash
// Cymbal 2), apart from a Crash slot's 49.
export const CRASH_SOUND: KitId = 'sizzle';
export const CRASH_LEVEL = 0.8;
export const CRASH_NOTE = 57;

// The kit sound each slot starts with (a fresh page, File → New, the Kit button) and falls back
// to (a kept sound deleted, or left out of a share link)
export const FACTORY_KIT: readonly KitId[] = ['kick', 'snare', 'tom', 'closed'];

export const DRUM_RANGES = { tune: [-12, 12], decay: [0.05, 1], level: [0, 1] } as const;

// The share of a shortened hit that fades out (Decay under 1), and the fade at full length
export const DRUM_DECAY_FADE = 0.35;
// Snap: how much louder a hit's first sample is, how fast it falls back (s), and how long the
// curve runs (5 time constants: within 1 % of the sound)
export const SNAP_GAIN = 3;
export const SNAP_TAU_S = 0.006;
export const SNAP_S = 0.03;
const FULL_FADE_S = 0.005;
const CUT_S = 0.005;
const DULL_HZ = 5000; // Feel: from here up a soft hit is duller

// A step's variations (item 34). The ids are saved: never rename one.
export const DRUM_CHANCES = [100, 75, 50, 25] as const;
// '1-3/4' and '3-4/4' (item 82, songs that keep changing): every bar but the 4th of 4; its last two
export const DRUM_EVERY = ['all', '1/2', '2/2', '1/4', '4/4', '1-3/4', '3-4/4'] as const;
export type DrumEvery = (typeof DRUM_EVERY)[number];
export const GHOST_VEL = 0.3;
export const GHOST_CHANCE = 50;

/** One slot's pattern: per step whether it's on, its velocity, and its variations (item 34) */
export type DrumRow = {
	steps: boolean[];
	velocities: number[];
	repeats: number[];  // hits within the step, 1–4
	chances: number[];  // % of bars it plays in: 100, 75, 50 or 25
	every: DrumEvery[]; // which bars: every one, or one of every 2 or 4
	ghosts: boolean[];  // a soft hit that plays half the time
};

// The pure parts START

const clamp = (x: unknown, [lo, hi]: readonly [number, number], d: number) =>
	(typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d);

/** A row of n steps: the given steps and velocities (off, full velocity), no variations */
export function drumRow(n: number, steps?: readonly boolean[], velocities?: readonly number[]): DrumRow {
	return {
		steps: Array.from({ length: n }, (_, i) => steps?.[i] === true),
		velocities: Array.from({ length: n }, (_, i) => velocities?.[i] ?? 1),
		repeats: Array(n).fill(1),
		chances: Array(n).fill(100),
		every: Array(n).fill('all'),
		ghosts: Array(n).fill(false),
	};
}

/** A chance as saved: the nearest of 100, 75, 50, 25 (anything else 100) */
export function clampChance(x: unknown): number {
	if (typeof x !== 'number' || !Number.isFinite(x)) return 100;
	return DRUM_CHANCES.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a), 100 as number);
}
/** Which bars, as saved (anything unknown: every bar) */
export const clampEvery = (x: unknown): DrumEvery => ((DRUM_EVERY as readonly unknown[]).includes(x) ? x as DrumEvery : 'all');
/** A saved list of Every fitted to n steps (missing or unknown: every bar): a Drums row's, and
 * since item 75 the Synth's and Bass's steps */
export const fitEvery = (from: unknown, n: number): DrumEvery[] =>
	Array.from({ length: n }, (_, i) => clampEvery(Array.isArray(from) ? from[i] : undefined));
/** Whether a step plays on only some bars (a list is saved only then) */
export const everyUsed = (list: readonly unknown[] | null | undefined): boolean => !!list?.some((e) => e != null && e !== 'all');
const clampRepeats = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(1, Math.min(4, Math.round(x))) : 1);

/** A saved row (or anything), its lists fitted to n steps and kept in range; an older project's
 * row has no variations */
export function fitDrumRow(r: any, n: number): DrumRow {
	const at = (f: string, i: number) => (Array.isArray(r?.[f]) ? r[f][i] : undefined);
	return {
		steps: Array.from({ length: n }, (_, i) => at('steps', i) === true),
		velocities: Array.from({ length: n }, (_, i) => clamp(at('velocities', i), [0, 1], 1)),
		repeats: Array.from({ length: n }, (_, i) => clampRepeats(at('repeats', i))),
		chances: Array.from({ length: n }, (_, i) => clampChance(at('chances', i))),
		every: Array.from({ length: n }, (_, i) => clampEvery(at('every', i))),
		ghosts: Array.from({ length: n }, (_, i) => at('ghosts', i) === true),
	};
}

/** A row as saved: its steps and velocities, and a variation's list only when one of its steps
 * has it (so a project, a slot and a share link stay as small as before item 34); a missing
 * list is plain (`fitDrumRow()` fills it in) */
export type SavedDrumRow = { steps: boolean[]; velocities: number[]; repeats?: number[]; chances?: number[]; every?: DrumEvery[]; ghosts?: boolean[] };
export function savedDrumRow(r: { steps: readonly boolean[]; velocities: readonly number[] } & Partial<Omit<DrumRow, 'steps' | 'velocities'>>): SavedDrumRow {
	const out: SavedDrumRow = { steps: [...r.steps], velocities: [...r.velocities] };
	if (r.repeats?.some((x) => x !== 1)) out.repeats = [...r.repeats];
	if (r.chances?.some((x) => x !== 100)) out.chances = [...r.chances];
	if (everyUsed(r.every)) out.every = [...r.every!];
	if (r.ghosts?.some(Boolean)) out.ghosts = [...r.ghosts];
	return out;
}

/** A copy of a row */
export const copyDrumRow = (r: DrumRow): DrumRow => ({
	steps: [...r.steps], velocities: [...r.velocities], repeats: [...r.repeats],
	chances: [...r.chances], every: [...r.every], ghosts: [...r.ghosts],
});

/** Whether a step has any variation (its repeats, chance, bars or ghost differ from plain) */
export const hasVariation = (r: DrumRow, i: number) =>
	(r.repeats[i] ?? 1) > 1 || (r.chances[i] ?? 100) < 100 || (r.every[i] ?? 'all') !== 'all' || !!r.ghosts[i];

/** A step's roll for a bar, 0..1: fixed for the bar, the slot and the step */
export function drumRoll(bar: number, slot: number, step: number): number {
	let h = (Math.imul(bar + 1, 0x9e3779b1) ^ Math.imul(slot + 7, 0x85ebca6b) ^ Math.imul(step + 13, 0xc2b2ae35)) >>> 0;
	h ^= h >>> 16; h = Math.imul(h, 0x7feb352d);
	h ^= h >>> 15; h = Math.imul(h, 0x846ca68b);
	h ^= h >>> 16;
	return (h >>> 0) / 4294967296;
}

/** Whether a step plays in bar `bar` (0 = the first), by its Every alone */
export function everyPlays(every: string | undefined, bar: number): boolean {
	const e = clampEvery(every); // an unknown value plays every bar
	if (e === 'all') return true;
	const { from, to, of } = everyRange(e);
	const m = ((bar % of) + of) % of;
	return m >= from - 1 && m < to;
}
// '3-4/4': the bars from 3 to 4 of 4; '1/2': bar 1 of 2
function everyRange(e: string): { from: number; to: number; of: number } {
	const [k, of] = e.split('/');
	const [from, to] = k!.split('-').map(Number);
	return { from, to: to ?? from, of: Number(of) };
}

/** Every's squares: the bars of its group (2 or 4), the one it plays on lit; null for every
 * bar (a drum step's marks, and since item 75 a Synth or Bass pad's) */
export function everyBars(every: string | undefined): boolean[] | null {
	const e = clampEvery(every);
	if (e === 'all') return null;
	const { from, to, of } = everyRange(e);
	return Array.from({ length: of }, (_, m) => m >= from - 1 && m < to);
}

/** Whether a step that's on plays in bar `bar`: its Every, then its chance (a ghost's: half) */
export function drumStepPlays(r: DrumRow, i: number, slot: number, bar: number): boolean {
	if (!everyPlays(r.every?.[i], bar)) return false;
	const chance = r.ghosts?.[i] ? GHOST_CHANCE : (r.chances?.[i] ?? 100);
	return chance >= 100 || drumRoll(bar, slot, i) < chance / 100;
}

/** A step's hits, whatever bar: its repeats spread evenly from `time` over `span` (to the next
 * step, swing included), each as loud as the step (a ghost: GHOST_VEL), each lasting until the
 * next (`len`); none at velocity 0 */
export function drumStepRepeats(r: DrumRow, i: number, time: number, span: number): { time: number; vel: number; len: number }[] {
	const vel = r.ghosts?.[i] ? GHOST_VEL : Math.max(0, Math.min(1, r.velocities[i] ?? 1));
	if (!(vel > 0)) return [];
	const n = clampRepeats(r.repeats?.[i]);
	return Array.from({ length: n }, (_, h) => ({ time: time + (h * span) / n, vel, len: span / n }));
}

/** A step's hits in bar `bar`: none if it's off or doesn't play then */
export function drumStepHits(r: DrumRow, i: number, slot: number, bar: number, time: number, span: number) {
	return r?.steps[i] && drumStepPlays(r, i, slot, bar) ? drumStepRepeats(r, i, time, span) : [];
}

/** How a hit plays: its speed, how long it lasts and how long its fade is (seconds) */
export function drumHitShape(bufferSeconds: number, tune: number, decay: number) {
	const rate = 2 ** (clamp(tune, DRUM_RANGES.tune, 0) / 12);
	const d = clamp(decay, DRUM_RANGES.decay, 1);
	const full = bufferSeconds / rate;
	const seconds = Math.max(0.01, full * d);
	const fade = d >= 1 ? Math.min(FULL_FADE_S, seconds / 2) : Math.max(FULL_FADE_S, seconds * DRUM_DECAY_FADE);
	return { rate, seconds, fade };
}

/** A hit of a bar: which slot, on which step, when, how loud (before the slot's and machine's
 * level), and how long until the step's next hit (its repeats) or the next step */
export type DrumHit = { slot: number; step: number; time: number; vel: number; len: number };

/** Seconds from a step's start to the next step's (swing delays every second step) */
const span = (step: number, n: number, stepS: number, swing: number) =>
	stepS + ((step + 1) % n % 2 === 1 ? stepS * swing : 0) - (step % 2 === 1 ? stepS * swing : 0);

/**
 * Every hit of bar `bar` (0 = the first) on the context's clock, in time order: each row's
 * steps that are on and play this bar (Every, Chance, Ghost), each step's repeats, swing
 * delaying every second step (as the other machines). `muted[slot]` leaves a slot out.
 */
export function drumHitsForBar(rows: DrumRow[], muted: boolean[], n: number, barStart: number, stepS: number, swing: number, bar = 0): DrumHit[] {
	const hits: DrumHit[] = [];
	for (let step = 0; step < n; step++) {
		const time = barStart + step * stepS + (step % 2 === 1 ? stepS * swing : 0);
		rows.forEach((r, slot) => {
			if (muted[slot] || !r) return;
			for (const h of drumStepHits(r, step, slot, bar, time, span(step, n, stepS, swing))) hits.push({ slot, step, ...h });
		});
	}
	return hits.sort((a, b) => a.time - b.time);
}

/** A hit's picture (a Drums step's pop-up): its peaks, 0–1, in `cols` columns over the part a
 * slot plays (its Tune and Decay), the fade drawn in */
export function hitPeaks(x: ArrayLike<number>, sampleRate: number, tune = 0, decay = 1, cols = 60): number[] {
	if (!x.length || !(sampleRate > 0)) return [];
	const { rate, seconds, fade } = drumHitShape(x.length / sampleRate, tune, decay);
	const n = Math.max(1, Math.min(x.length, Math.round(seconds * rate * sampleRate)));
	let peak = 0;
	for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(x[i]));
	return Array.from({ length: cols }, (_, c) => {
		let m = 0;
		const a = Math.floor((c / cols) * n), b = Math.max(a + 1, Math.floor(((c + 1) / cols) * n));
		for (let i = a; i < b && i < n; i++) m = Math.max(m, Math.abs(x[i]));
		const t = (c / cols) * seconds;
		return (m / (peak || 1)) * (t > seconds - fade ? Math.max(0, (seconds - t) / fade) : 1);
	});
}

/** Snap's level curve over `seconds` (SNAP_S, or less for a short hit), as `n` points: from
 * SNAP_GAIN × `amp` falling towards `amp` (SNAP_TAU_S), reaching it exactly at the end, so the
 * hit's own level carries on from there without a step */
export function snapCurve(amp: number, seconds: number, n = 64): Float32Array {
	const end = Math.exp(-seconds / SNAP_TAU_S);
	return Float32Array.from({ length: n }, (_, i) => {
		const e = Math.exp(-((i / (n - 1)) * seconds) / SNAP_TAU_S);
		return amp * (1 + (SNAP_GAIN - 1) * Math.max(0, (e - end) / (1 - end)));
	});
}

/**
 * Snap's trim (item 79): what a hit with Snap on is multiplied by, so it's as loud as without:
 * √(E without / E with), E the hit's energy as heard (K-weighted, as a loudness meter weighs it,
 * at the sound's own rate) over the part a slot plays (its Tune and Decay, its fade), Snap's
 * curve as playDrumHit() lays it. 1 for a sound too short to snap.
 */
export function snapTrimOf(x: ArrayLike<number>, sampleRate: number, tune = 0, decay = 1): number {
	if (!x.length || !(sampleRate > 0)) return 1;
	const { rate, seconds, fade } = drumHitShape(x.length / sampleRate, tune, decay);
	const snapS = Math.min(SNAP_S, seconds - fade - 0.0001);
	if (snapS <= 0.001) return 1;
	const k = kWeighted(x, sampleRate);
	const end = Math.exp(-snapS / SNAP_TAU_S);
	let off = 0, on = 0;
	for (let i = 0; i < k.length; i++) {
		const t = i / sampleRate / rate; // when sample i plays
		if (t >= seconds) break;
		const f = t > seconds - fade ? (seconds - t) / fade : 1;
		const g = t < snapS ? 1 + (SNAP_GAIN - 1) * Math.max(0, (Math.exp(-t / SNAP_TAU_S) - end) / (1 - end)) : 1;
		const e = (k[i]! * f) ** 2;
		off += e;
		on += e * g * g;
	}
	return on > 0 ? Math.sqrt(off / on) : 1;
}

/** K-weighting (BS.1770's two filters, a high shelf and a high-pass) at any sample rate */
export function kWeighted(x: ArrayLike<number>, sr: number): Float64Array {
	const biquad = (inp: ArrayLike<number>, b: number[], a: number[]) => {
		const out = new Float64Array(inp.length);
		let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
		for (let i = 0; i < inp.length; i++) {
			const v = inp[i]!;
			const y = b[0]! * v + b[1]! * x1 + b[2]! * x2 - a[1]! * y1 - a[2]! * y2;
			x2 = x1; x1 = v; y2 = y1; y1 = y;
			out[i] = y;
		}
		return out;
	};
	let K = Math.tan((Math.PI * 1681.974450955533) / sr);
	const Vh = 10 ** (4 / 20), Vb = Vh ** 0.4996667741545416, Q = 1 / Math.SQRT2;
	let a0 = 1 + K / Q + K * K;
	const y = biquad(x, [(Vh + (Vb * K) / Q + K * K) / a0, (2 * (K * K - Vh)) / a0, (Vh - (Vb * K) / Q + K * K) / a0],
		[1, (2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0]);
	K = Math.tan((Math.PI * 38.13547087602444) / sr);
	const Q2 = 0.5003270373238773;
	a0 = 1 + K / Q2 + K * K;
	return biquad(y, [1, -2, 1], [1, (2 * (K * K - 1)) / a0, (1 - K / Q2 + K * K) / a0]);
}

// The pure parts END

// Playing START

export type DrumSounding = {
	end: number;
	cut: (at: number) => void;
};

// Snap's trims, per buffer, for each Tune and Decay a hit has played at (a few milliseconds
// each the first time; a dragged knob's values, at most TRIMS_KEPT of them, then started again)
const snapTrims = new WeakMap<AudioBuffer, Map<string, number>>();
const TRIMS_KEPT = 256;
export function snapTrim(buffer: AudioBuffer, tune: number, decay: number): number {
	let m = snapTrims.get(buffer);
	if (!m) snapTrims.set(buffer, (m = new Map()));
	const key = `${tune}|${decay}`;
	let v = m.get(key);
	if (v == null) {
		if (m.size >= TRIMS_KEPT) m.clear();
		v = snapTrimOf(buffer.getChannelData(0), buffer.sampleRate, tune, decay);
		m.set(key, v);
	}
	return v;
}

/** Plays one hit of `buffer` at `time`, `amp` loud (its velocity × the slot's and the machine's
 * levels), into `out`, with its slot's Snap (item 68, evened: item 79) if it's on; returns when it ends and a way
 * to cut it short */
export function playDrumHit(ctx: BaseAudioContext, buffer: AudioBuffer,
	hit: { time: number; amp: number; tune: number; decay: number; snap?: boolean; cents?: number; length?: number; tone?: number }, out: AudioNode[]): DrumSounding {
	const t = hit.time;
	// Feel (item 87, feel.ts): this hit a few cents off, a little shorter or longer (a shortened
	// sound's; a whole one is as long as it is)
	const { rate, seconds, fade } = drumHitShape(buffer.duration, hit.tune + (hit.cents ?? 0) / 100, hit.decay < 1 ? hit.decay * (hit.length ?? 1) : hit.decay);
	const src = ctx.createBufferSource();
	src.buffer = buffer;
	src.playbackRate.value = rate;
	// Snap evened (item 79): the hit trimmed so it's as loud as without
	const amp = Math.max(0, hit.amp) * (hit.snap ? snapTrim(buffer, hit.tune, hit.decay) : 1);
	const env = ctx.createGain();
	// Snap: the start louder, falling back to the hit's level before its fade begins (the curve
	// ends a moment before, so the two never overlap)
	const hold = t + seconds - fade;
	const snapS = Math.min(SNAP_S, hold - t - 0.0001);
	let snapped = false;
	if (hit.snap && amp > 0 && snapS > 0.001) {
		try { env.gain.setValueCurveAtTime(snapCurve(amp, snapS), t, snapS); snapped = true; } catch { /* as without */ }
	}
	if (!snapped) env.gain.setValueAtTime(amp, t);
	env.gain.setValueAtTime(amp, hold);
	env.gain.linearRampToValueAtTime(0, t + seconds);
	const cutGain = ctx.createGain();
	// ...and duller, as a soft hit is
	if (hit.tone && hit.tone < -0.05) {
		const dull = ctx.createBiquadFilter();
		dull.type = 'highshelf';
		dull.frequency.value = DULL_HZ;
		dull.gain.value = hit.tone;
		src.connect(dull).connect(env).connect(cutGain);
	} else src.connect(env).connect(cutGain);
	for (const o of out) cutGain.connect(o);
	src.start(t);
	src.stop(t + seconds + 0.01);
	src.onended = () => { try { cutGain.disconnect(); } catch { /* gone */ } };
	let end = t + seconds;
	return {
		get end() { return end; },
		cut(at: number) {
			if (at >= end) return;
			const from = Math.max(at, t);
			cutGain.gain.setValueAtTime(1, from);
			cutGain.gain.linearRampToValueAtTime(0, from + CUT_S);
			try { src.stop(from + CUT_S + 0.005); } catch { /* stopped */ }
			end = from + CUT_S;
		},
	};
}

// Playing END
