import { describe, expect, it } from 'vitest';
import { drumRow, type DrumRow } from './drums';
import { drummerBar, type DrummerHit, type DrummerPlay } from './drummer';
import { SOLOS } from './solo';
import { RECORDED_TAKES } from './drummerTakes';
import { DRUMMER_STYLES, SOLO_BARS, SOLO_WAYS, drummerDefaults, noSolos, rolledDrummer, setDrummerStyle, soloBarIn, solosFrom, type DrummerStyle, type SoloWay } from '../lib/machines/drummer';
import { chainFrom, repeatsFrom, rhythmOf, bassOf, drumRowsOf, slotFromLane, songPhrases, soloSongBars, driftOf, type PatternSlot } from '../lib/patterns/slots';
import { crashCells, makeSong, part, partPlates, placeName, remakePart, rollSong, slotPartsFrom, slotPartsSaved, slotParts, songNames, type SongContext, type SongPlan } from '../lib/patterns/song';
import { letters } from '../lib/patterns/arrange';
import { seededRandom } from '../lib/random';

// Drum solos (item 113)
const row = (on: number[]): DrumRow => { const r = drumRow(16); for (const i of on) r.steps[i] = true; return r; };
const BEAT = [row([0, 10]), row([4, 12]), row([3]), row([0, 2, 4, 6, 8, 10, 12, 14])];
const as = (style: DrummerStyle): DrummerPlay => { const d = drummerDefaults(); setDrummerStyle(d, style); return d; };
const S = .16;
const bar = (b: number, way: SoloWay, more: { style?: DrummerStyle; rows?: DrumRow[]; muted?: boolean[]; s?: number; n?: number } = {}) => {
	const s = more.s ?? S;
	return drummerBar(more.rows ?? BEAT, more.muted ?? [false, false, false, false], more.n ?? 16, b * 16 * s, s, 0, b, as(more.style ?? 'lazy'), null, { way, bar: b });
};
const names = (hits: DrummerHit[]) => hits.map((h) => `${h.drum} ${h.step}`);

describe('What the drummer plays in a solo', () => {
	it('is four bars written by hand, each another, played in place of the beat, the same each time', () => {
		for (const way of SOLO_WAYS) {
			expect(SOLOS[way]).toHaveLength(SOLO_BARS);
			for (const style of DRUMMER_STYLES) for (let b = 0; b < SOLO_BARS; b++) {
				const x = bar(b, way, { style });
				expect(names(x).sort()).toEqual(SOLOS[way][b]!.map(([s, d]) => `${d} ${s}`).sort());
				expect(x.every((h) => h.added && h.vel > 0 && h.vel <= 1 && h.time >= b * 16 * S - .0021)).toBe(true);
				expect(x.map((h) => h.time)).toEqual(x.map((h) => h.time).sort((a, c) => a - c));
				expect(x).toEqual(bar(b, way, { style }));
			}
			expect(new Set([0, 1, 2, 3].map((b) => names(bar(b, way)).join())).size).toBe(4);
		}
	});
	it('every hit one its kit has, on a step of the bar', () => {
		for (const way of SOLO_WAYS) for (const [step, drum, vel] of SOLOS[way].flat()) {
			expect(Object.keys(RECORDED_TAKES)).toContain(drum);
			expect([step >= 0 && step < 16, vel > 0 && vel <= 1]).toEqual([true, true]);
		}
	});
	it('a fast song leaves out the hits between two steps', () => {
		expect(bar(3, 'round', { s: .09 }).every((h) => h.step % 1 === 0)).toBe(true);
		expect(bar(3, 'round').some((h) => h.step % 1 > 0)).toBe(true);
	});
	it('a muted slot leaves its drums out; a pattern of another length plays its own beat', () => {
		expect(bar(0, 'open', { muted: [true, false, false, false] }).some((h) => h.drum === 'kick')).toBe(false);
		expect(bar(3, 'open', { muted: [false, true, false, false] }).every((h) => !['snare', 'tom', 'hitom'].includes(h.drum))).toBe(true);
		expect(bar(1, 'open', { rows: [0, 1, 2, 3].map(() => drumRow(12)), n: 12 })).toEqual([]);
	});
});

describe('Which bar of it a bar is', () => {
	it("a cell's last is the solo's last, so a shorter one has its end", () => {
		const of = (n: number) => Array.from({ length: n }, (_, k) => soloBarIn(n, k));
		expect([of(1), of(2), of(4), of(8)]).toEqual([[3], [2, 3], [0, 1, 2, 3], [0, 1, 2, 3, 0, 1, 2, 3]]);
	});
	it("in a song: its pattern's cells alone; the drummer's eight starts again after it", () => {
		const chain = chainFrom([0, 1, 2, 1]), repeats = repeatsFrom([2, 4, 2, 1]), solos = solosFrom([null, 'open', null, null, null, null], 6);
		expect(soloSongBars(chain, repeats, solos).map((x) => (x ? x.way[0]! + x.bar : '-')).join(' ')).toBe('- - o0 o1 o2 o3 - - o3');
		expect(songPhrases(chainFrom([0, 1, 0, 0]), repeatsFrom([4, 4, 4, 4]), solos).join('')).toBe('0123012301234567');
		expect(songPhrases(chainFrom([0, 1, 0, 0]), repeatsFrom([4, 4, 4, 4])).join('')).toBe('0123456701234567');
	});
	it('checks the saved ones', () => {
		expect(solosFrom(['open', 'round', 'loud', 3, null], 6)).toEqual(['open', 'round', null, null, null, null]);
		expect([solosFrom(undefined, 6), solosFrom('open', 6)]).toEqual([noSolos(6), noSolos(6)]);
	});
});

describe('A drum solo in a rolled song', () => {
	const N = 16, on = (...k: number[]) => Array.from({ length: N }, (_, i) => k.includes(i));
	const source = (): PatternSlot => slotFromLane(
		{ steps: on(0, 4, 8, 12), velocities: Array(N).fill(1), pitches: Array(N).fill(220), ratchets: Array(N).fill(1), repeatNotes: Array(N).fill('same'), waveforms: Array(N).fill('organ') }, 220,
		{ steps: on(0, 8), velocities: Array(N).fill(.9), pitches: Array(N).fill(55), accents: Array(N).fill(false), slides: Array(N).fill(false), ties: Array(N).fill(false) },
		BEAT, Array(N).fill(true), { pulseMode: 'off', pulseDepth: 0 } as any);
	const ctx: SongContext = { root: 'A', scale: 'naturalMinor', n: N, padRange: [100, 2000], drumKinds: ['kick', 'snare', 'perc', 'hat'], tempo: 90, drifting: true,
		bass: { wave: 'saw', sub: .5, cutoff: 320, resonance: .5, envAmount: 1, decayMs: 260, accent: .6, slideMs: 60 } };
	const roll = (seed: number, more = {}) => letters(rollSong('naturalMinor', seededRandom(seed), { drifting: true, changing: true, arrange: true, ...more } as any));

	it('in about one song in three of a kind that has them, and in no other: four bars, the main part after it, and the song stops for nothing else', () => {
		let n = 0;
		const ways = new Set<number>(), SONGS = 1200;
		for (let seed = 1; seed <= SONGS; seed++) {
			expect(roll(seed).parts.some((p) => p?.energy === 'solo')).toBe(false);
			const p = roll(seed, { solos: SOLO_WAYS, forms: ['four', 'two', 'minorloop'] }), s = p.parts.findIndex((x) => x?.energy === 'solo');
			if (s < 0) continue;
			n++;
			ways.add(p.parts[s]!.how!);
			const at = p.chain.indexOf(s);
			expect([p.chain.lastIndexOf(s), p.repeats[at], p.parts[p.chain[at + 1]!]!.energy], `seed ${seed}`).toEqual([at, SOLO_BARS, 'main']);
			expect(at).toBeGreaterThan(2);
			expect(p.parts.some((x) => x?.role === 'break' || x?.role === 'interlude')).toBe(false);
			expect(p.parts[s]!.changes).toBeUndefined();
			// The crash as the song comes back
			expect(crashCells(p.chain, p.parts)[at + 1]).toBe(true);
			expect(crashCells(p.chain, p.parts).filter(Boolean)).toHaveLength(1);
		}
		expect(n / SONGS).toBeGreaterThan(.28);
		expect(n / SONGS).toBeLessThan(.39);
		expect([...ways].sort()).toEqual([0, 1]);
		for (let seed = 1; seed <= 300; seed++) for (const x of roll(seed, { solos: ['open'], forms: ['four'] }).parts) if (x?.energy === 'solo') expect(x.how).toBe(0);
	});
	it('is a pattern of its own: the main one\'s drums, without slot 3\'s, and with its bass or alone', () => {
		const made = (how: number) => {
			const p = { form: 'four', minor: true, parts: [part(0, 'main'), part(0, 'solo', { how }), null, null, null, null], loop: [0], chain: chainFrom([0, 1]), repeats: repeatsFrom([4, 4]) } as unknown as SongPlan;
			return { p, slot: makeSong(source(), p, ctx)[1]! };
		};
		for (const how of [0, 1]) {
			const { p, slot } = made(how), rows = drumRowsOf(slot, N);
			expect(rhythmOf(slot)!.steps.some(Boolean)).toBe(false);
			expect(rhythmOf(slot)!.waveforms![0]).toBe('organ'); // (its pads are still the sound's)
			expect(!!bassOf(slot)?.steps.some(Boolean)).toBe(!how);
			expect(rows.map((r) => r.steps.filter(Boolean).length)).toEqual([2, 2, 0, 8]); // the beat, for the machine
			expect(driftOf(slot)!.pulseMode).toBe('off');
			expect(partPlates(p.parts[1], 'A', 'naturalMinor').some(Boolean)).toBe(false);
			expect(songNames(p, 'A', 'naturalMinor').chords).toHaveLength(1);
		}
	});
	it('is saved with its place, which names it; the pattern die gives the other one', () => {
		const p = part(0, 'solo', { how: 1 });
		expect(placeName(p)).toBe('drum solo');
		expect(slotPartsFrom(slotPartsSaved(slotParts({ parts: [part(0, 'main'), p, null, null, null, null] } as any)))[1]).toMatchObject({ energy: 'solo', how: 1 });
		expect(remakePart(p, seededRandom(1))).toMatchObject({ energy: 'solo', how: 0 });
		expect(remakePart(part(0, 'solo', { how: 0 }), seededRandom(1)).how).toBe(1);
	});
	it("a kind's drummer has its own Level", () => {
		expect(rolledDrummer({ style: 'heavy', kit: 'recorded', level: .14 }).parts.map((x) => x.level)).toEqual([.14, .14, .14]);
		expect(rolledDrummer({ style: 'heavy', kit: 'recorded' }).parts[0]!.level).toBe(.7);
	});
});
