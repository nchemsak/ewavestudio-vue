import { describe, expect, it } from 'vitest';
import { DRIFT_PROGRESSIONS, DRIFT_SOUNDS, driftGuitar, driftProgressionKey, driftSoundKey, driftSoundKeys, progressionChords, randomDriftProgression, randomDriftSound } from './driftPresets';
import { DRIFT_RANGES, DRIFT_PLATES, type DriftVoice } from '../../audio/drift';
import { applyDrift, createDrift, driftVoice } from './drift';
import { seededRandom } from '../random';
import { MOTION_RATES, MOTION_SHAPES } from '../../audio/driftMotion';
import { PULSE_MODES } from '../../audio/driftPulse';

type NumKey = 'voices' | 'drift' | 'wave' | 'spread' | 'cutoff' | 'attack' | 'release' | 'motionDepth' | 'pulseDepth';
const STEPS: Record<NumKey, number> = { voices: 1, drift: 0.01, wave: 0.01, spread: 0.01, cutoff: 1, attack: 0.25, release: 0.25, motionDepth: 0.01, pulseDepth: 0.01 };
function inRangeOnSteps(v: DriftVoice) {
	expect(MOTION_SHAPES).toContain(v.motionShape);
	expect(MOTION_RATES).toContain(v.motionRate);
	expect(PULSE_MODES).toContain(v.pulseMode);
	for (const k of Object.keys(STEPS) as NumKey[]) {
		const [lo, hi] = DRIFT_RANGES[k];
		expect(v[k], k).toBeGreaterThanOrEqual(lo);
		expect(v[k], k).toBeLessThanOrEqual(hi);
		expect(Math.abs(v[k] / STEPS[k] - Math.round(v[k] / STEPS[k])), k).toBeLessThan(1e-6);
	}
}

describe('Drift sounds', () => {
	it('are within the knobs\' ranges, on their steps, each different', () => {
		for (const p of DRIFT_SOUNDS) inRangeOnSteps(p.sound);
		expect(new Set(DRIFT_SOUNDS.map((p) => driftSoundKey(p.sound))).size).toBe(DRIFT_SOUNDS.length);
		expect(new Set(DRIFT_SOUNDS.map((p) => p.label)).size).toBe(DRIFT_SOUNDS.length);
		for (const p of DRIFT_SOUNDS) expect(p.label.length).toBeLessThanOrEqual(8);
	});

	it('item 41: the first six, picked by ear, use what Drift gained since they were first made', () => {
		expect(DRIFT_SOUNDS.map((p) => p.label)).toEqual(['Strings', 'Haze', 'Glass', 'Tide', 'Pump', 'Trance', 'Strum', 'Reverse', 'Shimmer']);
		const v = Object.fromEntries(DRIFT_SOUNDS.map((p) => [p.id, p.sound]));
		expect(v.strings).toMatchObject({ motionShape: 'swell', motionDepth: 0.5, voicing: 'lowroot' });
		expect(v.haze).toMatchObject({ motionShape: 'wander', particle: 0.35, grain: 'fine' });
		expect(v.glass).toMatchObject({ octave: 1, particle: 0.6, grain: 'drops', spinShape: 'spin', spinLength: 1 });
		expect(v.tide).toMatchObject({ motionShape: 'sweep', octave: -1, voicing: 'lowroot' });
		expect(v.pump).toMatchObject({ pulseMode: 'duck', pulseDepth: 0.75, voicing: 'lowroot' });
		expect(v.trance).toMatchObject({ pulseMode: '1/16', pulseDepth: 0.8, voicing: 'open', motionShape: 'sweep', motionRate: 4 });
		// Every newer feature is in at least one of them
		const all = DRIFT_SOUNDS.map((p) => p.sound);
		expect(all.some((x) => x.motionDepth > 0)).toBe(true);
		expect(all.some((x) => x.pulseMode === 'duck')).toBe(true);
		expect(all.some((x) => x.pulseMode !== 'off' && x.pulseMode !== 'duck')).toBe(true);
		expect(new Set(all.map((x) => x.octave))).toEqual(new Set([-1, 0, 1]));
		expect(new Set(all.map((x) => x.voicing))).toEqual(new Set(['close', 'open', 'lowroot']));
		expect(new Set(all.filter((x) => x.particle > 0).map((x) => x.grain))).toEqual(new Set(['fine', 'drops']));
	});

	it('item 95: the last three play their chords on a guitar; the dice never does', () => {
		expect(DRIFT_SOUNDS.map((p) => p.sound.body)).toEqual([...Array(6).fill('swarm'), 'strum', 'backwards', 'shimmer']);
		expect(DRIFT_SOUNDS.map((p) => driftGuitar(p.sound)?.label)).toEqual([...Array(6).fill(undefined), 'Strum', 'Reverse', 'Shimmer']);
		// A song from before item 116 keeps its two swells a bar, and is still called Reverse
		const reverse = DRIFT_SOUNDS.find((p) => p.id === 'reverse')!.sound, older = { ...reverse, body: 'reverse' as const };
		expect([driftGuitar(older)?.label, driftSoundKey(older)]).toEqual(['Reverse', driftSoundKey(reverse)]);
		// (no voices to count, so Voices doesn't make it another sound)
		const strum = DRIFT_SOUNDS.find((p) => p.id === 'strum')!.sound;
		expect(driftSoundKey({ ...strum, voices: 7 })).toBe(driftSoundKey(strum));
		expect(driftSoundKey({ ...strum, body: 'swarm' })).not.toBe(driftSoundKey(strum));
		const r = seededRandom(95);
		for (let i = 0; i < 200; i++) expect(randomDriftSound(r).body).toBe('swarm');
	});

	it('survive saving: the sound loaded back matches the preset', () => {
		for (const p of DRIFT_SOUNDS) {
			const d = createDrift();
			applyDrift(d, { sound: p.sound });
			expect(driftSoundKey(driftVoice(d))).toBe(driftSoundKey(p.sound));
		}
	});

	it('the dice: 500 rolls in range, on the steps, and varied', () => {
		const r = seededRandom(3);
		const keys = new Set<string>();
		for (let i = 0; i < 500; i++) {
			const v = randomDriftSound(r);
			inRangeOnSteps(v);
			keys.add(driftSoundKey(v));
		}
		expect(keys.size).toBeGreaterThan(490);
	});

	it('the dice draws Motion last: about half the rolls move, every shape among them, the rest as before', () => {
		const r = seededRandom(3);
		const moving = new Set<string>();
		let n = 0;
		for (let i = 0; i < 500; i++) {
			const v = randomDriftSound(r);
			if (v.motionDepth > 0) {
				n++;
				moving.add(v.motionShape);
				expect(v.motionDepth).toBeGreaterThanOrEqual(0.15);
				expect(v.motionDepth).toBeLessThanOrEqual(0.5);
			}
		}
		expect(n).toBeGreaterThan(200);
		expect(n).toBeLessThan(300);
		expect(moving.size).toBe(4);
		// The first seven values are the ones drawn before Motion: the same as a roll from before it
		const a = randomDriftSound(seededRandom(11));
		const before = seededRandom(11);
		const lo = 400, hi = 5000;
		const firsts = [before(), before(), before(), before(), before(), before(), before()];
		expect(a.cutoff).toBe(Math.round(lo * (hi / lo) ** firsts[4]));
	});

	it('the dice draws Pulse after Motion: about a quarter of the rolls pulse, every mode among them', () => {
		const r = seededRandom(5);
		const modes = new Set<string>();
		let n = 0;
		for (let i = 0; i < 800; i++) {
			const v = randomDriftSound(r);
			if (v.pulseMode !== 'off') { n++; modes.add(v.pulseMode); expect(v.pulseDepth).toBeGreaterThanOrEqual(0.4); }
		}
		expect(n).toBeGreaterThan(140);
		expect(n).toBeLessThan(260);
		expect(modes.size).toBe(4);
		expect(modes.has('1/32')).toBe(false); // item 39's 1/32 isn't drawn, so every roll stays the sound it was
	});

	it('Pulse Off doesn\'t count when matching a sound, whatever its Depth', () => {
		const d = createDrift();
		const base = driftSoundKey(driftVoice(d));
		d.pulseDepth = 0.2;
		expect(driftSoundKey(driftVoice(d))).toBe(base);
		d.pulseMode = 'duck';
		expect(driftSoundKey(driftVoice(d))).not.toBe(base);
	});

	it('go by the Pulse of any of the song\'s patterns, so a sound stays named on each (driftSoundKeys)', () => {
		const pump = DRIFT_SOUNDS.find((p) => p.id === 'pump')!.sound, picked = driftSoundKey(pump);
		const off = { pulseMode: 'off', pulseDepth: 0.75 } as const, build = { pulseMode: '1/16', pulseDepth: 0.75 } as const;
		// The song's breakdown showing (its Pulse off), then its build; Pump in its other patterns
		expect(driftSoundKeys({ ...pump, ...off }, [pump, build])).toContain(picked);
		expect(driftSoundKeys({ ...pump, ...build }, [pump, off])).toContain(picked);
		expect(driftSoundKeys(pump, [off, build])[0]).toBe(picked);
		// No other pattern: its Pulse changed, it's another sound; a knob turned likewise, in any song
		expect(driftSoundKeys({ ...pump, ...off }, [])).not.toContain(picked);
		expect(driftSoundKeys({ ...pump, cutoff: 900 }, [pump, off])).not.toContain(picked);
		// Never another preset's name: they differ by more than their Pulse
		expect(new Set(DRIFT_SOUNDS.map((p) => driftSoundKey({ ...p.sound, ...off }))).size).toBe(DRIFT_SOUNDS.length);
	});

	it('the dice draws Wave ↔ particle last: about a fifth of the rolls, Fine and Drops among them', () => {
		const r = seededRandom(9);
		const grains = new Set<string>();
		let n = 0;
		for (let i = 0; i < 800; i++) {
			const v = randomDriftSound(r);
			if (v.particle > 0) {
				n++; grains.add(v.grain);
				expect(v.particle).toBeGreaterThanOrEqual(v.grain === 'drops' ? 0.6 : 0.3);
				expect(v.particle).toBeLessThanOrEqual(v.grain === 'drops' ? 1 : 0.7);
			} else expect(v.grain).toBe('fine');
		}
		expect(n).toBeGreaterThan(110);
		expect(n).toBeLessThan(210);
		expect(grains.size).toBe(2);
	});

	it('the dice draws Drops\' runs with Drops only (item 39), every shape and length among them', () => {
		const r = seededRandom(9);
		const shapes = new Set<string>(), lengths = new Set<unknown>();
		for (let i = 0; i < 800; i++) {
			const v = randomDriftSound(r);
			if (v.particle > 0 && v.grain === 'drops') { shapes.add(v.spinShape); lengths.add(v.spinLength); }
			else expect([v.spinShape, v.spinLength]).toEqual(['spin', 2]);
		}
		expect(shapes.size).toBe(3);
		expect(lengths.size).toBe(4);
	});

	it('Drops\' runs count when matching a sound only while Drops is heard', () => {
		const d = createDrift();
		const base = driftSoundKey(driftVoice(d));
		d.spinShape = 'bounce'; d.spinLength = 4;
		expect(driftSoundKey(driftVoice(d))).toBe(base);
		d.particle = 0.5;
		const fine = driftSoundKey(driftVoice(d));
		d.grain = 'drops';
		const bounce = driftSoundKey(driftVoice(d));
		d.spinShape = 'spin';
		expect(driftSoundKey(driftVoice(d))).not.toBe(bounce);
		expect(fine).not.toBe(bounce);
	});

	it('Particle 0 doesn\'t count when matching a sound, whatever its grains', () => {
		const d = createDrift();
		const base = driftSoundKey(driftVoice(d));
		d.grain = 'drops';
		expect(driftSoundKey(driftVoice(d))).toBe(base);
		d.particle = 0.5;
		expect(driftSoundKey(driftVoice(d))).not.toBe(base);
	});

	it('Motion with Depth 0 doesn\'t count when matching a sound', () => {
		const d = createDrift();
		const base = driftSoundKey(driftVoice(d));
		d.motionShape = 'swell'; d.motionRate = 16;
		expect(driftSoundKey(driftVoice(d))).toBe(base);
		d.motionDepth = 0.2;
		expect(driftSoundKey(driftVoice(d))).not.toBe(base);
	});
});

describe('Drift progressions', () => {
	it('hold something in every bar of their length, nothing after it', () => {
		for (const p of DRIFT_PROGRESSIONS) {
			expect([4, 8]).toContain(p.length);
			expect(p.bars).toHaveLength(p.length);
			const c = progressionChords(p.bars);
			expect(c).toHaveLength(8);
			for (let b = 0; b < 8; b++) expect(c[b].some(Boolean), `${p.id} bar ${b + 1}`).toBe(b < p.length);
			for (const bar of p.bars) for (const k of bar) expect(k).toBeLessThan(DRIFT_PLATES);
		}
		expect(new Set(DRIFT_PROGRESSIONS.map((p) => driftProgressionKey(p.length, progressionChords(p.bars)))).size).toBe(DRIFT_PROGRESSIONS.length);
	});

	it('Rise is Am C Em G in A minor: triads a third apart', () => {
		const rise = DRIFT_PROGRESSIONS.find((p) => p.id === 'rise')!;
		expect(rise.bars).toEqual([[0, 1, 2], [1, 2, 3], [2, 3, 4], [3, 4, 5]]);
	});

	it('the dice: 500 rolls start on the key\'s chord, move mostly to a neighbour, never repeat a chord, and vary', () => {
		const r = seededRandom(9);
		const keys = new Set<string>();
		let shared = 0, moves = 0, eights = 0;
		for (let i = 0; i < 500; i++) {
			const p = randomDriftProgression(r);
			expect([4, 8]).toContain(p.length);
			if (p.length === 8) eights++;
			expect(p.bars).toHaveLength(p.length);
			expect(p.bars[0]).toEqual([0, 1, 2]);
			for (let b = 1; b < p.length; b++) {
				expect(p.bars[b].length).toBeGreaterThanOrEqual(3);
				expect(p.bars[b].slice(0, 3)).not.toEqual(p.bars[b - 1].slice(0, 3));
				moves++;
				if (p.bars[b].filter((k) => p.bars[b - 1].includes(k)).length >= 2) shared++;
			}
			keys.add(JSON.stringify(p));
		}
		expect(shared / moves).toBeGreaterThan(0.6);
		expect(eights).toBeGreaterThan(100);
		expect(eights).toBeLessThan(250);
		expect(keys.size).toBeGreaterThan(150);
	});
});
