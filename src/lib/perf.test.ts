import { describe, expect, it } from 'vitest';
import { createPerfStats, perfWanted } from './perf';

describe('the ?perf readout (item 74)', () => {
    it('is wanted only when the address says ?perf', () => {
        expect(perfWanted('?perf')).toBe(true);
        expect(perfWanted('?x=1&perf')).toBe(true);
        expect(perfWanted('')).toBe(false);
        expect(perfWanted('?performance')).toBe(false);
    });

    it('keeps each period\'s longest gaps and least margin, and the late and skipped steps since the start', () => {
        const p = createPerfStats();
        for (const t of [0, 25, 50, 120, 145]) p.tick(t);
        p.step(0.09); p.step(0.03); p.step(-0.01);
        p.skip(2);
        p.frame(0); p.frame(17); p.frame(60);
        expect(p.take()).toEqual({ tickGapMs: 70, marginMs: -10, frameGapMs: 43, late: 1, skipped: 2 });
        // A fresh period: the gaps and the margin start again, the counts go on
        p.tick(170);
        expect(p.take()).toEqual({ tickGapMs: 25, marginMs: null, frameGapMs: 0, late: 1, skipped: 2 });
    });

    it('counts no gap across a stop', () => {
        const p = createPerfStats();
        p.tick(0); p.tick(25);
        p.stop();
        p.tick(5000); p.tick(5025);
        expect(p.take().tickGapMs).toBe(25);
    });
});
