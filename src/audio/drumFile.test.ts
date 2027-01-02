import { describe, expect, it } from 'vitest';
import { FILE_MAX_S, fileSoundName, fileToSound } from './drumFile';
import { kWeighted } from './drums';
import { decodeSample, sampleSeconds } from './sample';

const SR = 44100;
const tone = (seconds: number, amp: (t: number) => number, hz = 440) => Float32Array.from({ length: Math.round(seconds * SR) }, (_, i) => Math.sin((2 * Math.PI * hz * i) / SR) * amp(i / SR));
const peakOf = (x: Float32Array) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
const made = (channels: Float32Array[]) => { const m = fileToSound(channels, SR)!; return { ...m, x: decodeSample(m.sound.data), seconds: sampleSeconds(m.sound) }; };

describe('your own file as a drum (item 118)', () => {
	it('takes its name from the file', () => {
		expect(['Kick_808-hard.wav', 'C:\\\\sounds\\\\My  Snare.MP3', 'a.b.flac', '.wav', 'A very long name for a door slamming shut.ogg'].map(fileSoundName))
			.toEqual(['Kick 808-hard', 'My Snare', 'a.b', 'Your file', 'A very long name for a d']);
	});

	it('starts where the sound does, and ends where it has faded', () => {
		const x = new Float32Array(3 * SR), hit = tone(0.5, (t) => Math.exp(-t * 20));
		x.set(hit, SR);
		const m = made([x]);
		expect(m.cut).toBe(false);
		expect(m.seconds).toBeGreaterThan(0.2);
		expect(m.seconds).toBeLessThan(0.35);
		expect(peakOf(m.x.subarray(0, Math.round(0.004 * SR)))).toBeLessThan(0.01); // 5 ms before it
		expect(peakOf(m.x.subarray(0, Math.round(0.01 * SR)))).toBeGreaterThan(0.5);
		// the same with a hiss under it all
		let s = 1;
		const hiss = x.map((v) => v + (((s = (s * 16807) % 2147483647) / 2147483647) - 0.5) * 0.004);
		expect(made([hiss]).seconds).toBeLessThan(2.1);
		expect(peakOf(made([hiss]).x.subarray(0, Math.round(0.01 * SR)))).toBeGreaterThan(0.5);
	});

	it("keeps a slow swell's start, and its first 5 seconds of a long one, faded", () => {
		const swell = made([tone(4, (t) => t / 4)]);
		expect(swell.seconds).toBeGreaterThan(3.9);
		const long = made([tone(8, () => 0.5)]);
		expect(long.cut).toBe(true);
		expect(long.seconds).toBeCloseTo(FILE_MAX_S, 2);
		expect(peakOf(long.x.subarray(-200))).toBeLessThan(0.12 * peakOf(long.x));
		expect(made([tone(4.9, () => 0.5)]).cut).toBe(false);
	});

	it("as loud as the kit, however loud the file: a short hit's peak at −1 dBFS, a long loud one no louder than the kit's kick", () => {
		const click = (amp: number) => made([tone(0.03, (t) => amp * Math.exp(-t * 300), 1500)]);
		for (const amp of [1, 0.01]) expect(peakOf(click(amp).x)).toBeCloseTo(0.891, 2);
		const loud = (x: Float32Array) => { const k = kWeighted(x, SR), w = 4410; let best = 0; for (let i = 0; i + w <= k.length; i += 441) best = Math.max(best, k.subarray(i, i + w).reduce((a, v) => a + v * v, 0) / w); return 10 * Math.log10(best); };
		const square = made([tone(1, () => 1).map(Math.sign)]);
		expect(loud(square.x)).toBeLessThan(-7.7);
		expect(loud(square.x)).toBeGreaterThan(-8.1);
	});

	it('both ears as one; one of them where they cancel out; nothing of a silent file', () => {
		const a = tone(0.3, () => 0.5), b = tone(0.3, () => 0.5, 660);
		const both = made([a, b]).x, sum = made([a.map((v, i) => (v + b[i]!) / 2)]).x;
		expect(both).toEqual(sum);
		expect(made([a, a.map((v) => -v)]).x).toEqual(made([a]).x);
		expect(fileToSound([new Float32Array(SR)], SR)).toBeNull();
		expect(fileToSound([new Float32Array(0)], SR)).toBeNull();
	});
});
