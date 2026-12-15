import { describe, it, expect } from 'vitest';
import { MASTER, masterEq, masterFiles, masterGain, masterState } from './master';

const SR = 48000;
const sine = (amp: number, hz: number, seconds: number) => {
	const n = Math.round(seconds * SR);
	const out = new Float32Array(n);
	for (let i = 0; i < n; i++) out[i] = amp * Math.sin((2 * Math.PI * hz * i) / SR);
	return out;
};
const rms = (c: Float32Array, from = 0) => {
	let s = 0;
	for (let i = from; i < c.length; i++) s += c[i] * c[i];
	return Math.sqrt(s / (c.length - from));
};
const db = (x: number) => 20 * Math.log10(x);
// A sine through the EQ alone, its level change (dB) once it has settled
const eqDb = (hz: number) => {
	const st = masterState(SR, MASTER, 1);
	const x = sine(0.1, hz, 0.5);
	const y = x.map((v) => masterEq(st, 0, v));
	const from = Math.round(0.25 * SR);
	return db(rms(y, from) / rms(x, from));
};

describe('the master switch', () => {
	it('its EQ: flat through the music, a low cut under 30 Hz, +2 dB of air above 10 kHz', () => {
		expect(Math.abs(eqDb(1000))).toBeLessThan(0.15);
		expect(Math.abs(eqDb(200))).toBeLessThan(0.15);
		expect(eqDb(30)).toBeCloseTo(-3, 0); // a Butterworth's corner
		expect(eqDb(10)).toBeLessThan(-18);
		expect(eqDb(18000)).toBeGreaterThan(1.6);
		expect(eqDb(18000)).toBeLessThan(2.1);
	});

	it('its compressor: +6 dB under the threshold, 2:1 well over it, smoothly', () => {
		const settle = (peak: number) => {
			const st = masterState(SR, MASTER, 0);
			let g = 0;
			for (let i = 0; i < SR; i++) g = masterGain(st, peak);
			return db(g);
		};
		expect(settle(0.01)).toBeCloseTo(6, 3); // −40 dBFS: only the gain into the limiter
		// −4 dBFS, 16 dB over −20: 8 dB taken away, 6 added
		expect(settle(10 ** (-4 / 20))).toBeCloseTo(-2, 1);
		// Slow to come down (30 ms attack) and slower to go back (300 ms)
		const st = masterState(SR, MASTER, 0);
		const g = [] as number[];
		for (let i = 0; i < SR; i++) g.push(db(masterGain(st, i < SR / 2 ? 0.63 : 0.01)));
		expect(g[Math.round(0.001 * SR)]).toBeGreaterThan(5.5); // 1 ms in: hardly any yet
		expect(g[Math.round(0.03 * SR)]).toBeLessThan(3); // about two-thirds of the way at 30 ms
		expect(g[SR / 2 + Math.round(0.03 * SR)]).toBeLessThan(1); // still down 30 ms after
		expect(g[SR - 1]).toBeGreaterThan(4); // most of the way back half a second later (τ 300 ms)
	});

	it('the export: the stems still add up to the mix, louder', () => {
		const a = [sine(0.5, 110, 0.5), sine(0.45, 110, 0.5)];
		const b = [sine(0.3, 440, 0.5), sine(0.25, 660, 0.5)];
		const mix = a.map((c, ch) => c.map((x, i) => x + b[ch][i]));
		const [m, sa, sb] = masterFiles([
			{ part: 'mix', channels: mix }, { part: 'synth', channels: a }, { part: 'bass', channels: b },
		], SR);
		for (let ch = 0; ch < 2; ch++) {
			for (let i = 0; i < mix[0].length; i += 89) expect(sa.channels[ch][i] + sb.channels[ch][i]).toBeCloseTo(m.channels[ch][i], 5);
		}
		// Peaks near 0 dBFS lose about as much as the gain adds; the stems keep their parts' names
		expect(m.part).toBe('mix');
		expect(sb.part).toBe('bass');
		expect(rms(m.channels[0])).toBeGreaterThan(rms(mix[0]) * 0.9);
		// A quiet sound comes out 6 dB louder
		const quiet = [sine(0.02, 440, 0.5)];
		const [q] = masterFiles([{ part: 'mix', channels: quiet }], SR);
		expect(db(rms(q.channels[0], SR / 4) / rms(quiet[0], SR / 4))).toBeCloseTo(6, 0);
	});

	it('a loop: the EQ and the compressor start where they\'d be as it plays round, not from rest', () => {
		const loop = [sine(0.6, 100, 0.25)]; // 25 whole cycles: it loops without a step
		const [once] = masterFiles([{ part: 'mix', channels: loop }], SR, false);
		const [round] = masterFiles([{ part: 'mix', channels: loop }], SR, true);
		// From rest, the compressor starts at no reduction, so the start is louder than the end
		const start = (c: Float32Array) => rms(c.subarray(0, Math.round(0.01 * SR)));
		const end = (c: Float32Array) => rms(c.subarray(c.length - Math.round(0.01 * SR)));
		expect(start(once.channels[0])).toBeGreaterThan(end(once.channels[0]) * 1.1);
		// Round a loop, its start is as its end
		expect(start(round.channels[0]) / end(round.channels[0])).toBeCloseTo(1, 1);
	});
});
