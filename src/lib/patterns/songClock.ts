// The transport display's clock (item 59, the maintainer's 8: "a timer/clock that shows the
// length of the full CHAIN song"). Pure, unit-tested; SongDisplay.vue shows it.

// A song's length in seconds: its bars at the tempo (a step is a sixteenth: a quarter of a beat).
// Swing moves notes inside the bar, not the bar lines, so it changes nothing here.
export function songSeconds(bars: number, bpm: number, steps = 16): number {
    if (!(bars > 0) || !(bpm > 0)) return 0;
    return bars * steps * (60 / bpm / 4);
}

// "1:28", "0:04", "12:05": whole seconds, rounded down (a clock doesn't show 0:01 until it's
// one second in); "1:00:00" past an hour
export function clockText(seconds: number): string {
    const t = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds + 1e-6 : 0));
    const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    const ss = String(s).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
