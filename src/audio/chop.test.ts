import { describe, expect, it } from 'vitest';
import {
	barMove, CLIMB, chopBarPlan, climbRate, cutRepeats, ECHO_STEPS, ECHOES, gateWindows, moveStart, restingHeads, TRANCE, XF, MAX_LAG_S,
	type Auto, type ChopHeads, type ChopMoves, type ChopPlan,
} from './chop';
import { CHOP_CUTS, CHOP_EVERY, CHOP_FILLS, chopMoves } from '../lib/machines/chop';

const STEP = 0.125; // a 16th at 120 BPM
const bar = (n: number, t0 = n * 16 * STEP) => ({ t0, stepS: STEP, swing: 0, steps: 16, bar: n });
const params = (p: ChopPlan) => [p.gate, p.heads[0].gain, p.heads[0].lag, p.heads[1].gain, p.heads[1].lag];
const sets = (a: Auto[]) => a.filter((e): e is Extract<Auto, { kind: 'set' }> => e.kind === 'set');

describe('Chop: the gate', () => {
	it('1/16 opens each 16th for its first half, the odd ones swung', () => {
		const w = gateWindows('1/16', { t0: 0, stepS: 1, swing: 0.25, steps: 16 }, null);
		expect(w).toHaveLength(16);
		expect(w[0]).toMatchObject({ a: 0, b: 0.625, open: false }); // step 2 starts at 1.25
		expect(w[1]).toMatchObject({ a: 1.25, b: 1.625 });
		expect(w[15]!.b).toBeCloseTo(15.25 + 0.375);
	});

	it('1/8 opens 60 % of each 8th, with softer edges', () => {
		const w = gateWindows('1/8', { t0: 0, stepS: 1, swing: 0, steps: 16 }, null);
		expect(w.map((x) => [x.a, x.b])).toEqual(Array.from({ length: 8 }, (_, i) => [2 * i, 2 * i + 1.2]));
		expect(w[0]!.e).toBe(0.012);
	});

	it('Trance opens its runs of 16ths as one, each shut 4 ms before the next step', () => {
		const w = gateWindows('trance', { t0: 0, stepS: 1, swing: 0, steps: 16 }, null);
		const runs: [number, number][] = [];
		for (let i = 0; i < 16; i++) if (TRANCE[i] && !TRANCE[i - 1]) { let j = i; while (TRANCE[j + 1]) j++; runs.push([i, j + 1]); }
		expect(w.map((x) => [x.a, x.b + 0.004])).toEqual(runs);
	});

	it('Off and Scatter leave it open; a fill takes it over, open, from its start', () => {
		expect(gateWindows('off', { t0: 2, stepS: 1, swing: 0, steps: 16 }, null)).toEqual([{ a: 2, b: 18, e: XF, open: true }]);
		const w = gateWindows('1/16', { t0: 0, stepS: 1, swing: 0, steps: 16 }, 12);
		expect(w).toHaveLength(13);
		expect(w[11]).toMatchObject({ a: 11, b: 11.5, open: false });
		expect(w[12]).toMatchObject({ a: 12, b: 16, open: true });
		// A trance run that reaches the fill runs on into it: no gap at the fill's start
		const t = gateWindows('trance', { t0: 0, stepS: 1, swing: 0, steps: 16 }, 8);
		expect(t.at(-1)).toMatchObject({ a: 7, b: 16, open: true });
	});

	it('lays a bar of 1/16 from a gate left open, and shuts it after the last step', () => {
		const st = restingHeads();
		const p = chopBarPlan({ cut: '1/16', fill: 'off', every: 4 }, bar(0), st);
		expect(p.gate).toHaveLength(16 * 4 - 2); // the first 16th is open already
		expect(p.gate.at(-1)).toMatchObject({ kind: 'lin', v: 0 });
		expect(st.gateOpen).toBe(false);
		// The next bar opens its first 16th
		const q = chopBarPlan({ cut: '1/16', fill: 'off', every: 4 }, bar(1), st);
		expect(q.gate[0]).toMatchObject({ t: 2, kind: 'set', v: 0 });
		// Then Cut Off: open again at the bar line
		const r = chopBarPlan({ cut: 'off', fill: 'off', every: 4 }, bar(2), st);
		expect(r.gate.map((e) => [e.t, e.kind, (e as any).v])).toEqual([[4, 'set', 0], [4 + XF, 'lin', 1]]);
		expect(st.gateOpen).toBe(true);
		expect(chopBarPlan({ cut: 'off', fill: 'off', every: 4 }, bar(3), st)).toEqual({ gate: [], heads: [{ gain: [], lag: [] }, { gain: [], lag: [] }] });
	});
});

describe('Chop: the fills', () => {
	it('come at the end of every N bars; Roll also a short one halfway', () => {
		const at = (m: ChopMoves, n: number) => Array.from({ length: n }, (_, b) => barMove(m, b, STEP));
		expect(at({ cut: 'off', fill: 'roll', every: 4 }, 8)).toEqual([null, 'short', null, 'roll', null, 'short', null, 'roll']);
		expect(at({ cut: 'off', fill: 'roll', every: 2 }, 4)).toEqual(['short', 'roll', 'short', 'roll']);
		expect(at({ cut: 'off', fill: 'roll', every: 1 }, 2)).toEqual(['roll', 'roll']);
		expect(at({ cut: 'off', fill: 'stop', every: 4 }, 4)).toEqual([null, null, null, 'stop']);
		expect(at({ cut: '1/16', fill: 'off', every: 1 }, 2)).toEqual([null, null]);
		// A roll too slow for the heads (its last repeat further back than they read) is the short one
		expect(barMove({ cut: 'off', fill: 'roll', every: 1 }, 0, (MAX_LAG_S + 0.1) / 7.5)).toBe('short');
		expect(barMove({ cut: 'off', fill: 'climb', every: 1 }, 0, (MAX_LAG_S + 0.1) / 7.5)).toBe('short');
		expect(at({ cut: 'off', fill: 'climb', every: 4 }, 4)).toEqual([null, null, null, 'climb']);
		expect([moveStart('roll', 16, 1), moveStart('climb', 16, 1), moveStart('stop', 16, 1), moveStart('spin', 16, 1), moveStart('brake', 16, 1), moveStart('short', 16, 1), moveStart('echo', 16, 1), moveStart('half', 16, 1)])
			.toEqual([8, 8, 12, 12, 14, 14, 8, 0]);
	});

	it('Roll repeats beat 3\'s first 8th, then 16th, then 32nd, then comes back to the sound as it comes', () => {
		const st = restingHeads();
		const p = chopBarPlan({ cut: 'off', fill: 'roll', every: 1 }, bar(0), st);
		const lags = [...sets(p.heads[0].lag), ...sets(p.heads[1].lag)].sort((a, b) => a.t - b.t);
		const b = 4 * STEP; // a beat
		expect(lags.map((e) => +e.v.toFixed(4))).toEqual([2 * STEP, b, b + STEP, 1.5 * b, 1.5 * b + STEP / 2, 1.5 * b + STEP, 1.5 * b + 1.5 * STEP, 0]);
		expect(st.lag[st.on]).toBe(0);
		expect(st.gateOpen).toBe(true);
	});

	it('Climb (item 94) plays beat 3\'s first 16th eight times, each faster than the last, up to twice as fast, then the sound as it comes', () => {
		const st = restingHeads(), g = bar(0), from = 8 * STEP;
		const p = chopBarPlan({ cut: 'off', fill: 'climb', every: 1 }, g, st);
		// What's heard at t: the head that's up, reading the sound `lag` back (a ramp between a set and a lin)
		const lagAt = (events: Auto[], t: number) => {
			let v = 0, at = 0;
			for (const e of events) {
				if (e.kind === 'curve') continue;
				if (e.kind === 'lin' && e.t > t) return v + ((e.v - v) * (t - at)) / (e.t - at);
				if (e.t > t) break;
				v = e.v; at = e.t;
			}
			return v;
		};
		const up = (h: number, t: number) => { let v = h === 0 ? 1 : 0; for (const e of p.heads[h]!.gain) if (e.kind !== 'curve' && e.t <= t) v = e.v; return v; };
		for (let k = 0; k < CLIMB; k++) for (const u of [0.1, 0.5, 0.9]) {
			const t = from + (k + u) * STEP, h = up(0, t) > 0.5 ? 0 : 1;
			expect(up(1 - h, t), `slice ${k}`).toBe(0);
			expect(t - lagAt(p.heads[h]!.lag, t), `slice ${k} at ${u}`).toBeCloseTo(from + climbRate(k) * u * STEP, 6);
		}
		expect([climbRate(0), climbRate(CLIMB - 1)]).toEqual([1, 2]);
		expect([st.lag[st.on], st.gateOpen, st.returning]).toEqual([0, true, false]);
	});

	it('Stop, Brake and Spin slow the playing head to nothing and bring the other in at the bar line', () => {
		const end = 16 * STEP;
		for (const [fill, dur, lagAtEnd] of [['stop', 4 * STEP, 2 * STEP], ['brake', 2 * STEP, (2 * STEP * 2) / 3], ['spin', 4 * STEP, 2 * STEP]] as const) {
			const st = restingHeads();
			const p = chopBarPlan({ cut: 'off', fill, every: 1 }, bar(0), st);
			const curve = p.heads[0].lag.find((e) => e.kind === 'curve') as Extract<Auto, { kind: 'curve' }>;
			expect(curve.t).toBeCloseTo(end - dur);
			expect(curve.dur).toBeCloseTo(dur);
			expect(curve.curve[0]).toBe(0);
			expect(curve.curve.at(-1)).toBeCloseTo(lagAtEnd, 5);
			// The playing head fades out by the bar's end; the other is up at it (Spin: just after)
			expect(p.heads[0].gain.at(-1)).toMatchObject({ t: end, kind: 'lin', v: 0 });
			expect(p.heads[1].gain.at(-1)).toMatchObject({ t: fill === 'spin' ? end + XF : end, kind: 'lin', v: 1 });
			expect([st.on, st.lag, st.returning]).toEqual([1, [0, 0], true]);
			if (fill === 'spin') {
				const up = p.heads[1].lag.find((e) => e.kind === 'curve') as Extract<Auto, { kind: 'curve' }>;
				expect([up.t, up.dur, up.curve[0], up.curve.at(-1)]).toEqual([end, 2 * STEP, 0, 0]);
			}
		}
	});
});

describe('Chop: Echo out and Half speed (item 101)', () => {
	/** A head's gain or lag at t, from what's been laid on it */
	const at = (events: Auto[], t: number, v = 0) => {
		let from = 0;
		for (const e of events) {
			if (e.kind === 'curve') continue;
			if (e.kind === 'lin' && e.t > t) return v + ((e.v - v) * (t - from)) / (e.t - from);
			if (e.t > t) break;
			v = e.v; from = e.t;
		}
		return v;
	};
	it('Echo out plays beat 3\'s first dotted 8th again and again, each softer, on over the next bar\'s first beat, while the song comes back on the other head', () => {
		const st = restingHeads(), p = chopBarPlan({ cut: 'off', fill: 'echo', every: 1 }, bar(0), st), [on, other] = p.heads;
		const from = 8 * STEP, len = ECHO_STEPS * STEP, end = 16 * STEP;
		for (const k of [0, 1, 2, 3]) {
			const t = from + (k + 0.5) * len;
			expect(at(on.lag, t), `echo ${k}`).toBeCloseTo(k * len, 6);
			expect(at(on.gain, t, 1), `echo ${k}`).toBeCloseTo(k ? ECHOES[k - 1]! : 1, 6);
		}
		expect([...ECHOES].sort((a, b) => b - a)).toEqual(ECHOES);
		// Gone by the end of the next bar's first beat; the song itself is back on the bar line
		expect(at(on.gain, end + 4 * STEP, 1)).toBe(0);
		expect([at(other.gain, end - 0.01), at(other.gain, end), at(other.lag, end)]).toEqual([0, 1, 0]);
		expect([st.on, st.lag, st.returning, st.ringing]).toEqual([1, [0, 0], true, true]);
		// That beat's repeats (Skip, Spread and Scatter) wait for it, then all is as it was
		for (const cut of ['skip', 'spread', 'scatter'] as const) for (let n = 1; n < 40; n++) {
			const s: ChopHeads = { on: 1, lag: [0, 0], gateOpen: true, returning: true, ringing: true };
			const q = chopBarPlan({ cut, fill: 'off', every: 1 }, bar(n), s);
			for (const e of [...q.heads[0].gain, ...q.heads[1].gain]) expect(e.t - bar(n).t0).toBeGreaterThan(4 * STEP);
			expect(s.ringing).toBe(false);
		}
	});
	it('Half speed plays the whole bar\'s first half, an octave lower, then the sound as it comes; too slow for the heads, the short roll', () => {
		const st = restingHeads(), g = bar(3), p = chopBarPlan({ cut: '1/16', fill: 'half', every: 4 }, g, st);
		for (const u of [0, 0.25, 0.5, 0.9]) {
			const t = g.t0 + u * 16 * STEP;
			expect(t - at(p.heads[0].lag, t)).toBeCloseTo(g.t0 + (t - g.t0) / 2, 6);
		}
		// (the gate open: the fill has the bar)
		expect(p.gate).toEqual([]);
		expect([st.on, st.lag[st.on], st.gateOpen, st.returning]).toEqual([1, 0, true, false]);
		expect(barMove({ cut: 'off', fill: 'half', every: 1 }, 0, MAX_LAG_S / 8)).toBe('half'); // 40 BPM
		expect(barMove({ cut: 'off', fill: 'half', every: 1 }, 0, (MAX_LAG_S + 0.1) / 8)).toBe('short');
	});
});

describe('Chop: Scatter', () => {
	it('is the same for the same bar, never on the first beat of all, and not on a beat a stop comes back on', () => {
		const m: ChopMoves = { cut: 'scatter', fill: 'off', every: 4 };
		const a = chopBarPlan(m, bar(5), restingHeads()), b = chopBarPlan(m, bar(5), restingHeads());
		expect(JSON.stringify(a)).toBe(JSON.stringify(b));
		// Over many bars about a beat in three repeats, and none of bar 0's first beat
		let repeats = 0, beats = 0;
		for (let n = 0; n < 200; n++) {
			const p = chopBarPlan(m, bar(n), restingHeads());
			const times = [...p.heads[0].gain, ...p.heads[1].gain].map((e) => e.t - bar(n).t0);
			for (let k = 0; k < 4; k++) {
				beats++;
				if (times.some((t) => t > k * 4 * STEP && t < (k + 1) * 4 * STEP)) repeats++;
			}
			if (n === 0) expect(times.every((t) => t >= 4 * STEP - XF - 0.001)).toBe(true);
		}
		expect(repeats / beats).toBeGreaterThan(0.25);
		expect(repeats / beats).toBeLessThan(0.42);
		const st: ChopHeads = { ...restingHeads(), returning: true };
		for (let n = 1; n < 60; n++) {
			const p = chopBarPlan(m, bar(n), { ...st, lag: [0, 0] });
			expect([...p.heads[0].gain, ...p.heads[1].gain].every((e) => e.t - bar(n).t0 >= 4 * STEP - XF - 0.001)).toBe(true);
		}
	});
});

describe('Chop: Skip and Spread (item 79)', () => {
	// The heads' moves in a bar, from its start: a repeat is a switch to a head reading back
	const moves = (m: ChopMoves, n: number) => {
		const p = chopBarPlan(m, bar(n), restingHeads());
		return [...p.heads[0].lag, ...p.heads[1].lag].filter((e) => e.kind === 'set' && e.v > 0).map((e) => ({ t: e.t - bar(n).t0, lag: (e as { v: number }).v }));
	};
	it('Skip plays a beat\'s 2nd or 3rd 16th twice, about a beat in four, the same for the same bar', () => {
		const m: ChopMoves = { cut: 'skip', fill: 'off', every: 4 };
		expect(JSON.stringify(chopBarPlan(m, bar(7), restingHeads()))).toBe(JSON.stringify(chopBarPlan(m, bar(7), restingHeads())));
		let skips = 0;
		for (let n = 0; n < 200; n++) for (const r of moves(m, n)) {
			skips++;
			// Each one reads a 16th back, on the beat's 3rd or 4th 16th (the one after the 2nd or 3rd)
			expect(r.lag).toBeCloseTo(STEP, 6);
			const at = Math.round((r.t + XF + 0.0005) / STEP) % 4;
			expect([2, 3]).toContain(at);
		}
		expect(skips / 800).toBeGreaterThan(0.18);
		expect(skips / 800).toBeLessThan(0.32);
	});
	it('Spread repeats Scatter\'s beats, never more than an 8th back nor a 32nd at a time', () => {
		const spread: ChopMoves = { cut: 'spread', fill: 'off', every: 4 }, scatter: ChopMoves = { cut: 'scatter', fill: 'off', every: 4 };
		const beats = (m: ChopMoves, n: number) => [...new Set(moves(m, n).map((r) => Math.floor((r.t + XF + 0.001) / (4 * STEP))))].sort();
		for (let n = 0; n < 100; n++) {
			expect(beats(spread, n)).toEqual(beats(scatter, n));
			for (const r of moves(spread, n)) expect([1, 2].some((k) => Math.abs(r.lag - k * STEP) < 1e-6)).toBe(true);
		}
		// Off the first beat of all, as Scatter
		expect(moves(spread, 0).every((r) => r.t >= 4 * STEP - XF - 0.001)).toBe(true);
	});
	it('the screen\'s repeats are the plan\'s (cutRepeats), and leave the fill alone', () => {
		for (const cut of ['skip', 'spread', 'scatter'] as const) for (let n = 0; n < 40; n++) {
			const g = bar(n);
			for (const r of cutRepeats(cut, g, g.t0 + 12 * STEP, false)) expect(r.to).toBeLessThanOrEqual(g.t0 + 12 * STEP + 1e-6);
		}
	});
});

describe('Chop: bar after bar', () => {
	// What the live engine does: each bar's plan as the bar starts, the heads kept from bar to bar
	it('never lays a change inside a tape stop\'s curve, nor before its bar starts, whatever the settings', () => {
		// (what's wrong is gathered and looked at once a setting: an expect() for every change took the Checks over the 5
		// seconds a test has)
		for (const cut of CHOP_CUTS) for (const fill of CHOP_FILLS) for (const every of CHOP_EVERY) for (const swing of [0, 0.33]) {
			const st = restingHeads(), wrong: string[] = [];
			const all: Auto[][] = [[], [], [], [], []];
			for (let n = 0; n < 17; n++) {
				const g = { ...bar(n), swing };
				// At change (item 75) as the song asks: a change every third bar
				const p = chopBarPlan(chopMoves({ cut, fill, every }, { on: true, change: n % 3 === 2 }), g, st);
				params(p).forEach((events, i) => {
					for (const e of events) if (!(e.t >= g.t0 - 1e-9)) wrong.push(`before bar ${n}: ${e.t}`);
					all[i]!.push(...events);
				});
			}
			for (const events of all) {
				for (const c of events) {
					if (c.kind !== 'curve') continue;
					for (const e of events) if (e !== c && e.t >= c.t - 1e-9 && e.t < c.t + c.dur - 1e-9) wrong.push(`inside a curve at ${c.t}: ${e.t}`);
				}
				// Each control's changes come in order, whatever bar laid them (an echo rings on into the next: item 101)
				for (let i = 1; i < events.length; i++) if (!(events[i]!.t >= events[i - 1]!.t - 1e-9)) wrong.push(`out of order: ${events[i]!.t} after ${events[i - 1]!.t}`);
			}
			// The heads read no further back than they can
			for (const i of [2, 4]) for (const e of all[i]!) {
				const v = e.kind === 'curve' ? Math.max(...e.curve) : e.v;
				if (!(v <= MAX_LAG_S)) wrong.push(`too far back at ${e.t}: ${v}`);
			}
			expect(all.some((events) => events.length > 0) || (cut === 'off' && fill === 'off'), `${cut} ${fill} ${every}: something laid`).toBe(true);
			expect(wrong, `${cut} ${fill} ${every} swing ${swing}`).toEqual([]);
		}
	});
});
