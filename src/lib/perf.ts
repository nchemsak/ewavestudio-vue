// src/lib/perf.ts
// The hidden ?perf readout (item 74, note 18: on an older iPad the sound broke up now and then).
// Opened as …/studio2/?perf, the app shows in a corner how the live scheduler keeps up, for the
// maintainer to read off a slow device and send back. Each second, while playing:
// - the longest gap between the scheduler's ticks (25 ms when all is well; past 100 ms, the
//   SCHEDULE_AHEAD_S look-ahead, notes come late),
// - the margin: the least time a step was scheduled before its sound (up to 100 ms; under 0, late),
// - the longest gap between the screen's frames (16.7 ms at 60 Hz: the page's own work, the views),
// and since the page opened, the steps scheduled late and the steps skipped (a tick so late a
// whole step had passed); with the audio's sample rate and latencies (PerfReadout.vue).

/** Whether the address asks for the readout (`?perf`) */
export const perfWanted = (search: string) => new URLSearchParams(search).has('perf');

export type PerfPeriod = {
    tickGapMs: number;        // the longest gap between ticks, this period
    marginMs: number | null;  // the least lead of a step scheduled this period (null: none)
    frameGapMs: number;       // the longest gap between frames, this period
    late: number;             // steps scheduled after their time, since the start
    skipped: number;          // steps skipped, since the start
};

export function createPerfStats() {
    let lastTick = -1, lastFrame = -1;
    let tickGap = 0, frameGap = 0, margin = Infinity;
    let late = 0, skipped = 0;
    return {
        /** A scheduler tick at `nowMs` (performance.now()) */
        tick(nowMs: number) {
            if (lastTick >= 0) tickGap = Math.max(tickGap, nowMs - lastTick);
            lastTick = nowMs;
        },
        /** A step scheduled `leadS` seconds before its sound */
        step(leadS: number) {
            margin = Math.min(margin, leadS * 1000);
            if (leadS < 0) late++;
        },
        /** Steps skipped, all at once */
        skip(n: number) { skipped += n; },
        /** Stopped: the next tick starts a new run, not a gap */
        stop() { lastTick = -1; },
        /** A frame drawn at `nowMs` */
        frame(nowMs: number) {
            if (lastFrame >= 0) frameGap = Math.max(frameGap, nowMs - lastFrame);
            lastFrame = nowMs;
        },
        /** This period's numbers, and a fresh period */
        take(): PerfPeriod {
            const out = { tickGapMs: tickGap, marginMs: margin === Infinity ? null : margin, frameGapMs: frameGap, late, skipped };
            tickGap = 0; frameGap = 0; margin = Infinity;
            return out;
        },
    };
}

export type PerfStats = ReturnType<typeof createPerfStats>;
