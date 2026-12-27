import { describe, it, expect } from 'vitest';
import { arrange, letters, ONES, PAIRS, type SongShape } from './arrange';
import { drumRoles, inMetres, makeSong, part, placeName, remakePart, rollSong, slotParts, slotPartsFrom, slotPartsSaved, songDriftFollow, type SongContext, type SongPart, type SongPlan } from './song';
import { CHAIN_LENGTH, SLOT_COUNT, bassOf, chainBarSlots, drumRowsOf, rhythmOf, slotFromLane, type PatternSlot } from './slots';
import { drumRow, type DrumRow } from '../../audio/drums';
import { seededRandom } from '../random';
import { freqToMidiExact, midiToFreq } from '../melody/theory';

const N = 16;
const on = (...k: number[]) => Array.from({ length: N }, (_, i) => k.includes(i));
const lit = (steps: readonly boolean[]) => steps.flatMap((x, i) => (x ? [i] : []));
const midi = (hz: number) => Math.round(freqToMidiExact(hz));
// The Synth on every beat, the bass on 1 and 3, a kick, a snare and hats
function source(): PatternSlot {
	const lane = {
		steps: on(0, 4, 8, 12), velocities: Array(N).fill(1), pitches: Array.from({ length: N }, (_, i) => midiToFreq([57, 60, 64, 57][Math.floor(i / 4)]!)),
		ratchets: Array(N).fill(1), repeatNotes: Array(N).fill('same'), waveforms: Array(N).fill('sawtooth'),
	};
	const bass = { steps: on(0, 8), velocities: Array(N).fill(0.9), pitches: Array(N).fill(55), accents: Array(N).fill(false), slides: Array(N).fill(false), ties: Array(N).fill(false) };
	const rows = [drumRow(N, on(0, 8)), drumRow(N, on(4, 12)), drumRow(N, on(2, 5, 11)), drumRow(N, on(0, 2, 4, 6, 8, 10, 12, 14))];
	return slotFromLane(lane, 220, bass, rows, Array(N).fill(true));
}
const ctx = (more: Partial<SongContext> = {}): SongContext => ({
	root: 'A', scale: 'naturalMinor', n: N, padRange: [100, 2000], drumKinds: ['kick', 'snare', 'perc', 'hat'], tempo: 120,
	bass: { wave: 'saw', sub: 0.5, cutoff: 320, resonance: 0.55, envAmount: 3, decayMs: 260, accent: 0.6, slideMs: 60 }, ...more,
});
const roll = (seed: number, opts: Record<string, unknown> = {}) =>
	letters(rollSong(seed % 2 ? 'naturalMinor' : 'major', seededRandom(seed), { drifting: seed % 3 > 0, changing: true, arrange: true, ...opts } as any));
const used = (p: SongPlan) => p.parts.flatMap((x, i) => (x ? [i] : []));
const bars = (p: SongPlan) => p.chain.reduce((n, c, i) => n + (c == null ? 0 : p.repeats[i]!), 0);

describe('A rolled song uses every pattern for whatever suits it (item 90)', () => {
	it('names the patterns in the order they\'re heard: A first, each letter with no job of its own', () => {
		const jobs = Array.from({ length: SLOT_COUNT }, () => new Set<string>());
		let six = 0;
		for (let seed = 1; seed <= 600; seed++) {
			const p = roll(seed);
			const heard = [...new Set(p.chain.filter((c): c is number => c != null))];
			expect(heard, `seed ${seed}`).toEqual(heard.map((_, i) => i));
			expect(used(p), `seed ${seed}`).toEqual(heard); // none made that isn't heard
			if (heard.length === SLOT_COUNT) six++;
			slotParts(p).forEach((x, s) => { if (x) jobs[s]!.add(placeName(x)); });
			expect(slotParts(p).filter((x) => x?.main)).toHaveLength(1);
		}
		expect(six).toBeGreaterThan(450);
		// E and F are most things a pattern can be; A too, once a song opens with something else
		for (const s of [4, 5]) for (const job of ['chorus', 'second tune', 'bridge', 'new ending', 'break', 'interlude', 'higher key', 'variation']) expect([...jobs[s]!], 'ABCDEF'[s]).toContain(job);
		for (const job of ['main', 'intro']) expect([...jobs[0]!]).toContain(job);
	});

	it('fits every song in the 16 cells and in its bars, no pattern too long at a time', () => {
		for (let seed = 1; seed <= 600; seed++) {
			const p = roll(seed);
			expect(p.chain).toHaveLength(CHAIN_LENGTH);
			const cells = p.chain.filter((c) => c != null).length;
			expect(p.chain.slice(cells).every((c) => c == null)).toBe(true); // no holes
			expect(bars(p), `seed ${seed}`).toBeGreaterThanOrEqual(26);
			expect(bars(p), `seed ${seed}`).toBeLessThanOrEqual(64);
			expect(chainBarSlots(p.chain, p.repeats).every((s) => p.parts[s])).toBe(true);
		}
	});

	// Each way alone, from one plain form
	const base = (): Parameters<typeof arrange>[0] => ({ form: 'four', minor: true, loop: [0, 1, 2, 3], parts: [part(0, 'main'), part(5, 'main', { vary: 'line', seed: 1 }), part(2, 'answer'), part(6, 'lift', { fill: 'snare' })] });
	const has = { rhythm: true, bass: true, drums: true, drift: true };
	const way = (shape: SongShape, seed: number, more = {}) => arrange(base(), seededRandom(seed), { scale: 'naturalMinor', has, introChance: 0, shape, ...more })!;
	it('makes each of the ways a song can go', () => {
		for (const shape of [...new Set([...PAIRS, ...ONES])].filter((x) => x !== 'ones')) for (let seed = 1; seed <= 40; seed++) {
			const m = way(shape, seed);
			expect(m, `${shape} ${seed}`).toBeTruthy();
			expect(m.shapes).toContain(shape);
			const extra = m.parts.slice(4).filter((x): x is SongPart => !!x);
			const played = m.chain.filter((c): c is number => c != null);
			if (shape === 'chorus') { expect(extra.map((x) => x.role)).toEqual(['chorus', 'chorus']); expect(extra.map((x) => x.degree)).not.toEqual([0, 5]); }
			if (shape === 'key') { // the hook and one more, both as far up, to the end
				expect(extra).toHaveLength(2);
				expect(extra[0]!.key).toBeGreaterThan(0);
				expect(extra[1]!.key).toBe(extra[0]!.key);
				expect(played.slice(-2).every((s) => s >= 4)).toBe(true);
				expect(played.slice(played.indexOf(4)).every((s) => s >= 4)).toBe(true);
			}
			if (shape === 'period') expect(extra.map((x) => x.role)).toEqual(['turn', 'turn']);
			if (shape === 'break') { const b = m.parts.findIndex((x) => x?.energy === 'break'); played.forEach((s, i) => { if (s === b) expect(m.repeats[m.chain.indexOf(s, i)] ).toBe(1); }); }
			if (shape === 'ending') expect(m.parts[played[played.length - 1]!]!.energy).toBe('ending');
			if (shape === 'lastkey') expect(m.parts[played[played.length - 1]!]!.key).toBeGreaterThan(0);
		}
	});

	it('never stops dead in a soft style, nor breaks without drums', () => {
		for (let seed = 1; seed <= 300; seed++) {
			for (const opts of [{ soft: true }, { has: { ...has, drums: false } }]) expect(roll(seed, opts).parts.some((p) => p?.energy === 'break'), `seed ${seed}`).toBe(false);
		}
	});

	it('ends whatever the random numbers (one number over and over)', () => {
		for (let v = 0; v < 1; v += 0.01) for (const drums of [true, false]) {
			const p = letters(rollSong('naturalMinor', () => v, { drifting: true, changing: true, arrange: true, has: { ...has, drums } } as any));
			expect(bars(p), `${v}`).toBeGreaterThan(20);
		}
	});

	it('is saved and read back with what item 90 added; an older app leaves out what it doesn\'t know', () => {
		for (let seed = 1; seed <= 200; seed++) {
			const places = slotParts(roll(seed));
			const back = slotPartsFrom(JSON.parse(JSON.stringify(slotPartsSaved(places))));
			expect(back).toEqual(slotPartsFrom(slotPartsSaved(back)));
			back.forEach((b, i) => expect([b?.energy, b?.key, b?.how, b?.role, b?.degree]).toEqual([places[i]?.energy, places[i]?.key, places[i]?.how, places[i]?.role, places[i]?.degree]));
		}
		expect(slotPartsFrom([{ degree: 0, energy: 'main', key: 40, how: 9, role: 'solo', offset: 99, flip: 'yes' }])[0]).toEqual(part(0, 'main'));
	});
});

describe('Its new parts', () => {
	const plan = (p: SongPart): SongPlan => ({ form: 'four', minor: true, parts: [part(0, 'main'), p, null, null, null, null], loop: [0, 1], chain: [0, 1, ...Array(14).fill(null)], repeats: Array(16).fill(1) });
	const made = (p: SongPart, more?: Partial<SongContext>) => makeSong(source(), plan(p), ctx(more))[1]!;

	it('a higher key: everything in it a tone up, Drift\'s chord too', () => {
		const s = made(part(0, 'main', { key: 2, role: 'keychange' }));
		const a = source();
		expect(lit(rhythmOf(s)!.steps)).toEqual([0, 4, 8, 12]);
		for (const i of [0, 4, 8, 12]) expect(midi(rhythmOf(s)!.pitches[i]!)).toBe(midi(rhythmOf(a)!.pitches[i]!) + 2);
		expect(midi(bassOf(s)!.pitches[0]!)).toBe(midi(bassOf(a)!.pitches[0]!) + 2);
		const chords = songDriftFollow(plan(part(0, 'main', { key: 2 })), 'A', 'naturalMinor').chords;
		expect(chords[1]).not.toEqual(chords[0]);
	});

	it('an ending: one chord left to ring, on every other bar', () => {
		for (const how of [0, 1]) {
			const s = made(part(0, 'ending', { how, role: 'ending' }));
			const r = rhythmOf(s)!, b = bassOf(s)!;
			expect(lit(r.steps).length).toBeLessThanOrEqual(4);
			expect(lit(b.steps)[0]).toBe(0);
			lit(r.steps).forEach((i) => expect(r.every![i]).toBe('1/2'));
			expect(drumRowsOf(s, N).flatMap((x: DrumRow) => lit(x.steps)).every((i) => i === 0)).toBe(true);
		}
	});

	it('a break: the band stops, some way of four; the pattern die makes another', () => {
		const sounds = new Set([0, 1, 2, 3].map((how) => JSON.stringify(made(part(0, 'break', { how, seed: 5, role: 'break' })))));
		expect(sounds.size).toBe(4);
		for (let seed = 1; seed <= 40; seed++) {
			const p = remakePart(part(0, 'break', { how: 2, seed: 5, role: 'break' }), seededRandom(seed));
			expect(p.how).not.toBe(2);
			expect(p).toMatchObject({ energy: 'break', role: 'break' });
		}
		expect(remakePart(part(0, 'ending', { how: 0 }), seededRandom(1)).how).toBe(1);
	});

	it('Phase: the Bass and slot 3 so many steps behind the Synth, round the bar', () => {
		const a = source();
		const s = made(part(0, 'main', { offset: 5 }));
		expect(rhythmOf(s)!.steps).toEqual(rhythmOf(a)!.steps);
		expect(lit(bassOf(s)!.steps)).toEqual([5, 13]);
		expect(lit(drumRowsOf(s, N)[2]!.steps)).toEqual([0, 7, 10]);
		expect(lit(drumRowsOf(s, N)[0]!.steps)).toEqual([0, 8]);
		// near together, the two would flam: no kick
		expect(lit(drumRowsOf(made(part(0, 'main', { offset: 1 })), N)[0]!.steps)).toEqual([]);
		for (let seed = 1; seed <= 30; seed++) expect(remakePart(part(0, 'main', { offset: 5 }), seededRandom(seed)).offset).not.toBe(5);
	});

	it('Homemade: another part another of its beats; Marbles: the bounces backwards in its answers and lifts', () => {
		const beat = [drumRow(N, on(0, 5, 10)), drumRow(N), drumRow(N), drumRow(N)];
		const p = plan(part(0, 'answer'));
		inMetres(p);
		expect(p.parts[1]!.metre).toBe(0);
		expect(p.parts[0]!.metre).toBeUndefined(); // the main pattern its own
		expect(slotPartsSaved(slotParts(p))[1]).not.toHaveProperty('metre'); // the pattern has its rows
		expect(lit(drumRowsOf(makeSong(source(), p, ctx({ metres: [beat] }))[1]!, N)[0]!.steps).slice(0, 3)).toEqual([0, 5, 10]);
		let flips = 0;
		for (let seed = 1; seed <= 60; seed++) {
			const q = roll(seed, { bounce: true });
			flips += q.parts.filter((x) => x?.flip).length;
			for (const x of q.parts) if (x?.flip) expect(['answer', 'lift', 'bridge']).toContain(x.energy);
			expect(q.parts.some((x) => x?.changes?.includes('layer'))).toBe(false);
			expect(roll(seed).parts.some((x) => x?.flip)).toBe(false);
		}
		expect(flips).toBeGreaterThan(20);
		expect(drumRoles([null, null, null, null])).toMatchObject({ kick: 0, snare: 1, hat: 3 }); // (its own drums, by their place)
	});
});
