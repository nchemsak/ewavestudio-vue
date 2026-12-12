import { describe, expect, it } from 'vitest';
import { clockText, songSeconds } from './songClock';

describe('songSeconds', () => {
    it('is the bars at the tempo: a bar of 16 steps is 2 s at 120 BPM', () => {
        expect(songSeconds(1, 120)).toBe(2);
        expect(songSeconds(44, 120)).toBe(88);
        expect(songSeconds(48, 90)).toBeCloseTo(128, 9);
    });
    it('is 0 for no song or no tempo', () => {
        expect(songSeconds(0, 120)).toBe(0);
        expect(songSeconds(8, 0)).toBe(0);
        expect(songSeconds(NaN, 120)).toBe(0);
    });
    it('counts the steps in a bar', () => {
        expect(songSeconds(2, 120, 8)).toBe(2);
    });
});

describe('clockText', () => {
    it('writes minutes and seconds', () => {
        expect(clockText(0)).toBe('0:00');
        expect(clockText(4)).toBe('0:04');
        expect(clockText(88)).toBe('1:28');
        expect(clockText(725)).toBe('12:05');
    });
    it('rounds down, as a clock does, but not below a whole second it has reached', () => {
        expect(clockText(0.99)).toBe('0:00');
        expect(clockText(59.999)).toBe('0:59');
        expect(clockText(3 * 0.125 * 8)).toBe('0:03'); // 24 steps of 0.125 s: exactly 3, not 2.999…
    });
    it('shows hours past an hour, and never less than 0:00', () => {
        expect(clockText(3600)).toBe('1:00:00');
        expect(clockText(3725)).toBe('1:02:05');
        expect(clockText(-5)).toBe('0:00');
        expect(clockText(Infinity)).toBe('0:00');
    });
});
