// src/audio/audition68.ts
// Item 68's audition (no PR): candidates the export engine plays when `globalThis.__audition68`
// names them, for scripts/audition-snare-master/ to render through the app's own Export audio.
// It comes out once the maintainer has picked, as item 65's switch did; the picks are then built
// properly, in both engines.
//   { snap: { slot: 1, kind: 'a' | 'b' } }   the Snap switch on one Drums slot (drums.ts)
//   { shimmer: 'a' | 'b' | 'c' }              a reverb mode: octaves up in the reverb's tail
//   { master: 'a' | 'b' | 'c' }               the master switch, on the rendered mix (exportFiles.ts)

export type Audition68 = {
	snap?: { slot: number; kind: 'a' | 'b' };
	shimmer?: 'a' | 'b' | 'c';
	master?: 'a' | 'b' | 'c';
};

export const audition68 = (): Audition68 | null => ((globalThis as any).__audition68 as Audition68) ?? null;

// Snap START

// A: the hit's own attack louder: +9.5 dB at its start, back to the sound with a 6 ms time
// constant. B: a crack on top: a burst of noise through a band-pass at 3 kHz, louder than the
// hit's own peak, gone in a few milliseconds.
const crackNoise = new WeakMap<BaseAudioContext, AudioBuffer>();
function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
	let b = crackNoise.get(ctx);
	if (!b) {
		b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.04), ctx.sampleRate);
		const d = b.getChannelData(0);
		let s = 68;
		for (let i = 0; i < d.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = (s / 4294967296) * 2 - 1; }
		crackNoise.set(ctx, b);
	}
	return b;
}

/** A Snap candidate on one hit: `env` is the hit's level (set to `amp` at `t` already) */
export function applySnap(ctx: BaseAudioContext, kind: 'a' | 'b', env: GainNode, amp: number, t: number, out: AudioNode) {
	if (kind === 'a') {
		env.gain.setValueAtTime(amp * 3, t);
		env.gain.setTargetAtTime(amp, t, 0.006);
		return;
	}
	const src = ctx.createBufferSource();
	src.buffer = noiseBuffer(ctx);
	const bp = ctx.createBiquadFilter();
	bp.type = 'bandpass';
	bp.frequency.value = 3000;
	bp.Q.value = 0.8;
	const g = ctx.createGain();
	g.gain.setValueAtTime(0, t);
	g.gain.linearRampToValueAtTime(amp * 2.5, t + 0.0002);
	g.gain.setTargetAtTime(0, t + 0.0002, 0.005);
	src.connect(bp).connect(g).connect(out);
	src.start(t);
	src.stop(t + 0.04);
}

// Snap END

// Shimmer START

// A pitch shifter from plain nodes (two read heads on a delay line, as a tape's rotating heads):
// each head's delay falls at (ratio − 1) seconds a second, which raises the pitch by `ratio`, and
// jumps back once per window; the two take turns half a window apart, each faded in and out
// (sin² and cos², which add up to 1), so neither jump is heard. Linear, so the stems still add
// up; its ramps start at `t0`, so every render of one export lays them the same.
export function createPitchShifter(ctx: BaseAudioContext, semitones: number, windowS: number, t0: number) {
	const ratio = Math.pow(2, semitones / 12);
	const input = ctx.createGain();
	const output = ctx.createGain();
	const sr = ctx.sampleRate;
	const n = Math.max(64, Math.round(windowS * sr));
	const span = (ratio - 1) * (n / sr);
	const minDelay = 0.002;
	const ramp = ctx.createBuffer(1, n, sr);
	const fade = ctx.createBuffer(1, n, sr);
	const rd = ramp.getChannelData(0), fd = fade.getChannelData(0);
	for (let i = 0; i < n; i++) {
		const ph = i / n;
		rd[i] = minDelay + span * (1 - ph);
		fd[i] = Math.sin(Math.PI * ph) ** 2;
	}
	for (const offset of [0, 0.5]) {
		const delay = ctx.createDelay(Math.max(1, span + minDelay + 0.01));
		delay.delayTime.value = 0;
		const level = ctx.createGain();
		level.gain.value = 0;
		const r = ctx.createBufferSource();
		r.buffer = ramp; r.loop = true;
		const f = ctx.createBufferSource();
		f.buffer = fade; f.loop = true;
		r.connect(delay.delayTime);
		f.connect(level.gain);
		input.connect(delay).connect(level).connect(output);
		r.start(t0, offset * windowS);
		f.start(t0, offset * windowS);
	}
	return { input, output };
}

/** A Shimmer candidate round the reverb's convolver (`conv`; `wet` the reverb's wet level). The
 * octaves go back into the convolver past the reverb's Tone (whose low-pass would take them away
 * again), through a tone of their own: a low cut at 300 Hz, so the low end isn't carried round, and
 * a low-pass at 9 kHz, so the octaves piling up don't turn to hiss. */
export function addShimmer(ctx: BaseAudioContext, kind: 'a' | 'b' | 'c', conv: ConvolverNode, wet: AudioNode, t0: number) {
	const filt = (type: BiquadFilterType, hz: number) => {
		const f = ctx.createBiquadFilter();
		f.type = type;
		f.frequency.value = hz;
		return f;
	};
	const lowCut = () => filt('highpass', 300);
	if (kind === 'b') {
		// B: the tail an octave up beside it, once (no loop): a second convolver hears the
		// reverb's output an octave up
		const up = createPitchShifter(ctx, 12, 0.08, t0);
		const conv2 = ctx.createConvolver();
		conv2.buffer = conv.buffer;
		const g = ctx.createGain();
		g.gain.value = 1.2;
		conv.connect(lowCut()).connect(up.input);
		up.output.connect(filt('lowpass', 9000)).connect(conv2).connect(g).connect(wet);
		return;
	}
	// A: an octave up fed back into the reverb, so each pass rings an octave higher (the classic
	// shimmer); C: an octave and an octave and a fifth up, fed back
	const loops: [number, number][] = kind === 'a' ? [[12, 0.65]] : [[12, 0.45], [19, 0.3]];
	for (const [semis, fb] of loops) {
		const up = createPitchShifter(ctx, semis, 0.08, t0);
		const g = ctx.createGain();
		g.gain.value = fb;
		conv.connect(lowCut()).connect(up.input);
		up.output.connect(g).connect(filt('lowpass', 9000)).connect(conv);
	}
}

// Shimmer END

// Master START

// The master switch's candidates, on the rendered files (the mix and every stem): a low cut and
// a touch of air (linear, on each file), then a slow 2:1 glue compressor whose gain is worked out
// on the mix and put on every file, then a fixed gain into the output limiter (which follows, as
// ever, from the mix). So the stems still add up to the mix.
type Ch = Float32Array[];
type MasterSet = { lowCutHz: number; airDb: number; comp: boolean; thresholdDb: number; ratio: number; gainDb: number };
export const MASTER_SETS: Record<'a' | 'b' | 'c', MasterSet> = {
	// A: the item's: a low cut, 2:1 glue, a touch of air, gain to about −14 LUFS
	a: { lowCutHz: 30, airDb: 2, comp: true, thresholdDb: -20, ratio: 2, gainDb: 0 },
	// B: louder only: the same gain into the limiter, nothing else
	b: { lowCutHz: 0, airDb: 0, comp: false, thresholdDb: 0, ratio: 1, gainDb: 0 },
	// C: gentler: the same chain, less air, to about −16 LUFS
	c: { lowCutHz: 30, airDb: 1, comp: true, thresholdDb: -18, ratio: 2, gainDb: 0 },
};
// Set by the audition script once the songs' loudness is measured (dB)
export const MASTER_GAIN_DB: Record<'a' | 'b' | 'c', number> = { a: 0, b: 0, c: 0 };

// A biquad (RBJ's cookbook), in place, on each channel
function biquad(chs: Ch, sr: number, type: 'highpass' | 'highshelf', f0: number, q: number, gainDb = 0): Ch {
	const w = (2 * Math.PI * f0) / sr, cw = Math.cos(w), sw = Math.sin(w);
	let b0: number, b1: number, b2: number, a0: number, a1: number, a2: number;
	if (type === 'highpass') {
		const al = sw / (2 * q);
		b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = (1 + cw) / 2; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al;
	} else {
		const A = Math.pow(10, gainDb / 40), al = (sw / 2) * Math.sqrt(2); // shelf slope 1
		b0 = A * ((A + 1) + (A - 1) * cw + 2 * Math.sqrt(A) * al);
		b1 = -2 * A * ((A - 1) + (A + 1) * cw);
		b2 = A * ((A + 1) + (A - 1) * cw - 2 * Math.sqrt(A) * al);
		a0 = (A + 1) - (A - 1) * cw + 2 * Math.sqrt(A) * al;
		a1 = 2 * ((A - 1) - (A + 1) * cw);
		a2 = (A + 1) - (A - 1) * cw - 2 * Math.sqrt(A) * al;
	}
	return chs.map((x) => {
		const y = new Float32Array(x.length);
		let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
		for (let i = 0; i < x.length; i++) {
			const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
			x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
		}
		return y;
	});
}

/** The glue compressor's gain for each sample of the mix (linear), with the fixed gain in it */
function glueGains(mix: Ch, sr: number, set: MasterSet, gainDb: number): Float32Array {
	const len = mix[0].length;
	const out = new Float32Array(len);
	const makeup = Math.pow(10, gainDb / 20);
	if (!set.comp) { out.fill(makeup); return out; }
	const knee = 6, T = set.thresholdDb, R = set.ratio;
	const att = Math.exp(-1 / (0.03 * sr)), rel = Math.exp(-1 / (0.3 * sr));
	let gs = 0; // smoothed gain, dB (≤ 0)
	for (let i = 0; i < len; i++) {
		let p = 0;
		for (const c of mix) { const a = Math.abs(c[i]); if (a > p) p = a; }
		const x = 20 * Math.log10(Math.max(p, 1e-9));
		let y: number;
		if (2 * (x - T) < -knee) y = x;
		else if (2 * Math.abs(x - T) <= knee) y = x + ((1 / R - 1) * (x - T + knee / 2) ** 2) / (2 * knee);
		else y = T + (x - T) / R;
		const gc = y - x;
		gs = gc < gs ? att * gs + (1 - att) * gc : rel * gs + (1 - rel) * gc;
		out[i] = Math.pow(10, gs / 20) * makeup;
	}
	return out;
}

/** A master candidate on the rendered files: { part, channels }[], the mix among them */
export function masterFiles<T extends { part: string; channels: Ch }>(files: T[], sr: number, kind: 'a' | 'b' | 'c'): T[] {
	const set = MASTER_SETS[kind];
	const gainDb = (globalThis as any).__audition68?.masterGainDb ?? MASTER_GAIN_DB[kind];
	const eq = (chs: Ch) => {
		let y = chs;
		if (set.lowCutHz) y = biquad(y, sr, 'highpass', set.lowCutHz, Math.SQRT1_2);
		if (set.airDb) y = biquad(y, sr, 'highshelf', 10000, 0.7, set.airDb);
		return y;
	};
	const eqd = files.map((f) => ({ ...f, channels: eq(f.channels) }));
	const mix = eqd.find((f) => f.part === 'mix');
	if (!mix) return eqd;
	const g = glueGains(mix.channels, sr, set, gainDb);
	return eqd.map((f) => ({ ...f, channels: f.channels.map((c) => c.map((v, i) => v * (i < g.length ? g[i] : 1))) }));
}

// Master END
