import { describe, it, expect } from 'vitest';
import { lfoMovesInfo } from './lfoMoves';

describe('what the LFO moves, in the Play view (items 72, 97)', () => {
    it('names each target and the knob it moves', () => {
        expect([lfoMovesInfo('filter').name, lfoMovesInfo('filter').knob]).toEqual(['Filter', 'Cutoff']);
        expect([lfoMovesInfo('pitch').name, lfoMovesInfo('pitch').knob]).toEqual(['Pitch', 'Bend']);
        expect([lfoMovesInfo('pwm').name, lfoMovesInfo('pwm').knob]).toEqual(['Pulse', 'Width']);
        expect([lfoMovesInfo('amp').name, lfoMovesInfo('amp').knob]).toEqual(['Level', 'Volume']);
        expect([lfoMovesInfo('fm').name, lfoMovesInfo('fm').knob]).toEqual(['FM', 'Amount']);
        expect(lfoMovesInfo('nonsense').name).toBe('Filter');
    });

    it('places values along the knob\'s whole turn, each on its control\'s scale', () => {
        const f = lfoMovesInfo('filter');
        expect(f.norm(100)).toBe(0);
        expect(f.norm(10000)).toBe(1);
        expect(f.norm(1000)).toBeCloseTo(0.5); // by octaves: 1 kHz is half way
        expect(f.norm(20)).toBe(0);
        expect(lfoMovesInfo('pitch').norm(-1)).toBe(0);
        expect(lfoMovesInfo('pitch').norm(0)).toBe(0.5);
        expect(lfoMovesInfo('pwm').norm(5)).toBe(0);
        expect(lfoMovesInfo('pwm').norm(50)).toBe(1);
        expect(lfoMovesInfo('amp').norm(0.75)).toBe(0.75);
        expect(lfoMovesInfo('fm').norm(25)).toBe(0.5); // the Amount knob goes to 50
        expect(lfoMovesInfo('fm').norm(80)).toBe(1);
    });

    it('writes values as the controls do', () => {
        expect(lfoMovesInfo('filter').text(440)).toBe('440 Hz');
        expect(lfoMovesInfo('filter').text(2500)).toBe('2.5 kHz');
        expect(lfoMovesInfo('pitch').text(0.25)).toBe('+3 st');
        expect(lfoMovesInfo('pitch').text(-0.5)).toBe('−6 st');
        expect(lfoMovesInfo('pitch').text(0)).toBe('±0 st');
        expect(lfoMovesInfo('amp').text(0.5)).toBe('50%');
    });
});
