// src/audio/master.ts
// The master switch (the plan's item 68; the maintainer's pick by ear from an audition page of
// three, on five of the app's own songs: the audition's Master A). Off, nothing changes. On,
// the whole mix, after the Volume knob and before the output limiter (limiter.ts), gets what a
// mastering engineer's first pass would give it:
//   - a low cut at 30 Hz (a 12 dB/octave high-pass), so nothing under the music eats headroom;
//   - a touch of air: +2 dB above 10 kHz (a high shelf);
//   - a slow 2:1 glue compressor from −20 dBFS (a peak detector, a 6 dB soft knee, 30 ms attack,
//     300 ms release), so the parts sit together;
//   - +6 dB into the limiter, which catches the peaks: the app's songs come out at about −14
//     LUFS (from −15 to −21 without it), about as loud as released music on streaming.
// The audition's B (louder only) and C (gentler, to about −16) weren't picked.
//
// masterState(), masterEq() and masterGain() are the whole algorithm, one sample at a time, and
// self-contained (no outside names), because their source is copied into the live engine's
// AudioWorklet (from a Blob URL, as the limiter's is). The export runs the same code over the
// rendered files (masterFiles()): the EQ on each file (it's linear, so the stems still add up)
// and the compressor's gains worked out on the mix and put on every stem, as the limiter's are.

export const MASTER_PROCESSOR = 'ew-master';

export type MasterSettings = {
	lowCutHz: number;
	airHz: number;
	airDb: number;
	thresholdDb: number;
	ratio: number;
	kneeDb: number;
	attackS: number;
	releaseS: number;
	gainDb: number;
};
export const MASTER: MasterSettings = {
	lowCutHz: 30, airHz: 10000, airDb: 2,
	thresholdDb: -20, ratio: 2, kneeDb: 6, attackS: 0.03, releaseS: 0.3,
	gainDb: 6,
};

// How long the live switch takes to cross between the sound as it was and the mastered one (s)
export const MASTER_FADE_S = 0.03;

export type MasterState = {
	set: MasterSettings;
	lc: number[];     // the low cut's coefficients: b0, b1, b2, a1, a2 (a0 divided out)
	air: number[];    // the shelf's
	z: number[][];    // per channel: the two filters' last inputs and outputs (x1, x2, y1, y2 each)
	att: number;      // the compressor's factors per sample
	rel: number;
	makeup: number;
	gs: number;       // the compressor's gain, smoothed (dB, 0 or under)
};

export function masterState(sampleRate: number, set: MasterSettings, channels: number): MasterState {
	// RBJ's cookbook (as a BiquadFilterNode's): a Butterworth high-pass, and a high shelf of slope 1
	const w0 = (2 * Math.PI * set.lowCutHz) / sampleRate;
	let cw = Math.cos(w0), sw = Math.sin(w0);
	let al = sw / (2 * Math.SQRT1_2);
	let a0 = 1 + al;
	const lc = [(1 + cw) / 2 / a0, -(1 + cw) / a0, (1 + cw) / 2 / a0, (-2 * cw) / a0, (1 - al) / a0];
	const w1 = (2 * Math.PI * set.airHz) / sampleRate;
	cw = Math.cos(w1); sw = Math.sin(w1);
	const A = Math.pow(10, set.airDb / 40), sA = Math.sqrt(A);
	al = (sw / 2) * Math.SQRT2;
	a0 = (A + 1) - (A - 1) * cw + 2 * sA * al;
	const air = [
		(A * ((A + 1) + (A - 1) * cw + 2 * sA * al)) / a0,
		(-2 * A * ((A - 1) + (A + 1) * cw)) / a0,
		(A * ((A + 1) + (A - 1) * cw - 2 * sA * al)) / a0,
		(2 * ((A - 1) - (A + 1) * cw)) / a0,
		((A + 1) - (A - 1) * cw - 2 * sA * al) / a0,
	];
	const z: number[][] = [];
	for (let c = 0; c < channels; c++) z.push([0, 0, 0, 0, 0, 0, 0, 0]);
	return {
		set, lc, air, z,
		att: Math.exp(-1 / (set.attackS * sampleRate)),
		rel: Math.exp(-1 / (set.releaseS * sampleRate)),
		makeup: Math.pow(10, set.gainDb / 20),
		gs: 0,
	};
}

// One sample of channel `c` through the low cut and the shelf
export function masterEq(st: MasterState, c: number, x: number): number {
	const z = st.z[c], f = st.lc, g = st.air;
	const y = f[0] * x + f[1] * z[0] + f[2] * z[1] - f[3] * z[2] - f[4] * z[3];
	z[1] = z[0]; z[0] = x; z[3] = z[2]; z[2] = y;
	const v = g[0] * y + g[1] * z[4] + g[2] * z[5] - g[3] * z[6] - g[4] * z[7];
	z[5] = z[4]; z[4] = y; z[7] = z[6]; z[6] = v;
	return v;
}

// The gain for one sample of the EQ'd mix, given its peak (the larger channel, made positive):
// the compressor's, smoothed, with the fixed gain into the limiter in it
export function masterGain(st: MasterState, peak: number): number {
	const s = st.set, T = s.thresholdDb, R = s.ratio, K = s.kneeDb;
	const x = 20 * Math.log10(peak > 1e-9 ? peak : 1e-9);
	let y: number;
	if (2 * (x - T) < -K) y = x;
	else if (2 * Math.abs(x - T) <= K) y = x + ((1 / R - 1) * (x - T + K / 2) * (x - T + K / 2)) / (2 * K);
	else y = T + (x - T) / R;
	const gc = y - x;
	st.gs = gc < st.gs ? st.att * st.gs + (1 - st.att) * gc : st.rel * st.gs + (1 - st.rel) * gc;
	return Math.pow(10, st.gs / 20) * st.makeup;
}

// The export START

type Channels = Float32Array[];

/**
 * The master on the rendered files (the mix and its stems, the same length): each file through
 * the EQ, then every file × the gains worked out on the mix, so the stems still add up to it.
 * `loop`: the files are a loop (its tail folded onto its start), so the EQ and the compressor
 * go round it once first and start where they'd be as it plays round, not from rest.
 */
export function masterFiles<T extends { part: string; channels: Channels }>(files: T[], sampleRate: number, loop = false, set: MasterSettings = MASTER): T[] {
	const eq = (chs: Channels) => {
		const st = masterState(sampleRate, set, chs.length);
		const out = chs.map((c) => new Float32Array(c.length));
		for (let pass = loop ? 0 : 1; pass < 2; pass++) {
			chs.forEach((c, ci) => {
				const o = out[ci];
				for (let i = 0; i < c.length; i++) o[i] = masterEq(st, ci, c[i]);
			});
		}
		return out;
	};
	const shaped = files.map((f) => ({ ...f, channels: eq(f.channels) }));
	const mix = shaped.find((f) => f.part === 'mix') ?? shaped[0];
	if (!mix) return shaped;
	const len = mix.channels[0]?.length ?? 0;
	const st = masterState(sampleRate, set, 0);
	const gains = new Float32Array(len);
	for (let pass = loop ? 0 : 1; pass < 2; pass++) {
		for (let i = 0; i < len; i++) {
			let p = 0;
			for (const c of mix.channels) { const a = Math.abs(c[i]); if (a > p) p = a; }
			gains[i] = masterGain(st, p);
		}
	}
	return shaped.map((f) => ({ ...f, channels: f.channels.map((c) => c.map((v, i) => v * gains[i])) }));
}

// The export END

// The live engine START

const processorSource = (set: MasterSettings) => `
const masterState = (${masterState.toString()});
const masterEq = (${masterEq.toString()});
const masterGain = (${masterGain.toString()});
const SET = ${JSON.stringify(set)};
class EwMaster extends AudioWorkletProcessor {
	constructor(options) {
		super();
		this.st = masterState(sampleRate, SET, 2);
		this.on = !!(options.processorOptions && options.processorOptions.on);
		this.m = this.on ? 1 : 0; // how far the mastered sound is mixed in, 0..1
		this.step = 1 / (${MASTER_FADE_S} * sampleRate);
		this.port.onmessage = (e) => { this.on = !!e.data.on; };
	}
	process(inputs, outputs) {
		const input = inputs[0] || [];
		const output = outputs[0];
		const len = output.length ? output[0].length : 0;
		const chs = output.length;
		if (!this.on && this.m === 0) {
			// Off: the sound as it comes, bit for bit; the next switch on starts from rest
			for (let c = 0; c < chs; c++) {
				const ch = input[c] || input[0];
				if (ch) output[c].set(ch); else output[c].fill(0);
			}
			if (this.st.gs !== 0 || this.st.z[0][2] !== 0) this.st = masterState(sampleRate, SET, 2);
			return true;
		}
		for (let i = 0; i < len; i++) {
			this.m = this.on ? Math.min(1, this.m + this.step) : Math.max(0, this.m - this.step);
			let peak = 0;
			const ys = [0, 0];
			for (let c = 0; c < chs && c < 2; c++) {
				const ch = input[c] || input[0];
				const y = masterEq(this.st, c, ch ? ch[i] : 0);
				ys[c] = y;
				const a = y < 0 ? -y : y;
				if (a > peak) peak = a;
			}
			const g = masterGain(this.st, peak);
			for (let c = 0; c < chs; c++) {
				const ch = input[c] || input[0];
				const x = ch ? ch[i] : 0;
				output[c][i] = x + (ys[c < 2 ? c : 1] * g - x) * this.m;
			}
		}
		return true;
	}
}
registerProcessor('${MASTER_PROCESSOR}', EwMaster);
`;

// Loads the processor into a context once; resolves false where AudioWorklets aren't there
const loaded = new WeakMap<BaseAudioContext, Promise<boolean>>();
export function loadMaster(ctx: BaseAudioContext): Promise<boolean> {
	let p = loaded.get(ctx);
	if (!p) {
		p = (async () => {
			const worklet = (ctx as any).audioWorklet;
			if (!worklet || typeof AudioWorkletNode === 'undefined') return false;
			const url = URL.createObjectURL(new Blob([processorSource(MASTER)], { type: 'text/javascript' }));
			try {
				await worklet.addModule(url);
				return true;
			} catch (e) {
				console.warn('The master switch is unavailable:', e);
				return false;
			} finally {
				URL.revokeObjectURL(url);
			}
		})();
		loaded.set(ctx, p);
	}
	return p;
}

/** The live master (stereo), on or off to begin with; null if the processor isn't loaded */
export function createMaster(ctx: BaseAudioContext, on: boolean): AudioWorkletNode | null {
	try {
		return new AudioWorkletNode(ctx, MASTER_PROCESSOR, {
			numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2],
			channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers',
			processorOptions: { on },
		});
	} catch {
		return null;
	}
}

/** The live switch: the mastered sound crossfades in or out over MASTER_FADE_S */
export function setMaster(node: AudioWorkletNode | null, on: boolean) {
	node?.port.postMessage({ on });
}

// The live engine END
