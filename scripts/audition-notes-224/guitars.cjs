// guitars.cjs DIR OUT: note 10's guitars. DIR is tune.py's (base/tune.json, wav/tune.zip: today's Sing on the tune, dry).
// Three new ones on the same tune: a string worked out sample by sample (Karplus and Strong's, plucked at a point, heard
// at a pickup), held up by a slow leveller, two gentle distortions one after the other at 4x, the middle scooped out, a
// speaker's roll-off, and every part played twice, a little apart, one to each side, as a guitar is recorded.
const D = require('./dsp.cjs'), { SR } = D, fs = require('fs'), path = require('path'); const [DIR, OUT] = process.argv.slice(2);
const P = JSON.parse(fs.readFileSync(DIR + '/base/tune.json')).data, step = 60 / P.transport.tempo / 4;
const st = D.stems(DIR + '/wav/tune.zip'), N = st.mix[0].length;
// The tune's notes: { t, f, end, glide: [{ t, f }] }
const notes = []; { let last = null; P.patterns.chain.filter((c) => c != null).forEach((slot, bar) => { const l = P.patterns.slots[slot].tracks.find((t) => t.machine === 'rhythm'); l.steps.forEach((on, i) => { if (!on) return; const t = (bar * 16 + i) * step; if (last && last.slideOn) last.glide.push({ t, f: l.pitches[i] }); else { if (last) last.end = t; last = { t, f: l.pitches[i], glide: [], end: 0 }; notes.push(last); } last.slideOn = l.slides[i]; }); }); last.end = Math.min(N / SR, last.t + 3.2); }
// A plucked string, `sec` long: `bright` 0..1 how slowly its highs die, `pick` and `pickup` where along it
function string(f, sec, { t60 = 6, bright = 0.72, pick = 0.17, pickup = 0.11, soft = 0.55, seed = 1 }) { const r = D.rng(seed), n = Math.round(sec * SR), y = new Float64Array(n), s = 1 - bright, T = SR / f, whole = Math.floor(T - s - 0.2), fr = T - s - whole, C = (1 - fr) / (1 + fr), line = new Float64Array(whole), g = 10 ** (-3 / (f * t60)); let lp = 0;
	// The pluck: a triangle's velocity (two steps) with a little of the pick's own noise, softened
	for (let i = 0; i < whole; i++) { const v = (i < whole * pick ? 1 - pick : -pick) + (r() * 2 - 1) * 0.35 * (1 - soft); lp += (1 - soft * 0.72) * (v - lp); line[i] = lp; }
	let p = 0, x1 = 0, a1 = 0, b1 = 0; for (let i = 0; i < n; i++) { const o = line[p]; y[i] = o; const l = g * ((1 - s) * o + s * x1); x1 = o; const a = C * l + a1 - C * b1; a1 = l; b1 = a; line[p] = a; p = p + 1 === whole ? 0 : p + 1; }
	const k = Math.max(1, Math.round(T * pickup)); return y.map((v, i) => v - (i >= k ? y[i - k] * 0.82 : 0)); }
// One guitar's track: each note struck, glided and shaken (vibrato grows in), let go as the next is struck
function track(o, side) { const y = new Float64Array(N), r = D.rng(31 + side * 7);
	notes.forEach((n, q) => { const late = side ? 0.006 + r() * 0.012 : r() * 0.004, cents = (side ? 5 : -4) + (r() - 0.5) * 4, len = n.end - n.t + 0.05; for (const [mult, gain, lag] of o.strings) { const f = n.f * 2 ** (o.octave ?? 0) * mult, top = Math.max(1, ...n.glide.map((g) => g.f / n.f)) * 1.03, s = string(f, len * top + 0.1, { ...o.string, seed: 100 + q * 3 + side * 50 + Math.round(mult * 10) }), from = Math.round((n.t + late + lag) * SR), m = Math.round(len * SR); let pos = 0, cur = n.f, ph = 0;
		for (let i = 0; i < m && from + i < N; i++) { const t = i / SR; let want = n.f; for (const g of n.glide) if (n.t + t >= g.t) want = g.f; cur += (want - cur) * (1 - Math.exp(-1 / (0.028 * SR))); const v = o.vib * Math.min(1, Math.max(0, (t - 0.35) / 0.9)); ph += 2 * Math.PI * o.vibHz / SR; const bend = o.bend ? -o.bend * Math.exp(-t / 0.045) : 0;
			const c = (cents + v * Math.sin(ph) + bend) / 1200, k = Math.floor(pos), u = pos - k; if (k + 2 >= s.length) break; const s0 = s[k - 1] ?? 0, s1 = s[k], s2 = s[k + 1], s3 = s[k + 2]; y[from + i] += (s1 + 0.5 * u * (s2 - s0 + u * (2 * s0 - 5 * s1 + 4 * s2 - s3 + u * (3 * (s1 - s2) + s3 - s0)))) * gain * Math.min(1, i / 30) * Math.min(1, (m - i) / 1600); pos += (cur / n.f) * 2 ** c; } } }); return y; }
// Holds a string up as it dies: a slow leveller, as a pedal before the amp
const level = (x, amt, max) => { let e = 1e-4; const a = 1 - Math.exp(-1 / (0.004 * SR)), b = 1 - Math.exp(-1 / (0.16 * SR)); return x.map((v) => { const p = Math.abs(v); e += (p > e ? a : b) * (p - e); return v * Math.min(max, (0.5 / Math.max(e, 1e-4)) ** amt); }); };
function amp(x, o) { let y = level(D.chain(x, [['highpass', 95, 0.7], ['peaking', 850, 0.6, o.push ?? 2]]), o.hold, 24); y = D.shape(y, (v) => Math.tanh(o.drive * v + 0.18) - Math.tanh(0.18)); y = D.chain(y, [['highpass', 60, 0.7], ['lowpass', o.smooth, 0.6]]); y = D.shape(y, (v) => Math.tanh(o.drive2 * v)); // two gentle ones, smooth, not one hard one
	y = D.chain(y, [['highpass', 78, 0.9], ['lowshelf', 150, 0.7, o.low], ['peaking', o.scoopHz, 0.62, -o.scoop], ['peaking', 2300, 0.9, o.bite], ['lowpass', o.cab, 0.85], ['lowpass', o.cab * 1.12, 0.95], ['lowpass', o.cab * 1.5, 0.6]]);
	const a = Math.round(0.00042 * SR), b = Math.round(0.00097 * SR); return y.map((v, i) => v + (y[i - a] ?? 0) * 0.28 - (y[i - b] ?? 0) * 0.17); } // (the speaker's box)
const chorus = ([L, R], d) => [L, R].map((x, k) => x.map((v, i) => { const t = 0.012 + 0.0035 * Math.sin(2 * Math.PI * (0.55 + k * 0.08) * i / SR + k * 1.9), p = i - t * SR, a = Math.floor(p), u = p - a; return v * (1 - d * 0.3) + d * ((x[a] ?? 0) * (1 - u) + (x[a + 1] ?? 0) * u); }));
const KINDS = {
	// Velvet: a long singing lead. Lots of sustain, a deep scoop, nothing sharp
	velvet: { strings: [[1, 1, 0]], string: { t60: 7, bright: 0.66, pick: 0.2, soft: 0.7 }, vib: 13, vibHz: 5.1, hold: 0.62, drive: 7, drive2: 2.2, smooth: 3600, low: 4, scoopHz: 620, scoop: 11, bite: 1.5, cab: 3700, wide: 0.8 },
	// Glide: a cleaner one that shimmers. A little grit, a chorus, the pick heard
	glide: { strings: [[1, 1, 0]], string: { t60: 5, bright: 0.84, pick: 0.13, soft: 0.35 }, vib: 9, vibHz: 4.6, hold: 0.42, drive: 1.8, drive2: 1.2, smooth: 5200, low: 3, scoopHz: 700, scoop: 10, bite: 3, cab: 4800, wide: 0.9, chorus: 0.75 },
	// Stack: two strings to a note, a fifth apart, an octave lower, into one distortion: a power chord
	stack: { octave: -1, strings: [[1, 1, 0], [1.4983, 0.8, 0.007], [2, 0.55, 0.013]], string: { t60: 6, bright: 0.7, pick: 0.15, soft: 0.5 }, vib: 4, vibHz: 4.4, hold: 0.55, drive: 8, drive2: 2.6, smooth: 3900, low: 5, scoopHz: 560, scoop: 12, bite: 3.5, cab: 4100, wide: 1 },
};
const fx = (x, k) => D.reverb(D.delay(x, { time: step * 3, mix: 0.2 }), { decay: 2.6, mix: 0.3 * (k ?? 1), tone: 4200 });
const back = D.add(st.bass, st.drums, st.drift ?? D.gain(st.bass, 0)), take = (lead, name) => { const at = D.rms(st.synth) * 1.0, wet = fx(D.gain(lead, at / D.rms(lead))); const alone = wet, song = D.add(D.gain(back, 0.8), D.gain(wet, 1.25)); fs.mkdirSync(OUT, { recursive: true }); D.writeWav(`${OUT}/g-${name}-song.wav`, D.limit(D.gain(song, 0.13 / D.rms(song)))); D.writeWav(`${OUT}/g-${name}-alone.wav`, D.limit(D.gain(alone, 0.12 / D.rms(alone)))); };
const only = process.argv[4]; if (!only || only === 'sing') take(st.synth, 'sing');
for (const [name, o] of Object.entries(KINDS)) { if (only && only !== name) continue; const a = amp(track(o, 0), o), b = amp(track(o, 1), o), w = o.wide; let x = [a.map((v, i) => v * (0.5 + w / 2) + b[i] * (0.5 - w / 2)), b.map((v, i) => v * (0.5 + w / 2) + a[i] * (0.5 - w / 2))]; if (o.chorus) x = chorus(x, o.chorus); take(x, name); }
