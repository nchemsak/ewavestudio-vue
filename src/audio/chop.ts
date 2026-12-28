// src/audio/chop.ts
// Chop (the plan's item 65; its settings in src/lib/machines/chop.ts): a fifth pedal that cuts
// the sound in time, before the other pedals, laid bar by bar as automation on a few plain nodes,
// so the live engine (a bar at a time, as each starts) and the export (every bar at once) lay the
// same plan.
//
// The nodes (a Chopper): two read heads (a DelayNode and a GainNode each) summed into a gate (a
// GainNode), the chopped sound; Depth mixes it with the sound as it comes (`wet` and `dry`). A
// head at delay 0 plays the sound as it comes. A stutter repeats a slice by reading the sound from
// further back each time round (delay k·L for the k-th repeat), the two heads taking turns so a
// jump in delay always happens on the head that's silent, crossfaded in XF seconds. A tape stop
// slows the playing head: its delay grows as the speed falls (lag = ∫(1 − speed)), so the pitch
// drops to nothing; the head fades out as it stops and the other comes in at the bar line. All of
// it is linear in the sound, so the export's stems, each through the same plan, still add up to
// the mix.
import { stepTime } from './reverb/reverse';
import type { ChopCut, ChopFill } from '../lib/machines/chop';

/** A crossfade between the heads, and a gate's edge unless a cut says otherwise */
export const XF = 0.003;
/** The furthest a head reads back (a roll's last repeat at 40 BPM; a slower roll is the short one) */
export const MAX_LAG_S = 3;

export type Auto =
	| { t: number; kind: 'set'; v: number }
	| { t: number; kind: 'lin'; v: number }
	| { t: number; kind: 'curve'; curve: Float32Array; dur: number };

export interface ChopPlan {
	gate: Auto[];
	heads: [{ gain: Auto[]; lag: Auto[] }, { gain: Auto[]; lag: Auto[] }];
}

export interface Chopper {
	ctx: BaseAudioContext;
	input: GainNode;
	output: GainNode;
	/** The sound as it comes (1 − Depth) and the chopped sound (Depth) */
	dry: GainNode;
	wet: GainNode;
	gate: GainNode;
	/** Made when first woken (two DelayNodes of MAX_LAG_S each, per channel) */
	heads: { delay: DelayNode; gain: GainNode }[];
	awake: boolean;
}

/** A chopper at rest: the sound passes as it comes (dry 1, wet 0), the heads not made yet */
export function createChopper(ctx: BaseAudioContext): Chopper {
	const input = ctx.createGain();
	const dry = ctx.createGain();
	const wet = ctx.createGain();
	const gate = ctx.createGain();
	const output = ctx.createGain();
	wet.gain.value = 0;
	input.connect(dry).connect(output);
	gate.connect(wet).connect(output);
	return { ctx, input, output, dry, wet, gate, heads: [], awake: false };
}

/** The heads made (the first time) and fed: the chopper can cut */
export function wakeChopper(c: Chopper) {
	if (!c.heads.length) {
		c.heads = [0, 1].map((i) => {
			const delay = c.ctx.createDelay(MAX_LAG_S + 0.2);
			delay.delayTime.value = 0;
			const gain = c.ctx.createGain();
			gain.gain.value = i === 0 ? 1 : 0;
			delay.connect(gain).connect(c.gate);
			return { delay, gain };
		});
	}
	if (!c.awake) for (const h of c.heads) c.input.connect(h.delay);
	c.awake = true;
}

/** The heads no longer fed (once the wet is down), so they cost nothing */
export function sleepChopper(c: Chopper) {
	if (c.awake) for (const h of c.heads) c.input.disconnect(h.delay);
	c.awake = false;
}

/** Every head and the gate back to the sound as it comes from t, what was laid cancelled (only
 * while the wet is down: a fill cut short jumps) */
export function restChopper(c: Chopper, t: number) {
	const params = [c.gate.gain, ...c.heads.flatMap((h) => [h.gain.gain, h.delay.delayTime])];
	for (const p of params) p.cancelScheduledValues(0);
	c.gate.gain.setValueAtTime(1, t);
	c.heads.forEach((h, i) => {
		h.gain.gain.setValueAtTime(i === 0 ? 1 : 0, t);
		h.delay.delayTime.setValueAtTime(0, t);
	});
}

/** Depth: how much of the sound is the chopped one (0 while Chop is off) */
export function setChopperDepth(c: Chopper, depth: number, t: number, glide = 0) {
	const d = Math.min(1, Math.max(0, depth));
	if (glide > 0) {
		c.wet.gain.setTargetAtTime(d, t, glide);
		c.dry.gain.setTargetAtTime(1 - d, t, glide);
	} else {
		c.wet.gain.setValueAtTime(d, t);
		c.dry.gain.setValueAtTime(1 - d, t);
	}
}

function lay(param: AudioParam, autos: Auto[]) {
	for (const a of autos) {
		if (a.kind === 'set') param.setValueAtTime(a.v, a.t);
		else if (a.kind === 'lin') param.linearRampToValueAtTime(a.v, a.t);
		else param.setValueCurveAtTime(a.curve, a.t, a.dur);
	}
}

export function layChopPlan(c: Chopper, plan: ChopPlan) {
	lay(c.gate.gain, plan.gate);
	plan.heads.forEach((h, i) => {
		lay(c.heads[i]!.gain.gain, h.gain);
		lay(c.heads[i]!.delay.delayTime, h.lag);
	});
}

// ---------------------------------------------------------------------------
// The plan of a bar
// ---------------------------------------------------------------------------

/** Where the heads and the gate are between bars (the live engine keeps it from bar to bar) */
export interface ChopHeads {
	/** The head playing; the other is silent */
	on: number;
	/** How far back each head reads */
	lag: number[];
	/** Whether the gate is open at the bar line */
	gateOpen: boolean;
	/** The last bar ended in a stop, whose sound comes back at this bar's start */
	returning: boolean;
	/** The silent head still echoes over this bar's first beat (Echo out) */
	ringing?: boolean;
}
export const restingHeads = (): ChopHeads => ({ on: 0, lag: [0, 0], gateOpen: true, returning: false });

/** The bar: when it starts, a 16th, the swing (the later 16th of each pair), its steps, and its
 * number (counted from Play, or from the export's start) */
export interface ChopBar { t0: number; stepS: number; swing: number; steps: number; bar: number }
// every: the fill's bars, a number (At change is a choice of bars: chopMoves(), src/lib/machines/chop.ts)
export interface ChopMoves { cut: ChopCut; fill: ChopFill; every: number }

class PlanBuilder {
	plan: ChopPlan = { gate: [], heads: [{ gain: [], lag: [] }, { gain: [], lag: [] }] };
	constructor(public st: ChopHeads) {}

	/** Hand over to the other head at t, it reading `lag` seconds back (crossfaded over XF, ending at t) */
	switchTo(t: number, lag: number) {
		const st = this.st;
		const from = this.plan.heads[st.on]!, to = this.plan.heads[1 - st.on]!;
		const a = t - XF;
		to.lag.push({ t: a - 0.0005, kind: 'set', v: lag });
		st.lag[1 - st.on] = lag;
		from.gain.push({ t: a, kind: 'set', v: 1 }, { t, kind: 'lin', v: 0 });
		to.gain.push({ t: a, kind: 'set', v: 0 }, { t, kind: 'lin', v: 1 });
		st.on = 1 - st.on;
	}

	/** Repeat the slice [src, src + len) from `from` to `to` (each repeat starts on from + k·len),
	 * then back to the sound as it comes, unless another window of repeats follows at once (`back` false) */
	repeat(src: number, len: number, from: number, to: number, back = true) {
		for (let k = 0, s = from; s < to - 1e-6; k++, s = from + k * len) {
			const lag = s - src;
			// The first repeat of a slice that starts where it plays is the sound as it comes
			if (Math.abs(lag - this.st.lag[this.st.on]!) > 1e-6) this.switchTo(s, lag);
		}
		if (back && this.st.lag[this.st.on]! !== 0) this.switchTo(to, 0);
	}

	/** The slice at `src` played `rate` times as fast from a to b, so that much higher: the head's lag
	 * changes evenly all through (item 94) */
	playAt(src: number, rate: number, a: number, b: number) {
		if (Math.abs(a - src) > 1e-6) this.switchTo(a, a - src);
		if (rate === 1) return;
		const v = a - src + (1 - rate) * (b - a);
		this.plan.heads[this.st.on]!.lag.push({ t: a, kind: 'set', v: a - src }, { t: b, kind: 'lin', v });
		this.st.lag[this.st.on] = v;
	}

	/** Echo out (item 101): the slice [from, from + len) as it comes, then again and again, each softer, on the
	 * head that played, on past the bar's end until `until`; the other head brings the song back at `back` */
	echo(from: number, len: number, back: number, until: number) {
		const st = this.st, { gain, lag } = this.plan.heads[st.on]!, E = 0.004;
		let v = 1;
		for (let k = 1; from + k * len < until - 1e-6 && k * len <= MAX_LAG_S; k++) {
			const t = from + k * len, next = ECHOES[k - 1] ?? 0;
			gain.push({ t: t - 2 * E, kind: 'set', v }, { t: t - E, kind: 'lin', v: 0 }, { t: t - E / 2, kind: 'set', v: 0 }, { t: t + E / 2, kind: 'lin', v: next });
			lag.push({ t: t - E * 0.75, kind: 'set', v: k * len });
			v = next;
		}
		gain.push({ t: until - 0.03, kind: 'set', v }, { t: until - 0.001, kind: 'lin', v: 0 });
		lag.push({ t: until, kind: 'set', v: 0 });
		const other = this.plan.heads[1 - st.on]!;
		other.lag.push({ t: back - XF - 0.001, kind: 'set', v: 0 });
		other.gain.push({ t: back - XF, kind: 'set', v: 0 }, { t: back, kind: 'lin', v: 1 });
		st.lag = [0, 0];
		st.on = 1 - st.on;
		st.returning = true;
		st.ringing = true;
	}

	/** A tape stop from t over dur: the speed falls to nothing (`shape`: linear, or 'brake' faster
	 * at first), the head fades as it stops; silent until `back`, where the sound returns (spun up
	 * over `spin` seconds if given) */
	stop(t: number, dur: number, back: number, shape: 'linear' | 'brake' = 'linear', spin = 0) {
		const st = this.st;
		const head = this.plan.heads[st.on]!;
		const N = 256;
		const curve = new Float32Array(N);
		for (let i = 0; i < N; i++) {
			const u = i / (N - 1);
			// lag(u)·dur = ∫0^u (1 − speed): linear speed 1 − u → u²/2; brake speed (1 − u)² → u − (1 − (1 − u)³)/3
			curve[i] = dur * (shape === 'linear' ? (u * u) / 2 : u - (1 - (1 - u) ** 3) / 3);
		}
		head.lag.push({ t, kind: 'curve', curve, dur });
		// The head fades over the stop's last fifth (its pitch all but gone there)
		head.gain.push({ t: t + dur * 0.8, kind: 'set', v: 1 }, { t: t + dur, kind: 'lin', v: 0 });
		head.lag.push({ t: t + dur + 0.01, kind: 'set', v: 0 });
		// The other head comes back at `back`: at once, or spun up (speed 4u − 3u², lag u(1 − u)²)
		const other = this.plan.heads[1 - st.on]!;
		if (spin > 0) {
			const sc = new Float32Array(N);
			for (let i = 0; i < N; i++) { const u = i / (N - 1); sc[i] = spin * u * (1 - u) ** 2; }
			other.lag.push({ t: back - 0.001, kind: 'set', v: 0 }, { t: back, kind: 'curve', curve: sc, dur: spin });
			other.gain.push({ t: back, kind: 'set', v: 0 }, { t: back + XF, kind: 'lin', v: 1 });
		} else {
			other.lag.push({ t: back - XF - 0.001, kind: 'set', v: 0 });
			other.gain.push({ t: back - XF, kind: 'set', v: 0 }, { t: back, kind: 'lin', v: 1 });
		}
		st.lag = [0, 0];
		st.on = 1 - st.on;
		st.returning = true;
	}
}

/** Echo out's echoes: each time this loud */
export const ECHOES = [0.6, 0.38, 0.22, 0.12];
/** Echo out's slice, in 16ths: a dotted 8th, as a dub's delay */
export const ECHO_STEPS = 3;

/** The trance gate's 16ths (a bar of them; runs of open steps are one opening) */
export const TRANCE = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0];

/** A seeded random number for a bar (the same live and exported) */
export function barRandom(bar: number, k: number): number {
	let x = (bar * 374761393 + k * 668265263 + 0x9e3779b9) >>> 0;
	x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0;
	x = Math.imul(x ^ (x >>> 12), 0x297a2d39) >>> 0;
	return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}

/** The fill at the end of this bar: the Fill every N bars (its last bar), and with Roll every 2
 * bars or more, a short one halfway (the last 8th repeating its first 32nd); a roll, a climb or a
 * bar at half speed too slow for the heads (under 40 BPM) is the short one */
export type ChopMove = 'roll' | 'short' | 'climb' | 'stop' | 'brake' | 'spin' | 'echo' | 'half';
/** Climb's slices (item 94): the half bar's first 16th, each time a little faster and so higher, the last an octave up */
export const CLIMB = 8;
export const climbRate = (k: number) => 2 ** (k / (CLIMB - 1));
export function barMove(m: ChopMoves, bar: number, stepS: number): ChopMove | null {
	if (m.fill === 'off') return null;
	const n = Math.max(1, Math.round(m.every)), pos = ((bar % n) + n) % n;
	// (how far back each reads by its end, in 16ths)
	const back = m.fill === 'roll' || m.fill === 'climb' ? 7.5 : m.fill === 'half' ? 8 : 0;
	if (pos === n - 1) return back * stepS > MAX_LAG_S + 1e-6 ? 'short' : m.fill;
	return m.fill === 'roll' && n >= 2 && pos === n / 2 - 1 ? 'short' : null;
}

/** When the fill starts, before the bar's end: half speed the whole bar, the roll, the climb and the echo
 * the last half bar, a stop or a spin the last beat, a brake and the short roll the last 8th */
const MOVE_STEPS: Readonly<Record<ChopMove, number>> = { half: 16, roll: 8, climb: 8, echo: 8, stop: 4, spin: 4, brake: 2, short: 2 };
export function moveStart(move: ChopMove, end: number, stepS: number): number {
	return end - MOVE_STEPS[move] * stepS;
}

/** The gate's openings in a bar: [start, end, edge, stays open into what follows]. The fill takes
 * the gate over from its start (open), so an opening that reaches it runs on into it */
export type GateWindow = { a: number; b: number; e: number; open: boolean };
export function gateWindows(cut: ChopCut, g: Pick<ChopBar, 't0' | 'stepS' | 'swing' | 'steps'>, fillFrom: number | null): GateWindow[] {
	const end = g.t0 + g.steps * g.stepS;
	const step = (i: number) => (i >= g.steps ? end : g.t0 + stepTime(i, g.stepS, g.swing));
	// The Cuts that repeat (the heads') leave the gate open
	if (cut === 'off' || cut === 'scatter' || cut === 'skip' || cut === 'spread') return [{ a: g.t0, b: end, e: XF, open: true }];
	const opens: [number, number, number][] = [];
	if (cut === '1/16') for (let i = 0; i < g.steps; i++) opens.push([step(i), step(i) + (step(i + 1) - step(i)) * 0.5, 0.002]);
	if (cut === '1/8') for (let i = 0; i < g.steps; i += 2) opens.push([step(i), step(i) + (step(i + 2) - step(i)) * 0.6, 0.012]);
	if (cut === 'trance') {
		for (let i = 0; i < g.steps; i++) {
			if (!TRANCE[i % 16]) continue;
			let j = i;
			while (j + 1 < g.steps && TRANCE[(j + 1) % 16]) j++;
			opens.push([step(i), step(j + 1) - 0.004, 0.003]);
			i = j;
		}
	}
	const to = fillFrom ?? end;
	const out: GateWindow[] = [];
	for (const [a, b, e] of opens) {
		if (a >= to - 1e-6) break;
		// (a trance run that ends at the fill, its 4 ms gap and all, runs into it)
		if (fillFrom !== null && b >= to - 0.005) { out.push({ a, b: end, e, open: true }); return out; }
		out.push({ a, b: Math.min(b, to), e, open: false });
	}
	if (fillFrom !== null) out.push({ a: fillFrom, b: end, e: XF, open: true });
	return out;
}

/** One of a Cut's repeats: the slice [src, src + len) played again from `from` to `to` (each
 * repeat on from + k·len), in seconds */
export type CutRepeat = { src: number; len: number; from: number; to: number };

/**
 * The repeats a Cut makes in a bar, before the fill (`fillFrom`), seeded by the bar and the beat
 * so Play, the export and Chop's screen agree:
 * - Scatter: a beat in three repeats its first 16th, 32nd or 8th through the beat.
 * - Spread (item 79): Scatter's beats, each repeat at most an 8th: its first 16th twice, or its
 *   first 8th twice.
 * - Skip (item 79): a beat in four plays its 2nd or 3rd 16th twice (the next 16th plays it again),
 *   a record catching.
 * Scatter and Spread leave out the first beat of all and one a stop comes back on (`returning`).
 */
export function cutRepeats(cut: ChopCut, g: ChopBar, fillFrom: number | null, returning: boolean, ringing = false): CutRepeat[] {
	const beatS = 4 * g.stepS, end = g.t0 + g.steps * g.stepS, to = (fillFrom ?? end) + 1e-6;
	const out: CutRepeat[] = [];
	if (cut === 'scatter' || cut === 'spread') {
		for (let k = 0; k < g.steps / 4; k++) {
			const s = g.t0 + k * beatS;
			if (s + beatS > to) break;
			if (k === 0 && (g.bar === 0 || returning)) continue;
			if (barRandom(g.bar, k) >= 1 / 3) continue;
			const x = barRandom(g.bar, k + 10);
			if (cut === 'scatter') out.push({ src: s, len: [g.stepS, g.stepS / 2, 2 * g.stepS][Math.floor(x * 3)]!, from: s, to: s + beatS });
			else if (x < 0.5) out.push({ src: s, len: g.stepS, from: s, to: s + 2 * g.stepS });
			else out.push({ src: s, len: 2 * g.stepS, from: s, to: s + beatS });
		}
	} else if (cut === 'skip') {
		const step = (i: number) => (i >= g.steps ? end : g.t0 + stepTime(i, g.stepS, g.swing));
		for (let k = 0; k < g.steps / 4; k++) {
			if (k === 0 && ringing) continue; // (the last bar's echo is on the other head)
			if (barRandom(g.bar, k + 20) >= 1 / 4) continue;
			const i = 4 * k + (barRandom(g.bar, k + 30) < 0.5 ? 1 : 2);
			if (step(i + 2) > to) break;
			out.push({ src: step(i), len: step(i + 2) - step(i + 1), from: step(i + 1), to: step(i + 2) });
		}
	}
	return out;
}

/** The plan of one bar: its Cut through it, its fill at its end; `st` is where the heads and the
 * gate are at its start, and is left where they are at its end */
export function chopBarPlan(m: ChopMoves, g: ChopBar, st: ChopHeads): ChopPlan {
	const P = new PlanBuilder(st);
	const beatS = 4 * g.stepS, end = g.t0 + g.steps * g.stepS;
	const move = barMove(m, g.bar, g.stepS);
	const from = move ? moveStart(move, end, g.stepS) : null;

	// The gate
	const gate = P.plan.gate;
	let open = st.gateOpen;
	for (const w of gateWindows(m.cut, g, from)) {
		const e = Math.min(w.e, (w.b - w.a) / 2);
		// Open from the last bar into a cut that starts later (not one of ours: each starts on step 1)
		if (open && w.a > g.t0 + 1e-6) { gate.push({ t: g.t0, kind: 'set', v: 1 }, { t: g.t0 + XF, kind: 'lin', v: 0 }); open = false; }
		if (!open) gate.push({ t: w.a, kind: 'set', v: 0 }, { t: w.a + e, kind: 'lin', v: 1 });
		if (w.open) open = true;
		else { gate.push({ t: w.b - e, kind: 'set', v: 1 }, { t: w.b, kind: 'lin', v: 0 }); open = false; }
	}
	st.gateOpen = open;

	// Scatter, Spread and Skip: their repeats (cutRepeats() above)
	for (const r of cutRepeats(m.cut, g, from, st.returning, st.ringing)) P.repeat(r.src, r.len, r.from, r.to);
	st.returning = false;
	st.ringing = false;

	// The fill
	if (move === 'roll') {
		// Beat 3's first 8th twice, then its first 16th twice, then its first 32nd to the bar's end
		const s = from!;
		P.repeat(s, 2 * g.stepS, s, s + beatS, false);
		P.repeat(s, g.stepS, s + beatS, s + beatS * 1.5, false);
		P.repeat(s, g.stepS / 2, s + beatS * 1.5, end);
	} else if (move === 'short') P.repeat(from!, g.stepS / 2, from!, end);
	else if (move === 'climb') {
		for (let k = 0; k < CLIMB; k++) P.playAt(from!, climbRate(k), from! + k * g.stepS, from! + (k + 1) * g.stepS);
		P.switchTo(end, 0);
	} else if (move === 'stop') P.stop(from!, beatS, end);
	else if (move === 'brake') P.stop(from!, 2 * g.stepS, end, 'brake');
	else if (move === 'spin') P.stop(from!, beatS, end, 'linear', 2 * g.stepS);
	else if (move === 'echo') P.echo(from!, ECHO_STEPS * g.stepS, end, end + beatS);
	else if (move === 'half') {
		P.playAt(from!, 0.5, from!, end);
		P.switchTo(end, 0);
	}
	return P.plan;
}
