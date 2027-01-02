import { describe, it, expect } from 'vitest';
import { BASS_LINES, EVOLVE_CHANGES, GROOVES, SYNTH_VARIATIONS, asLoud, bassLine, evolve, evolveSlot, groove, hzAt, loudness, partKey, restAsLoud, scaleIndex, varySynth, type DrumRoles } from './parts';
import { bassOf, driftOf, driftTrackFrom, drumRowsOf, drumsTrackFrom, rhythmOf } from './slots';
import { drumRow } from '../../audio/drums';
import { BASS_MAX_HZ, BASS_MIN_HZ } from '../../audio/bass';
import { seededRandom } from '../random';
import { SCALES, freqToMidiExact, midiToFreq } from '../melody/theory';
import type { BassTrack, RhythmTrack } from './slots';

const N = 16;
const AM = SCALES.naturalMinor;
const A3 = 220, E4 = midiToFreq(64), D4 = midiToFreq(62);
const on = (list: boolean[]) => list.flatMap((x, i) => (x ? [i] : []));
const pc = (hz: number) => ((Math.round(freqToMidiExact(hz)) % 12) + 12) % 12;
// Dm in A minor: D F A
const key = partKey('A', AM, [2, 5, 9], 100, 2000);
const roles: DrumRoles = { kick: 0, snare: 1, hat: 3, open: -1, perc: 2 };

// The Synth on A3 with an E4, as Roll a song's patterns mostly are
function synth(hits = [0, 3, 5, 8, 11, 12, 13, 14]): RhythmTrack {
	return {
		machine: 'rhythm',
		steps: Array.from({ length: N }, (_, i) => hits.includes(i)),
		velocities: Array.from({ length: N }, (_, i) => (i === 3 ? 0.75 : 1)),
		pitches: Array.from({ length: N }, (_, i) => (i === 5 ? E4 : A3)),
		ratchets: Array(N).fill(1), repeatNotes: Array(N).fill('same'),
		accents: Array(N).fill(false), slides: Array(N).fill(false),
		waveforms: Array(N).fill('sawtooth'), noise: Array(N).fill(true),
	};
}
const bass = (): BassTrack => ({
	machine: 'bass', steps: Array.from({ length: N }, (_, i) => i % 4 === 0), velocities: Array(N).fill(1), pitches: Array(N).fill(55),
	accents: Array(N).fill(false), slides: Array(N).fill(false), ties: Array(N).fill(false),
});
const drums = () => [
	drumRow(N, Array.from({ length: N }, (_, i) => i === 0 || i === 8)),
	drumRow(N, Array.from({ length: N }, (_, i) => i === 4 || i === 12)),
	drumRow(N),
	drumRow(N, Array.from({ length: N }, (_, i) => i % 2 === 0)),
];

describe('a quiet pattern (item 87): what its parts write anew is as quiet', () => {
	const quiet = <T extends { velocities: number[] }>(t: T, by = 0.2): T => ({ ...t, velocities: t.velocities.map((v) => v * by) });
	const loudest = (t: { steps: boolean[]; velocities: number[] }) => Math.max(...on(t.steps).map((i) => t.velocities[i]));

	it('its loudness is its loudest step; a pad off waits at it', () => {
		expect(loudness(synth())).toBe(1);
		expect(loudness({ ...synth(), steps: Array(N).fill(false) })).toBe(1);
		const t = { steps: [true, false, true, false], velocities: [0.15, 1, 0.2, 1] };
		expect(loudness(t)).toBe(0.2);
		expect(restAsLoud(t)).toEqual([0.15, 0.2, 0.2, 0.2]);
		expect([asLoud(0.85, 1), asLoud(0.85, 0.2)]).toEqual([0.85, 0.17]);
	});

	it('a new bass line, every variation and Evolve: as loud as the pattern, not at full velocity', () => {
		for (const line of BASS_LINES) {
			const full = bassLine(bass(), line, key), soft = bassLine(quiet(bass()), line, key);
			expect(loudest(full), line).toBe(1);
			for (const i of on(full.steps)) expect(soft.velocities[i], line).toBeCloseTo(full.velocities[i] * 0.2, 2);
			expect(soft.velocities.every((v) => v <= 0.2), line).toBe(true); // the pads off too
		}
		for (let seed = 1; seed <= 60; seed++) {
			for (const v of SYNTH_VARIATIONS) expect(loudest(varySynth(quiet(synth()), v, key, seededRandom(seed))), v).toBeLessThanOrEqual(0.2);
			const e = evolve({ rhythm: quiet(synth()), bass: quiet(bass()) }, EVOLVE_CHANGES, key, roles, seededRandom(seed));
			expect(loudest(e.rhythm!), `seed ${seed}`).toBeLessThanOrEqual(0.2);
			expect(loudest(e.bass!), `seed ${seed}`).toBeLessThanOrEqual(0.2);
		}
	});
});

describe('parts that differ: the Synth', () => {
	it('finds a note on the scale and gives it back', () => {
		const s = scaleIndex(E4, 9, AM);
		expect(s.at - scaleIndex(A3, 9, AM).at).toBe(4); // A B C D E
		expect(freqToMidiExact(hzAt(s.at, 9, AM, s.rest))).toBeCloseTo(64, 6);
	});

	it('every variation keeps the bar, its pads in range, and A as it was', () => {
		const a = synth();
		const copy = JSON.stringify(a);
		for (const v of SYNTH_VARIATIONS) {
			for (let seed = 1; seed <= 30; seed++) {
				const t = varySynth(a, v, key, seededRandom(seed));
				expect(t.steps).toHaveLength(N);
				expect(on(t.steps).length).toBeGreaterThan(1);
				for (const i of on(t.steps)) {
					expect(t.pitches[i]).toBeGreaterThanOrEqual(100);
					expect(t.pitches[i]).toBeLessThanOrEqual(2000);
				}
			}
		}
		expect(JSON.stringify(a)).toBe(copy);
	});

	it('a new rhythm plays A\'s notes in order on other steps', () => {
		const a = synth();
		const t = varySynth(a, 'rhythm', key, seededRandom(3));
		expect(on(t.steps)).not.toEqual(on(a.steps));
		const notes = on(a.steps).map((i) => a.pitches[i]);
		on(t.steps).forEach((i, j) => expect(t.pitches[i]).toBe(notes[j % notes.length]));
	});

	it('a new line keeps A\'s rhythm and ends on the chord\'s root', () => {
		const a = synth();
		for (let seed = 1; seed <= 20; seed++) {
			const t = varySynth(a, 'line', key, seededRandom(seed));
			expect(on(t.steps)).toEqual(on(a.steps));
			expect(pc(t.pitches[14])).toBe(2);
			expect(new Set(on(t.steps).map((i) => Math.round(t.pitches[i]))).size).toBeGreaterThan(2);
		}
	});

	it('turned over mirrors the notes about the first; backwards keeps the downbeat', () => {
		const a = synth();
		const t = varySynth(a, 'over', key, seededRandom(1));
		expect(freqToMidiExact(t.pitches[5])).toBeCloseTo(50, 6); // E4, 4 steps above A3: D3, 4 below
		const b = varySynth(a, 'backwards', key, seededRandom(1));
		expect(on(b.steps)).toEqual([0, 2, 3, 4, 5, 8, 11, 13]);
		expect(b.pitches[11]).toBe(E4); // step 5 at 16 − 5
	});

	it('call and response keeps the first half and falls to the root', () => {
		const a = synth();
		const t = varySynth(a, 'response', key, seededRandom(2));
		expect(on(t.steps).filter((i) => i < 8)).toEqual([0, 3, 5]);
		expect(on(t.steps).filter((i) => i >= 8)).toEqual([8, 11, 13]);
		expect(pc(t.pitches[13])).toBe(2);
		expect(t.pitches[8]).toBeGreaterThan(t.pitches[13]);
	});

	it('half time stretches the first half; displaced moves the bar two or three steps', () => {
		const a = synth();
		expect(on(varySynth(a, 'half', key, seededRandom(1)).steps)).toEqual([0, 6, 10]);
		const d = varySynth(a, 'displaced', key, seededRandom(1));
		const moved = (k: number) => on(a.steps).map((i) => (i + k) % N).sort((x, y) => x - y);
		expect([moved(2), moved(3)]).toContainEqual(on(d.steps));
	});

	it('filled in adds softer pickups a step before hits, and a repeat', () => {
		const a = synth([0, 4, 8, 12]);
		const t = varySynth(a, 'filled', key, seededRandom(4));
		const added = on(t.steps).filter((i) => !a.steps[i]);
		expect(added.length).toBeGreaterThan(0);
		for (const i of added) {
			expect(a.steps[(i + 1) % N]).toBe(true);
			expect(t.velocities[i]).toBeLessThan(1);
		}
		expect(t.ratchets.some((r) => r === 2)).toBe(true);
	});

	it('an empty pattern stays empty', () => {
		const a = synth([]);
		for (const v of SYNTH_VARIATIONS) expect(on(varySynth(a, v, key, seededRandom(1)).steps)).toEqual([]);
	});
});

describe('parts that differ: the Bass and Drums', () => {
	it('each bass line is on the chord, in range', () => {
		for (const l of BASS_LINES) {
			const t = bassLine(bass(), l, key);
			const hits = on(t.steps);
			expect(hits.length).toBeGreaterThanOrEqual(4);
			for (const i of hits) {
				expect(t.pitches[i]).toBeGreaterThanOrEqual(BASS_MIN_HZ);
				expect(t.pitches[i]).toBeLessThanOrEqual(BASS_MAX_HZ);
			}
			expect(pc(t.pitches[hits[0]])).toBe(2);
		}
		expect(on(bassLine(bass(), 'offbeat', key).steps)).toEqual([2, 6, 10, 14]);
		expect(on(bassLine(bass(), 'octaves', key).steps)).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
	});

	it("drum and bass's own lines (item 119): a few long notes held, the 7th below the root, never a note a beat", () => {
		// The one that "sounds silly" in Jungle: C# F G# A# G# in F# dorian, a boogie's walk on the beats
		const own = partKey('F#', SCALES.dorian, [1, 5, 8], BASS_MIN_HZ, BASS_MAX_HZ);
		const from = { ...bass(), pitches: Array(N).fill(midiToFreq(30)) }; // F#1
		const read = (t: BassTrack) => on(t.steps).map((i) => `${i + 1}:${Math.round(freqToMidiExact(t.pitches[i]))}${t.ties![i] ? '-' : ''}${t.slides![i] ? '/' : ''}`).join(' ');
		expect(on(bassLine(from, 'walk', own).steps)).toEqual([0, 4, 8, 12, 14]);
		// C#2 held six steps and two, then B1; C#2 for half the bar, G#1 sliding into B1
		const high = { ...from, pitches: Array(N).fill(midiToFreq(37)) };
		expect(read(bassLine(high, 'deep', own))).toBe('1:37- 2:37- 3:37- 4:37- 5:37- 6:37 7:37- 8:37 11:35- 12:35- 13:35- 14:35- 15:35- 16:35');
		expect(read(bassLine(high, 'climb', own))).toBe('1:37- 2:37- 3:37- 4:37- 5:37- 6:37- 7:37- 8:37 9:32- 10:32- 11:32/ 12:35- 13:35- 14:35- 15:35');
		// Over a major chord with a major 7th (A, its G#) the 5th below instead; low roots an octave up, to hold both
		const a = partKey('F#', SCALES.dorian, [9, 1, 4], BASS_MIN_HZ, BASS_MAX_HZ);
		expect(read(bassLine(high, 'deep', a))).toMatch(/^1:33- .* 11:28- /);
		for (const l of ['deep', 'climb'] as const) for (const midi of [24, 30, 41, 60]) {
			const t = bassLine({ ...from, pitches: Array(N).fill(midiToFreq(midi)) }, l, own), notes = on(t.steps).filter((i) => !t.ties![i - 1]);
			expect(notes.length).toBe(3);
			expect(t.ties![N - 1]).toBe(false); // (not into the next bar)
			for (const i of on(t.steps)) { expect(t.pitches[i]).toBeGreaterThanOrEqual(BASS_MIN_HZ); expect(t.pitches[i]).toBeLessThanOrEqual(BASS_MAX_HZ); }
		}
	});

	it('a groove writes the kick, snare and hats, the other rows as they were', () => {
		const a = drums();
		const four = groove(a, 'four', roles, N);
		expect(on(four[0].steps)).toEqual([0, 4, 8, 12]);
		expect(on(four[1].steps)).toEqual([4, 12]);
		expect(on(four[3].steps)).toEqual([2, 6, 10, 14]);
		expect(on(groove(a, 'half', roles, N)[1].steps)).toEqual([8]);
		expect(on(groove(a, 'toms', roles, N)[2].steps)).toEqual([3, 6, 10, 13, 14]);
		for (const g of GROOVES) expect(groove(a, g, roles, N)).toHaveLength(4);
		expect(on(a[0].steps)).toEqual([0, 8]); // A's own untouched
	});
});

describe('evolve', () => {
	it('changes a few things, leaving A as it was', () => {
		const t = { rhythm: synth(), bass: bass(), drums: drums() };
		const copy = JSON.stringify(t);
		for (let seed = 1; seed <= 20; seed++) {
			const e = evolve(t, 3, key, roles, seededRandom(seed));
			expect(JSON.stringify(e)).not.toBe(copy);
			const diff = (x: unknown[], y: unknown[]) => x.filter((v, i) => JSON.stringify(v) !== JSON.stringify(y[i])).length;
			const changed = diff(e.rhythm!.steps, t.rhythm.steps) + diff(e.rhythm!.pitches, t.rhythm.pitches) + diff(e.rhythm!.ratchets, t.rhythm.ratchets)
				+ diff(e.bass!.steps, t.bass.steps) + diff(e.bass!.pitches, t.bass.pitches)
				+ e.drums!.reduce((n, r, k) => n + diff(r.steps, t.drums[k].steps), 0);
			expect(changed).toBeGreaterThan(0);
			expect(changed).toBeLessThanOrEqual(6); // a moved hit counts twice
		}
		expect(JSON.stringify(t)).toBe(copy);
	});
});

describe('evolve into a slot', () => {
	it('six changes to the pattern; Drift\'s Pulse and an empty machine as they were', () => {
		expect(EVOLVE_CHANGES).toBe(6);
		const a = { tracks: [synth(), bass(), drumsTrackFrom(drums()), driftTrackFrom({ pulseMode: 'duck', pulseDepth: 0.5 })] };
		const e = evolveSlot(a, N, key, roles, seededRandom(5));
		expect(e.tracks.map((t) => t.machine)).toEqual(['rhythm', 'bass', 'drums', 'drift']);
		expect(driftOf(e)).toEqual({ machine: 'drift', pulseMode: 'duck', pulseDepth: 0.5 });
		expect(JSON.stringify([rhythmOf(e), bassOf(e), drumRowsOf(e, N)])).not.toBe(JSON.stringify([rhythmOf(a), bassOf(a), drumRowsOf(a, N)]));
		const quiet = { tracks: [synth([]), { ...bass(), steps: Array(N).fill(false) }] };
		expect(evolveSlot(quiet, N, key, roles, seededRandom(5))).toEqual(JSON.parse(JSON.stringify(quiet)));
	});
});
