// The chopper (the plan's item 65): a fifth pedal that cuts the mix in time. The audition's
// candidates: gates, stutters (a slice repeated) and tape stops, each a plan of automation on a
// few plain nodes, so the live engine and the export can lay the same plan.
//
// The nodes: two read heads (a DelayNode and a GainNode each) summed into a gate (a GainNode).
// A head at delay 0 plays the sound as it comes. A stutter repeats a slice by reading the sound
// from further back each time round (delay k·L for the k-th repeat), the two heads taking turns
// so a jump in delay always happens on the head that's silent, crossfaded in XF seconds. A tape
// stop slows the playing head: its delay grows as the speed falls (lag = ∫(1 − speed)), so the
// pitch drops to nothing; the head fades out as it stops and the other comes in at the bar line.
// All of it is linear in the sound, so the stems of an export, each through the same plan, still
// add up to the mix.

/** A crossfade between the heads, and a gate's edge unless a move says otherwise */
export const XF = 0.003;
/** The longest a head reads back (a stutter's last repeat, a stop's lag) */
export const MAX_LAG_S = 6;

export type Auto =
	| { t: number; kind: 'set'; v: number }
	| { t: number; kind: 'lin'; v: number }
	| { t: number; kind: 'curve'; curve: Float32Array; dur: number };

export interface ChopPlan {
	gate: Auto[];
	heads: [{ gain: Auto[]; lag: Auto[] }, { gain: Auto[]; lag: Auto[] }];
}

export interface ChopNodes {
	input: GainNode;
	output: GainNode;
	gate: GainNode;
	heads: { delay: DelayNode; gain: GainNode }[];
}

export function createChop(ctx: BaseAudioContext): ChopNodes {
	const input = ctx.createGain();
	const gate = ctx.createGain();
	const output = ctx.createGain();
	const heads = [0, 1].map((i) => {
		const delay = ctx.createDelay(MAX_LAG_S + 0.5);
		delay.delayTime.value = 0;
		const gain = ctx.createGain();
		gain.gain.value = i === 0 ? 1 : 0;
		input.connect(delay).connect(gain).connect(gate);
		return { delay, gain };
	});
	gate.connect(output);
	return { input, output, gate, heads };
}

function lay(param: AudioParam, autos: Auto[]) {
	for (const a of autos) {
		if (a.kind === 'set') param.setValueAtTime(a.v, a.t);
		else if (a.kind === 'lin') param.linearRampToValueAtTime(a.v, a.t);
		else param.setValueCurveAtTime(a.curve, a.t, a.dur);
	}
}

export function applyChopPlan(n: ChopNodes, plan: ChopPlan) {
	lay(n.gate.gain, plan.gate);
	plan.heads.forEach((h, i) => {
		lay(n.heads[i]!.gain.gain, h.gain);
		lay(n.heads[i]!.delay.delayTime, h.lag);
	});
}

// ---------------------------------------------------------------------------
// Building a plan
// ---------------------------------------------------------------------------

/** The grid a plan is laid on: the bars' start, a 16th, the swing (the later 16th of each pair) */
export interface ChopGrid { t0: number; stepS: number; swing: number; bars: number; stepsPerBar: number }

export class PlanBuilder {
	plan: ChopPlan = { gate: [], heads: [{ gain: [], lag: [] }, { gain: [], lag: [] }] };
	/** The head playing; the other is silent */
	on = 0;
	/** How far back each head reads now */
	lag = [0, 0];
	constructor(t0: number) {
		const p = this.plan;
		p.gate.push({ t: t0, kind: 'set', v: 1 });
		p.heads[0].gain.push({ t: t0, kind: 'set', v: 1 });
		p.heads[0].lag.push({ t: t0, kind: 'set', v: 0 });
		p.heads[1].gain.push({ t: t0, kind: 'set', v: 0 });
		p.heads[1].lag.push({ t: t0, kind: 'set', v: 0 });
	}

	/** Hand over to the other head at t, it reading `lag` seconds back (crossfaded over XF, ending at t) */
	switchTo(t: number, lag: number) {
		const from = this.plan.heads[this.on], to = this.plan.heads[1 - this.on];
		const a = t - XF;
		to.lag.push({ t: a - 0.0005, kind: 'set', v: lag });
		this.lag[1 - this.on] = lag;
		from.gain.push({ t: a, kind: 'set', v: 1 }, { t, kind: 'lin', v: 0 });
		to.gain.push({ t: a, kind: 'set', v: 0 }, { t, kind: 'lin', v: 1 });
		this.on = 1 - this.on;
	}

	/** Repeat the slice [src, src + len) from `from` to `to` (each repeat starts on from + k·len),
	 * then back to the sound as it comes, unless another window of repeats follows at once (`back` false) */
	repeat(src: number, len: number, from: number, to: number, back = true) {
		for (let k = 0, s = from; s < to - 1e-6; k++, s = from + k * len) {
			const lag = s - src;
			// The first repeat of a slice that starts where it plays is the sound as it comes
			if (Math.abs(lag - this.lag[this.on]!) > 1e-6) this.switchTo(s, lag);
		}
		if (back && this.lag[this.on]! !== 0) this.switchTo(to, 0);
	}

	/** A tape stop from t over dur: the speed falls to nothing (`shape`: linear, or 'brake' faster
	 * at first), the head fades as it stops; silent until `back`, where the sound returns (spun up
	 * over `spin` seconds if given) */
	stop(t: number, dur: number, back: number, shape: 'linear' | 'brake' = 'linear', spin = 0) {
		const head = this.plan.heads[this.on];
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
		this.lag[this.on] = 0;
		// The other head comes back at `back`: at once, or spun up (speed 4u − 3u², lag u(1 − u)²)
		const other = this.plan.heads[1 - this.on];
		if (spin > 0) {
			const sc = new Float32Array(N);
			for (let i = 0; i < N; i++) { const u = i / (N - 1); sc[i] = spin * u * (1 - u) ** 2; }
			other.lag.push({ t: back - 0.001, kind: 'set', v: 0 }, { t: back, kind: 'curve', curve: sc, dur: spin });
			other.gain.push({ t: back, kind: 'set', v: 0 }, { t: back + XF, kind: 'lin', v: 1 });
		} else {
			other.lag.push({ t: back - XF - 0.001, kind: 'set', v: 0 });
			other.gain.push({ t: back - XF, kind: 'set', v: 0 }, { t: back, kind: 'lin', v: 1 });
		}
		this.on = 1 - this.on;
	}

	/** The gate open over [a, b) (edges `edge` long, inside the window) */
	open(a: number, b: number, edge = XF) {
		const g = this.plan.gate;
		const e = Math.min(edge, (b - a) / 2);
		g.push({ t: a, kind: 'set', v: 0 }, { t: a + e, kind: 'lin', v: 1 }, { t: b - e, kind: 'set', v: 1 }, { t: b, kind: 'lin', v: 0 });
	}
	/** The gate open again from t (an edge, so a gate shut there doesn't click) */
	wide(t: number) { this.plan.gate.push({ t, kind: 'set', v: 0 }, { t: t + XF, kind: 'lin', v: 1 }); }
}

// ---------------------------------------------------------------------------
// The audition's candidates (4 bars each; item 65's audition page)
// ---------------------------------------------------------------------------

export type ChopCandidate =
	| 'gate-a' | 'gate-b' | 'gate-c'
	| 'rep-a' | 'rep-b' | 'rep-c'
	| 'stop-a' | 'stop-b' | 'stop-c'
	| 'together';

const TRANCE = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0];

/** A seeded random number for a bar (the same live and exported) */
export function barRandom(bar: number, k: number): number {
	let x = (bar * 374761393 + k * 668265263 + 0x9e3779b9) >>> 0;
	x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0;
	x = Math.imul(x ^ (x >>> 12), 0x297a2d39) >>> 0;
	return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}

export function candidatePlan(c: ChopCandidate, g: ChopGrid): ChopPlan {
	const P = new PlanBuilder(g.t0);
	const barS = g.stepsPerBar * g.stepS, beatS = 4 * g.stepS;
	const bar = (b: number) => g.t0 + b * barS;
	const step = (b: number, i: number) => bar(b) + i * g.stepS + (i % 2 === 1 ? g.stepS * g.swing : 0);
	const stepEnd = (b: number, i: number) => (i + 1 < g.stepsPerBar ? step(b, i + 1) : bar(b + 1));
	const gateBars = (from: number, to: number, kind: 'a' | 'b' | 'c') => {
		for (let b = from; b < to; b++) {
			if (kind === 'a') for (let i = 0; i < g.stepsPerBar; i++) P.open(step(b, i), step(b, i) + (stepEnd(b, i) - step(b, i)) * 0.5, 0.002);
			if (kind === 'b') for (let i = 0; i < g.stepsPerBar; i += 2) P.open(step(b, i), step(b, i) + (stepEnd(b, i + 1) - step(b, i)) * 0.6, 0.012);
			if (kind === 'c') {
				// Runs of open steps are one opening
				for (let i = 0; i < g.stepsPerBar; i++) {
					if (!TRANCE[i]) continue;
					let j = i;
					while (j + 1 < g.stepsPerBar && TRANCE[j + 1]) j++;
					P.open(step(b, i), stepEnd(b, j) - 0.004, 0.003);
					i = j;
				}
			}
		}
		P.wide(bar(to));
	};
	switch (c) {
		case 'gate-a': gateBars(0, g.bars, 'a'); break;
		case 'gate-b': gateBars(0, g.bars, 'b'); break;
		case 'gate-c': gateBars(0, g.bars, 'c'); break;
		case 'rep-a':
			// A fill: the last beat of bars 2 and 4 repeats its first 16th four times
			for (const b of [1, 3]) { const s = bar(b) + 3 * beatS; P.repeat(s, g.stepS, s, bar(b + 1)); }
			break;
		case 'rep-b': {
			// A roll into bar 4's end: beat 3's first 8th twice, then its first 16th twice, then its first 32nd four times
			const s = bar(3) + 2 * beatS;
			P.repeat(s, 2 * g.stepS, s, s + beatS, false);
			P.repeat(s, g.stepS, s + beatS, s + beatS * 1.5, false);
			P.repeat(s, g.stepS / 2, s + beatS * 1.5, bar(4));
			// and bar 2's last 8th repeats its first 32nd
			const e = bar(2) - 2 * g.stepS;
			P.repeat(e, g.stepS / 2, e, bar(2));
			break;
		}
		case 'rep-c':
			// Scatter: from bar 1's second beat, each beat a one-in-three chance of repeating its first
			// 16th, 32nd or 8th through the beat
			for (let b = 0; b < g.bars; b++) for (let k = 0; k < 4; k++) {
				if (b === 0 && k === 0) continue;
				if (barRandom(b, k) >= 1 / 3) continue;
				const len = [g.stepS, g.stepS / 2, 2 * g.stepS][Math.floor(barRandom(b, k + 10) * 3)]!;
				const s = bar(b) + k * beatS;
				P.repeat(s, len, s, s + beatS);
			}
			break;
		case 'stop-a': P.stop(bar(2) - beatS, beatS, bar(2)); break;
		case 'stop-b': P.stop(bar(2) - 2 * g.stepS, 2 * g.stepS, bar(2), 'brake'); break;
		case 'stop-c': P.stop(bar(2) - beatS, beatS, bar(2), 'linear', 2 * g.stepS); break;
		case 'together': {
			// Bar 1 as it is; bar 2 its last beat a fill; bar 3 the trance gate; bar 4 a stop over its last beat
			const s = bar(1) + 3 * beatS;
			P.repeat(s, g.stepS, s, bar(2));
			gateBars(2, 3, 'c');
			P.stop(bar(4) - beatS, beatS, bar(4) + 4 * barS);
			break;
		}
	}
	return P.plan;
}
