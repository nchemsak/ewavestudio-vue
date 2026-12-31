import { describe, expect, it } from 'vitest';
import { BACKWARDS_S, backwardsOf, backwardsSeconds, backwardsTimes, crashChanged, crashDefaults, crashFrom, crashPct, crashSemis } from './crash';
import { decodeSample } from './sample';
import { DRUM_KIT2 } from './drumKitData2';

// The song's crash (items 79 and 104)
describe("The song's crash: Sizzle or Backwards, its Level and Tune", () => {
	it('is saved only once it differs; what is saved is checked', () => {
		expect(crashDefaults()).toEqual({ sound: 'sizzle', level: 1, tune: 0 });
		expect(crashChanged(crashDefaults())).toBe(false);
		for (const v of [{ sound: 'backwards' as const }, { level: 0.5 }, { tune: -1 }]) expect(crashChanged({ ...crashDefaults(), ...v })).toBe(true);
		for (const none of [undefined, null, 'x', {}, { sound: 'gong', level: 'loud', tune: NaN }]) expect(crashFrom(none)).toEqual(crashDefaults());
		expect(crashFrom({ sound: 'backwards', level: 9, tune: -40 })).toEqual({ sound: 'backwards', level: 2, tune: -12 });
		expect(crashFrom({ sound: 'backwards', level: 0.4, tune: 3.4 })).toEqual({ sound: 'backwards', level: 0.4, tune: 3 });
		expect([crashPct({ ...crashDefaults(), level: 1.25 }), crashSemis({ ...crashDefaults(), tune: 4 }), crashSemis({ ...crashDefaults(), tune: -4 })]).toEqual(['125%', '+4 st', '-4 st']);
	});

	it('Backwards ends on the beat, however it is tuned, and never starts before the bar it swells through', () => {
		expect(backwardsSeconds(0)).toBeCloseTo(BACKWARDS_S, 6);
		expect(backwardsSeconds(12)).toBeCloseTo(BACKWARDS_S / 2, 6);
		// 100 BPM: a bar is 2.4 s, room for all of it
		expect(backwardsTimes(2.4, 0, 0)).toEqual({ start: 2.4 - BACKWARDS_S, skip: 0 });
		// 174 BPM: 1.38 s, its first 0.22 s left out
		const fast = backwardsTimes(1.38, 0, 0)!;
		expect(fast.start).toBe(0);
		expect(fast.skip).toBeCloseTo(BACKWARDS_S - 1.38, 6);
		// An octave down it's 3.2 s: the bar's worth of its end
		expect(backwardsTimes(2.4, 0, -12)!.skip).toBeCloseTo(0.8, 6);
		// Marked on the bar's last moment: not worth starting
		expect(backwardsTimes(2.4, 2.35, 0)).toBeNull();
	});

	it("is the kit's Sizzle the other way round, as loud as it was picked: 5 dB over the Sizzle", () => {
		const { data, sampleRate } = DRUM_KIT2.sizzle!;
		const x = decodeSample(data), y = backwardsOf(x, sampleRate);
		expect(y).toHaveLength(Math.round(BACKWARDS_S * sampleRate));
		const rms = (a: ArrayLike<number>, from: number, to: number) => {
			let s = 0;
			const i0 = Math.round(from * sampleRate), i1 = Math.min(a.length, Math.round(to * sampleRate));
			for (let i = i0; i < i1; i++) s += a[i]! ** 2;
			return Math.sqrt(s / (i1 - i0));
		};
		// It swells: each fifth of a second louder than the one before
		const steps = Array.from({ length: 8 }, (_, k) => rms(y, k * 0.2, (k + 1) * 0.2));
		for (let k = 1; k < 8; k++) expect(steps[k]).toBeGreaterThan(steps[k - 1]! * 1.5);
		// Each one's loudest 400 ms: the Sizzle's start, Backwards' end (BACKWARDS_GAIN)
		const db = 20 * Math.log10(rms(y, 1.2, 1.6) / rms(x, 0, 0.4));
		expect(db).toBeCloseTo(5.1, 1);
	});
});
