// Item 79's audition: two Sizzle cymbals (a cymbal with rivets, which rattle as it rings), in
// the form of scripts/drum-recipes.js (its helpers copied), rendered by render_sizzles.mjs.
/* eslint-disable no-unused-vars */
const SIZZLE_RECIPES = (() => {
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
		n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = gain;
		return n;
	}
	function squares(ctx, t, freqs, level, stop) {
		const sum = ctx.createGain();
		sum.gain.value = level;
		for (const f of freqs) {
			const o = ctx.createOscillator();
			o.type = 'square'; o.frequency.value = f;
			o.connect(sum); o.start(t); o.stop(stop);
		}
		return sum;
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
	// The rivets: ticks at random gaps (`gap` s on average), each a short burst of noise, thinning
	// as the cymbal rings (the rivets bounce less), for `seconds`
	function rivets(ctx, seconds, random, gap, len = 0.0004) {
		const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
		const d = b.getChannelData(0), n = Math.round(len * ctx.sampleRate);
		for (let t = 0.002; t < seconds;) {
			const at = Math.round(t * ctx.sampleRate), amp = 0.5 + 0.5 * random();
			for (let i = 0; i < n && at + i < d.length; i++) d[at + i] += amp * (random() * 2 - 1) * (1 - i / n);
			t += gap * (0.3 + 1.4 * random()) * (1 + t / seconds);
		}
		const s = ctx.createBufferSource();
		s.buffer = b;
		return s;
	}
	return {
		// A bright crash with a rattle of rivets riding on it, ringing long
		sizzle1: { name: 'Sizzle 1 (bright, rivets riding on it)', rate: 44100, play(ctx, out, r) {
			const t = 0.002, d = 2.6, n = noise(ctx, 3, r), rv = rivets(ctx, 3, r, 0.004);
			chain(n, filter(ctx, 'highpass', 2800, 0.7), filter(ctx, 'peaking', 7000, 0.8, 4), filter(ctx, 'lowpass', 13000, 0.7), hit(ctx, t, 0.75, d, 0.015), out);
			chain(squares(ctx, t, [205.3, 304.4, 369.6, 522.7, 540, 800].map((f) => f * 2.6), 0.07, t + 2), filter(ctx, 'highpass', 6500, 0.7), hit(ctx, t, 0.7, 1.6, 0.01), out);
			chain(rv, filter(ctx, 'bandpass', 6500, 0.9), filter(ctx, 'highpass', 3500, 0.7), hit(ctx, t, 1.1, d * 0.9, 0.03), out);
			n.start(t); rv.start(t);
			return d;
		} },
		// Trashier: a china's narrow band with the rivets, a little darker, a shorter ring
		sizzle2: { name: 'Sizzle 2 (trashy, a china band with rivets)', rate: 44100, play(ctx, out, r) {
			const t = 0.002, d = 2.0, n = noise(ctx, 2.5, r), rv = rivets(ctx, 2.5, r, 0.006, 0.0006);
			chain(n, filter(ctx, 'bandpass', 3400, 1.2), shaper(ctx, 3), filter(ctx, 'highpass', 1800, 0.7), filter(ctx, 'lowpass', 11000, 0.7), hit(ctx, t, 0.7, d, 0.006), out);
			chain(rv, filter(ctx, 'bandpass', 5000, 1.0), filter(ctx, 'highpass', 2500, 0.7), hit(ctx, t, 1.0, d * 0.95, 0.02), out);
			n.start(t); rv.start(t);
			return d;
		} },
	};
})();
