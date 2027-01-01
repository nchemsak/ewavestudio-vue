// src/audio/guitar.ts
// The shoegaze guitar (the plan's item 95), for the live engine and the export engine, in Web
// Audio's own nodes. Three guitars, each in two halves, all picked by ear from a listening page
// (scripts/audition-guitar-95/):
//
// - **The wall**, strummed chords blurred together: what Drift plays with one of its guitar
//   sounds (`body` in its voice; Strum, Reverse, Shimmer; two Reverses, see WALLS). Each held note is a string with a
//   distortion of its own, so a chord stays a chord (one distortion for them all makes notes
//   that aren't in it). Every string is played twice, a little out of tune, once to each side;
//   each side goes through an amp, a speaker's roll-off and a chorus. A strum starts every string
//   again, from the lowest up, or from the highest down. The strings start and end with the
//   chords, as the swarm's voices do (a `WallString` is a `DriftSounding`), so everything else of
//   Drift's (its filter, Motion, Pulse, particles, Octave, Voicing, Lift, its reverb) works on them.
// - **The long note**: three waves for the Synth's pads (Sing, Howl, Clear), one string with much
//   more distortion that hangs until the lane's next note (`RING_MAX_S` at most); after about half
//   a second its own harmonic feeds back, slowly taking over, with a vibrato that grows. One at a
//   time, as a hand would play it. It's a source as an oscillator is (`PitchedSource`), so the
//   pitch envelope, a slide, FM and the LFO work on it, and the filter after it.
//
// The pure parts (when a strum comes, how loud, which strings it catches, the arm, the fades) are
// unit-tested, and the same live and exported.

import { seededRandom } from '../lib/random';
import type { DriftSounding, DriftVoice } from './drift';
import type { PitchedSource } from './sample';

// What Drift plays its chords with: the swarm, or a guitar
export const DRIFT_BODIES = ['swarm', 'strum', 'reverse', 'shimmer', 'backwards'] as const;
export type DriftBody = typeof DRIFT_BODIES[number];
export type WallKind = Exclude<DriftBody, 'swarm'>;
export const clampBody = (x: unknown): DriftBody => ((DRIFT_BODIES as readonly unknown[]).includes(x) ? (x as DriftBody) : 'swarm');
export const isWall = (x: unknown): x is WallKind => x !== 'swarm' && (DRIFT_BODIES as readonly unknown[]).includes(x);

// The wall's settings START

type WallSettings = {
	strum: string;      // a bar in 16 steps: x a full strum, u an upstroke (the high strings), . nothing
	drive: number;      // into each string's distortion
	amp: number;        // into the amp a side's strings share
	cab: number;        // the speaker's roll-off (Hz)
	bright: number;     // the string's own (Hz)
	ring: number;       // s: how fast a strum settles
	hold: number;       // 0..1: what it settles to (before the distortion, which evens it out)
	armBeats: number;   // how long a dip of the tremolo arm is (how far: Drift's Drift knob)
	rise: number;       // 0: as struck; else each hit swells in over this share of its length
	chorus: number;     // 0..1
	out: number;        // its loudness, matched to Drift's strings
};
export const WALLS: Record<WallKind, WallSettings> = {
	// The strummed one, with the arm in the hand the whole time: every strum sags and comes back
	strum: { strum: 'x.xux.xux.xux.xu', drive: 6, amp: 1.5, cab: 3900, bright: 2700, ring: 0.32, hold: 0.16, armBeats: 2, rise: 0, chorus: 0.45, out: 0.56 },
	// Struck twice a bar and turned round: each hit comes from nothing, as a tape run backwards. What the songs saved
	// before item 116 play; Reverse has been `backwards` since
	reverse: { strum: 'x.......x.......', drive: 10, amp: 1.8, cab: 2600, bright: 1700, ring: 2.4, hold: 0.7, armBeats: 8, rise: 0.8, chorus: 0.6, out: 0.85 },
	// The bright one: sixteenths brushed so fast they blur, less distortion, more shimmer
	shimmer: { strum: 'xuxuxuxuxuxuxuxu', drive: 3.2, amp: 1.2, cab: 5200, bright: 3600, ring: 0.22, hold: 0.24, armBeats: 4, rise: 0, chorus: 0.8, out: 0.72 },
	// Reverse: once a bar, rising all the way into the next (item 116; the maintainer: "it swells twice")
	backwards: { strum: 'x...............', drive: 10, amp: 1.8, cab: 2600, bright: 1700, ring: 2.4, hold: 0.7, armBeats: 8, rise: 0.94, chorus: 0.6, out: 0.85 },
};
/** How far the arm dips at full Drift, in cents */
export const ARM_CENTS = 60;
/** How far the two sides are apart at full Spread (a pan) */
const WALL_WIDTH = 0.85;
// Wave, Soft to Bright: how hard the strings are driven and how bright they are, either way from the
// middle (0.5: as picked by ear), in octaves at its ends
const WAVE_DRIVE = 1.2, WAVE_BRIGHT = 0.8;
/** A backwards hit's quietest, a share of its loudest */
const SWELL_FLOOR = 0.08;

/** What a string is driven and how bright it is at a Wave (in 20 steps, so few curves are made) */
export function wallTone(kind: WallKind, wave: number): { drive: number; bright: number } {
	const w = WALLS[kind], x = Math.round((Math.max(0, Math.min(1, wave)) - 0.5) * 20) / 10;
	return { drive: w.drive * 2 ** (x * WAVE_DRIVE), bright: w.bright * 2 ** (x * WAVE_BRIGHT) };
}

/**
 * Attack and Release (bars) as a string's fades (s): at their lowest, a quarter bar, a chord comes in
 * with its first strum and the last one stops a quarter of a second later, as a hand changes it;
 * above it, a fade as much longer as the knob says.
 */
export function wallFades(v: Pick<DriftVoice, 'attack' | 'release'>, barS: number): { attackS: number; releaseS: number } {
	const over = (bars: number) => Math.max(0, bars - 0.25) * barS;
	return { attackS: 0.004 + over(v.attack), releaseS: Math.min(0.25, 0.25 * barS) + over(v.release) };
}

/** The chord's fades in either body (s): the swarm's as the knobs say, a guitar's as wallFades() */
export const driftFades = (v: Pick<DriftVoice, 'attack' | 'release'> & { body?: DriftBody }, barS: number) =>
	(isWall(v.body) ? wallFades(v, barS) : { attackS: v.attack * barS, releaseS: v.release * barS });

/**
 * What the strum on `step` of `bar` (since Play) does to string `place` of `count` (0 the lowest): how
 * late it comes (s after the step: the hand crosses the strings one by one, each time a little
 * differently) and how hard, or null: no strum on this step, or an upstroke, which catches the high ones.
 */
export function strumHit(kind: WallKind, bar: number, step: number, place: number, count: number): { late: number; vel: number } | null {
	const w = WALLS[kind], c = w.strum[step] ?? '.';
	if (c === '.') return null;
	const up = c === 'u';
	if (up && place < Math.floor(count / 2)) return null;
	const r = seededRandom(95 + bar * 1009 + step * 131 + place * 17);
	const order = up ? count - 1 - place : place;
	return { late: order * (w.rise ? 0.004 : 0.009) + r() * 0.006, vel: (up ? 0.62 : step % 4 ? 0.8 : 1) * (0.92 + 0.16 * r()) };
}

/** How many steps the strum on `step` lasts, to the next one or the bar's end (0: no strum here) */
export function strumLength(kind: WallKind, step: number, steps: number): number {
	const s = WALLS[kind].strum;
	if ((s[step] ?? '.') === '.') return 0;
	let n = 1;
	while (step + n < steps && (s[step + n] ?? '.') === '.') n++;
	return n;
}

/** Where the tremolo arm is, `steps` after Play: 0 (at rest) down to −1 */
export const armAt = (kind: WallKind, steps: number) => -0.5 + 0.5 * Math.sin((2 * Math.PI * steps) / (WALLS[kind].armBeats * 4));

// The wall's settings END

// The parts both halves share START

const curves = new Map<string, Float32Array<ArrayBuffer>>();
/** The distortion: a steep, smooth curve */
function driveCurve(drive: number): Float32Array<ArrayBuffer> {
	const key = drive.toFixed(3);
	let c = curves.get(key);
	if (!c) {
		const n = 2049;
		c = new Float32Array(n);
		for (let i = 0; i < n; i++) c[i] = Math.tanh(drive * ((i / (n - 1)) * 2 - 1));
		if (curves.size > 64) curves.delete(curves.keys().next().value!);
		curves.set(key, c);
	}
	return c;
}
const waves = new WeakMap<BaseAudioContext, Map<number, PeriodicWave>>();
/** A plucked string's harmonics, each by how far along the string it's plucked */
export const stringSeries = (pluck: number, count = 22) => Float32Array.from({ length: count + 1 }, (_, k) => (k ? Math.sin(k * Math.PI * pluck) / k : 0));
function stringWave(ctx: BaseAudioContext, pluck: number): PeriodicWave {
	let m = waves.get(ctx);
	if (!m) waves.set(ctx, (m = new Map()));
	let w = m.get(pluck);
	if (!w) {
		const im = stringSeries(pluck);
		w = ctx.createPeriodicWave(new Float32Array(im.length), im);
		m.set(pluck, w);
	}
	return w;
}
const biquad = (ctx: BaseAudioContext, type: BiquadFilterType, f: number, q = 0.7, gain = 0) => {
	const b = ctx.createBiquadFilter();
	b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gain;
	return b;
};
const gainNode = (ctx: BaseAudioContext, g: number) => { const n = ctx.createGain(); n.gain.value = g; return n; };
const constant = (ctx: BaseAudioContext, v: number) => { const n = ctx.createConstantSource(); n.offset.value = v; return n; };
const shaper = (ctx: BaseAudioContext, drive: number, oversample: OverSampleType = '2x') => {
	const s = ctx.createWaveShaper();
	s.curve = driveCurve(drive); s.oversample = oversample;
	return s;
};
// A string is distorted at twice the sample rate only where it can be heard: what folds back down
// otherwise is 55 dB under the string or less (measured, an E5 at the most distortion), and at the
// plain rate a chord costs WebKit half as much ("Smooth playback")
const stringRate = (drive: number, hz: number): OverSampleType => (drive * hz > 5500 ? '2x' : 'none');
const drop = (n: AudioNode) => { try { n.disconnect(); } catch { /* gone */ } };

// The parts both halves share END

// The wall START

/** A held string: started, released and followed as one of the swarm's notes is */
export type WallString = DriftSounding;

/** One step of the strumming hand, which both engines ask for as they build it */
export type WallStep = {
	time: number;   // when the step starts, on the context's clock (without swing)
	stepS: number;  // a step's length
	swing: number;
	bar: number;    // since Play
	step: number;   // of the bar
	steps: number;  // a bar's
};

/**
 * A guitar's two amps, into `out`, and the strings held on it. `string()` starts one, silent until
 * the next strum; `step()` strums those held, moves the arm, and swells a backwards hit.
 */
export function createWall(ctx: BaseAudioContext, kind: WallKind, voice: Pick<DriftVoice, 'drift' | 'spread'>, out: AudioNode, t0: number) {
	const w = WALLS[kind];
	const level = gainNode(ctx, w.rise ? SWELL_FLOOR * w.out : w.out);
	level.connect(out);
	const running: AudioScheduledSourceNode[] = [];
	const sides = [-1, 1].map((k) => {
		// The amp, the speaker and the chorus
		const input = gainNode(ctx, 0.42), post = gainNode(ctx, 1), pan = ctx.createStereoPanner();
		input.connect(biquad(ctx, 'highpass', 105)).connect(shaper(ctx, w.amp)).connect(biquad(ctx, 'lowpass', w.cab, 0.6)).connect(biquad(ctx, 'lowpass', w.cab * 1.15, 0.8))
			.connect(biquad(ctx, 'peaking', 300, 0.9, -3.5)).connect(biquad(ctx, 'peaking', 1100, 0.8, 2)).connect(biquad(ctx, 'peaking', 2500, 1, -3)).connect(post);
		pan.pan.value = k * WALL_WIDTH * voice.spread;
		const delay = ctx.createDelay(0.05), lfo = ctx.createOscillator();
		delay.delayTime.value = 0.013;
		lfo.frequency.value = k < 0 ? 0.31 : 0.37;
		lfo.connect(gainNode(ctx, 0.0032)).connect(delay.delayTime);
		post.connect(gainNode(ctx, 1 - w.chorus * 0.35)).connect(pan);
		post.connect(delay).connect(gainNode(ctx, w.chorus * 0.8)).connect(pan);
		pan.connect(level);
		// The tremolo arm, in cents: a little apart on the two sides
		const arm = constant(ctx, 0), cents = gainNode(ctx, ARM_CENTS * voice.drift);
		arm.connect(cents);
		for (const n of [lfo, arm]) { n.start(t0); running.push(n); }
		return { k, input, pan, arm, cents };
	});

	type Held = { hz: number; from: number; to: number; hit: (t: number, vel: number) => void };
	const strings = new Set<Held>();
	let armed = false, followed: { mod: AudioNode; taps: AudioNode[] } | null = null;

	const update = (v: Pick<DriftVoice, 'spread' | 'drift'>, at: number) => {
		for (const s of sides) {
			s.pan.pan.setTargetAtTime(s.k * WALL_WIDTH * v.spread, at, 0.08);
			s.cents.gain.setTargetAtTime(ARM_CENTS * Math.max(0, Math.min(1, v.drift)), at, 0.08);
		}
	};
	/** Motion's Spread, as the swarm follows it */
	const follow = (mod: AudioNode) => {
		if (followed) return;
		followed = { mod, taps: sides.map((s) => { const g = gainNode(ctx, s.k * WALL_WIDTH); mod.connect(g).connect(s.pan.pan); return g; }) };
	};

	let closing = false;
	const end = () => {
		for (const n of running) n.stop();
		drop(level);
		if (followed) for (const g of followed.taps) { try { followed.mod.disconnect(g); } catch { /* gone */ } }
	};

	return {
		kind,
		update,
		/** A string held from `time`, fading in over `attackS` (0: at once), silent until it's strummed */
		string(hz: number, time: number, v: Pick<DriftVoice, 'wave'>, attackS: number): WallString {
			const tone = wallTone(kind, v.wave);
			const r = seededRandom(Math.round(hz * 100));
			const parts = sides.map((s, k) => {
				const osc = ctx.createOscillator();
				osc.setPeriodicWave(stringWave(ctx, 0.14 + 0.05 * k));
				osc.frequency.value = hz;
				osc.detune.value = s.k * 4 + (r() - 0.5) * 6;
				osc.detune.automationRate = 'k-rate'; // what moves it is slow (as the swarm's: drift.ts)
				s.cents.connect(osc.detune);
				const pick = biquad(ctx, 'lowpass', tone.bright, 0.5), env = gainNode(ctx, 0), post = gainNode(ctx, 0);
				if (attackS > 0) {
					post.gain.setValueAtTime(0, time);
					post.gain.linearRampToValueAtTime(1, time + attackS);
				} else post.gain.setValueAtTime(1, time);
				osc.connect(pick).connect(env).connect(shaper(ctx, tone.drive, stringRate(tone.drive, hz))).connect(post).connect(s.input);
				osc.start(time);
				return { s, osc, pick, env, post };
			});
			// Where the last strum has left the string: it settles to `hold` of it
			let last = { t: time, vel: 0 };
			const at = (t: number) => last.vel * (w.hold + (1 - w.hold) * Math.exp(-Math.max(0, t - last.t) / w.ring));
			const held: Held = {
				hz, from: time, to: Infinity,
				hit(t, vel) {
					const now = at(t);
					for (const p of parts) {
						p.env.gain.setValueAtTime(now, t);
						p.env.gain.linearRampToValueAtTime(vel, t + 0.005);
						p.env.gain.setTargetAtTime(vel * w.hold, t + 0.005, w.ring);
						if (w.rise) continue;
						p.pick.frequency.setValueAtTime(tone.bright * 2.1, t);
						p.pick.frequency.setTargetAtTime(tone.bright, t + 0.004, 0.05);
					}
					last = { t, vel };
				},
			};
			strings.add(held);
			let released = false;
			return {
				freq: hz,
				get released() { return released; },
				update,
				follow,
				release(when, seconds) {
					if (released) return;
					released = true;
					const from = Math.max(when, time), v0 = attackS > 0 ? Math.min(1, (from - time) / attackS) : 1, to = from + Math.max(0.005, seconds);
					held.to = from;
					for (const p of parts) {
						p.post.gain.cancelScheduledValues(from);
						if (from > time) p.post.gain.linearRampToValueAtTime(v0, from);
						else p.post.gain.setValueAtTime(v0, from);
						p.post.gain.linearRampToValueAtTime(0, to);
						p.osc.stop(to + 0.05);
					}
					parts[0].osc.onended = () => {
						strings.delete(held);
						for (const p of parts) { drop(p.post); try { p.s.cents.disconnect(p.osc.detune); } catch { /* gone */ } }
						if (closing && !strings.size) end();
					};
				},
			};
		},
		follow,
		/** A step of the bar: its strum on every string held then, the arm, a backwards hit's swell */
		step(o: WallStep) {
			const abs = o.bar * o.steps + o.step;
			for (const s of sides) {
				for (const j of [0, 0.5]) {
					const t = o.time + j * o.stepS, v = armAt(kind, abs + j - (s.k > 0 ? 0.05 / o.stepS : 0));
					if (armed) s.arm.offset.linearRampToValueAtTime(v, t);
					else s.arm.offset.setValueAtTime(v, t);
				}
			}
			armed = true;
			const n = strumLength(kind, o.step, o.steps);
			if (!n) return;
			const t = o.time + (o.step % 2 ? o.stepS * o.swing : 0);
			const now = [...strings].filter((x) => x.from <= t + 1e-4 && x.to > t + 1e-4).sort((a, b) => a.hz - b.hz);
			now.forEach((x, i) => {
				const h = strumHit(kind, o.bar, o.step, i, now.length);
				if (h) x.hit(t + h.late, h.vel);
			});
			if (!w.rise) return;
			const len = n * o.stepS, floor = SWELL_FLOOR * w.out;
			level.gain.setValueAtTime(floor, t);
			level.gain.exponentialRampToValueAtTime(w.out, t + len * w.rise);
			level.gain.setValueAtTime(w.out, t + len * 0.96);
			level.gain.linearRampToValueAtTime(floor, t + len);
		},
		/** The guitar put down: its amps go once its strings, all let go, have rung out */
		close() {
			closing = true;
			if (!strings.size) end();
		},
	};
}
export type Wall = ReturnType<typeof createWall>;

// The wall END

// The long note START

export const GUITAR_WAVES = ['gtr-sing', 'gtr-howl', 'gtr-clear'] as const;
export type GuitarWave = typeof GUITAR_WAVES[number];
/** The guitars that have a key: Sing alone since item 104 ("Keep SING... Get rid of howl and clear"); Howl or
 * Clear only while a pad plays it (`used`), as a song saved with one still does: never take an id away */
export function guitarsFor(used: readonly unknown[]): GuitarWave[] {
	return GUITAR_WAVES.filter((w) => w === 'gtr-sing' || used.includes(w));
}
export const isGuitarWave = (w: unknown): w is GuitarWave => (GUITAR_WAVES as readonly unknown[]).includes(w);
/** Its name on its key, and in full (a pad's label, a list) */
export const GUITAR_NAMES: Record<GuitarWave, string> = { 'gtr-sing': 'Sing', 'gtr-howl': 'Howl', 'gtr-clear': 'Clear' };
export const GUITAR_LABELS: Record<GuitarWave, string> = { 'gtr-sing': 'Guitar: Sing', 'gtr-howl': 'Guitar: Howl', 'gtr-clear': 'Guitar: Clear' };

type RingSettings = {
	drive: number;
	bright: number; // the string (Hz), and the speaker's roll-off
	cab: number;
	from: number;   // cents it's bent up from into the note
	wait: number;   // s before its harmonic feeds back, and how long that takes to grow
	grow: number;
	harm: number;   // which harmonic
	feed: number;   // how loud it gets, and what's kept of the string then
	keep: number;
	vib: number;    // cents of vibrato once it's grown
	fifth: boolean; // a second string a fifth up
	out: number;    // its loudness
};
export const RINGS: Record<GuitarWave, RingSettings> = {
	// Smooth and dark, nearly a violin; the note's own octave feeds back
	'gtr-sing': { drive: 9, bright: 1500, cab: 2300, from: 0, wait: 0.5, grow: 2.2, harm: 2, feed: 0.6, vib: 11, keep: 0.35, fifth: false, out: 0.5 },
	// Two strings a fifth apart, bent up into the note, the most distortion; the octave howls
	'gtr-howl': { drive: 16, bright: 1900, cab: 2700, from: -110, wait: 0.35, grow: 1.6, harm: 2, feed: 0.55, vib: 16, keep: 0.45, fifth: true, out: 0.42 },
	// Clearer at the start, then the harmonic an octave and a fifth up blooms over it
	'gtr-clear': { drive: 4, bright: 2600, cab: 3600, from: 0, wait: 0.8, grow: 2.8, harm: 3, feed: 0.4, vib: 7, keep: 0.55, fifth: false, out: 0.5 },
};
/** How long a note hangs: to the lane's next one, this at most; and with no next one to come (a pad
 * heard while stopped, a MIDI key, the one-shot) */
export const RING_MAX_S = 8;
export const RING_ALONE_S = 2.5;
/** It comes in over this at least, and stops this long after the next note starts */
export const RING_ATTACK_S = 0.012;
const RING_RELEASE_S = 0.09;
const VIBRATO_HZ = 4.7;

/**
 * One long note's source, as waves.ts makes an oscillator's: `osc` takes the note's pitch and what
 * moves it (every string and harmonic of it follows), `output` its sound in stereo. `slid`: a slide
 * brings it to its pitch, so it isn't bent up into it too.
 */
export function createGuitarSource(ctx: BaseAudioContext, kind: GuitarWave, slid = false) {
	const r = RINGS[kind];
	const output = gainNode(ctx, r.out);
	const freq = constant(ctx, 440), cents = constant(ctx, 0);
	const vib = ctx.createOscillator(), depth = gainNode(ctx, 0);
	vib.frequency.value = VIBRATO_HZ;
	vib.connect(depth);
	const all: AudioScheduledSourceNode[] = [freq, cents, vib];
	const laid: ((t: number, bloom: number, full: number) => void)[] = [];
	// An oscillator at `mult` times the note, `offset` cents out, following its pitch and the vibrato
	const partial = (mult: number, offset: number, wave: PeriodicWave | null, gain: number, to: AudioNode) => {
		const o = ctx.createOscillator();
		if (wave) o.setPeriodicWave(wave);
		o.frequency.value = 0;
		freq.connect(gainNode(ctx, mult)).connect(o.frequency);
		cents.connect(o.detune);
		depth.connect(o.detune);
		o.connect(gainNode(ctx, gain)).connect(to);
		all.push(o);
		laid.push((t) => {
			const from = slid ? 0 : r.from;
			o.detune.setValueAtTime(offset + from, t);
			if (from) o.detune.setTargetAtTime(offset, t + 0.01, 0.07);
		});
	};
	for (const k of [-1, 1]) {
		const pan = ctx.createStereoPanner();
		pan.pan.value = k * 0.4;
		pan.connect(output);
		// The string
		const pre = gainNode(ctx, 0), pick = biquad(ctx, 'lowpass', r.bright, 0.6), body = gainNode(ctx, 1);
		partial(1, k * 4, stringWave(ctx, 0.16), 1, pick);
		if (r.fifth) partial(1.4983, k * 4, stringWave(ctx, 0.16), 0.45, pick);
		pick.connect(pre).connect(shaper(ctx, r.drive)).connect(biquad(ctx, 'highpass', 130)).connect(biquad(ctx, 'lowpass', r.cab, 0.6)).connect(biquad(ctx, 'lowpass', r.cab * 1.2, 0.8)).connect(body).connect(pan);
		// Its harmonic, feeding back: a near-pure tone, and a second beside it that beats against it
		const fed = gainNode(ctx, 0);
		for (const [mult, gain, offset] of [[r.harm, 1, k * 2], [r.harm * 2, 0.12, 0], [r.harm, 0.35, k * 9]]) partial(mult, offset, null, gain, fed);
		fed.connect(pan);
		laid.push((t, bloom, full) => {
			pre.gain.setValueAtTime(0, t); pre.gain.linearRampToValueAtTime(1, t + 0.006); pre.gain.setTargetAtTime(0.32, t + 0.006, 2.4);
			pick.frequency.setValueAtTime(r.bright * 2.2, t); pick.frequency.setTargetAtTime(r.bright, t + 0.005, 0.12);
			body.gain.setValueAtTime(1, bloom); body.gain.linearRampToValueAtTime(r.keep, full);
			fed.gain.setValueAtTime(0, bloom); fed.gain.setTargetAtTime(r.feed, bloom, r.grow / 2.2);
		});
	}
	const osc: PitchedSource = {
		frequency: freq.offset, detune: cents.offset,
		addEventListener: (type, fn) => freq.addEventListener(type, fn),
	};
	return {
		osc,
		output: output as AudioNode,
		width: null,
		start(t: number) {
			const bloom = t + r.wait, full = bloom + r.grow;
			depth.gain.setValueAtTime(0, bloom); depth.gain.linearRampToValueAtTime(r.vib, full);
			for (const lay of laid) lay(t, bloom, full);
			for (const n of all) n.start(t);
		},
		stop(t: number) { for (const n of all) { try { n.stop(t); } catch { /* ended */ } } },
	};
}

/** When a long note from `time` starts to fade, `end` being its next note's (or its longest) */
const fadeFrom = (time: number, attackS: number, end: number) => Math.max(time + attackS, end - 0.02);
/** A long note's level: up to `peak` over its attack, held, and away as the next one starts at `end` */
export function ringEnvelope(gain: AudioParam, time: number, attackS: number, peak: number, end: number) {
	gain.setValueAtTime(0, time);
	gain.linearRampToValueAtTime(peak, time + attackS);
	gain.setValueAtTime(peak, fadeFrom(time, attackS, end));
	gain.linearRampToValueAtTime(0, ringOut(time, attackS, end));
}
/** Its next note comes at `at`, sooner than it was to end */
export function cutRing(gain: AudioParam, time: number, attackS: number, peak: number, at: number) {
	const from = fadeFrom(time, attackS, at);
	gain.cancelScheduledValues(from);
	if (from > time + attackS) gain.setValueAtTime(peak, from);
	else gain.linearRampToValueAtTime(peak, from); // (still coming in: it gets there first)
	gain.linearRampToValueAtTime(0, ringOut(time, attackS, at));
}
/** When it's silent */
export const ringOut = (time: number, attackS: number, end: number) => Math.max(end + RING_RELEASE_S, time + attackS + RING_RELEASE_S);

// The long note END
