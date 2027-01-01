import { describe, expect, it } from 'vitest';
import {
	armAt, clampBody, createGuitarSource, createWall, cutRing, driftFades, DRIFT_BODIES, GUITAR_LABELS, GUITAR_NAMES, GUITAR_WAVES, guitarsFor, isGuitarWave, isWall,
	RING_ATTACK_S, ringEnvelope, ringOut, strumHit, strumLength, wallFades, wallTone, WALLS, type WallKind,
} from './guitar';
import { PAD_WAVE_IDS, padWaveLabel, RANDOM_WAVE_IDS } from './waves';
import { DRIFT_DEFAULTS } from '../lib/machines/drift';

const KINDS = Object.keys(WALLS) as WallKind[];

// A stand-in for the browser's audio: each param keeps what was scheduled on it, each node what it feeds
class Param {
	calls: [string, number, number][] = [];
	inputs = 0;
	constructor(public value = 0) {}
	setValueAtTime(v: number, t: number) { this.calls.push(['set', v, t]); return this; }
	linearRampToValueAtTime(v: number, t: number) { this.calls.push(['line', v, t]); return this; }
	exponentialRampToValueAtTime(v: number, t: number) { this.calls.push(['exp', v, t]); return this; }
	setTargetAtTime(v: number, t: number) { this.calls.push(['to', v, t]); return this; }
	cancelScheduledValues(t: number) { this.calls = this.calls.filter((c) => c[2] < t); return this; }
	/** The level at `t`, of a param that's only set and ramped */
	at(t: number) {
		let v = this.value, from = 0;
		for (const [kind, to, time] of this.calls) {
			if (time > t) return kind === 'line' ? v + (to - v) * ((t - from) / (time - from)) : v;
			v = to; from = time;
		}
		return v;
	}
}
function fakeContext() {
	const made: any[] = [];
	const node = (kind: string, more: object = {}) => {
		const n: any = { kind, started: null, stopped: null, onended: null, gone: false,
			connect(to: any) { if (to instanceof Param) to.inputs++; return to; }, disconnect(to?: any) { if (to instanceof Param) to.inputs--; else n.gone = true; },
			start(t: number) { n.started = t; }, stop(t: number) { n.stopped = t; }, addEventListener() {}, ...more };
		made.push(n);
		return n;
	};
	const ctx: any = {
		currentTime: 0, sampleRate: 48000, made, of: (kind: string) => made.filter((n) => n.kind === kind),
		createGain: () => node('gain', { gain: new Param(1) }),
		createOscillator: () => node('osc', { frequency: new Param(440), detune: new Param(), setPeriodicWave() {}, type: 'sine' }),
		createConstantSource: () => node('constant', { offset: new Param(1) }),
		createBiquadFilter: () => node('filter', { frequency: new Param(), Q: new Param(), gain: new Param() }),
		createWaveShaper: () => node('shaper', { curve: null, oversample: 'none' }),
		createStereoPanner: () => node('pan', { pan: new Param() }),
		createDelay: () => node('delay', { delayTime: new Param() }),
		createPeriodicWave: () => ({}),
	};
	return ctx;
}

describe('The wall (Drift on a guitar)', () => {
	it('what plays Drift: the swarm unless a guitar is named', () => {
		expect(DRIFT_BODIES[0]).toBe('swarm');
		for (const b of DRIFT_BODIES) expect(clampBody(b)).toBe(b);
		for (const x of [undefined, null, 'Strum', 3, {}]) expect(clampBody(x)).toBe('swarm');
		expect(DRIFT_BODIES.filter(isWall)).toEqual(KINDS);
	});

	it('a strum: the same every time it is asked for, the strings one after another, an upstroke only the high ones', () => {
		for (const kind of KINDS) {
			expect(WALLS[kind].strum).toMatch(/^[xu.]{16}$/);
			for (let bar = 0; bar < 4; bar++) for (let step = 0; step < 16; step++) {
				const hits = [0, 1, 2, 3].map((p) => strumHit(kind, bar, step, p, 4));
				expect(hits).toEqual([0, 1, 2, 3].map((p) => strumHit(kind, bar, step, p, 4)));
				const c = WALLS[kind].strum[step];
				expect(hits.map((h) => !!h)).toEqual(c === '.' ? [false, false, false, false] : c === 'u' ? [false, false, true, true] : [true, true, true, true]);
				for (const h of hits) if (h) { expect(h.late).toBeGreaterThanOrEqual(0); expect(h.late).toBeLessThan(0.05); expect(h.vel).toBeGreaterThan(0.4); expect(h.vel).toBeLessThan(1.1); }
				// down from the lowest, up from the highest
				if (c === 'x' && !WALLS[kind].rise) expect(hits[3]!.late).toBeGreaterThan(hits[0]!.late);
				if (c === 'u') expect(hits[2]!.late).toBeGreaterThan(hits[3]!.late);
			}
			// no strum on a one-note chord's upstroke is lost: it's the highest too
			if (WALLS[kind].strum.includes('u')) expect(strumHit(kind, 0, WALLS[kind].strum.indexOf('u'), 0, 1)).toBeTruthy();
		}
		// not each time alike
		expect(strumHit('strum', 0, 0, 0, 4)).not.toEqual(strumHit('strum', 1, 0, 0, 4));
	});

	it('a strum lasts to the next one, or the bar\'s end', () => {
		expect([0, 1, 2, 3].map((i) => strumLength('strum', i, 16))).toEqual([2, 0, 1, 1]);
		expect([strumLength('reverse', 0, 16), strumLength('reverse', 8, 16), strumLength('reverse', 8, 12), strumLength('reverse', 3, 16)]).toEqual([8, 8, 4, 0]);
		// Reverse since item 116: once a bar, however long the bar is
		expect([strumLength('backwards', 0, 16), strumLength('backwards', 8, 16), strumLength('backwards', 0, 12)]).toEqual([16, 0, 12]);
		for (const kind of KINDS) {
			const all = Array.from({ length: 16 }, (_, i) => strumLength(kind, i, 16)).reduce((a, b) => a + b);
			expect(all, kind).toBe(16);
		}
	});

	it('the arm only ever goes down, and comes back after its beats', () => {
		for (const kind of KINDS) {
			for (let s = 0; s < 64; s += 0.5) { expect(armAt(kind, s)).toBeLessThanOrEqual(0); expect(armAt(kind, s)).toBeGreaterThanOrEqual(-1); }
			expect(armAt(kind, 5 + WALLS[kind].armBeats * 4)).toBeCloseTo(armAt(kind, 5), 9);
		}
	});

	it('Wave: as picked by ear in the middle, softer and brighter either way', () => {
		for (const kind of KINDS) {
			const [lo, mid, hi] = [0, 0.5, 1].map((w) => wallTone(kind, w));
			expect(mid).toEqual({ drive: WALLS[kind].drive, bright: WALLS[kind].bright });
			expect(lo.drive).toBeLessThan(mid.drive); expect(hi.drive).toBeGreaterThan(mid.drive);
			expect(lo.bright).toBeLessThan(mid.bright); expect(hi.bright).toBeGreaterThan(mid.bright);
		}
	});

	it('Attack and Release: at their lowest at once, then as much longer as the knob says; the swarm\'s as they were', () => {
		const at = (attack: number, release: number) => wallFades({ attack, release }, 2);
		expect(at(0.25, 0.25)).toEqual({ attackS: 0.004, releaseS: 0.25 });
		expect(at(1.25, 0.75)).toEqual({ attackS: 2.004, releaseS: 1.25 });
		expect(driftFades({ ...DRIFT_DEFAULTS, attack: 1, release: 2 }, 2)).toEqual({ attackS: 2, releaseS: 4 });
		expect(driftFades({ attack: 1, release: 2 }, 2)).toEqual({ attackS: 2, releaseS: 4 }); // (saved before)
		expect(driftFades({ body: 'strum', attack: 0.25, release: 0.25 }, 2)).toEqual(at(0.25, 0.25));
	});

	it('strums the strings held then, and no others; lets one go; goes once they have rung out', () => {
		const ctx = fakeContext(), out: any = {};
		const wall = createWall(ctx, 'strum', { drift: 0.5, spread: 1 }, out, 0);
		const amps = ctx.made.length;
		const step = (n: number, time = n * 0.125) => wall.step({ time, stepS: 0.125, swing: 0, bar: Math.floor(n / 16), step: n % 16, steps: 16 });
		const low = wall.string(110, 0, { wave: 0.5 }, 0.004), high = wall.string(220, 2, { wave: 0.5 }, 0.004);
		// Each string is played twice, once to each side
		const strings = ctx.made.slice(amps).filter((n: any) => n.kind === 'osc');
		expect(strings.map((o: any) => o.frequency.value)).toEqual([110, 110, 220, 220]);
		const env = (hz: number) => { const i = ctx.made.findIndex((n: any) => n.kind === 'osc' && n.frequency.value === hz); return ctx.made.slice(i).find((n: any) => n.kind === 'gain').gain as Param; };
		step(0);
		expect([env(110).calls.length > 0, env(220).calls.length]).toEqual([true, 0]);
		low.release(2, 0.25);
		expect(low.released).toBe(true);
		low.release(3, 0.25); // (once)
		const before = env(110).calls.length;
		step(16);
		expect(env(110).calls.length).toBe(before);
		expect(env(220).calls.length).toBeGreaterThan(0);
		expect(strings.map((o: any) => o.stopped)).toEqual([2.3, 2.3, null, null]);
		// Put down: its amps go when the last string has ended
		high.release(4, 0.25);
		wall.close();
		const level = ctx.made[0], lfo = ctx.of('constant')[0];
		expect([level.gone, lfo.stopped]).toEqual([false, null]);
		strings[0].onended();
		expect(level.gone).toBe(false);
		strings[2].onended();
		expect([level.gone, lfo.stopped === null]).toEqual([true, false]);
	});

	it('distorts a string at the plain rate, but one that would fold back', () => {
		const ctx = fakeContext();
		const wall = createWall(ctx, 'reverse', { drift: 0.5, spread: 1 }, {} as any, 0);
		const n = ctx.of('shaper').length;
		wall.string(220, 0, { wave: 0.5 }, 0);
		wall.string(880, 0, { wave: 0.5 }, 0);
		expect(ctx.of('shaper').slice(n).map((s: any) => s.oversample)).toEqual(['none', 'none', '2x', '2x']);
	});
});

describe('The long note (the Synth on a guitar)', () => {
	it('three waves for a pad, named, never in Random', () => {
		for (const w of GUITAR_WAVES) {
			expect(isGuitarWave(w)).toBe(true);
			expect(PAD_WAVE_IDS).toContain(w);
			expect(RANDOM_WAVE_IDS).not.toContain(w);
			expect(padWaveLabel(w)).toBe(GUITAR_LABELS[w]);
			expect(GUITAR_LABELS[w]).toContain(GUITAR_NAMES[w]);
		}
		expect([isGuitarWave('sine'), isGuitarWave('sample'), isGuitarWave(undefined)]).toEqual([false, false, false]);
	});

	it('Sing alone has a key; Howl or Clear only where a pad plays it (item 104)', () => {
		expect(guitarsFor([])).toEqual(['gtr-sing']);
		expect(guitarsFor(['sine', 'gtr-sing', undefined, 'sample'])).toEqual(['gtr-sing']);
		expect(guitarsFor(['sine', 'gtr-howl', 'gtr-howl'])).toEqual(['gtr-sing', 'gtr-howl']);
		expect(guitarsFor(['gtr-clear', 'gtr-howl'])).toEqual(['gtr-sing', 'gtr-howl', 'gtr-clear']);
	});

	it('everything that sounds follows the note\'s pitch, so a slide, the pitch envelope and the LFO move it', () => {
		for (const w of GUITAR_WAVES) {
			const ctx = fakeContext(), s = createGuitarSource(ctx, w);
			const strings = ctx.of('osc').slice(1); // (the first is the vibrato)
			expect(strings.length).toBeGreaterThanOrEqual(8);
			for (const o of strings) expect([o.frequency.value, o.frequency.inputs, o.detune.inputs]).toEqual([0, 1, 2]);
			s.start(1); s.stop(5);
			for (const n of [...ctx.of('osc'), ...ctx.of('constant')]) expect([n.started, n.stopped]).toEqual([1, 5]);
		}
		// Howl is bent up into its note, unless a slide brings it there
		const from = (slid: boolean) => { const ctx = fakeContext(); createGuitarSource(ctx, 'gtr-howl', slid).start(0); return ctx.of('osc')[1].detune.calls[0][1]; };
		expect(from(false)).toBeLessThan(-90);
		expect(from(true)).toBeCloseTo(-4, 5);
	});

	it('hangs until the next note, and sooner when one comes sooner', () => {
		const g = new Param();
		ringEnvelope(g as any, 1, RING_ATTACK_S, 0.8, 9);
		expect([g.at(1), g.at(1 + RING_ATTACK_S), g.at(5), g.at(8.9)]).toEqual([0, 0.8, 0.8, 0.8]);
		expect(g.at(ringOut(1, RING_ATTACK_S, 9))).toBe(0);
		cutRing(g as any, 1, RING_ATTACK_S, 0.8, 3);
		expect([g.at(2.9), g.at(ringOut(1, RING_ATTACK_S, 3)), g.at(6)]).toEqual([0.8, 0, 0]);
		// cut while it still comes in: it gets there first, so nothing jumps
		const h = new Param();
		ringEnvelope(h as any, 0, 0.5, 1, 8);
		cutRing(h as any, 0, 0.5, 1, 0.1);
		expect(h.at(0.25)).toBeCloseTo(0.5, 6);
		expect(h.at(ringOut(0, 0.5, 0.1))).toBe(0);
	});
});
