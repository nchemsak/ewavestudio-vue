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
//
// And how the sound itself keeps up ("Smooth playback": on the iPad the scheduler was on time
// and the sound still broke up). A browser that can't work out the sound in time plays a gap,
// and the audio's clock stands still for it:
// - lost: how far the audio's clock has fallen behind the page's while playing, since Play,
// - the audio gap: the longest wait between two of the sound's blocks this second (audioProbe).
//
// `?perf=32k` and `?perf=plain` try the app another way, to find out what helps a slow device:
// the sound at 32 000 samples a second (duller, a quarter less to work out), and without the
// app's worklets (no limiter, MASTER or Crush: Safari then plays the sound from another thread).

/** Whether the address asks for the readout (`?perf`) */
export const perfWanted = (search: string) => new URLSearchParams(search).has('perf');

export type PerfTry = '32k' | 'plain' | null;
/** What `?perf=…` tries, or null */
export const perfTry = (search: string): PerfTry => {
    const v = new URLSearchParams(search).get('perf');
    return v === '32k' || v === 'plain' ? v : null;
};

/** The browser and its version, short ("Safari 17.5"), or '' */
export function browserName(ua: string): string {
    for (const [name, re] of [['Edge', /Edg\w*\/([\d.]+)/], ['Firefox', /(?:Firefox|FxiOS)\/([\d.]+)/], ['Chrome', /(?:Chrome|CriOS)\/([\d]+)/], ['Safari', /Version\/([\d.]+).*Safari/]] as [string, RegExp][]) {
        const m = re.exec(ua);
        if (m) return `${name} ${m[1]}`;
    }
    return '';
}

/** How far the audio's clock falls behind the page's while it runs, in ms: read() with both now */
export function createLostClock() {
    let page = 0, audio = 0, on = false, lost = 0;
    return {
        /** `running`: playing, the context running. A new run starts from 0 */
        read(pageMs: number, audioS: number, running: boolean): number {
            if (running && !on) { page = pageMs; audio = audioS; lost = 0; }
            else if (running) lost = Math.max(0, pageMs - page - (audioS - audio) * 1000);
            on = running;
            return lost;
        },
    };
}

// The audio thread's own watch: a worklet that notes the longest wait between two blocks (its
// clock, Date.now(), is to the millisecond) and sends it once a second. Only in the readout
const PROBE = `registerProcessor('perf-probe', class extends AudioWorkletProcessor {
    constructor() { super(); this.last = 0; this.max = 0; this.sent = currentTime; }
    process() {
        const t = Date.now();
        if (this.last) this.max = Math.max(this.max, t - this.last);
        this.last = t;
        if (currentTime - this.sent >= 1) { this.port.postMessage(this.max); this.max = 0; this.sent = currentTime; }
        return true;
    }
});`;

/** Starts the watch; `onGap` hears the longest wait, in ms, each second. Returns what stops it */
export async function audioProbe(ctx: AudioContext, onGap: (ms: number) => void): Promise<() => void> {
    if (!ctx.audioWorklet) return () => { };
    const url = URL.createObjectURL(new Blob([PROBE], { type: 'text/javascript' }));
    try { await ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
    const node = new AudioWorkletNode(ctx, 'perf-probe', { numberOfInputs: 0, outputChannelCount: [1] });
    node.port.onmessage = (e) => onGap(e.data);
    node.connect(ctx.destination); // silent: it only has to be asked for its blocks
    return () => { node.port.onmessage = null; node.disconnect(); };
}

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
