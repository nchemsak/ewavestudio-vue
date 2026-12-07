import { describe, expect, it } from 'vitest';
import { applyDrift, chordsFrom, createDrift, driftSnapshot, DRIFT_DEFAULTS, resetDrift, togglePlate, copyToNextBar, carriesOn } from './drift';

describe('the Drift machine\'s settings', () => {
	it('start at the factory sound, nothing held, 4 bars', () => {
		const d = createDrift();
		expect(d.voices).toBe(DRIFT_DEFAULTS.voices);
		expect(d.length).toBe(4);
		expect(d.chords).toHaveLength(8);
		expect(d.chords.flat().some(Boolean)).toBe(false);
	});

	it('save and load back, keeping values within their ranges', () => {
		const d = createDrift();
		togglePlate(d, 2, 3);
		Object.assign(d, { voices: 7, cutoff: 500, attack: 2, level: 0.3, pedals: 0.1, length: 8, muted: true });
		const e = createDrift();
		applyDrift(e, JSON.parse(JSON.stringify(driftSnapshot(d))));
		expect(driftSnapshot(e)).toEqual(driftSnapshot(d));
		expect(e.chords[2][3]).toBe(true);

		applyDrift(e, { sound: { voices: 40, cutoff: 1, attack: 'x' }, length: 5, level: 9 });
		expect(e.voices).toBe(7);
		expect(e.cutoff).toBe(150);
		expect(e.attack).toBe(2);
		expect(e.length).toBe(4);
		expect(e.level).toBe(1);
	});

	it('Wave ↔ particle: saved, kept within 0..1, and a sound saved before it gets the plain swarm', () => {
		const d = createDrift();
		Object.assign(d, { particle: 0.6, grain: 'drops' });
		const e = createDrift();
		applyDrift(e, JSON.parse(JSON.stringify(driftSnapshot(d))));
		expect([e.particle, e.grain]).toEqual([0.6, 'drops']);
		applyDrift(e, { sound: { particle: 4, grain: 'sand' } });
		expect([e.particle, e.grain]).toEqual([1, 'fine']);
		applyDrift(e, { sound: { voices: 5 } });
		expect([e.particle, e.grain]).toEqual([0, 'fine']);
	});

	it('Drops\' runs (item 39): saved, unknown ones read as Spin over 2 bars, as a sound saved before them', () => {
		const d = createDrift();
		Object.assign(d, { particle: 0.6, grain: 'drops', spinShape: 'rise', spinLength: 'chord' });
		const e = createDrift();
		applyDrift(e, JSON.parse(JSON.stringify(driftSnapshot(d))));
		expect([e.spinShape, e.spinLength]).toEqual(['rise', 'chord']);
		applyDrift(e, { sound: { spinShape: 'roll', spinLength: 3 } });
		expect([e.spinShape, e.spinLength]).toEqual(['spin', 2]);
		applyDrift(e, { sound: { spinShape: 'bounce', spinLength: 4 } });
		applyDrift(e, { sound: { voices: 5 } });
		expect([e.spinShape, e.spinLength]).toEqual(['spin', 2]);
	});

	it('read damaged chords as nothing held', () => {
		expect(chordsFrom('no').flat().some(Boolean)).toBe(false);
		expect(chordsFrom([[true, 'yes', 1], null])[0]).toEqual([true, false, false, false, false, false]);
	});

	it('go back to the factory on File → New', () => {
		const d = createDrift();
		togglePlate(d, 0, 0);
		d.voices = 3;
		resetDrift(d);
		expect(d.voices).toBe(DRIFT_DEFAULTS.voices);
		expect(d.chords[0][0]).toBe(false);
	});
});

describe('the phone\'s Copy and the carried notes', () => {
	it('copies a bar into the next and says which, never past the last bar', () => {
		const d = createDrift();
		togglePlate(d, 0, 0);
		togglePlate(d, 0, 2);
		togglePlate(d, 1, 5);
		expect(copyToNextBar(d, 0)).toBe(1);
		expect(d.chords[1]).toEqual([true, false, true, false, false, false]);
		expect(d.chords[0]).toEqual([true, false, true, false, false, false]);
		expect(d.chords[1]).not.toBe(d.chords[0]);
		expect(copyToNextBar(d, d.length - 1)).toBe(-1);
		d.length = 8;
		expect(copyToNextBar(d, 3)).toBe(4);
	});
	it('marks the plates held into the next bar, the last bar round to the first', () => {
		const d = createDrift();
		togglePlate(d, 0, 0);
		togglePlate(d, 1, 0);
		togglePlate(d, 1, 1);
		togglePlate(d, 3, 1);
		togglePlate(d, 0, 1);
		expect(carriesOn(d.chords, 4, 0)).toEqual([true, true, false, false, false, false]);
		expect(carriesOn(d.chords, 4, 1)).toEqual([false, false, false, false, false, false]);
		expect(carriesOn(d.chords, 4, 3)).toEqual([false, true, false, false, false, false]);
		expect(carriesOn(d.chords, 1, 0)).toEqual([false, false, false, false, false, false]);
	});
});
