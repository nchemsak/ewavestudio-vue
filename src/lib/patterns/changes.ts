// src/lib/patterns/changes.ts
// Songs that keep changing (the plan's item 82; the maintainer: "it could be the addition of
// another sound while keeping the same melody (layering), a slight change to the drum beat, a
// drum fill"): small changes on some of a pattern's bars as it repeats. They are steps that play
// in some bars only (Every): bar 2 of 2, bar 4 of 4, the last two of 4 ('3-4/4'), all but the 4th
// ('1-3/4'), so they show on the pads and can be edited. Pure (no Vue), unit-tested. Three kinds,
// all picked by ear (scripts/audition-changes/):
// - beat: the drums. Every second bar a small one (an extra kick, an open hat, two soft snares);
//   every fourth a bigger one (a snare or tom fill, a hat roll, or the beat stopping for a
//   moment), but where the pattern has a fill already.
// - layer: something more in bars 3 and 4, the melody as it is: a Drums slot that was (nearly)
//   silent, sixteenths between the hats, the hats held back until then, the Synth's notes echoed
//   an octave up, the Bass's root popping an octave up.
// - ending: the melody's last note or two. Every second bar a soft note more; every fourth the
//   last note swapped for a short run into the next phrase, on the chord's notes.
// Roll a song's (song.ts, rollSong()'s `changing`); docs/patterns.md, "Songs that keep changing".
import { copyDrumRow, everyUsed, type DrumEvery, type DrumRow } from '../../audio/drums';
import { BASS_MAX_HZ } from '../../audio/bass';
import { foldIntoRange } from '../melody/theory';
import { asLoud, hzAt, loudness, near, scaleIndex, type PartKey } from './parts';
import type { DrumKind, Energy } from './song';
import { bassOf, drumRowsOf, drumsTrackFrom, rhythmOf, type BassTrack, type PatternSlot, type RhythmTrack } from './slots';
import type { Rng } from './random';

const pick = <T,>(r: Rng, list: readonly T[]) => list[Math.min(list.length - 1, Math.floor(r() * list.length))]!;
const r05 = (v: number) => Math.round(v * 20) / 20;
const lit = (steps: readonly boolean[]) => steps.flatMap((on, i) => (on ? [i] : []));
const mean = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);

/** (saved, in a slot's place: never rename one) */
export const CHANGE_KINDS = ['beat', 'layer', 'ending'] as const;
export type ChangeKind = typeof CHANGE_KINDS[number];
export type ChangeRoles = { kick: number; snare: number; hat: number; open: number };
export type ChangeCtx = { n: number; kinds: readonly (DrumKind | null)[]; roles: ChangeRoles; key: PartKey;
	fill?: boolean; // the pattern ends in a fill already (a D's), so no bigger beat change
	first?: boolean }; // the song's main pattern: its hats may wait for bar 3

/** What changes in a part, by its energy: one or two kinds in a full one, a layer sometimes in a
 * quiet one, nothing in a build or a drop */
export function rollChanges(energy: Energy, r: Rng): ChangeKind[] {
	if (energy === 'build' || energy === 'drop' || energy === 'break' || energy === 'ending') return [];
	const kinds = ([['beat', 0.8], ['layer', 0.7], ['ending', 0.35]] as const).filter(([, c]) => r() < c).map(([k]) => k);
	if (energy !== 'main' && energy !== 'answer' && energy !== 'lift') return kinds.filter((k) => k === 'layer');
	return kinds.length > 2 ? [kinds[0]!, kinds[1 + Math.floor(r() * 2)]!] : kinds.length ? kinds : ['beat'];
}

/** A lane keeps its Every only while a step uses it, as a saved one does (slots.ts) */
function tidy<T extends { every?: DrumEvery[] }>(t: T): T {
	if (!everyUsed(t.every)) delete t.every;
	return t;
}

/** What a change writes on the hits it adds */
const ONLY: DrumEvery[] = ['2/2', '4/4', '3-4/4'];
/** A slot without what plays in some of its bars only, for making another part from it (the
 * pattern die): what a change added is off, and what one held back (the kick and hats a fill
 * stops, the hats that wait for bar 3; `hat` their Drums slot) plays every bar. A lane whose
 * hits take turns, one bar and the other (Drill's snare: '1/2' and '2/2'), keeps both: that's
 * the pattern itself, as no change writes a '1/2' */
export function withoutChanges(slot: PatternSlot, hat: number): PatternSlot {
	const clean = <T extends { steps: boolean[]; every?: DrumEvery[] }>(t: T, waited = false): T => {
		if (!t.every) return t;
		const turns = t.steps.some((on, i) => on && t.every![i] === '1/2');
		const only = turns ? ONLY.slice(1) : ONLY;
		return tidy({
			...t, steps: t.steps.map((on, i) => on && ((waited && t.every![i] === '3-4/4') || !only.includes(t.every![i]!))),
			every: t.every.map((e) => (e === '1-3/4' || only.includes(e) ? 'all' : e)),
		});
	};
	return {
		tracks: slot.tracks.map((t) => {
			if (t.machine === 'rhythm' || t.machine === 'bass') return clean(t);
			if (t.machine !== 'drums') return t;
			const rows = drumRowsOf(slot, t.rows[0]?.steps.length ?? 16);
			const hats = rows[hat], at = hats ? lit(hats.steps) : [];
			const waited = at.length > 0 && at.every((i) => ONLY.includes(hats!.every[i]!)); // none plays every bar: they were held back
			return drumsTrackFrom(rows.map((d) => clean(d, waited)));
		}),
	};
}

/** The changes of these kinds made in a slot (a copy) */
export function changeSlot(slot: PatternSlot, want: readonly ChangeKind[], ctx: ChangeCtx, r: Rng): PatternSlot {
	const rhythm0 = rhythmOf(slot), bass0 = bassOf(slot);
	const n = ctx.n;
	const all = (): DrumEvery[] => Array(n).fill('all');
	const rhythm: RhythmTrack | null = rhythm0 ? JSON.parse(JSON.stringify(rhythm0)) : null;
	const bass: BassTrack | null = bass0 ? JSON.parse(JSON.stringify(bass0)) : null;
	if (rhythm) rhythm.every ??= all();
	if (bass) bass.every ??= all();
	const drums = slot.tracks.some((t) => t.machine === 'drums') ? drumRowsOf(slot, n).map(copyDrumRow) : null;
	const c: Work = { rhythm, bass, drums: drums?.some((x) => x.steps.some(Boolean)) ? drums : null, ctx, r };
	if (want.includes('layer')) layer(c);
	if (want.includes('ending')) ending(c);
	if (want.includes('beat')) beat(c);
	return {
		tracks: slot.tracks.map((t) => (t.machine === 'rhythm' && rhythm ? tidy(rhythm) : t.machine === 'bass' && bass ? tidy(bass)
			: t.machine === 'drums' && c.drums ? drumsTrackFrom(c.drums) : t)),
	};
}

type Work = { rhythm: RhythmTrack | null; bass: BassTrack | null; drums: DrumRow[] | null; ctx: ChangeCtx; r: Rng };
type Way = () => boolean;
/** The first way that has something to do, in a random order (weights by repeating one) */
function oneOf(c: Work, ways: Way[]): boolean {
	const left = [...ways];
	while (left.length) {
		const w = pick(c.r, left);
		if (w()) return true;
		for (let i = left.length - 1; i >= 0; i--) if (left[i] === w) left.splice(i, 1);
	}
	return false;
}

/** Every Drums slot that keeps the time: hats, shakers, open hats */
const hatRows = (ctx: ChangeCtx) => ctx.kinds.flatMap((k, i) => ((k === 'hat' || k === 'open') && i !== ctx.roles.kick && i !== ctx.roles.snare ? [i] : []));

// The beat START

/** A drum hit on a free step, on some bars only */
function hit(c: Work, row: number, i: number, vel: number, every: DrumEvery, repeats = 1): boolean {
	const d = c.drums?.[row];
	if (!d || i < 0 || i >= c.ctx.n || d.steps[i]) return false;
	d.steps[i] = true; d.velocities[i] = r05(vel); d.repeats[i] = repeats; d.chances[i] = 100; d.every[i] = every; d.ghosts[i] = false;
	return true;
}
const rowVel = (d: DrumRow | undefined, or = 0.8) => (d && lit(d.steps).length ? Math.max(...lit(d.steps).map((i) => d.velocities[i]!)) : or);

function beat(c: Work) {
	const { drums, r, ctx } = c;
	if (!drums) return;
	const { kick, snare, hat, open } = ctx.roles;
	const free = (row: number, i: number) => !!drums[row] && !drums[row]!.steps[i];
	// Every second bar: something small
	const pickup: Way = () => {
		const at = [10, 14, 7, 11, 3, 6].filter((i) => free(kick, i) && !drums[snare]?.steps[i] && !drums[kick]!.steps[i - 1] && !drums[kick]!.steps[i + 1]);
		return at.length > 0 && lit(drums[kick]!.steps).length > 0 && hit(c, kick, pick(r, at.slice(0, 3)), rowVel(drums[kick]) * 0.8, '2/2');
	};
	oneOf(c, [pickup, pickup,
		() => open >= 0 && free(open, 14) && lit(drums[open]!.steps).length < 4 && hit(c, open, 14, 0.6, '2/2'),
		() => {
			const pair = [[7, 9], [6, 7], [9, 10], [15]].filter((p) => p.every((i) => free(snare, i)));
			if (!pair.length || !lit(drums[snare]!.steps).length) return false;
			pick(r, pair).forEach((i) => hit(c, snare, i, rowVel(drums[snare]) * 0.6, '2/2'));
			return true;
		},
	]);
	if (ctx.fill) return;
	// Every fourth: something bigger, on the last beat
	const perc = ctx.kinds.findIndex((k, i) => k === 'perc' && i !== kick && i !== snare);
	const stop: Way = () => {
		let any = false;
		// The last beat, or the bar's second half where the kick isn't in the last beat to be missed
		const last = lit(drums[kick]?.steps ?? []).some((i) => i >= 12);
		if (!last && !lit(drums[kick]?.steps ?? []).some((i) => i >= 8)) return false;
		for (const row of new Set([kick, hat, open, ...hatRows(ctx)])) {
			const d = drums[row];
			if (!d || row === snare) continue;
			for (let i = last ? 12 : 8; i < ctx.n; i++) if (d.steps[i] && d.every[i] === 'all') { d.every[i] = '1-3/4'; any = true; }
		}
		return any;
	};
	const snares: Way = () => {
		const at = [12, 13, 14, 15].filter((i) => free(snare, i));
		if (at.length < 2 || !lit(drums[snare]!.steps).length) return false;
		const v = rowVel(drums[snare]);
		at.slice(-3).forEach((i, k, l) => hit(c, snare, i, v * (0.55 + (0.4 * (k + 1)) / l.length), '4/4', k === l.length - 1 ? 2 : 1));
		return true;
	};
	const toms: Way = () => {
		if (perc < 0) return false;
		const at = [10, 11, 13, 14, 15].filter((i) => free(perc, i));
		if (at.length < 3) return false;
		at.slice(-4).forEach((i, k) => hit(c, perc, i, 0.7 + 0.08 * k, '4/4'));
		return true;
	};
	const roll: Way = () => {
		const i = [15, 13, 11].find((x) => free(hat, x));
		return i != null && lit(drums[hat]?.steps ?? []).length > 0 && hit(c, hat, i, rowVel(drums[hat]) * 0.7, '4/4', 3);
	};
	oneOf(c, [snares, snares, stop, stop, toms, toms, roll]);
}

// The beat END

// Layers START

const PERC = [[3, 6, 11, 14], [2, 5, 10, 13], [3, 7, 10, 14], [6, 7, 14, 15]];
function layer(c: Work) {
	const { drums, rhythm, bass, r, ctx } = c;
	const L: DrumEvery = '3-4/4';
	const drumWays: Way[] = [], noteWays: Way[] = [];
	if (drums) {
		const { kick, snare, hat } = ctx.roles;
		// A Drums slot with nothing (or next to nothing) to do comes in
		ctx.kinds.forEach((k, row) => {
			const d = drums[row];
			if (!d || row === kick || row === snare || row === hat || lit(d.steps).length > 3) return;
			const put = (at: readonly number[], vel: (i: number) => number): Way => () => at.filter((i) => hit(c, row, i, vel(i), L)).length >= 2;
			const w = k === 'open' ? put([2, 6, 10, 14], () => 0.55)
				: k === 'hat' ? put(Array.from({ length: ctx.n }, (_, i) => i), (i) => (i % 4 === 2 ? 0.6 : i % 2 ? 0.35 : 0.45))
				: k === 'perc' ? put(pick(r, PERC), (i) => (i % 2 ? 0.6 : 0.7)) : null;
			if (w) drumWays.push(w, w, w);
		});
		const h = drums[hat];
		const hats = h ? lit(h.steps) : [];
		if (h && hat !== kick && hat !== snare) {
			drumWays.push(() => {
				if (hats.length < 3 || hats.length > 10) return false;
				const v = rowVel(h) * 0.7;
				const at = Array.from({ length: ctx.n }, (_, i) => i).filter((i) => i % 2 && !h.steps[i]);
				at.forEach((i) => hit(c, hat, i, v, L));
				return at.length >= 4;
			});
			// The hats wait for bar 3 (the main pattern's, where the beat goes on without them)
			if (ctx.first && hats.length >= 4 && lit(drums[snare]?.steps ?? []).length) drumWays.push(() => {
				for (const row of new Set([hat, ...hatRows(ctx)])) { const d = drums[row]!; lit(d.steps).forEach((i) => { if (d.every[i] === 'all') d.every[i] = L; }); }
				return true;
			});
		}
	}
	if (rhythm && lit(rhythm.steps).length) noteWays.push(() => {
		// Each note again an octave up, three sixteenths later, softer, where there's room
		const hits = lit(rhythm.steps);
		const loud = loudness(rhythm), v = Math.max(asLoud(0.15, loud), near(mean(hits.map((i) => rhythm.velocities[i]!)) * 0.75, loud));
		let added = 0;
		for (const i of hits) {
			const to = [i + 3, i + 2].find((x) => x < ctx.n && !rhythm.steps[x] && !hits.includes(x));
			if (to == null || added >= 4) continue;
			const hz = rhythm.pitches[i]! * 2;
			if (hz > ctx.key.max) continue;
			rhythm.steps[to] = true; rhythm.velocities[to] = v; rhythm.pitches[to] = hz; rhythm.ratchets[to] = 1; rhythm.repeatNotes[to] = 'same';
			rhythm.accents[to] = false; rhythm.slides[to] = false; rhythm.every![to] = L;
			if (rhythm.waveforms) rhythm.waveforms[to] = rhythm.waveforms[i]!;
			if (rhythm.noise) rhythm.noise[to] = false;
			added++;
		}
		return added >= 2;
	});
	if (bass && lit(bass.steps).length) noteWays.push(() => {
		const hits = lit(bass.steps);
		const v = near(mean(hits.map((i) => bass.velocities[i]!)) * 0.8, loudness(bass));
		const at = [6, 14, 3, 11, 10, 2].filter((i) => !bass.steps[i] && !bass.ties[i - 1] && !bass.slides[i - 1]).slice(0, 2);
		if (at.length < 2) return false;
		for (const i of at) {
			const from = hits.filter((x) => x < i).pop() ?? hits[0]!;
			const hz = bass.pitches[from]! * 2;
			if (hz > BASS_MAX_HZ) return false;
			bass.steps[i] = true; bass.velocities[i] = v; bass.pitches[i] = hz; bass.accents[i] = false; bass.slides[i] = false; bass.ties[i] = false; bass.every![i] = L;
		}
		return true;
	});
	const drum = drumWays.length > 0 && oneOf(c, drumWays);
	if (noteWays.length && (!drum || r() < 0.5)) oneOf(c, noteWays);
}

// Layers END

// Endings START

function ending(c: Work) {
	const { rhythm: t, ctx, r } = c;
	if (!t || t.every!.includes('4/4')) return; // a turn already (a style's)
	const hits = lit(t.steps);
	const { rootPc, steps, chord, min, max } = ctx.key;
	const last = hits[hits.length - 1];
	if (last == null || hits.length < 2) return;
	const v = mean(hits.map((i) => t.velocities[i]!)), loud = loudness(t);
	const inChord = (at: number) => chord.includes((((rootPc + steps[((at % steps.length) + steps.length) % steps.length]!) % 12) + 12) % 12);
	const from = scaleIndex(t.pitches[last]!, rootPc, steps).at;
	const put = (i: number, at: number, vel: number, every: DrumEvery) => {
		t.steps[i] = true; t.velocities[i] = near(vel, loud); t.pitches[i] = foldIntoRange(hzAt(at, rootPc, steps), min, max); t.ratchets[i] = 1; t.repeatNotes[i] = 'same';
		t.accents[i] = false; t.slides[i] = false; t.every![i] = every;
		if (t.waveforms) t.waveforms[i] = t.waveforms[last]!;
		if (t.noise) t.noise[i] = false;
	};
	const open = Array.from({ length: ctx.n }, (_, i) => i).filter((i) => i >= 10 && !t.steps[i] && !t.slides[i - 1]);
	// Every second bar: a soft note after the last, the chord's next one up or down (or the same again)
	const small = open.filter((i) => i > last || i === 15).concat(open.filter((i) => i < last));
	if (small.length >= 3) { const way = r() < 0.5 ? 1 : -1; let to = from; if (r() < 0.75) do to += way; while (!inChord(to)); put(small[0]!, to, v * 0.65, '2/2'); }
	// Every fourth: the last note out, a run up or down onto the chord in its place
	const run = open.filter((i) => !t.steps[i] && i >= 12);
	if (!run.length) return;
	if (t.every![last] === 'all' && last >= 12 && hits.length > 2) t.every![last] = '1-3/4';
	const dir = r() < 0.65 ? 1 : -1;
	let at = from;
	run.slice(-3).forEach((i) => {
		do at += dir; while (!inChord(at));
		put(i, at, v * 0.95, '4/4');
	});
}

// Endings END
