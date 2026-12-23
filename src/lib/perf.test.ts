import { describe, expect, it } from 'vitest';
import { browserName, createLostClock, createPerfStats, perfTry, perfWanted } from './perf';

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

    it('names what ?perf=… tries, and the browser', () => {
        expect(perfTry('?perf')).toBeNull();
        expect(perfTry('?perf=32k')).toBe('32k');
        expect(perfTry('?perf=plain')).toBe('plain');
        expect(perfTry('?perf=other')).toBeNull();
        expect(browserName('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15')).toBe('Safari 17.5');
        expect(browserName('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36')).toBe('Chrome 141');
        expect(browserName('x')).toBe('');
    });

    it('counts how far the sound falls behind, from each Play', () => {
        const c = createLostClock();
        expect(c.read(0, 5, false)).toBe(0);
        expect(c.read(1000, 5, true)).toBe(0);
        expect(c.read(2000, 6, true)).toBeCloseTo(0);
        expect(c.read(3000, 6.9, true)).toBeCloseTo(100);
        expect(c.read(4000, 7.9, true)).toBeCloseTo(100);
        expect(c.read(5000, 7.9, false), 'stopped: the last count stays up').toBeCloseTo(100);
        expect(c.read(9000, 8, true), 'Play: from 0').toBe(0);
    });
});
