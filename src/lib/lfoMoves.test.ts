import { describe, it, expect } from 'vitest';
import { lfoLean } from './lfoMoves';
import type { LfoView } from './lfoVisual';

const REST: LfoView = { cutoff: null, cutoffRange: null, pulseWidth: null, pulseRange: null, bend: null, bendRange: null, fmAmount: null, fmAmountRange: null, level: null, levelRange: null };

describe('where the LFO is in its swing, for the Simple view\'s pictures (item 103)', () => {
    it('goes from −1 at the bottom of the swing to 1 at its top, on each target\'s own scale', () => {
        expect(lfoLean({ ...REST, cutoff: 500, cutoffRange: [500, 1500] }, 'filter')).toBe(-1);
        expect(lfoLean({ ...REST, cutoff: 1000, cutoffRange: [500, 1500] }, 'filter')).toBe(0);
        expect(lfoLean({ ...REST, bend: 0.25, bendRange: 0.25 }, 'pitch')).toBe(1);
        expect(lfoLean({ ...REST, bend: 0, bendRange: 0.25 }, 'pitch')).toBe(0);
        expect(lfoLean({ ...REST, pulseWidth: 20, pulseRange: [10, 50] }, 'pwm')).toBeCloseTo(-0.5);
        expect(lfoLean({ ...REST, level: 0.75, levelRange: [0.25, 0.75] }, 'amp')).toBe(1);
        expect(lfoLean({ ...REST, fmAmount: 90, fmAmountRange: [0, 50] }, 'fm')).toBe(1); // never past its end
    });

    it('is null at rest: nothing playing, no depth, or another thing moved', () => {
        for (const t of ['filter', 'pitch', 'pwm', 'amp', 'fm']) expect(lfoLean(REST, t)).toBe(null);
        expect(lfoLean({ ...REST, cutoffRange: [500, 1500] }, 'filter')).toBe(null);
        expect(lfoLean({ ...REST, cutoff: 700, cutoffRange: [700, 700] }, 'filter')).toBe(null);
        expect(lfoLean({ ...REST, cutoff: 700, cutoffRange: [500, 1500] }, 'pitch')).toBe(null);
    });
});
