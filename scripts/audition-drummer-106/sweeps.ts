// The listening page's sweeps (item 106), put in a copy of the app as src/audio/sweeps.ts (patch.py): what carries a song
// into its drop. `rush`: a wind that rises and narrows, fluttering quicker and quicker; `climb`: a note of the song's key
// sliding up two octaves, widening; `thin`: no new sound, the whole mix loses its lows, then its middle, and it's all back
// on the drop. `land`: a low boom and a wind falling away, on the drop itself.
export type Sweep = { kind?: 'rush' | 'climb' | 'thin'; land?: boolean; from: number; drop: number; hz: number; beat: number; gain: number; landGain?: number };

function noise(ctx: BaseAudioContext, seconds: number) {
	const b = ctx.createBuffer(2, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate); let a = 9;
	for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; d[i] = a / 2147483648 - 1; } }
	const s = ctx.createBufferSource(); s.buffer = b; return s;
}
const curve = (n: number, f: (x: number) => number) => Float32Array.from({ length: n }, (_, i) => f(i / (n - 1)));

/** `main`: the mix's own way out, cut and joined again through `thin`'s filter; `out`: where a new sound goes */
export function laySweep(ctx: BaseAudioContext, s: Sweep, main: AudioNode, out: AudioNode): AudioNode {
	const len = s.drop - s.from, gap = s.beat / 4; // (a sixteenth of nothing before the drop)
	if (s.kind === 'rush') {
		const n = noise(ctx, len), bp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), flutter = ctx.createGain(), g = ctx.createGain(), L = len - gap;
		bp.type = 'bandpass'; hp.type = 'highpass';
		bp.frequency.setValueCurveAtTime(curve(200, (x) => 350 * (8500 / 350) ** x), s.from, L); bp.Q.setValueCurveAtTime(curve(50, (x) => .7 + 2.2 * x * x), s.from, L);
		hp.frequency.setValueCurveAtTime(curve(200, (x) => 150 * 20 ** x), s.from, L);
		const pts = 2000; let ph = 0; // eighths, then sixteenths, then thirty-seconds, deeper as it goes
		flutter.gain.setValueCurveAtTime(curve(pts, (x) => { const left = (1 - x) * L / s.beat; ph += L / pts / s.beat * (left > 8 ? 2 : left > 4 ? 4 : 8); return 1 - (.25 + .6 * x) * (.5 - .5 * Math.cos(2 * Math.PI * ph)) ** 1.5; }), s.from, L);
		g.gain.setValueCurveAtTime(curve(200, (x) => s.gain * .9 * 10 ** ((-34 + 34 * x ** .8) / 20)), s.from, L); g.gain.linearRampToValueAtTime(0, s.from + L + .03);
		n.connect(bp).connect(hp).connect(flutter).connect(g).connect(out); n.start(s.from);
	}
	if (s.kind === 'climb') {
		const L = len - gap, lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = 'lowpass'; lp.Q.value = 2;
		lp.frequency.setValueCurveAtTime(curve(100, (x) => 300 * (7000 / 300) ** x), s.from, L);
		g.gain.setValueCurveAtTime(curve(200, (x) => s.gain * .11 * 10 ** ((-30 + 30 * x ** .7) / 20)), s.from, L); g.gain.linearRampToValueAtTime(0, s.from + L + .04);
		for (const [cents, pan, oct] of [[-13, -.7, 1], [11, .7, 1], [-5, -.3, 2], [6, .35, 2], [0, 0, 1.5]]) {
			const o = ctx.createOscillator(), p = ctx.createStereoPanner(), v = ctx.createGain(); o.type = 'sawtooth'; v.gain.value = oct === 1.5 ? .35 : .7; p.pan.value = pan;
			o.frequency.setValueCurveAtTime(curve(400, (x) => s.hz * oct * 4 ** (x ** 1.3) * 2 ** ((cents * (1 + 2 * x) + 18 * x * Math.sin(2 * Math.PI * 5.5 * x * L)) / 1200)), s.from, L);
			o.connect(v).connect(p).connect(lp); o.start(s.from); o.stop(s.from + L + .05);
		}
		const n = noise(ctx, len), hp = ctx.createBiquadFilter(), a = ctx.createGain(); hp.type = 'highpass'; hp.frequency.value = 4000;
		a.gain.setValueCurveAtTime(curve(50, (x) => .5 * x * x), s.from, L); n.connect(hp).connect(a).connect(lp); n.start(s.from); n.stop(s.from + L);
		lp.connect(g).connect(out);
	}
	let end: AudioNode = main;
	if (s.kind === 'thin') {
		// (two ways out: as it is, and through the filters; the change at the drop is from one to the other, not the filters' jump)
		const L = len - gap, hps = [0, 1].map(() => { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.Q.value = .7; f.frequency.setValueAtTime(20, 0); f.frequency.setValueCurveAtTime(curve(200, (x) => 20 * (1500 / 20) ** (x ** .75)), s.from + .01, L - .02); return f; });
		const thin = ctx.createGain(), full = ctx.createGain(), sum = ctx.createGain(), t = s.from + .05;
		thin.gain.setValueAtTime(s.from > .01 ? 0 : 1, 0); full.gain.setValueAtTime(s.from > .01 ? 1 : 0, 0);
		if (s.from > .01) { thin.gain.setValueAtTime(0, s.from); thin.gain.linearRampToValueAtTime(1, t); full.gain.setValueAtTime(1, s.from); full.gain.linearRampToValueAtTime(0, t); }
		thin.gain.setValueAtTime(1, s.from + L); thin.gain.linearRampToValueAtTime(0, s.from + L + .02); full.gain.setValueAtTime(0, s.drop - .006); full.gain.linearRampToValueAtTime(1, s.drop - .001);
		main.connect(hps[0]).connect(hps[1]).connect(thin).connect(sum); main.connect(full).connect(sum); end = sum;
	}
	if (s.land) {
		const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.setValueAtTime(110, s.drop); o.frequency.exponentialRampToValueAtTime(34, s.drop + .5);
		a.gain.setValueAtTime(0, s.drop); a.gain.linearRampToValueAtTime((s.landGain ?? s.gain) * .5, s.drop + .004); a.gain.setTargetAtTime(0, s.drop + .12, .42); o.connect(a).connect(out); o.start(s.drop); o.stop(s.drop + 2.6);
		const L = s.beat * 6, n = noise(ctx, L), bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = 'bandpass'; bp.Q.value = .9;
		bp.frequency.setValueCurveAtTime(curve(200, (x) => 9000 * (250 / 9000) ** (x ** .8)), s.drop, L); g.gain.setValueCurveAtTime(curve(200, (x) => (s.landGain ?? s.gain) * .5 * 10 ** (-38 * x / 20) * (1 - x)), s.drop, L);
		n.connect(bp).connect(g).connect(out); n.start(s.drop);
	}
	return end;
}
