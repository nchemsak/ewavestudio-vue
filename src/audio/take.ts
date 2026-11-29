// src/audio/take.ts
// Record a take (the plan's item 32): the app's output as it's heard, after the limiter, written
// to a 32-bit float WAV. Unlike Export audio, which renders the settings as they are when it's
// pressed, a take records the sound itself: knob moves, mutes, solos, slots, the chain, MIDI
// notes and presets clicked while it plays.
//
// A tiny AudioWorklet (its source below, loaded from a Blob URL as the bit crusher's is) reads
// the output's two channels from a frame the page names (a bar's first step), interleaves them
// and posts them in chunks with each chunk's swing (half its peak to peak, so the drive's steady
// DC offset counts as silence). useTakeRecorder.ts collects the chunks and, after Stop, ends the
// take once the tail has faded (tailEnd()). The pure parts here are unit-tested.

export const TAKE_PROCESSOR = 'ew-take-recorder';
export const TAKE_MAX_S = 20 * 60;       // about 460 MB at 48 kHz: a take stops itself there
export const TAKE_CHUNK_FRAMES = 4096;   // about 85 ms at 48 kHz a chunk
export const TAIL_QUIET = 1e-4;          // −80 dBFS: the tail has faded under this
export const TAIL_HOLD_S = 0.4;          // ... and stayed under it this long
export const TAIL_MAX_S = 12;            // at most this long after Stop (a long reverb, an echo)
export const TAKE_FADE_S = 0.01;         // the last 10 ms faded, so the take ends without a click

// The worklet. It must use no outside names: its source is this string.
export const takeProcessorSource = (chunkFrames = TAKE_CHUNK_FRAMES) => `
class TakeRecorder extends AudioWorkletProcessor {
	constructor() {
		super();
		this.from = Infinity;   // the frame the take starts on
		this.on = false;
		this.buf = new Float32Array(${chunkFrames} * 2);
		this.n = 0;
		this.lo = Infinity; this.hi = -Infinity; this.lo2 = Infinity; this.hi2 = -Infinity;
		this.port.onmessage = (e) => {
			const m = e.data;
			if (m.cmd === 'start') { this.from = m.frame; this.on = true; }
			if (m.cmd === 'stop') { this.flush(); this.on = false; this.from = Infinity; this.port.postMessage({ done: true }); }
		};
	}
	flush() {
		if (!this.n) return;
		const data = this.buf.slice(0, this.n * 2);
		const swing = Math.max((this.hi - this.lo) / 2, (this.hi2 - this.lo2) / 2);
		this.port.postMessage({ data, swing }, [data.buffer]);
		this.n = 0;
		this.lo = Infinity; this.hi = -Infinity; this.lo2 = Infinity; this.hi2 = -Infinity;
	}
	process(inputs) {
		if (!this.on) return true;
		const ch = inputs[0] || [];
		const l = ch[0], r = ch[1] || ch[0];
		const len = l ? l.length : 128;
		for (let i = 0; i < len; i++) {
			if (currentFrame + i < this.from) continue;
			const a = l ? l[i] : 0, b = r ? r[i] : 0;
			this.buf[this.n * 2] = a;
			this.buf[this.n * 2 + 1] = b;
			if (a < this.lo) this.lo = a; if (a > this.hi) this.hi = a;
			if (b < this.lo2) this.lo2 = b; if (b > this.hi2) this.hi2 = b;
			if (++this.n === ${chunkFrames}) this.flush();
		}
		return true;
	}
}
registerProcessor('${TAKE_PROCESSOR}', TakeRecorder);
`;

const loaded = new WeakMap<BaseAudioContext, Promise<void>>();
export function loadTakeRecorder(ctx: AudioContext): Promise<void> {
	let p = loaded.get(ctx);
	if (!p) {
		const url = URL.createObjectURL(new Blob([takeProcessorSource()], { type: 'text/javascript' }));
		p = ctx.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
		loaded.set(ctx, p);
	}
	return p;
}

/**
 * Where a take ends after Stop: given the swing of each chunk recorded since Stop (in order) and
 * how many chunks of quiet make "faded" (`hold`), the number of those chunks to keep: up to the
 * last loud one and one quiet chunk after it (a little room for the fade). null while the tail
 * hasn't faded for `hold` chunks yet.
 */
export function tailEnd(swings: readonly number[], hold: number, quiet = TAIL_QUIET): number | null {
	let lastLoud = -1;
	for (let i = 0; i < swings.length; i++) if (swings[i] > quiet) lastLoud = i;
	const quietAfter = swings.length - 1 - lastLoud;
	if (quietAfter < hold) return null;
	return Math.min(swings.length, lastLoud + 2);
}

/** The take's time as the REC key shows it: 0:42, 12:05 */
export function takeTime(seconds: number): string {
	const s = Math.max(0, Math.floor(seconds));
	return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Fades the last `frames` frames of an interleaved stereo take (its chunks in order) out to
 * silence, in place, across chunk boundaries.
 */
export function fadeOutChunks(chunks: Float32Array[], frames: number): void {
	let left = frames;
	for (let c = chunks.length - 1; c >= 0 && left > 0; c--) {
		const ch = chunks[c];
		const n = ch.length / 2;
		for (let i = n - 1; i >= 0 && left > 0; i--, left--) {
			// left counts down from `frames` to 1: the gain rises from 0 at the end
			const g = (frames - left) / frames;
			ch[i * 2] *= g;
			ch[i * 2 + 1] *= g;
		}
	}
}
