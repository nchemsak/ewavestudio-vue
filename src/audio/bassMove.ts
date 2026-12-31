// src/audio/bassMove.ts
// A bass that moves (the plan's item 105): what the Bass machine's Move does to its note, for both
// engines (bass.ts's playBassNote() builds it in place of the plain voice). Its sounds:
// - Churn: saws a little out of tune on the left and the right, pulling apart and back together,
//   under a filter that breathes and a notch that wanders the other way on each side (a "reese").
// - Growl: the same saws and a rough FM tone, driven hard through two peaks shaped like a mouth,
//   which opens and shuts.
// - Talk: Growl's sound through three peaks that go from "oh" through "ah" to "ee" and back, quick
//   to open and slow to shut.
// - Wobble: the plain bass, its filter swinging open and shut, with a little drive.
// Under each, a clean sine at the note's own pitch (Sub), so the lowest part never moves.
//
// The movement is one line from 0 (shut) to 1 (open), worked out from where the note is in the song
// (`moveAt()`, pure, unit-tested), so a note that starts halfway through a swing starts there, and
// the export moves as the app does. Speed: how long a swing takes, from two bars to a sixteenth;
// Note: once over each note, however long it is; Mix: another speed each half bar.

export const BASS_MOVES = ['off', 'churn', 'growl', 'talk', 'wobble'] as const;
export type BassMove = typeof BASS_MOVES[number];
export const MOVE_SPEEDS = ['2/1', '1/1', '1/2', '1/4', '1/4T', '1/8', '1/8T', '1/16', 'mix', 'note'] as const;
export type MoveSpeed = typeof MOVE_SPEEDS[number];
export const clampBassMove = (x: unknown): BassMove => ((BASS_MOVES as readonly unknown[]).includes(x) ? (x as BassMove) : 'off');
export const clampMoveSpeed = (x: unknown): MoveSpeed => ((MOVE_SPEEDS as readonly unknown[]).includes(x) ? (x as MoveSpeed) : '1/4');

export type MoveVoice = { move: BassMove; speed: MoveSpeed; depth: number };
/** Where a note is: steps from the song's start, and a step's length (missing: a note played by hand) */
export type MoveGrid = { at: number; stepS: number };

// The movement START

// A swing's length in steps
const SWING_STEPS: Record<string, number> = { '2/1': 32, '1/1': 16, '1/2': 8, '1/4': 4, '1/4T': 8 / 3, '1/8': 2, '1/8T': 4 / 3, '1/16': 1 };
// Mix: how many swings each half bar has, four bars round
export const MIX_SWINGS = [2, 3, 4, 6, 2, 8, 3, 4] as const;

/** Swings done `steps` steps into the song */
export function moveSwings(speed: MoveSpeed, steps: number): number {
	if (speed !== 'mix') return steps / (SWING_STEPS[speed] ?? 4);
	const half = Math.floor(steps / 8);
	return MIX_SWINGS[((half % MIX_SWINGS.length) + MIX_SWINGS.length) % MIX_SWINGS.length]! * (steps / 8 - half);
}

/** The movement 0..1 at a place in its swing: shut at its start, open halfway. `quick`: open a
 * quarter of the way in, then slowly shut */
export function moveShape(swings: number, quick = false): number {
	const x = swings - Math.floor(swings);
	if (!quick) return 0.5 - 0.5 * Math.cos(2 * Math.PI * x);
	return x < 0.25 ? 0.5 - 0.5 * Math.cos(Math.PI * (x / 0.25)) : 0.5 + 0.5 * Math.cos(Math.PI * ((x - 0.25) / 0.75));
}

/** The movement `s` seconds into a note that lasts `lasts` seconds */
export function moveAt(v: Pick<MoveVoice, 'speed' | 'depth'>, s: number, lasts: number, grid: MoveGrid, quick = false): number {
	const swings = v.speed === 'note' ? Math.min(1, s / Math.max(0.05, lasts)) : moveSwings(v.speed, grid.at + s / grid.stepS);
	const d = Math.max(0, Math.min(1, v.depth));
	return 0.5 + (moveShape(swings, quick) - 0.5) * d;
}

// The movement END

// The voice START

const POINT_S = 0.004;  // between two points of the movement's line
const REACH = 4;        // a shaper's curve covers ±4: what comes in is a quarter as loud, first
const TANH = new Map<number, Float32Array<ArrayBuffer>>();
function tanhCurve(drive: number) {
	let c = TANH.get(drive);
	if (!c) TANH.set(drive, c = Float32Array.from({ length: 4097 }, (_, i) => Math.tanh(drive * REACH * (i / 2048 - 1))));
	return c;
}
const dB = (q: number) => 20 * Math.log10(q); // a low- or high-pass's Q, as Web Audio takes it
const between = (x: number, points: readonly number[]) => { // along a line of points, on a log scale
	const p = Math.max(0, Math.min(1, x)) * (points.length - 1), k = Math.min(points.length - 2, Math.floor(p));
	return points[k]! * (points[k + 1]! / points[k]!) ** (p - k);
};
// Talk's mouth: its three peaks (Hz) at "oh", "ah" and "ee"
const MOUTH = [[330, 700, 420], [640, 1150, 2100], [2300, 2500, 2950]] as const;

export type MoveNote = {
	freq: number; time: number; hold: number; end: number; // starts, held until, ends by itself
	glides: { time: number; freq: number }[]; slideTc: number;
	envCents: number; envTc: number;          // the filter's envelope (Env, and Accent's)
	cutoff: number; q: number;                // Cutoff (Hz) and Reso's Q
	wave: OscillatorType; sub: number;
	grid?: MoveGrid;
};

/** The moving part and its clean low note, into `out` (the note's envelope); returns what plays */
export function buildMove(ctx: BaseAudioContext, v: MoveVoice, n: MoveNote, out: AudioNode): AudioScheduledSourceNode[] {
	const t = n.time, early = Math.max(0, t - 0.001), sources: AudioScheduledSourceNode[] = [];
	const grid = n.grid ?? { at: 0, stepS: 0.125 };
	const gain = (g: number) => { const x = ctx.createGain(); x.gain.value = g; return x; };
	const series = (...xs: AudioNode[]) => xs.reduce((a, b) => { a.connect(b); return b; });
	// An oscillator at `m` times the note, with its slides; as far into its turn as if it had run since
	// the song began, so the saws' pulling apart goes on from one note to the next
	const osc = (type: OscillatorType, m: number, to: AudioNode, runs = true) => {
		const o = ctx.createOscillator(), hz = n.freq * m, turn = runs && n.grid ? (hz * grid.at * grid.stepS) % 1 : 0;
		const from = Math.max(0, t - turn / hz);
		o.type = type;
		o.frequency.setValueAtTime(hz, from);
		for (const g of n.glides) o.frequency.setTargetAtTime(g.freq * m, g.time, n.slideTc);
		o.connect(to);
		o.start(from);
		sources.push(o);
		return o;
	};
	const cents = (c: number) => 2 ** (c / 1200);
	// A line of the movement: `at` seconds into the note
	const line = (at: (s: number) => number) => {
		const c = ctx.createConstantSource(), len = Math.max(0.02, n.end - t), count = Math.ceil(len / POINT_S) + 1;
		if (early < t) c.offset.setValueAtTime(at(0), early);
		c.offset.setValueCurveAtTime(Float32Array.from({ length: count }, (_, i) => at((i / (count - 1)) * len)), t, len);
		c.start(early);
		sources.push(c);
		return c;
	};
	const lasts = n.hold + grid.stepS - t;
	const moves = (s: number) => moveAt(v, s, lasts, grid, v.move === 'talk');
	const open = line(moves);
	const filter = (type: BiquadFilterType, hz: number, q: number) => {
		const f = ctx.createBiquadFilter();
		f.type = type;
		f.frequency.value = Math.min(ctx.sampleRate * 0.45, hz);
		f.Q.value = q;
		return f;
	};
	// The same with its cutoff moved: `cents` of a line, from `from` cents; `env`: how much of Env moves it too
	const moved = (f: BiquadFilterNode, by: AudioNode, amount: number, from = 0, env = 0) => {
		try { f.detune.automationRate = 'k-rate'; } catch { /* as it is */ }
		f.detune.setValueAtTime(from + env * n.envCents, early);
		if (env) f.detune.setTargetAtTime(from, t + 0.003, n.envTc);
		const g = gain(amount);
		by.connect(g);
		g.connect(f.detune);
		return f;
	};
	const shaper = (drive: number): [GainNode, WaveShaperNode] => {
		const s = ctx.createWaveShaper();
		s.curve = tanhCurve(drive);
		s.oversample = '2x';
		return [gain(1 / REACH), s];
	};

	// The clean low note
	const low = gain(1);
	osc('sine', 1, low, false);
	const lowOut = (level: number) => series(low, ...shaper(1.3), gain(n.sub * level), out);

	// Cutoff's part in it: twice the Cutoff, half as bright again (as it is at 160 Hz)
	const bright = Math.max(0.5, Math.min(4, Math.sqrt(n.cutoff / 160)));
	if (v.move === 'wobble') {
		const pre = gain(0.6), second = gain(0.6);
		osc(n.wave, cents(4), pre);
		osc(n.wave, cents(-6), second);
		second.connect(pre);
		series(pre, moved(filter('lowpass', Math.max(70, n.cutoff), n.q), open, 4600, 0, 1), ...shaper(1.6), filter('highpass', 70, dB(0.75)), gain(2.1), out);
		lowOut(1);
		return sources;
	}
	const merge = ctx.createChannelMerger(2);
	merge.connect(out);
	if (v.move === 'churn') {
		// The notch wanders on a time of its own, the other way on each side
		const speed = v.speed === 'note' || v.speed === 'mix' ? '2/1' : v.speed;
		const wander = line((s) => Math.sin((2 * Math.PI * moveSwings(speed, grid.at + s / grid.stepS)) / 0.37));
		for (const k of [0, 1]) {
			const mix = gain(0.4), octave = gain(0.4);
			osc(n.wave, cents(14 + k * 3), mix);
			osc(n.wave, cents(-13 - k * 2), mix);
			osc(n.wave, cents(1202 - k * 5), octave);
			octave.connect(mix);
			const notch = moved(filter('peaking', 420, 1.4), wander, k ? -900 : 900, 900);
			notch.gain.value = -14;
			series(mix, moved(filter('lowpass', 300 * bright, dB(1.1)), open, 2760, 0, 0.5), notch, ...shaper(2.6),
				filter('highpass', 105, dB(0.54)), filter('highpass', 105, dB(1.3)), filter('lowpass', 3600, dB(0.7)), gain(2.15)).connect(merge, 0, k);
		}
		lowOut(0.74);
		return sources;
	}
	// Growl and Talk: the saws and a rough FM tone, driven, through a mouth
	const mouth = v.move === 'talk' ? MOUTH.map((p) => line((s) => 1200 * Math.log2(between(moves(s), p) / p[0]))) : null;
	for (const k of [0, 1]) {
		const mix = gain(1), saws = gain(0.45), fm = gain(0.6);
		osc(n.wave, cents(9 + k * 4), saws);
		osc(n.wave, cents(-10 - k * 3), saws);
		saws.connect(mix);
		// The FM tone: an octave up, rougher as it opens
		const m = 2.003 + k * 0.004, index = gain(0.6 * n.freq * m), more = gain(3.4 * n.freq * m);
		for (const g of n.glides) { index.gain.setTargetAtTime(0.6 * g.freq * m, g.time, n.slideTc); more.gain.setTargetAtTime(3.4 * g.freq * m, g.time, n.slideTc); }
		const carrier = osc('sine', 2, fm, false), mod = gain(1), swell = gain(0);
		osc('sine', m, mod, false);
		mod.connect(index).connect(carrier.frequency);
		open.connect(swell.gain);
		mod.connect(swell).connect(more).connect(carrier.frequency);
		fm.connect(mix);
		const driven = series(mix, ...shaper(3.2)), sum = gain(1);
		if (mouth) {
			MOUTH.forEach((p, i) => series(driven, moved(filter('bandpass', p[0], [4, 6, 8][i]!), mouth[i]!, 1), gain([1.7, 1.5, 0.7][i]!), sum));
			series(driven, filter('lowpass', 220 * bright, 0), gain(0.4), sum);
		} else {
			const second = gain(1.1 * 0.25), swells = gain(1.1);
			open.connect(swells).connect(second.gain);
			series(driven, moved(filter('bandpass', 260, 2.6), open, 1740), gain(1.5), sum);
			series(driven, moved(filter('bandpass', 820, 3.4), open, 1620), second, sum);
			series(driven, moved(filter('lowpass', 160 * bright, dB(1.2)), open, 5040, 0, 0.3), gain(0.45), sum);
		}
		series(sum, ...shaper(1.9), filter('highpass', 100, dB(0.54)), filter('highpass', 100, dB(1.3)), filter('lowpass', 5200, dB(0.7)), gain(mouth ? 1.7 : 1.5)).connect(merge, 0, k);
	}
	lowOut(0.64);
	return sources;
}

// The voice END
