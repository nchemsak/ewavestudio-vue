import { describe, it, expect } from 'vitest';
import { changeSlot, rollChanges, withoutChanges, type ChangeCtx, type ChangeKind } from './changes';
import { bassOf, drumRowsOf, drumsTrackFrom, rhythmOf, slotFromLane, type PatternSlot } from './slots';
import { partKey } from './parts';
import { drumRow, everyPlays, type DrumRow } from '../../audio/drums';
import { SCALES, freqToMidiExact, midiToFreq } from '../melody/theory';
import { seededRandom } from '../random';

const N = 16;
const at = (...on: number[]) => Array.from({ length: N }, (_, i) => on.includes(i));
// A minor: the Synth on A C E A, the bass on 1 and 9, kick, snare, an empty open hat, eighth hats
function source(rows?: DrumRow[]): PatternSlot {
	const lane = {
		steps: at(0, 4, 8, 12), velocities: Array(N).fill(0.8), pitches: Array.from({ length: N }, (_, i) => midiToFreq([57, 60, 64, 57][Math.floor(i / 4)]!)),
		ratchets: Array(N).fill(1), repeatNotes: Array(N).fill('same'), waveforms: Array(N).fill('sawtooth'),
	};
	const bass = { steps: at(0, 8), velocities: Array(N).fill(0.9), pitches: Array(N).fill(55), accents: Array(N).fill(false), slides: Array(N).fill(false), ties: Array(N).fill(false) };
	return slotFromLane(lane, 220, bass, rows ?? [drumRow(N, at(0, 8, 14)), drumRow(N, at(4, 12)), drumRow(N), drumRow(N, at(0, 2, 4, 6, 8, 10, 12, 14), Array(N).fill(0.6))], Array(N).fill(true));
}
const ctx = (more: Partial<ChangeCtx> = {}): ChangeCtx => ({
	n: N, kinds: ['kick', 'snare', 'open', 'hat'], roles: { kick: 0, snare: 1, hat: 3, open: 2 },
	key: partKey('A', SCALES.naturalMinor, [9, 0, 4], 100, 2000), ...more,
});
/** What plays in bar `b` (0–3), as text: each lane's steps, with the Synth's and Bass's notes */
function bar(s: PatternSlot, b: number): string {
	const plays = (t: { steps: boolean[]; every?: string[] }) => t.steps.map((on, i) => on && everyPlays(t.every?.[i], b));
	const notes = (t: { steps: boolean[]; every?: string[]; pitches: number[] }) => plays(t).map((on, i) => (on ? Math.round(freqToMidiExact(t.pitches[i]!)) : '.')).join(' ');
	return [notes(rhythmOf(s)!), notes(bassOf(s)!), ...drumRowsOf(s, N).map((r) => plays(r).map((on) => (on ? 'x' : '.')).join(''))].join('\n');
}
const synth = (s: PatternSlot, b: number) => bar(s, b).split('\n')[0]!;
const change = (kinds: ChangeKind[], seed: number, c = ctx(), a = source()) => changeSlot(a, kinds, c, seededRandom(seed));
const seeds = Array.from({ length: 200 }, (_, i) => i + 1);

describe('changes as a pattern repeats (item 82)', () => {
	it('beat: bar 1 as it was, a small change on bar 2, a bigger one on bar 4, the melody and the bass untouched', () => {
		const ways = new Set<string>();
		for (const seed of seeds) {
			const s = change(['beat'], seed), a = source();
			expect(bar(s, 0)).toBe(bar(a, 0));
			expect(bar(s, 2)).toBe(bar(a, 2)); // bar 3 as bar 1
			expect(bar(s, 1)).not.toBe(bar(a, 1));
			expect(bar(s, 3)).not.toBe(bar(s, 1));
			for (let b = 0; b < 4; b++) expect(bar(s, b).split('\n').slice(0, 2)).toEqual(bar(a, b).split('\n').slice(0, 2));
			// the snare's backbeat stays, whatever stops
			for (let b = 0; b < 4; b++) expect(bar(s, b).split('\n')[3]![4]).toBe('x');
			ways.add(bar(s, 3));
		}
		expect(ways.size).toBeGreaterThan(6);
	});
	it('beat: only the small change where the pattern has a fill', () => {
		for (const seed of seeds) {
			const s = change(['beat'], seed, ctx({ fill: true }));
			expect(bar(s, 3)).toBe(bar(s, 1));
			expect(bar(s, 1)).not.toBe(bar(s, 0));
		}
	});
	it('layer: more in bars 3 and 4, the melody\'s own notes in every bar', () => {
		for (const seed of seeds) {
			const s = change(['layer'], seed), a = source();
			expect(bar(s, 1)).toBe(bar(s, 0));
			expect(bar(s, 3)).toBe(bar(s, 2));
			expect(bar(s, 2)).not.toBe(bar(s, 0));
			const own = synth(a, 0).split(' ');
			for (let b = 0; b < 4; b++) own.forEach((x, i) => { if (x !== '.') expect(synth(s, b).split(' ')[i]).toBe(x); });
		}
	});
	it('layer: the main pattern\'s hats may wait for bar 3, every row of them together', () => {
		const rows = () => [drumRow(N, at(0, 8)), drumRow(N, at(4, 12)), drumRow(N, at(1, 3, 5, 7, 9, 11, 13, 15), Array(N).fill(0.4)), drumRow(N, at(0, 2, 4, 6, 8, 10, 12, 14), Array(N).fill(0.6))];
		let waited = 0;
		for (const seed of seeds) {
			const s = change(['layer'], seed, ctx({ kinds: ['kick', 'snare', 'hat', 'hat'], first: true }), source(rows()));
			const first = bar(s, 0).split('\n').slice(4);
			if (!first.join('').includes('x')) { waited++; expect(bar(s, 2)).toContain('x.x.x.x.x.x.x.x.'); } else expect(first).toEqual(bar(source(rows()), 0).split('\n').slice(4));
		}
		expect(waited).toBeGreaterThan(10);
	});
	it('ending: the melody the same until its end, new notes on the chord, the drums and bass untouched', () => {
		for (const seed of seeds) {
			const s = change(['ending'], seed), a = source();
			expect(bar(s, 0)).toBe(bar(a, 0));
			expect(bar(s, 3)).not.toBe(bar(s, 1));
			for (let b = 0; b < 4; b++) {
				expect(synth(s, b).split(' ').slice(0, 10)).toEqual(synth(a, b).split(' ').slice(0, 10));
				synth(s, b).split(' ').forEach((x) => { if (x !== '.') expect([9, 0, 4]).toContain(Number(x) % 12); });
				expect(bar(s, b).split('\n').slice(1)).toEqual(bar(a, b).split('\n').slice(1));
			}
		}
	});
	it('ending: a style\'s own turn on bar 4 stays as it is', () => {
		const a = source();
		const t = rhythmOf(a)!;
		t.every = Array(N).fill('all'); t.steps[15] = true; t.every[15] = '4/4';
		for (let b = 0; b < 4; b++) expect(bar(change(['ending'], 1, ctx(), a), b)).toBe(bar(a, b));
	});
	it('leaves an empty pattern empty', () => {
		const a = source([drumRow(N), drumRow(N), drumRow(N), drumRow(N)]);
		rhythmOf(a)!.steps.fill(false); bassOf(a)!.steps.fill(false);
		for (const seed of seeds.slice(0, 40)) for (let b = 0; b < 4; b++) expect(bar(change(['beat', 'layer', 'ending'], seed, ctx(), a), b)).not.toMatch(/[x\d]/);
	});
	it('keeps an Every only where a step uses it, as the app saves one (else the pattern showing would change by itself, an undo step of its own)', () => {
		for (const seed of seeds) {
			const s = change(['ending'], seed), clean = withoutChanges(change(['beat', 'layer'], seed), 3);
			expect(rhythmOf(s)!.every).toBeDefined();
			expect(bassOf(s)).not.toHaveProperty('every');
			expect(JSON.stringify(clean)).not.toContain('every');
		}
	});
	it('comes off again: without its changes, the pattern plays in every bar what it did', () => {
		for (const kinds of [['beat'], ['layer'], ['ending'], ['beat', 'layer'], ['beat', 'ending']] as ChangeKind[][]) for (const seed of seeds) {
			const s = withoutChanges(change(kinds, seed, ctx({ first: true })), 3);
			for (let b = 0; b < 4; b++) expect(bar(s, b), `${kinds} ${seed}`).toBe(bar(source(), b));
		}
		const plain = source();
		expect(drumsTrackFrom(drumRowsOf(withoutChanges(plain, 3), N))).toEqual(drumsTrackFrom(drumRowsOf(plain, N)));
	});
	it('leaves a snare that takes turns alone: the pattern\'s own (Drill\'s, item 87)', () => {
		const snare = drumRow(N, at(8, 12));
		snare.every[8] = '1/2'; snare.every[12] = '2/2';
		const src = source([drumRow(N, at(0, 3, 10)), snare, drumRow(N), drumRow(N, at(0, 3, 6, 8, 11, 14))]);
		expect(drumsTrackFrom(drumRowsOf(withoutChanges(src, 3), N))).toEqual(drumsTrackFrom(drumRowsOf(src, N)));
	});
	it('rolls one or two kinds for a full part, a layer or nothing for a quiet one, nothing for a build or a drop', () => {
		const seen = new Set<string>();
		for (const seed of seeds) {
			const k = rollChanges('main', seededRandom(seed));
			expect([1, 2]).toContain(k.length);
			k.forEach((x) => seen.add(x));
			for (const e of ['breakdown', 'intro'] as const) expect([[], ['layer']]).toContainEqual(rollChanges(e, seededRandom(seed)));
			for (const e of ['build', 'drop'] as const) expect(rollChanges(e, seededRandom(seed))).toEqual([]);
		}
		expect([...seen].sort()).toEqual(['beat', 'ending', 'layer']);
	});
});
