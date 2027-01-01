// src/audio/sweep.ts
// The song's sweep (the plan's item 106; docs/patterns.md, "The song's sweep"): what carries a song into
// a part, where a cell of the chain is marked for it (slots.ts, barsToMark), for both engines:
// - Wind: a rush of air over the bars before, rising and narrowing, fluttering quicker and quicker, a
//   sixteenth of nothing before the beat it leads to;
// - Boom: a low note that falls away, and the air with it, on that beat;
// - Both.
// The maintainer's picks by ear, of five. Round every pedal and Chop, straight to the Volume, but the
// Drums machine's: its Level, its mute and solo, its stem. Laid a bar at a time, so an engine only has
// to know how many bars off the next marked cell is, and a jump, a new tempo or a mark made in the
// middle still counts.
import { SWEEP_GAINS, type SongSweep } from '../lib/machines/sweep';

/** What's sounding, to be stopped with the song */
export type SweepSounding = { end: number; cut(at: number): void };

const curve = (n: number, f: (x: number) => number) => Float32Array.from({ length: n }, (_, i) => f(i / (n - 1)));
const SEAM_S = .012; // a bar's wind fades into the next one's
const clamp = (x: number) => Math.min(1, Math.max(0, x));

const noises = new Map<number, AudioBuffer>(); // (a few seconds of it, the same each time, gone round)
function noise(ctx: BaseAudioContext): AudioBufferSourceNode {
	let b = noises.get(ctx.sampleRate);
	if (!b) {
		b = ctx.createBuffer(2, Math.ceil(5 * ctx.sampleRate), ctx.sampleRate);
		let a = 9;
		for (let c = 0; c < 2; c++) {
			const d = b.getChannelData(c);
			for (let i = 0; i < d.length; i++) { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; d[i] = a / 2147483648 - 1; }
		}
		noises.set(ctx.sampleRate, b);
	}
	const src = ctx.createBufferSource();
	src.buffer = b;
	src.loop = true;
	return src;
}

/** The Wind's place: 0 where it starts, 1 where it stops, `left` beats before the beat it leads to */
export const windAt = (left: number, bars: number, beats = 4): number => clamp((bars * beats - left) / (bars * beats - .25));
/** Its flutter there: eighths, then sixteenths in the last two bars, thirty-seconds in the last one; deeper as it goes */
export const windFlutter = (left: number, x: number): number =>
	1 - (.25 + .6 * x) * (.5 - .5 * Math.cos(2 * Math.PI * left * (left > 8 ? 2 : left > 4 ? 4 : 8))) ** 1.5;
export const windGain = (x: number): number => 10 ** ((-34 + 34 * x ** .8) / 20);

/** One bar of the Wind, from `start`, `seconds` long: `ahead` bars before its beat (1: the bar before it), of `bars` */
export function playWind(ctx: BaseAudioContext, w: { start: number; seconds: number; ahead: number; bars: number; amp: number }, out: AudioNode): SweepSounding {
	const beatS = w.seconds / 4, first = w.ahead === w.bars, last = w.ahead === 1;
	const end = w.start + w.seconds - (last ? beatS / 4 : 0), from = Math.max(0, w.start), L = end - from;
	const left = (x: number) => w.ahead * 4 - (from - w.start + x * L) / beatS, at = (x: number) => windAt(left(x), w.bars);
	const src = noise(ctx), bp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), flutter = ctx.createGain(), g = ctx.createGain(), seam = ctx.createGain();
	bp.type = 'bandpass';
	hp.type = 'highpass';
	bp.frequency.setValueCurveAtTime(curve(64, (x) => 350 * (8500 / 350) ** at(x)), from, L);
	bp.Q.setValueCurveAtTime(curve(32, (x) => .7 + 2.2 * at(x) ** 2), from, L);
	hp.frequency.setValueCurveAtTime(curve(64, (x) => 150 * 20 ** at(x)), from, L);
	flutter.gain.setValueCurveAtTime(curve(1024, (x) => windFlutter(left(x), at(x))), from, L);
	g.gain.setValueCurveAtTime(curve(64, (x) => w.amp * SWEEP_GAINS.wind * windGain(at(x))), from, L);
	// (two bars' winds are no more alike than two noises are, so they're faded by equal power)
	const fade = first ? .001 : SEAM_S, out2 = last ? .03 : SEAM_S;
	seam.gain.setValueAtTime(0, from);
	seam.gain.setValueCurveAtTime(curve(16, (x) => Math.sin((Math.PI / 2) * x)), from, fade);
	seam.gain.setValueAtTime(1, end);
	seam.gain.setValueCurveAtTime(curve(16, (x) => Math.cos((Math.PI / 2) * x)), end + .0005, out2);
	src.connect(bp).connect(hp).connect(flutter).connect(g).connect(seam).connect(out);
	src.start(from, (w.ahead * 1.37) % 4);
	src.stop(end + out2 + .01);
	src.onended = () => seam.disconnect();
	return { end: end + out2, cut: (t) => cutAt(ctx, seam.gain, src, t) };
}

/** The Boom on the beat at `time` (`beatS`: a beat in seconds) */
export function playBoom(ctx: BaseAudioContext, b: { time: number; beatS: number; amp: number }, out: AudioNode): SweepSounding {
	const t = b.time, amp = b.amp * SWEEP_GAINS.boom, all = ctx.createGain(), fall = b.beatS * 6;
	const o = ctx.createOscillator(), a = ctx.createGain();
	o.frequency.setValueAtTime(110, t);
	o.frequency.exponentialRampToValueAtTime(34, t + .5);
	a.gain.setValueAtTime(0, t);
	a.gain.linearRampToValueAtTime(amp, t + .004);
	a.gain.setTargetAtTime(0, t + .12, .42);
	o.connect(a).connect(all);
	const src = noise(ctx), bp = ctx.createBiquadFilter(), g = ctx.createGain();
	bp.type = 'bandpass';
	bp.Q.value = .9;
	bp.frequency.setValueCurveAtTime(curve(200, (x) => 9000 * (250 / 9000) ** (x ** .8)), t, fall);
	g.gain.setValueCurveAtTime(curve(200, (x) => amp * 10 ** ((-38 * x) / 20) * (1 - x)), t, fall);
	src.connect(bp).connect(g).connect(all);
	all.connect(out);
	const end = t + Math.max(2.6, fall);
	o.start(t);
	o.stop(t + 2.6);
	src.start(t);
	src.stop(end);
	src.onended = () => all.disconnect();
	return { end, cut: (at) => cutAt(ctx, all.gain, src, at) };
}

function cutAt(ctx: BaseAudioContext, p: AudioParam, src: AudioScheduledSourceNode, at: number) {
	const t = Math.max(at, ctx.currentTime);
	p.cancelScheduledValues(t);
	p.setTargetAtTime(0, t, .008);
	try { src.stop(t + .06); } catch { /* over */ }
}

/** A bar of a song with the sweep: `ahead` bars from it to the next marked cell (0: none near), `lands`: it is one's first */
export function sweepBar(ctx: BaseAudioContext, s: SongSweep, bar: { start: number; seconds: number; ahead: number; lands: boolean; level: number }, out: AudioNode): { wind: SweepSounding | null; boom: SweepSounding | null } {
	const amp = s.level * bar.level;
	return {
		wind: s.sound !== 'boom' && bar.ahead > 0 && bar.ahead <= s.bars ? playWind(ctx, { start: bar.start, seconds: bar.seconds, ahead: bar.ahead, bars: s.bars, amp }, out) : null,
		boom: s.sound !== 'wind' && bar.lands ? playBoom(ctx, { time: bar.start, beatS: bar.seconds / 4, amp }, out) : null,
	};
}
