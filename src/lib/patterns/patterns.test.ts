import { describe, it, expect } from 'vitest';
import { applyPattern, noteHz, patternKey, PAD_RANGE, type StepPattern } from './patterns';
import { PATTERNS } from './library';
import { euclid, longestGap, MAX_GAP, randomPattern, RANDOM_NOTES, SLIDE_CHANCE } from './random';
import { buildSnapshot } from '../project/snapshot';
import { soundKey } from '../presets/presets';
import { STEPS, fresh, asSaved, changeEverything } from '../project/testState';
import { seededRandom } from '../random';

const lane = (st: ReturnType<typeof fresh>) => st.instruments.value.find(i => i.name === 'synth-voice')!;
const IN_KEY = new Set([0, 7, 12, -5, -12, 19, 24]); // root, fifths and octaves: in every scale

describe('built-in patterns', () => {
	it('each has an id, a short label, a tooltip and 16 steps within the pads\' ranges', () => {
		expect(new Set(PATTERNS.map(p => p.id)).size).toBe(PATTERNS.length);
		expect(PATTERNS.length).toBe(6);
		for (const p of PATTERNS) {
			expect(p.label.length, p.id).toBeLessThanOrEqual(8);
			expect(p.description.startsWith(p.label), p.id).toBe(true);
			expect(p.steps.length, p.id).toBe(STEPS);
			expect(p.steps.filter(Boolean).length, `${p.id}: plays something`).toBeGreaterThanOrEqual(4);
			for (const s of p.steps) {
				if (!s) continue;
				expect(IN_KEY.has(s.note), `${p.id}: note ${s.note} in every scale`).toBe(true);
				expect(s.vel).toBeGreaterThan(0);
				expect(s.vel).toBeLessThanOrEqual(1);
				expect(Math.round(s.vel * 100) / 100, `${p.id}: velocity on the slider's step`).toBe(s.vel);
				expect([1, 2, 3, 4]).toContain(s.repeats);
			}
		}
	});

	it('use the rows (item 49): accents on the downbeats or the strongest hits, the odd slide up, noise on the backbeat or off-beats', () => {
		for (const p of PATTERNS) {
			const on = (i: number) => p.steps[i] !== null;
			const at = (k: 'accent' | 'slide' | 'noise') => p.steps.map((s, i) => (s?.[k] ? i : -1)).filter(i => i >= 0);
			// Rows only on steps that play
			for (const k of ['accent', 'slide', 'noise'] as const) for (const i of at(k)) expect(on(i), `${p.id}: ${k} on step ${i + 1}`).toBe(true);
			// Accents: step 1 and one to three more, on its loudest hits
			const acc = at('accent');
			expect(acc[0], p.id).toBe(0);
			expect(acc.length, p.id).toBeGreaterThanOrEqual(2);
			expect(acc.length, p.id).toBeLessThanOrEqual(4);
			for (const i of acc) expect(p.steps[i]!.vel, `${p.id}: accent on step ${i + 1}`).toBeGreaterThanOrEqual(0.95);
			// Noise: somewhere to go, off the downbeat, never on every hit
			const noise = at('noise');
			expect(noise.length, p.id).toBeGreaterThanOrEqual(1);
			expect(noise.length, p.id).toBeLessThan(p.steps.filter(Boolean).length);
			expect(noise.includes(0), p.id).toBe(false);
			for (const i of noise) expect(i % 4 === 2 || i % 8 === 4 || p.steps[i]!.note === 12, `${p.id}: noise on step ${i + 1}`).toBe(true);
			// A slide: into the next step, which plays a higher note
			for (const i of at('slide')) {
				expect(on(i + 1), `${p.id}: slide from step ${i + 1}`).toBe(true);
				expect(p.steps[i + 1]!.note, `${p.id}: slide from step ${i + 1}`).toBeGreaterThan(p.steps[i]!.note);
			}
		}
		// The odd slide: some patterns have one, most don't
		const sliding = PATTERNS.filter(p => p.steps.some(s => s?.slide));
		expect(sliding.length).toBeGreaterThanOrEqual(1);
		expect(sliding.length).toBeLessThanOrEqual(PATTERNS.length / 2);
	});

	it('are all different', () => {
		const st = fresh();
		const keys = PATTERNS.map(p => { applyPattern(st, p); return patternKey(buildSnapshot(st)); });
		expect(new Set(keys).size).toBe(PATTERNS.length);
	});
});

describe('applyPattern', () => {
	it('sets steps, velocities, pitches from the key\'s root and repeats', () => {
		const st = fresh(); // key A, pads' octave: A3 = 220 Hz
		const bass = PATTERNS.find(p => p.id === 'bassline')!;
		applyPattern(st, bass);
		const l = lane(st);
		expect(l.steps).toEqual(bass.steps.map(s => s !== null));
		expect(l.velocities).toEqual(bass.steps.map(s => s?.vel ?? 1));
		expect(l.ratchets).toEqual(bass.steps.map(s => s?.repeats ?? 1));
		// Its repeats play the pad's note: a pad's Up or Down is part of the old pattern
		l.repeatNotes = l.repeatNotes!.map(() => 'up');
		applyPattern(st, bass);
		expect(l.repeatNotes).toEqual(Array(l.steps.length).fill('same'));
		// root A3, octave A4, fifth E4, fifth below E3; off steps on the root
		expect(l.pitches![0]).toBeCloseTo(220, 6);
		expect(l.pitches![2]).toBeCloseTo(440, 6);
		expect(l.pitches![8]).toBeCloseTo(220 * 2 ** (7 / 12), 6);
		expect(l.pitches![14]).toBeCloseTo(220 * 2 ** (-5 / 12), 6);
		expect(l.pitches![1]).toBeCloseTo(220, 6);
	});

	it('sets a pad\'s Notes where a rolled run climbs or falls (item 87: Arp storm\'s), the pad\'s own note elsewhere', () => {
		const st = fresh();
		const run: StepPattern = { id: 'x', label: 'x', description: '', steps: Array.from({ length: 16 }, (_, i) => (i % 4 ? null
			: { note: 0, vel: 1, repeats: i === 0 ? 4 : i === 8 ? 3 : 1, ...(i === 0 ? { climb: 'up' as const } : i === 8 ? { climb: 'down' as const } : {}) })) };
		applyPattern(st, run);
		expect(lane(st).repeatNotes!.map((x, i) => [i, x]).filter(([, x]) => x !== 'same')).toEqual([[0, 'up'], [8, 'down']]);
		expect(lane(st).ratchets!.filter((r) => r > 1)).toEqual([4, 3]);
	});

	it('sets each step\'s Every: a pattern\'s plays every bar, a rolled turn on its 4th of 4 (item 76)', () => {
		const st = fresh();
		const l = lane(st);
		l.every = Array(l.steps.length).fill('1/2');
		applyPattern(st, PATTERNS.find(p => p.id === 'bassline')!);
		expect(l.every).toEqual(Array(l.steps.length).fill('all'));
		const turn: StepPattern = { id: 'x', label: 'x', description: '', steps: Array.from({ length: 16 }, (_, i) => (i === 0 ? { note: 0, vel: 1, repeats: 1 } : i === 15 ? { note: 7, vel: 0.8, repeats: 1, every: '4/4' as const } : null)) };
		applyPattern(st, turn);
		expect(l.every![15]).toBe('4/4');
		expect(l.every!.slice(0, 15)).toEqual(Array(15).fill('all'));
	});

	it('follows the key and the pads\' octave, and stays within the pads\' range', () => {
		const st = fresh();
		st.synth.tuning.globalOctaveOffset.value = 3; // A6, 1760 Hz: an octave up would leave the range
		applyPattern(st, PATTERNS.find(p => p.id === 'bassline')!);
		const l = lane(st);
		expect(l.pitches![0]).toBeCloseTo(1760, 6);
		expect(l.pitches![2]).toBeCloseTo(1760, 6); // its octave, A7, is out of range: an octave down
		for (const hz of l.pitches!) {
			expect(hz).toBeGreaterThanOrEqual(PAD_RANGE.min);
			expect(hz).toBeLessThanOrEqual(PAD_RANGE.max);
		}
		expect(noteHz(110, -12)).toBeCloseTo(110, 6); // 55 Hz is under the range: back up an octave
		expect(noteHz(1760, 12)).toBeCloseTo(1760, 6);
	});

	it('changes the pattern only (its rows too): never the sound, the Noise card, the pads\' waves or the key', () => {
		for (const noiseOn of [true, false]) {
		const st = fresh();
		changeEverything(st);
		st.synth.noise.enabled.value = noiseOn;
		const before = asSaved(st);
		applyPattern(st, PATTERNS[0]);
		const after = asSaved(st);
		expect(soundKey(after)).toBe(soundKey(before));
		// A pattern says where the noise goes, the sound whether: the card stays on or off (item 49)
		expect(after.synth.noise.enabled).toBe(noiseOn);
		const strip = (s: any) => {
			const out = JSON.parse(JSON.stringify(s));
			const l = out.instruments.find((i: any) => i.name === 'synth-voice');
			delete l.steps; delete l.velocities; delete l.pitches; delete l.ratchets; delete l.repeatNotes;
			delete l.accents; delete l.slides; delete out.synth.noise.mask; // its rows (item 49)
			delete l.every; // a pattern plays every step every bar (item 75)
			delete out.patterns.slots[out.patterns.current]; // the current slot is the lane
			return out;
		};
		expect(strip(after)).toEqual(strip(before));
		expect(lane(st).waveforms).toEqual(before.instruments.find((i: any) => i.name === 'synth-voice').waveforms);
		}
	});

	it('sets its rows: Accent, Slide and the noise steps, none on a step that\'s off', () => {
		const st = fresh();
		changeEverything(st); // rows of its own on every step, to be replaced
		for (const p of PATTERNS) {
			applyPattern(st, p);
			const l = lane(st);
			expect(l.accents, p.id).toEqual(p.steps.map(s => s?.accent === true));
			// every step every bar again (item 75)
			expect(l.every!.every((e) => e === 'all'), p.id).toBe(true);
			expect(l.slides, p.id).toEqual(p.steps.map(s => s?.slide === true));
			expect(st.synth.noise.mask.value, p.id).toEqual(p.steps.map(s => s?.noise === true));
		}
		// A pattern without rows (as the Song dice's empty slots) clears them
		applyPattern(st, { ...PATTERNS[0], steps: PATTERNS[0].steps.map(s => s && { note: s.note, vel: s.vel, repeats: s.repeats }) });
		expect(lane(st).accents!.some(Boolean)).toBe(false);
		expect(lane(st).slides!.some(Boolean)).toBe(false);
		expect(st.synth.noise.mask.value.some(Boolean)).toBe(false);
	});

	it('matches its own key once applied, also after a save and load round trip', () => {
		const st = fresh();
		for (const p of PATTERNS) {
			applyPattern(st, p);
			const key = patternKey(buildSnapshot(st));
			expect(patternKey(asSaved(st))).toBe(key);
		}
	});
});

describe('the random pattern (the dice)', () => {
	const rolls = Array.from({ length: 500 }, (_, i) => randomPattern(seededRandom(i + 1)));
	const shape = (p: StepPattern) => p.steps.map(s => (s ? 'x' : '.')).join('');

	it('always plays step 1, with 4–13 hits, in key, on the slider\'s steps, 1–4 repeats', () => {
		for (const p of rolls) {
			expect(p.steps.length).toBe(16);
			expect(p.steps[0]).not.toBeNull();
			const hits = p.steps.filter(Boolean);
			expect(hits.length).toBeGreaterThanOrEqual(4);
			expect(hits.length).toBeLessThanOrEqual(13);
			for (const s of hits) {
				expect((RANDOM_NOTES as readonly number[]).includes(s!.note)).toBe(true);
				expect(s!.vel).toBeGreaterThanOrEqual(0.45);
				expect(s!.vel).toBeLessThanOrEqual(1);
				expect(Math.round(s!.vel * 100) / 100).toBe(s!.vel);
				expect([1, 2, 3, 4]).toContain(s!.repeats);
			}
			// Rolls only off the beat, and only in the last beat's fill
			p.steps.forEach((s, i) => {
				if (s && s.repeats > 1) {
					expect(i % 4).not.toBe(0);
					expect(i).toBeGreaterThanOrEqual(12);
				}
			});
		}
	});

	it('spreads its hits: never more than four empty steps in a row, round the bar too', () => {
		for (const p of rolls) expect(longestGap(p.steps.map(Boolean)), shape(p)).toBeLessThanOrEqual(MAX_GAP);
		expect(longestGap([true, false, false, false, false, false, false, true, true, ...Array(7).fill(false)])).toBe(7);
		expect(longestGap([false, true, false, false])).toBe(3); // round from the end to step 1
	});

	it('repeats an idea of one or two beats, notes and velocities too, until the last beat', () => {
		// The step without its rows (the downbeats' accents don't repeat with a one-beat idea)
		const core = (s: StepPattern['steps'][number]) => JSON.stringify(s && { note: s.note, vel: s.vel, repeats: s.repeats });
		const repeats = (p: StepPattern, len: number) => p.steps.slice(0, 12).every((s, i) => core(s) === core(p.steps[i % len]));
		const phrased = rolls.filter(p => repeats(p, 4) || repeats(p, 8));
		// The rest are whole-bar ideas: hits spread as evenly as possible
		expect(phrased.length).toBeGreaterThan(rolls.length * 0.75);
		expect(phrased.length).toBeLessThan(rolls.length);
		// About half change the last beat into a fill
		const filled = phrased.filter(p => !p.steps.every((s, i) => core(s) === core(p.steps[i % 4]))
			&& !p.steps.every((s, i) => core(s) === core(p.steps[i % 8])));
		expect(filled.length).toBeGreaterThan(phrased.length * 0.3);
		expect(filled.length).toBeLessThan(phrased.length * 0.7);
	});

	it('spreads a whole-bar idea as evenly as possible', () => {
		expect(euclid(5, 16).map(b => (b ? 'x' : '.')).join('')).toBe('...x..x..x..x..x'); // gaps of 3, 2, 2, 2 and 2
		expect(euclid(5, 16).filter(Boolean)).toHaveLength(5);
		expect(longestGap(euclid(7, 16))).toBeLessThanOrEqual(2);
	});

	it('varies: different hits, notes and rolls', () => {
		expect(new Set(rolls.map(shape)).size).toBeGreaterThan(60);
		expect(rolls.filter(p => p.steps.some(s => s && s.note !== 0)).length).toBeGreaterThan(200);
		expect(rolls.filter(p => p.steps.some(s => s && s.repeats > 1)).length).toBeGreaterThan(80);
		expect(rolls.filter(p => p.steps.every(s => !s || s.repeats === 1)).length).toBeGreaterThan(200);
		// Beats are hit more often than the sixteenths between them
		const count = (i: number) => rolls.filter(p => p.steps[i]).length;
		expect(count(4)).toBeGreaterThan(count(5));
		expect(count(8)).toBeGreaterThan(count(9));
	});

	it('uses the rows (item 49): accents on the downbeats or the idea, the odd slide up, noise on the backbeat or off-beats', () => {
		for (const p of rolls) {
			const at = (k: 'accent' | 'slide' | 'noise') => p.steps.map((s, i) => (s?.[k] ? i : -1)).filter(i => i >= 0);
			// Step 1 always accented, and never more than the four beats' worth
			const acc = at('accent');
			expect(acc[0], shape(p)).toBe(0);
			expect(acc.length).toBeLessThanOrEqual(4);
			for (const i of acc) expect(p.steps[i]!.vel, shape(p)).toBeGreaterThanOrEqual(0.85);
			// At most one slide, into a higher note on the next step
			const sl = at('slide');
			expect(sl.length).toBeLessThanOrEqual(1);
			for (const i of sl) expect(p.steps[i + 1]?.note ?? -99, shape(p)).toBeGreaterThan(p.steps[i]!.note);
			// Noise somewhere, never on beats 1 and 3: on the backbeat, the off-beat eighths, or off the beat
			const noise = at('noise');
			expect(noise.length, shape(p)).toBeGreaterThanOrEqual(1);
			for (const i of noise) {
				expect(p.steps[i], shape(p)).not.toBeNull();
				expect([0, 8], shape(p)).not.toContain(i);
			}
			// Only where the roll has neither the backbeat nor an off-beat eighth: two at most, near the backbeat
			const kinds = noise.every(i => i === 4 || i === 12) ? 'backbeat' : noise.every(i => i % 4 === 2) ? 'offbeats' : 'near';
			if (kinds === 'near') {
				expect(p.steps.some((s, i) => s && (i === 4 || i === 12 || i % 4 === 2)), shape(p)).toBe(false);
				expect(noise.length, shape(p)).toBeLessThanOrEqual(2);
			}
		}
		// Both kinds of noise come up, the odd slide, both kinds of accent
		const noiseOn = (p: StepPattern, i: number) => p.steps[i]?.noise === true;
		expect(rolls.filter(p => noiseOn(p, 4) || noiseOn(p, 12)).length).toBeGreaterThan(100);
		expect(rolls.filter(p => p.steps.some((s, i) => s?.noise && i % 4 === 2)).length).toBeGreaterThan(100);
		const sliding = rolls.filter(p => p.steps.some(s => s?.slide)).length;
		expect(sliding).toBeGreaterThan(25);
		expect(sliding).toBeLessThan(rolls.length * SLIDE_CHANCE);
		expect(rolls.filter(p => p.steps[4]?.accent).length).toBeGreaterThan(20); // a one-beat idea's, every beat
		expect(rolls.filter(p => p.steps[8]?.accent && !p.steps[4]?.accent).length).toBeGreaterThan(100);
	});
});
