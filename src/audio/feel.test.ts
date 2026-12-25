import { describe, expect, it } from 'vitest';
import { feelAmount, feelKind, feltBass, feltDrum, feltDrums, feltSynth, kickPlays, type FeelKind } from './feel';
import { bassNotesForBar, type BassPattern } from './bass';
import { drumHitsForBar, drumRow, DRUM_SLOTS, KIT_IDS } from './drums';

const KINDS: FeelKind[] = ['kick', 'snare', 'hat', 'tom', 'cymbal'];
const STEP_S = 15 / 100; // 100 BPM
const N = 16;
const steps = (on: number[]) => Array.from({ length: N }, (_, i) => on.includes(i));
const dB = (x: number) => 20 * Math.log10(x);
const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
/** Every step of 64 bars, as one kind of drum plays it at `feel` */
const many = (feel: number, kind: FeelKind, more: { vel?: number; ghost?: boolean; stepS?: number } = {}) =>
	Array.from({ length: 64 * N }, (_, i) => {
		const at = { bar: Math.floor(i / N), slot: 1, step: i % N, vel: 1, n: N, stepS: STEP_S, ...more };
		return { ...at, ...feltDrum(feel, kind, at) };
	});

describe('Feel (item 87)', () => {
	it('at Tight every note plays just as its step says', () => {
		for (const kind of KINDS) {
			for (const h of many(0, kind, { vel: 0.4, ghost: true })) expect(h).toMatchObject({ late: 0, gain: 1, cents: 0, length: 1, tone: 0 });
		}
		expect(feltBass(0, 3, 5, STEP_S, false)).toEqual({ late: 0, gain: 1, cents: 0, length: 1, tone: 1 });
		expect(feltSynth(0, 3, 5, STEP_S)).toEqual({ late: 0, gain: 1, cents: 0, length: 1, tone: 1 });
		// The Drums' hits are handed back as they came, the Bass's notes the same as without it
		const rows = [drumRow(N, steps([0, 8])), drumRow(N, steps([4, 12])), drumRow(N), drumRow(N, steps([0, 2, 4, 6]))];
		const hits = drumHitsForBar(rows, [], N, 0, STEP_S, 0.2, 1);
		expect(feltDrums(hits, rows, { amount: 0, kinds: KINDS }, { bar: 1, n: N, stepS: STEP_S })).toBe(hits);
		const p: BassPattern = { steps: steps([0, 3, 10]), pitches: Array(N).fill(55), velocities: Array(N).fill(0.8), accents: steps([3]), slides: steps([]), ties: steps([10]) };
		const plain = bassNotesForBar(p, N, 2, STEP_S, 0.1, 0.9, 1);
		expect(bassNotesForBar(p, N, 2, STEP_S, 0.1, 0.9, 1, (s) => feltBass(0, 1, s, STEP_S, false))).toEqual(plain);
		// Whatever a project says of it: a number from 0 to 1
		expect([undefined, 'x', NaN, -1, 0.4, 7].map(feelAmount)).toEqual([0, 0, 0, 0, 0.4, 1]);
	});

	it('the kick never moves, nor changes its tune, its length or its highs', () => {
		for (const h of many(1, 'kick', { ghost: true })) {
			expect([h.late, h.cents, h.length, h.tone]).toEqual([0, 0, 1, 0]);
			expect(Math.abs(dB(h.gain))).toBeLessThanOrEqual(0.5);
		}
	});

	it('the snare comes a touch late, never early, more the looser it is', () => {
		const loose = many(1, 'snare').map((h) => h.late), half = many(0.5, 'snare').map((h) => h.late);
		expect(Math.min(...loose, ...half)).toBeGreaterThan(0);
		expect(Math.max(...loose)).toBeLessThanOrEqual(0.08 * STEP_S + 1e-12); // (12 ms here)
		expect(mean(loose)).toBeGreaterThan(0.01);
		expect(mean(half) / mean(loose)).toBeLessThan(0.27); // half way it's hardly heard
		// ...and not far in a fast song, whose steps are short
		for (const h of many(1, 'snare', { stepS: 0.06 })) expect(h.late).toBeLessThanOrEqual(0.08 * 0.06 + 1e-12);
	});

	it('the hats are softer between the beats, duller as they soften, and wander round the beat', () => {
		const hats = many(1, 'hat');
		const at = (k: number) => mean(hats.filter((h) => h.step % 4 === k).map((h) => dB(h.gain)));
		expect(at(0)).toBeCloseTo(0, 0);
		expect(at(2)).toBeLessThan(at(0) - 0.8);
		for (const k of [1, 3]) expect(at(k)).toBeLessThan(at(2) - 1.5);
		const tone = (k: number) => mean(hats.filter((h) => h.step % 4 === k).map((h) => h.tone));
		expect(tone(1)).toBeLessThan(tone(0));
		for (const h of hats) { expect(h.tone).toBeLessThanOrEqual(0); expect(h.tone).toBeGreaterThanOrEqual(-4); }
		const late = hats.filter((h) => h.step).map((h) => h.late);
		expect(Math.min(...late)).toBeLessThan(-0.002);
		expect(Math.max(...late)).toBeGreaterThan(0.002);
		expect(Math.max(...late.map(Math.abs))).toBeLessThanOrEqual(0.005);
		expect(Math.abs(mean(late))).toBeLessThan(0.0005);
	});

	it("a bar's first step is never early, whoever plays it", () => {
		for (const kind of KINDS) for (const ghost of [false, true]) {
			for (const h of many(1, kind, { ghost }).filter((x) => x.step === 0)) expect(h.late, kind).toBeGreaterThanOrEqual(0);
		}
		for (let bar = 0; bar < 64; bar++) {
			expect(feltBass(1, bar, 0, STEP_S, false).late).toBeGreaterThanOrEqual(0);
			expect(feltSynth(1, bar, 0, STEP_S).late).toBeGreaterThanOrEqual(0);
		}
	});

	it('is the same every time it is asked, and no two hits quite alike', () => {
		for (const kind of KINDS) expect(many(0.7, kind)).toEqual(many(0.7, kind));
		const same = (x: { gain: number }[]) => x.length - new Set(x.map((h) => h.gain.toFixed(6))).size;
		expect(same(many(1, 'snare'))).toBeLessThan(20); // of 1,024
		const synth = Array.from({ length: 256 }, (_, i) => feltSynth(1, Math.floor(i / N), i % N, STEP_S));
		expect(same(synth)).toBeLessThan(8);
		// ...but close: no louder or softer than a player's hand
		for (const h of [...many(1, 'snare'), ...synth]) expect(Math.abs(dB(h.gain))).toBeLessThanOrEqual(1.5);
	});

	it('the Bass lands with the kick where they share a step', () => {
		const kick = drumRow(N, steps([0, 6, 10]));
		kick.every[10] = '2/2';
		expect([kickPlays(kick, 6, 0), kickPlays(kick, 10, 0), kickPlays(kick, 10, 1), kickPlays(kick, 3, 0), kickPlays(undefined, 0, 0)])
			.toEqual([true, false, true, false, false]);
		const late = (kickOn: boolean) => Array.from({ length: 200 }, (_, i) => feltBass(1, i, 1 + (i % 15), STEP_S, kickOn).late);
		expect(new Set(late(true))).toEqual(new Set([0]));
		expect(Math.max(...late(false).map(Math.abs))).toBeGreaterThan(0.002);
		expect(Math.max(...late(false).map(Math.abs))).toBeLessThanOrEqual(0.004);
	});

	it("a tied or slid Bass note moves whole: its hold and its slides with it", () => {
		const p: BassPattern = { steps: steps([2, 4]), pitches: Array.from({ length: N }, (_, i) => (i === 4 ? 82.4 : 55)), velocities: Array(N).fill(0.8),
			accents: steps([]), slides: steps([2]), ties: steps([]) };
		const [plain] = bassNotesForBar(p, N, 0, STEP_S, 0, 1), [felt] = bassNotesForBar(p, N, 0, STEP_S, 0, 1, 0, () => ({ late: 0.003, gain: 0.9, tone: 1.02 }));
		expect(felt!.time - plain!.time).toBeCloseTo(0.003, 9);
		expect(felt!.holdUntil! - plain!.holdUntil!).toBeCloseTo(0.003, 9);
		expect(felt!.glides!.map((g, i) => +(g.time - plain!.glides![i]!.time).toFixed(9))).toEqual(plain!.glides!.map(() => 0.003));
		expect([felt!.amp, felt!.tone]).toEqual([plain!.amp * 0.9, 1.02]);
	});

	it("a step's repeats move together, in time order", () => {
		const hats = drumRow(N, steps([3, 4]));
		hats.repeats[3] = 4;
		const rows = [drumRow(N), drumRow(N, steps([4])), drumRow(N), hats];
		const plain = drumHitsForBar(rows, [], N, 0, STEP_S, 0, 5);
		const felt = feltDrums(plain, rows, { amount: 1, kinds: ['kick', 'snare', 'tom', 'hat'] }, { bar: 5, n: N, stepS: STEP_S });
		expect(felt).toHaveLength(plain.length);
		expect(felt.map((h) => h.time)).toEqual([...felt.map((h) => h.time)].sort((a, b) => a - b));
		const of = (x: typeof plain) => x.filter((h) => h.slot === 3 && h.step === 3).map((h) => h.time);
		const moved = of(felt).map((t, i) => +(t - of(plain)[i]!).toFixed(9));
		expect(new Set(moved).size).toBe(1);
		expect(moved[0]).not.toBe(0);
	});

	it("knows each of the kit's sounds, a rim in the snare's slot as a snare, a kept sound by its slot", () => {
		const kinds = Object.fromEntries(KIT_IDS.map((id) => [id, feelKind(`kit:${id}`, 3)]));
		expect(Object.entries(kinds).filter(([, k]) => k === 'kick').map(([id]) => id)).toEqual(['kick', 'sub', 'subclick', 'round']);
		expect(Object.entries(kinds).filter(([, k]) => k === 'snare').map(([id]) => id)).toEqual(['snare', 'clap', 'pang', 'crack']);
		expect(Object.entries(kinds).filter(([, k]) => k === 'cymbal').map(([id]) => id)).toEqual(['crash', 'china', 'sizzle']);
		expect(kinds.tom).toBe('tom');
		expect(KIT_IDS.map((id) => feelKind(`kit:${id}`, 0))).toEqual(KIT_IDS.map((id) => kinds[id])); // each named: none by its slot
		expect([feelKind('kit:rim', 1), feelKind('kit:rim', 2)]).toEqual(['snare', 'hat']);
		expect(Array.from({ length: DRUM_SLOTS }, (_, s) => feelKind('kept:1', s))).toEqual(['kick', 'snare', 'tom', 'hat']);
	});
});
