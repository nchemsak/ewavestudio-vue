import { describe, expect, it } from 'vitest';
import { encodeSample } from '../audio/sample';
import { drumPicture, hitSeconds } from './drumPicture';

// A hit of 0.1 s that dies away
const hit = (n = 4410, loud = 1) => ({ name: '', sampleRate: 44100, data: encodeSample(Float32Array.from({ length: n }, (_, i) => loud * Math.sin(i / 3) * (1 - i / n))) }) as any;
const ys = (d: string) => (d.match(/-?[\d.]+/g) ?? []).map(Number).filter((_, i) => i % 2 === 1);

describe('drumPicture', () => {
	it('draws a hit as one closed shape, and a line without one', () => {
		const d = drumPicture(hit(), 0, 1, 40);
		expect(d).toMatch(/^M/);
		expect(d).toMatch(/Z$/);
		expect(d).not.toContain('NaN');
		expect(drumPicture(null)).toBe('M0 30 L200 30');
	});
	it('fills its height, however quiet the hit', () => {
		for (const loud of [1, 0.1]) expect(Math.min(...ys(drumPicture(hit(4410, loud), 0, 1, 40)))).toBeCloseTo(3, 0);
	});
	it('says how long a hit is', () => {
		expect(hitSeconds(hit())).toBeCloseTo(0.1, 2);
	});
});
