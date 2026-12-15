// scripts/audition-snare-master/snares.js
// Item 68's snare candidates: kit recipes in scripts/drum-recipes.js's form (the same helpers),
// played into an OfflineAudioContext by render_snares.mjs. The picked ones move into
// drum-recipes.js under new ids beside the old (never renaming 'kit:snare').
//
// The kit's Snare (PR 119, the Synth's Snare preset rendered once) is mostly hiss above 5 kHz
// (55 % of its energy) over a body under 400 Hz, with little between 1.5 and 5 kHz, where a
// snare's crack is: the stick on the head. Each candidate has three parts, as a snare drum:
// a body (a triangle whose pitch falls fast, a head's ring), the crack (a short burst of noise
// round 2.5–4.5 kHz, peaking within a millisecond) and the wires (high-passed noise, longer),
// summed into a soft clipper that keeps the crack's edge without the hiss leading.

/* eslint-disable no-unused-vars */
const SNARE_CANDIDATES = (() => {
	function noise(ctx, seconds, random) {
		const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
		const d = b.getChannelData(0);
		for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
		const s = ctx.createBufferSource();
		s.buffer = b;
		return s;
	}
	function hit(ctx, t, peak, decay, attack = 0.001) {
		const g = ctx.createGain();
		g.gain.setValueAtTime(0, t);
		g.gain.linearRampToValueAtTime(peak, t + attack);
		g.gain.setTargetAtTime(0, t + attack, decay / 6.9);
		return g;
	}
	function filter(ctx, type, f, q = 0.7, gain = 0) {
		const n = ctx.createBiquadFilter();
		n.type = type;
		n.frequency.value = f;
		n.Q.value = q;
		n.gain.value = gain;
		return n;
	}
	function shaper(ctx, k) {
		const s = ctx.createWaveShaper();
		s.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(k * (i / 512 - 1)) / Math.tanh(k));
		return s;
	}
	function chain(...nodes) {
		for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]);
		return nodes[nodes.length - 1];
	}
	function drop(ctx, t, from, to, fall, type = 'sine') {
		const o = ctx.createOscillator();
		o.type = type;
		o.frequency.setValueAtTime(from, t);
		o.frequency.setTargetAtTime(to, t, fall);
		return o;
	}
	// A body tone: `from` falling to `to`, at `peak`, ringing `decay` s
	function body(ctx, t, to, from, fall, peak, decay, type, sum) {
		const o = drop(ctx, t, from, to, fall, type);
		chain(o, hit(ctx, t, peak, decay, 0.0005), sum);
		o.start(t); o.stop(t + decay + 0.05);
	}

	return {
		// A · Crack: tight and bright, a 909's kind of snare; the crack at 3.2 kHz
		crack: { name: 'Crack', rate: 44100, play(ctx, out, r) {
			const t = 0.002, n = noise(ctx, 0.5, r), sum = ctx.createGain();
			chain(sum, shaper(ctx, 1.6), out);
			body(ctx, t, 190, 330, 0.006, 0.7, 0.11, 'triangle', sum);
			body(ctx, t, 340, 560, 0.006, 0.25, 0.07, 'sine', sum);
			chain(n, filter(ctx, 'bandpass', 3200, 0.9), hit(ctx, t, 1.6, 0.035, 0.0003), sum);
			chain(n, filter(ctx, 'highpass', 2000, 0.7), filter(ctx, 'peaking', 5000, 1, 4), filter(ctx, 'lowpass', 12000, 0.7), hit(ctx, t, 0.5, 0.2), sum);
			n.start(t);
			return 0.25;
		} },
		// B · Piccolo: higher and shorter, a crack at 4.5 kHz, clipped harder
		piccolo: { name: 'Piccolo', rate: 44100, play(ctx, out, r) {
			const t = 0.002, n = noise(ctx, 0.4, r), sum = ctx.createGain();
			chain(sum, shaper(ctx, 2.5), out);
			body(ctx, t, 290, 480, 0.005, 0.6, 0.07, 'triangle', sum);
			body(ctx, t, 520, 820, 0.004, 0.2, 0.04, 'sine', sum);
			chain(n, filter(ctx, 'bandpass', 4500, 1.2), hit(ctx, t, 1.8, 0.025, 0.0002), sum);
			chain(n, filter(ctx, 'highpass', 3200, 0.7), filter(ctx, 'peaking', 7000, 1, 3), hit(ctx, t, 0.45, 0.13), sum);
			n.start(t);
			return 0.16;
		} },
		// C · Big: a fat body falling further, the crack lower (2.4 kHz) and the wires ringing longer,
		// for a snare on 2 and 4
		big: { name: 'Big', rate: 44100, play(ctx, out, r) {
			const t = 0.002, n = noise(ctx, 0.6, r), sum = ctx.createGain();
			chain(sum, shaper(ctx, 2), out);
			body(ctx, t, 175, 360, 0.012, 0.9, 0.18, 'triangle', sum);
			body(ctx, t, 400, 620, 0.01, 0.2, 0.1, 'sine', sum);
			chain(n, filter(ctx, 'bandpass', 2400, 0.8), hit(ctx, t, 1.4, 0.05, 0.0004), sum);
			chain(n, filter(ctx, 'highpass', 1500, 0.7), filter(ctx, 'peaking', 4500, 0.8, 5), filter(ctx, 'lowpass', 10000, 0.7), hit(ctx, t, 0.55, 0.32, 0.002), sum);
			n.start(t);
			return 0.36;
		} },
		// D · Clap snare: a snare's body and wires with a clap's two quick bursts on top (1.7 kHz), as
		// in pop and trap
		clapsnare: { name: 'Clap snare', rate: 44100, play(ctx, out, r) {
			const t = 0.002, n = noise(ctx, 0.5, r), sum = ctx.createGain();
			chain(sum, shaper(ctx, 1.5), out);
			body(ctx, t, 200, 300, 0.008, 0.55, 0.09, 'triangle', sum);
			const g = ctx.createGain();
			g.gain.setValueAtTime(0, t);
			for (const k of [0, 1]) {
				const s = t + k * 0.009;
				g.gain.setValueAtTime(0, s);
				g.gain.linearRampToValueAtTime(1.2, s + 0.0004);
				g.gain.setTargetAtTime(0.15, s + 0.0004, 0.0025);
			}
			const s = t + 0.018;
			g.gain.setValueAtTime(0.15, s);
			g.gain.linearRampToValueAtTime(1, s + 0.0006);
			g.gain.setTargetAtTime(0, s + 0.0006, 0.03);
			chain(n, filter(ctx, 'bandpass', 1700, 1.1), filter(ctx, 'highpass', 900, 0.7), g, sum);
			chain(n, filter(ctx, 'highpass', 3000, 0.7), hit(ctx, t, 0.45, 0.22), sum);
			n.start(t);
			return 0.26;
		} },
	};
})();

// The Snap switch's candidates (a switch on any Drums slot, only if a kit sound isn't enough):
// what it does to a hit, here and in the export engine's audition switch (playDrumHit's `snap`).
// A: the hit's own first moments louder (+8 dB at the start, back to the sound within about 15 ms).
// B: a crack laid on top: a 3 kHz burst of noise, a few milliseconds, as loud as the hit.
const SNAP_CANDIDATES = {
	a: { name: 'Snap A · its own attack louder', boost: 1.5, tau: 0.004 },
	b: { name: 'Snap B · a crack on top', crackHz: 3000, crackQ: 0.8, crackTau: 0.004, crackLevel: 1 },
};
