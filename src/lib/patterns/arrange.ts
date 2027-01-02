// src/lib/patterns/arrange.ts
// How a rolled song is put together (the plan's item 90; the maintainer: "Patterns A - F can all be
// used in any capacity of usage in song creation … just to use the patterns available to accomplish
// the means of the best possible structured, varied, original, and musical song"). The Song dice's
// form (song.ts) gives four patterns, their chords and the loop they go round in; this takes the two
// that are left and makes whatever the song needs of them, then lays the whole song out:
// - a chorus of its own (two patterns: other chords, higher, fuller), its verse the form's
// - a key change: the hook and one more chord again, a tone higher, to the end
// - a second half: the form's last two chords swapped for two others the second time round
// - or one or two of: a bridge (another chord, the beat thinner), a second verse (another tune on the
//   first chord), a break (one bar where the band stops, the drums answer or everybody plays one
//   rhythm), an interlude (some instruments alone), an ending (one chord left to ring), an intro
//   (which may come back in the middle or at the end)
// - a drum solo, four bars, in some songs with the recorded drummer (item 113)
// No slot is kept for any of them: letters() names the patterns in the order they're heard, so a
// song's A may be its intro and its F a second verse. Pure (no Vue), unit-tested.
import { type KeyScale } from '../melody/theory';
import { CHAIN_LENGTH, SLOT_COUNT, emptyChain, emptyRepeats, type Chain } from './slots';
import type { Rng } from './random';
import { SONG_BASS_LINES, type BassLine, type SynthVariation } from './parts';
import { INTROS, SONG_GROOVES, SONG_VARIATIONS, introKinds, roundCells, type Cell, type IntroKind, type SongPlan } from './song';
import { SOLO_BARS, SOLO_WAYS, type SoloWay } from '../machines/drummer';
import { harmonyScale, part, type Energy, type IntroMachine, type SongHas, type SongLayoutRecipe, type SongPart } from './songParts';

const pick = <T,>(r: Rng, list: readonly T[]) => list[Math.min(list.length - 1, Math.floor(r() * list.length))]!;
const mod = (n: number, m: number) => ((n % m) + m) % m;

/** What the two patterns left over can be (weights by repeating one). `soft`: a style where nothing stops dead */
export const PAIRS = ['chorus', 'chorus', 'chorus', 'key', 'key', 'period', 'period', 'ones', 'ones', 'ones', 'ones'] as const;
export const ONES = ['bridge', 'bridge', 'bridge', 'verse2', 'verse2', 'break', 'break', 'interlude', 'interlude', 'ending', 'lastkey'] as const;
export type SongShape = typeof PAIRS[number] | typeof ONES[number] | 'intro' | 'outro' | 'arc' | 'solo';
/** The chance of a drum solo in a kind that has them (item 113: about one song in three, with those arranged the plain
 * way, which have none) */
export const SOLO_CHANCE = 0.38;

export type ArrangeOpts = { scale: KeyScale; has: SongHas; own?: SongLayoutRecipe | null; introChance: number; kinds?: readonly IntroKind[]; lines?: readonly BassLine[];
	soft?: boolean; shape?: SongShape; // `shape`: this one alone (the tests')
	solos?: readonly SoloWay[] }; // the drum solos it may have one of

/** Whether a chord of the scale is a plain major or minor one (harmonic minor's III and Phrygian's V aren't) */
function steady(degree: number, scale: KeyScale): boolean {
	const s = harmonyScale(scale), iv = (k: number) => mod(s[mod(degree + k, 7)]! - s[mod(degree, 7)]!, 12);
	return iv(4) === 7 && (iv(2) === 3 || iv(2) === 4);
}
const MAJ = [0, 4, 7], MIN = [0, 3, 7];

/** The song laid out, or null where it doesn't fit (the caller then lays it as before). `base`: the
 * form's four parts and its loop */
export function arrange(base: { form: SongPlan['form']; minor: boolean; parts: readonly SongPart[]; loop: readonly number[] }, r: Rng, o: ArrangeOpts):
	{ parts: (SongPart | null)[]; chain: Chain; repeats: number[]; shapes: SongShape[]; opening?: IntroKind } | null {
	const { form, minor, loop } = base;
	const parts: SongPart[] = base.parts.map((p) => ({ ...p }));
	const main = parts[0]!, keeps = main.keeps ?? [];
	const has = (x: 'bass' | 'beat' | 'tune') => keeps.includes(x);
	const chance = (p: number) => r() < p;
	const want = o.shape;
	const loudest = has('tune') ? 'main' as const : 'lift' as const;
	const shapes: SongShape[] = [];

	// New parts START
	const add = (p: SongPart) => parts.push(p) - 1;
	const variations = SONG_VARIATIONS.filter((v) => !parts.some((p) => p.vary === v));
	/** A full part made from the main pattern's material: a tune, sometimes a bass line or a groove of its own */
	const fresh = (degree: number, energy: Energy, more: Partial<SongPart> = {}, only?: readonly SynthVariation[]): SongPart => {
		const p = part(degree, energy, { answerStep: chance(0.5) ? 1 : -1, ...more });
		const left = variations.filter((v) => !only || only.includes(v));
		const v = has('tune') ? null : pick(r, left.length ? left : only ?? SONG_VARIATIONS);
		if (v) { p.vary = v; p.seed = Math.floor(r() * 2 ** 31); variations.splice(variations.indexOf(v), variations.includes(v) ? 1 : 0); }
		if (main.keeps) p.keeps = main.keeps;
		return p;
	};
	const fill = () => (chance(0.5) ? 'snare' as const : 'toms' as const);
	const used = new Set(parts.map((p) => (p.shift == null ? p.degree : -1)));
	// New parts END

	// Chords START
	const good = (list: readonly number[]) => list.filter((d) => steady(d, o.scale));
	/** Another chord than the song's own: one of the key's, or (sometimes) one from outside it */
	const elsewhere = (): Partial<SongPart> => {
		const out = minor ? [{ degree: 1, shift: 1, quality: MAJ }] : [{ degree: 5, shift: 8, quality: MAJ }, { degree: 3, shift: 5, quality: MIN }, { degree: 2, shift: 3, quality: MAJ }];
		const own = good(minor ? [5, 3, 2, 6, 4] : [5, 1, 3, 2, 4]).filter((d) => !used.has(d));
		if (!has('tune') && (!own.length || chance(0.3))) return pick(r, out);
		return { degree: own.length ? pick(r, own.slice(0, 3)) : pick(r, good([5, 3])) ?? 0 };
	};
	/** Two chords, another pair than the form's first two */
	const pair = (ways: readonly (readonly [number, number])[]) => {
		const [a, b] = [loop[0]!, loop[1]!].map((s) => parts[s]!.degree);
		const ok = ways.filter((w) => good(w).length === 2 && !(w[0] === a && w[1] === b));
		return ok.length ? pick(r, ok) : [good([5, 3, 1, 4])[0] ?? 0, 0] as const;
	};
	// Chords END

	// The sections START
	const half = loop.length % 2 === 0 && loop.slice(0, loop.length / 2).every((x, i) => x === loop[i + loop.length / 2]);
	const V = half ? loop.slice(0, loop.length / 2) : [...loop];
	const from = V.reduce((at, slot, i) => (slot === V[0] && i <= V.length / 2 ? i : at), 0);
	const T = V.length > 4 ? V.slice(from) : V; // (its second half, from its last A)
	type At = 0 | 1 | 2 | 'two' | 'four'; // (one of the song's speeds, or two or four bars)
	type Sec = { go: readonly number[]; at: 0 | 1 | 2; stop?: number } | { cells: readonly (readonly [number, At])[] };
	const go = (list: readonly number[], at: 0 | 1 | 2, stop?: number): Sec => ({ go: list, at, ...(stop != null ? { stop } : {}) });
	const cell = (slot: number, at: At = 0): Sec => ({ cells: [[slot, at]] });
	const speeds = threeSpeeds(o.own ?? null), bars = o.own ? [o.own.bars[0], o.own.bars[1] + 4] as const : [32, 60] as const;
	const lay = (secs: readonly Sec[], sp: readonly [number, number, number]): Cell[] => secs.flatMap((s) => {
		if ('cells' in s) return s.cells.map(([slot, at]): Cell => [slot, at === 'two' ? 2 : at === 'four' ? SOLO_BARS : sp[at]!]);
		const out = roundCells(s.go, sp[s.at]!, parts);
		if (s.stop == null) return out;
		// A break on the round's last bar
		const [slot, n] = out.pop()!;
		return [...out, ...split(slot, n - 1), [s.stop, 1] as Cell];
	});
	/** The first of these that fits the 16 cells and the bars, at one of the speeds it fits at */
	const fitting = (ways: readonly (readonly Sec[])[], room = 0): Cell[] | null => {
		for (const w of ways) {
			const fits = speeds.map((sp) => joined(lay(w, sp))).filter((c) => { const n = barsOf(c); return c.length + room <= CHAIN_LENGTH && n >= bars[0] && n <= bars[1]; });
			if (fits.length) return pick(r, fits);
		}
		return null;
	};
	const done = (cells: Cell[] | null, opening?: IntroKind) => {
		if (!cells) return null;
		const chain = emptyChain(), repeats = emptyRepeats();
		cells.forEach(([slot, n], i) => { chain[i] = slot; repeats[i] = n; });
		return { parts: Array.from({ length: SLOT_COUNT }, (_, s) => parts[s] ?? null), chain, repeats, shapes, ...(opening ? { opening } : {}) };
	};
	// The sections END

	const intro = (keep: readonly IntroMachine[]) => add(part(0, 'intro', { keep: [...keep] }));
	/** Some instruments alone, for the middle of a song */
	const interlude = () => {
		const ways = ([['drums', 'bass'], ['drums'], ['rhythm'], ['bass', 'drift'], ['rhythm', 'drums'], ['drums', 'drift']] as IntroMachine[][])
			.filter((k) => k.some((m) => o.has[m] && m !== 'drift') && (Object.keys(o.has) as IntroMachine[]).some((m) => o.has[m] && !k.includes(m)));
		return ways.length ? add(part(0, 'intro', { keep: [...pick(r, ways)], role: 'interlude' })) : null;
	};
	const bridge = () => add({ ...fresh(0, 'bridge', { ...elsewhere(), bassHold: chance(0.5), drumsOut: 'kick', fill: chance(0.7) ? fill() : 'none', role: 'bridge' },
		['rhythm', 'half', 'line', 'over', 'response']), ...(!has('beat') && chance(0.5) ? { groove: pick(r, ['half', 'toms'] as const) } : {}) });
	const upATone = (s: number, energy: Energy): SongPart => ({ ...parts[s]!, energy, key: pick(r, minor ? [2, 2, 3] : [2]), role: 'keychange', openHats: false, fill: 'none' });

	// Repetitive and Build & drop have shapes of their own (their drop takes a slot, withDrop())
	if (form === 'repeat') return done(repetitive());
	if (form === 'build') return arcs();
	if (form === 'swell') return null;

	// A drum solo (item 113), in some songs of a kind that has them: four bars of a pattern of its own, late in
	// the song, one of the others with it at most
	const solo = !!o.solos?.length && o.has.drums && (want ? want === 'solo' : chance(SOLO_CHANCE));
	const kinds = introKinds(o.has).filter((k) => (!o.kinds || o.kinds.includes(k)) && (!solo || INTROS[k].length < 2));
	const opens = (want ? want === 'intro' || want === 'outro' : chance(o.introChance)) && kinds.length ? pick(r, kinds) : null;
	const opening: Sec[] = opens ? INTROS[opens].map((keep) => cell(intro(keep))) : [];
	if (opens) shapes.push('intro');
	const left = 2 - opening.length;
	const pairShape = want && (PAIRS as readonly string[]).includes(want) ? want as typeof PAIRS[number] : left === 2 && !want && !solo ? pick(r, PAIRS) : 'ones';

	if (left === 2 && pairShape === 'chorus') {
		shapes.push('chorus');
		const [p, q] = pair(minor ? [[5, 6], [2, 6], [3, 5], [5, 2], [6, 5], [5, 4], [1, 0]] : [[3, 4], [5, 3], [3, 0], [1, 4], [3, 5], [4, 3]]);
		const P = add({ ...fresh(p, chance(0.7) ? loudest : 'main', { openHats: !has('beat'), role: 'chorus' }), ...(!has('bass') ? { bassLine: pick(r, o.lines ?? SONG_BASS_LINES) } : {}) });
		const Q = add(fresh(q, chance(0.4) ? loudest : 'main', { openHats: !has('beat'), fill: fill(), role: 'chorus' }));
		// (the chorus the same groove both chords)
		const C = [P, Q, P, Q], C2 = [P, Q];
		return done(fitting(V.length <= 4
			? [...(chance(0.25) ? [[go(C2, 1), go(V, 0), go(C, 1), go(V, 1), go(C2, 1)]] : []),
				...(chance(0.5) ? [[go(V, 0), go(C2, 0), go(V, 1), go(C2, 0), go(C2, 1)]] : []),
				[go(V, 0), go(C, 1), go(V, 1), go(C, 1)], [go(V, 1), go(C, 1), go(V, 1), go(C, 1)]]
			: [[go(V, 1), go(C2, 0), go(T, 1), go(C2, 0)], [go(V, 1), go(C, 1), go(T, 1)], [go(V, 1), go(C2, 0), go(C2, 0)]]));
	}
	if (left === 2 && pairShape === 'key') {
		shapes.push('key');
		// The hook and the song's IV, vi or V (whichever it has) a tone higher
		const other = [3, 5, 4, 6, 2, 1].map((d) => parts.findIndex((p, s) => s > 0 && p.degree === d && p.energy !== 'breakdown' && p.energy !== 'build')).find((s) => s > 0) ?? 1;
		const X = add(upATone(0, 'main')), key = parts[X]!.key!;
		const Y = add({ ...upATone(other, loudest), key, fill: fill() });
		if (!has('beat')) parts[X]!.openHats = true;
		const K = [X, Y];
		return done(fitting([[go(V, 0), go(V, 1), go(K, 0), go(K, 1)], [go(V, 0), go(K, 0), go(K, 1)], [go(V, 1), go(T, 1), go(K, 0)], [go(V, 1), go(K, 0), go(K, 1)]]));
	}
	if (left === 2 && pairShape === 'period') {
		shapes.push('period');
		const ends = V.slice(-2).map((s) => parts[s]!.degree);
		const [p, q] = pair((minor ? [[5, 6], [3, 4], [5, 4], [3, 6], [2, 6], [5, 3]] as const : [[3, 4], [1, 4], [3, 0], [5, 4], [2, 3]] as const).filter((w) => w[0] !== ends[0] || w[1] !== ends[1]));
		const X = add(fresh(p, pick(r, ['main', 'answer'] as const), { role: 'turn' })), Y = add(fresh(q, pick(r, ['main', 'answer', loudest] as const), { fill: fill(), role: 'turn' }));
		const W = [...V.slice(0, -2), X, Y], U = V.length > 4 ? [...T.slice(0, -2), X, Y] : W;
		return done(fitting(V.length <= 4 ? [[go([...V, ...W], 0), go([...V, ...W], 1)], [go([...V, ...W], 0), go(W, 1), go(W, 1)], [go([...V, ...W], 1), go([...V, ...W], 1)]]
			: [[go(V, 1), go(W, 1)], [go(V, 0), go(U, 1), go(U, 1)], [go(V, 0), go(U, 1)], [go(V, 1), go(U, 1)]]));
	}

	// One or two of the others
	const ones: SongShape[] = [];
	if (want && (ONES as readonly string[]).includes(want)) ones.push(want);
	// (chosen from those that can be, so it ends whatever the numbers: never thrown again until one fits)
	// (nor do the others stop twice: no break and no interlude in a song with a drum solo)
	const could = (w: SongShape) => !ones.includes(w) && !(solo && (w === 'break' || w === 'interlude')) && !(w === 'break' && (o.soft || !o.has.drums)) && !(w === 'interlude' && opens)
		&& !(w === 'ending' && ones.includes('lastkey')) && !(w === 'lastkey' && ones.includes('ending'));
	while (ones.length < left - (solo ? 1 : 0)) ones.push(pick(r, ONES.filter(could)));
	if (solo) ones.push('solo');
	const mids: Sec[] = [];
	const ends: Sec[] = [];
	let stop: number | undefined, second: readonly number[] = V, secondT: readonly number[] = T;
	for (const w of ones) {
		if (w === 'bridge') mids.push(cell(bridge()));
		else if (w === 'solo') mids.push(cell(add(part(0, 'solo', { how: SOLO_WAYS.indexOf(pick(r, o.solos!)) })), 'four'));
		else if (w === 'interlude') { const s = interlude(); if (s == null) continue; mids.push(cell(s)); }
		else if (w === 'verse2') {
			const s = add({ ...fresh(0, 'main', { role: 'verse2' }, has('tune') ? undefined : ['line', 'rhythm', 'response', 'over', 'filled']), ...(!has('beat') && chance(0.5) ? { groove: pick(r, SONG_GROOVES) } : {}) });
			second = V.map((x) => (x === 0 ? s : x)); secondT = T.map((x) => (x === 0 ? s : x));
		} else if (w === 'break') { stop = add(part(0, 'break', { how: Math.floor(r() * 4), seed: Math.floor(r() * 2 ** 31), role: 'break' })); parts[V[V.length - 1]!]!.fill = 'none'; } // (it's the fill)
		else if (w === 'ending') { const s = add(part(0, 'ending', { how: Math.floor(r() * 2), role: 'ending' })); ends.push(cell(0, 'two'), cell(s, 'two')); }
		else if (w === 'lastkey') { const s = add({ ...upATone(0, 'main'), openHats: !has('beat') }); ends.push(cell(s, 0)); }
		shapes.push(w);
	}
	// The intro again, to end on or in the middle, where a song has room for it
	const again = opening.length ? (want === 'outro' || chance(0.45)) : false;
	const last = opening.length ? opening[0]! : null;
	const tail = again && last && !ends.length ? [last] : [];
	const mid2 = again && last && !mids.length && chance(0.5) ? [last] : [];
	if (tail.length || mid2.length) shapes.push('outro');
	const m1 = mids.length > 1 ? [mids[0]!] : [], m2 = mids.length ? [mids[mids.length - 1]!] : mid2;
	const ways: Sec[][] = [
		[...opening, go(V, 0, stop), ...m1, go(second, 1), ...m2, go(V, 1, stop), ...ends, ...(mid2.length ? [] : tail)],
		[...opening, go(V, 0, stop), ...m1, go(second, 1), ...m2, go(T, 1, stop), ...ends],
		[...opening, go(V, 1), ...m1, go(secondT, 1), ...m2, go(T, 1, stop), ...ends, ...tail],
		[...opening, go(V, 0, stop), ...m1, ...m2, go(secondT, 1, stop), ...ends, ...tail],
		[...opening, go(V, 0, stop), ...m1, ...m2, go(secondT, 1, stop), ...ends],
		[...opening, go(V, 1, stop), ...m1, ...m2, go(secondT, 1, stop), ...ends],
	];
	return done(fitting(ways), opens ?? undefined);

	// Build & drop: verse, breakdown, build and drop, twice, with one pattern between or after of its own.
	// (A breakdown's four bars: two, one, and the build)
	function arcs() {
		const kinds1 = introKinds(o.has).filter((k) => k !== 'building' && (!o.kinds || o.kinds.includes(k)));
		const w = want === 'arc' ? 'second' : chance(o.introChance) && kinds1.length ? 'intro' : pick(r, ['second', 'second', 'bridge', 'lastkey', 'interlude'] as const);
		const long = speeds[0]![0]; // how long a chord is held
		const n = Math.min(4, long);
		const rise: Cell[] = [[2, 2], [2, 1], [3, 1]];
		const A: Cell = [0, n], B: Cell = [1, n], AB: Cell[] = n < 4 ? [A, B, A, B] : [A, B]; // (chords of two bars: twice round)
		shapes.push('arc', w === 'second' ? 'verse2' : w);
		if (w === 'intro') { const k = pick(r, kinds1), E = intro(INTROS[k][0]!); return done(joined([[E, n], ...AB, ...rise, A, B, ...rise, A])); }
		if (w === 'lastkey') { const X = add({ ...upATone(0, 'main'), openHats: !has('beat') }); return done(joined([...AB, ...rise, A, B, ...rise, [X, n], [X, n === 4 ? 2 : 1], [X, n === 4 ? 2 : 1]])); }
		const X = w === 'bridge' ? bridge() : w === 'interlude' ? interlude() ?? bridge() : add(fresh(chance(0.5) ? 0 : elsewhere().degree ?? 0, loudest, { role: 'verse2' }));
		return done(joined([...AB, ...rise, A, [X, n], ...rise, A, chance(0.5) ? B : [X, n]]));
	}
	// Repetitive (item 69): long stretches of one chord; the pattern over a second tune on the same bass
	// line, or the drums alone
	function repetitive(): Cell[] {
		const alone = !want && chance(0.3);
		shapes.push(alone ? 'interlude' : 'verse2');
		const X = add(alone ? part(0, 'intro', { keep: ['drums'], role: 'interlude' }) : fresh(0, 'main', { role: 'verse2' }, ['line', 'rhythm', 'response', 'filled', 'over']));
		const rise: Cell[] = [[2, 4], [2, 2], [2, 1], [3, 1]];
		return pick(r, alone
			? [[[X, 4], [1, 8], [0, 8], ...rise, [0, 8], [X, 4], [0, 8]], [[1, 8], [0, 8], [X, 4], [0, 8], ...rise, [0, 8], [1, 4]]] as Cell[][]
			: [[[1, 8], [0, 8], [X, 8], ...rise, [0, 8], [1, 4]], [[0, 8], [1, 4], [X, 8], ...rise, [0, 8], [X, 8], [1, 4]], [[1, 8], [0, 8], ...rise, [0, 8], [X, 8], [1, 4]]] as Cell[][]);
	}
}

const barsOf = (cells: readonly Cell[]) => cells.reduce((n, [, b]) => n + b, 0);
/** n bars of a slot as cells of 8, 4, 2 and 1 */
const split = (slot: number, bars: number): Cell[] =>
	[8, 4, 2, 1].flatMap((k) => { const m = Math.floor(bars / k); bars -= m * k; return Array(m).fill(null).map((): Cell => [slot, k]); });
/** A slot twice running, as one cell where its bars make one (2 and 2: a 4); not over 4 bars */
function joined(cells: readonly Cell[]): Cell[] {
	const out: Cell[] = [];
	for (const [slot, n] of cells) {
		const last = out[out.length - 1];
		if (last && last[0] === slot && last[1] === n && n < 4) last[1] = n * 2;
		else out.push([slot, n]);
	}
	return out;
}
/** The speeds a song's rounds may go at: its first round's, its others', its last's (bars a chord) */
function threeSpeeds(own: SongLayoutRecipe | null): [number, number, number][] {
	if (!own) return [[4, 2, 2], [4, 2, 1], [2, 2, 2], [4, 4, 2]];
	const s = [...new Set(own.speeds.flat().map(Math.abs))].sort((a, b) => b - a);
	const hi = s[0]!, lo = s[s.length - 1]!;
	return [[hi, lo === 1 ? 2 : lo, lo], [hi, hi, lo], [lo === 1 ? 2 : lo, lo === 1 ? 2 : lo, lo], [hi, hi, hi]] as [number, number, number][];
}

/**
 * The song's patterns named in the order they're heard (A first), so no letter has a job of its own.
 * `keep`: the slot the main pattern stays in (the Song dice's: it's yours, where you made it); the
 * others take the letters left, in order.
 */
export function letters(plan: SongPlan, keep: number | null = null): SongPlan {
	const was = plan.main ?? 0;
	const heard = [...new Set(plan.chain.filter((c): c is number => c != null))];
	const order = [...heard, ...plan.parts.flatMap((p, s) => (p && !heard.includes(s) ? [s] : []))];
	const to = new Map<number, number>();
	if (keep != null) to.set(was, keep);
	const free = Array.from({ length: SLOT_COUNT }, (_, s) => s).filter((s) => s !== keep);
	for (const s of order) if (!to.has(s)) to.set(s, free.shift()!);
	const parts: (SongPart | null)[] = Array(SLOT_COUNT).fill(null);
	to.forEach((n, s) => { parts[n] = plan.parts[s] ?? null; });
	return { ...plan, parts, main: to.get(was)!, loop: plan.loop.map((s) => to.get(s) ?? s), chain: plan.chain.map((c) => (c == null ? null : to.get(c)!)) };
}
