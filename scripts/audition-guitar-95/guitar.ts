// Item 95's audition: the shoegaze guitar, in Web Audio's own nodes (so it can play live too), three
// versions of each half. build.sh puts it into a copy of the app; the export engine plays it.
//
// Wall (a sound of Drift's): each note of the held chord is a string with a distortion of its own, so a
// chord stays a chord (one distortion for them all makes notes that aren't in it). Every string is played
// twice, a little out of tune, once to each side; each side goes through an amp, a speaker's roll-off and
// a chorus. A strum starts every string again, from the lowest up, or from the highest down.
// Ring (a sound of the Synth's): one string, much more distortion, held until the next note; after about
// half a second its own harmonic feeds back, slowly taking over, with a vibrato that grows.
import { seededRandom } from '../lib/random';

export type WallKind = 'wall1' | 'wall2' | 'wall3';
type WallSettings = {
	strum: string;      // a bar in 16 steps: x a full strum, u an upstroke (the high strings), . nothing
	drive: number;      // into each string's distortion
	amp: number;        // into the amp both hands of the chord share
	cab: number;        // the speaker's roll-off (Hz)
	bright: number;     // the string's own (Hz)
	ring: number;       // s: how fast a strum settles
	hold: number;       // 0..1: what it settles to (before the distortion, which evens it out)
	arm: number;        // cents the tremolo arm dips
	armBeats: number;   // a dip's length
	rise: number;       // 0: as struck; else each hit swells in over this share of its length
	chorus: number;     // 0..1
	out: number;        // its loudness, matched to Drift's strings
};
export const WALLS: Record<WallKind, WallSettings> = {
	// The strummed one, with the arm in the hand the whole time: every strum sags and comes back
	wall1: { strum: 'x.xux.xux.xux.xu', drive: 6, amp: 1.5, cab: 3900, bright: 2700, ring: 0.32, hold: 0.16, arm: 42, armBeats: 2, rise: 0, chorus: 0.45, out: 0.56 },
	// Struck twice a bar and turned round: each hit comes from nothing, as a tape run backwards
	wall2: { strum: 'x.......x.......', drive: 10, amp: 1.8, cab: 2600, bright: 1700, ring: 2.4, hold: 0.7, arm: 14, armBeats: 8, rise: 0.8, chorus: 0.6, out: 0.85 },
	// The bright one: sixteenths brushed so fast they blur, less distortion, more shimmer
	wall3: { strum: 'xuxuxuxuxuxuxuxu', drive: 3.2, amp: 1.2, cab: 5200, bright: 3600, ring: 0.22, hold: 0.24, arm: 8, armBeats: 4, rise: 0, chorus: 0.8, out: 0.72 },
};

const curves = new Map<number, Float32Array<ArrayBuffer>>();
const tanhCurve = (g: number) => {
	let c = curves.get(g);
	if (!c) {
		const n = 2049;
		c = new Float32Array(n);
		for (let i = 0; i < n; i++) c[i] = Math.tanh(g * ((i / (n - 1)) * 2 - 1));
		curves.set(g, c);
	}
	return c;
};
const waves = new WeakMap<BaseAudioContext, Map<string, PeriodicWave>>();
/** A plucked string's harmonics: each by how far along the string it's plucked */
function stringWave(ctx: BaseAudioContext, pluck: number, count = 22): PeriodicWave {
	let m = waves.get(ctx);
	if (!m) waves.set(ctx, (m = new Map()));
	const key = `${pluck}|${count}`;
	let w = m.get(key);
	if (!w) {
		const im = Float32Array.from({ length: count + 1 }, (_, k) => (k ? Math.sin(k * Math.PI * pluck) / k : 0));
		w = ctx.createPeriodicWave(new Float32Array(count + 1), im);
		m.set(key, w);
	}
	return w;
}
const biquad = (ctx: BaseAudioContext, type: BiquadFilterType, f: number, q = 0.7, gain = 0) => {
	const b = ctx.createBiquadFilter();
	b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gain;
	return b;
};
const gainNode = (ctx: BaseAudioContext, g: number) => { const n = ctx.createGain(); n.gain.value = g; return n; };
const shaper = (ctx: BaseAudioContext, drive: number) => {
	const s = ctx.createWaveShaper();
	s.curve = tanhCurve(drive); s.oversample = '2x';
	return s;
};

/** One side's amp, speaker and chorus */
function side(ctx: BaseAudioContext, w: WallSettings, pan: number, t0: number, stop: number, out: AudioNode) {
	const input = gainNode(ctx, 0.42);
	const amp = shaper(ctx, w.amp);
	const c1 = biquad(ctx, 'lowpass', w.cab, 0.6), c2 = biquad(ctx, 'lowpass', w.cab * 1.15, 0.8);
	const post = gainNode(ctx, 1);
	input.connect(biquad(ctx, 'highpass', 105)).connect(amp).connect(c1).connect(c2).connect(biquad(ctx, 'peaking', 300, 0.9, -3.5))
		.connect(biquad(ctx, 'peaking', 1100, 0.8, 2)).connect(biquad(ctx, 'peaking', 2500, 1, -3)).connect(post);
	const p = ctx.createStereoPanner();
	p.pan.value = pan;
	const delay = ctx.createDelay(0.05);
	delay.delayTime.value = 0.013;
	const lfo = ctx.createOscillator(), depth = gainNode(ctx, 0.0032);
	lfo.frequency.value = pan < 0 ? 0.31 : 0.37;
	lfo.connect(depth).connect(delay.delayTime);
	lfo.start(t0); lfo.stop(stop);
	post.connect(gainNode(ctx, 1 - w.chorus * 0.35)).connect(p);
	post.connect(delay).connect(gainNode(ctx, w.chorus * 0.8)).connect(p);
	p.connect(out);
	return input;
}

export type WallRun = { hz: number; start: number; end: number; carriedIn?: boolean; carriedOut?: boolean };
/**
 * The whole part, laid at once: `runs` (pitches held over bars), strummed. `at(bar, step)` is a step's
 * time. The strings a bar holds are played as one hand would: each a few ms after the last.
 */
export function layWall(ctx: BaseAudioContext, kind: WallKind, runs: WallRun[], bars: number, o: {
	t0: number; barS: number; stepS: number; end: number; swing: number; attackS: number; releaseS: number;
}, out: AudioNode) {
	const w = WALLS[kind];
	const rnd = seededRandom(95);
	const stop = o.end + 0.5;
	const sides = [side(ctx, w, -0.85, o.t0, stop, out), side(ctx, w, 0.85, o.t0, stop, out)];
	// The arm: down and back, a little apart on the two sides
	const arms = [0, 1].map((k) => {
		const lfo = ctx.createOscillator(), d = gainNode(ctx, w.arm / 2), dc = ctx.createConstantSource();
		lfo.frequency.value = 1 / (w.armBeats * (o.barS / 4));
		dc.offset.value = -w.arm / 2;
		const sum = gainNode(ctx, 1);
		lfo.connect(d).connect(sum); dc.connect(sum);
		lfo.start(o.t0 - (k ? 0.04 : 0) > 0 ? o.t0 + k * 0.05 : 0); lfo.stop(stop);
		dc.start(o.t0); dc.stop(stop);
		return sum;
	});
	const held = (b: number) => runs.filter((r) => r.start <= b && r.end > b).map((r) => r.hz).sort((x, y) => x - y);
	for (const run of runs) {
		const t1 = o.t0 + run.start * o.barS, t2 = Math.min(o.end, o.t0 + run.end * o.barS);
		const rel = run.carriedOut ? 0.02 : o.releaseS;
		// Its strums
		const hits: { t: number; v: number }[] = [];
		for (let b = run.start; b < Math.min(run.end, bars); b++) {
			const chord = held(b), place = chord.indexOf(run.hz), n = chord.length;
			for (let i = 0; i < 16; i++) {
				const c = w.strum[i];
				if (c === '.') continue;
				if (c === 'u' && place < Math.floor(n / 2)) continue; // an upstroke catches the high strings
				const order = c === 'u' ? n - 1 - place : place;
				const late = order * (w.rise ? 0.004 : 0.009) + rnd() * 0.006;
				hits.push({ t: o.t0 + b * o.barS + i * o.stepS + (i % 2 ? o.stepS * o.swing : 0) + late, v: (c === 'u' ? 0.62 : i % 4 ? 0.8 : 1) * (0.92 + 0.16 * rnd()) });
			}
		}
		sides.forEach((to, k) => {
			const osc = ctx.createOscillator();
			osc.setPeriodicWave(stringWave(ctx, 0.14 + 0.05 * k));
			osc.frequency.value = run.hz;
			osc.detune.value = (k ? 1 : -1) * 4 + (rnd() - 0.5) * 6;
			arms[k].connect(osc.detune);
			const pick = biquad(ctx, 'lowpass', w.bright, 0.5);
			const env = gainNode(ctx, 0);
			let last = { t: t1, v: 0 };
			const level = (t: number) => last.v * (w.hold + (1 - w.hold) * Math.exp(-Math.max(0, t - last.t) / w.ring));
			for (const h of hits) {
				env.gain.setValueAtTime(level(h.t), h.t);
				env.gain.linearRampToValueAtTime(h.v, h.t + 0.005);
				env.gain.setTargetAtTime(h.v * w.hold, h.t + 0.005, w.ring);
				if (!w.rise) {
					pick.frequency.setValueAtTime(w.bright * 2.1, h.t);
					pick.frequency.setTargetAtTime(w.bright, h.t + 0.004, 0.05);
				}
				last = h;
			}
			const post = gainNode(ctx, 0);
			post.gain.setValueAtTime(run.carriedIn ? 1 : 0, t1);
			if (!run.carriedIn) post.gain.linearRampToValueAtTime(1, t1 + Math.max(0.004, o.attackS));
			post.gain.setValueAtTime(1, Math.max(t2, t1 + Math.max(0.004, o.attackS)));
			post.gain.linearRampToValueAtTime(0, t2 + rel);
			osc.connect(pick).connect(env).connect(shaper(ctx, w.drive)).connect(post).connect(to);
			osc.start(t1); osc.stop(t2 + rel + 0.05);
		});
	}
}
/** Wall's level in time: each hit of a backwards one swells from behind (on the machine's output) */
export function laySwell(kind: WallKind, gain: AudioParam, bars: number, t0: number, barS: number, stepS: number) {
	const w = WALLS[kind];
	gain.setValueAtTime(w.rise ? 0.06 * w.out : w.out, t0);
	if (!w.rise) return;
	const at = [...w.strum].flatMap((c, i) => (c === '.' ? [] : [i]));
	for (let b = 0; b < bars; b++) at.forEach((s, k) => {
		const t = t0 + b * barS + s * stepS, len = ((at[k + 1] ?? 16) - s) * stepS;
		gain.setValueAtTime(0.08 * w.out, t);
		gain.exponentialRampToValueAtTime(w.out, t + len * w.rise);
		gain.setValueAtTime(w.out, t + len * 0.96);
		gain.linearRampToValueAtTime(0.08 * w.out, t + len);
	});
}

export type RingKind = 'ring1' | 'ring2' | 'ring3';
type RingSettings = { drive: number; bright: number; cab: number; from: number; wait: number; grow: number; harm: number; feed: number; vib: number; keep: number; fifth: number; out: number };
export const RINGS: Record<RingKind, RingSettings> = {
	// Smooth and dark, nearly a violin; the note's own octave feeds back
	ring1: { drive: 9, bright: 1500, cab: 2300, from: 0, wait: 0.5, grow: 2.2, harm: 2, feed: 0.6, vib: 11, keep: 0.35, fifth: 0, out: 0.5 },
	// Clearer at the start, then the harmonic an octave and a fifth up blooms over it
	ring2: { drive: 4, bright: 2600, cab: 3600, from: 0, wait: 0.8, grow: 2.8, harm: 3, feed: 0.4, vib: 7, keep: 0.55, fifth: 0, out: 0.5 },
	// Two strings a fifth apart, bent up into the note, the most distortion; the octave howls
	ring3: { drive: 16, bright: 1900, cab: 2700, from: -110, wait: 0.35, grow: 1.6, harm: 2, feed: 0.55, vib: 16, keep: 0.45, fifth: 1, out: 0.42 },
};
export const isRing = (w: string): w is RingKind => w in RINGS;
/** One held note, until `end`, into every node of `outs` */
export function playRing(ctx: BaseAudioContext, kind: RingKind, n: { freq: number; time: number; end: number; amp: number; slideFromHz?: number | null }, outs: AudioNode[]) {
	const r = RINGS[kind], t = n.time, end = n.end, stop = end + 0.12;
	const out = gainNode(ctx, 0);
	out.gain.setValueAtTime(0, t);
	out.gain.linearRampToValueAtTime(n.amp * r.out, t + 0.012);
	out.gain.setValueAtTime(n.amp * r.out, Math.max(t + 0.02, end - 0.02));
	out.gain.linearRampToValueAtTime(0, end + 0.09);
	for (const o of outs) out.connect(o);
	const bloom = t + r.wait, full = bloom + r.grow;
	// The vibrato, growing
	const vib = ctx.createOscillator(), depth = gainNode(ctx, 0);
	vib.frequency.value = 4.7;
	depth.gain.setValueAtTime(0, t); depth.gain.setValueAtTime(0, bloom); depth.gain.linearRampToValueAtTime(r.vib, full);
	vib.connect(depth); vib.start(t); vib.stop(stop);
	const glide = (p: AudioParam, base: number) => {
		const from = n.slideFromHz ? 1200 * Math.log2(n.slideFromHz / n.freq) : r.from;
		p.setValueAtTime(base + from, t);
		if (from) p.setTargetAtTime(base, t + 0.01, n.slideFromHz ? 0.05 : 0.07);
	};
	for (const k of [-1, 1]) {
		const pan = ctx.createStereoPanner();
		pan.pan.value = k * 0.4;
		pan.connect(out);
		// The string
		const pre = gainNode(ctx, 0);
		pre.gain.setValueAtTime(0, t); pre.gain.linearRampToValueAtTime(1, t + 0.006); pre.gain.setTargetAtTime(0.32, t + 0.006, 2.4);
		const lp = biquad(ctx, 'lowpass', r.bright, 0.6);
		lp.frequency.setValueAtTime(r.bright * 2.2, t); lp.frequency.setTargetAtTime(r.bright, t + 0.005, 0.12);
		for (const mult of r.fifth ? [1, 1.4983] : [1]) {
			const osc = ctx.createOscillator();
			osc.setPeriodicWave(stringWave(ctx, 0.16));
			osc.frequency.value = n.freq * mult;
			glide(osc.detune, k * 4);
			depth.connect(osc.detune);
			const g = gainNode(ctx, mult === 1 ? 1 : 0.45);
			osc.connect(g).connect(lp);
			osc.start(t); osc.stop(stop);
		}
		const body = gainNode(ctx, 1);
		body.gain.setValueAtTime(1, bloom); body.gain.linearRampToValueAtTime(r.keep, full);
		lp.connect(pre).connect(shaper(ctx, r.drive)).connect(biquad(ctx, 'highpass', 130)).connect(biquad(ctx, 'lowpass', r.cab, 0.6)).connect(biquad(ctx, 'lowpass', r.cab * 1.2, 0.8)).connect(body).connect(pan);
		// Its harmonic, feeding back: a near-pure tone, and a second beside it that beats against it
		const fb = gainNode(ctx, 0);
		fb.gain.setValueAtTime(0, bloom); fb.gain.setTargetAtTime(r.feed, bloom, r.grow / 2.2);
		for (const [m, g, c] of [[r.harm, 1, k * 2], [r.harm * 2, 0.12, 0], [r.harm, 0.35, k * 9]]) {
			const o = ctx.createOscillator();
			o.frequency.value = n.freq * m;
			glide(o.detune, c);
			depth.connect(o.detune);
			o.connect(gainNode(ctx, g)).connect(fb);
			o.start(t); o.stop(stop);
		}
		fb.connect(pan);
	}
}
/** How long a note hangs: to the next note played, 8 s at the most */
export const RING_MAX_S = 8;
