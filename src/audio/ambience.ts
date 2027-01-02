// src/audio/ambience.ts
// Ambient sounds (the plan's item 82, part 2; settings in src/lib/machines/ambience.ts, the
// sounds themselves in ambienceSounds.ts, a chunk of its own): what the live engine and the
// export share. A sound is a loop, played from its start each time it comes in (at the bar line of
// the first bar whose pattern has it), through two gains of its own, one fading it in and one
// fading it out, then the Level and straight to the master, round every pedal and Chop: rain
// outside the window, not part of the band. A sound that's off isn't in the graph at all.
// Near-Far and Breathe (item 94) are here too, at rest in the middle, where they change nothing: a sound
// comes in through two filters and a gain of its own, and all of them share a width and a gain that breathes.
import type { AmbientSound } from '../lib/machines/ambience';
import { applyPulse, type PulseEvent } from './driftPulse';

/** A sound made: its loop, and the train's wheels (each pair of bogies' hits after the last's) */
export type AmbientLoop = { loop: AudioBuffer; hits?: AudioBuffer[] };

/** A sound comes in and goes out over this, seconds; Stop fades it faster */
export const AMBIENCE_FADE_S = 0.6;
export const AMBIENCE_STOP_S = 0.25;
/** What Level at the top plays: its gain (halfway is 12 dB less; 30 %, the default, 21). Each loop is
 * −23 LUFS at gain 1 (thunder at its loudest). Six songs rolled in six styles come out at −19.5 to
 * −21.9 LUFS, their intros at −23 to −33 (the app's own exports), so by default the sounds sit about
 * 25 dB under a song (at half 16, the default until item 85: the crickets and the waves were louder
 * than the music round their own pitch; in item 82's audition 10, "too loud"), at the top 4 or 5 */
export const AMBIENCE_FULL = 1.2;
export const ambienceGain = (level: number): number => Math.min(1, Math.max(0, level)) ** 2 * AMBIENCE_FULL;

// The loops, each made once, when first asked for (an AudioBuffer plays in any context)
const buffers = new Map<AmbientSound, AmbientLoop>();
const making = new Map<AmbientSound, Promise<AmbientLoop | null>>();
/** Longest it works before the page gets a turn, ms: the notes are laid 100 ms ahead */
const TURN_MS = 5;
/** A turn for the page, not slowed in a hidden tab as a timer is */
const turn = () => new Promise<void>((done) => {
	const c = new MessageChannel();
	c.port1.onmessage = () => { c.port1.close(); done(); };
	c.port2.postMessage(0);
});

async function make(sound: AmbientSound): Promise<AmbientLoop> {
	const { makeAmbient } = await import('./ambienceSounds');
	const slices = makeAmbient(sound);
	for (;;) {
		const end = performance.now() + TURN_MS;
		do {
			const x = slices.next();
			if (x.done) {
				const { channels, sampleRate, hits } = x.value;
				const buffer = (two: typeof channels) => {
					const b = new AudioBuffer({ length: two[0].length, numberOfChannels: 2, sampleRate });
					two.forEach((c, i) => b.copyToChannel(c, i));
					return b;
				};
				const made: AmbientLoop = { loop: buffer(channels), ...(hits ? { hits: hits.map(buffer) } : {}) };
				buffers.set(sound, made);
				return made;
			}
		} while (performance.now() < end);
		await turn();
	}
}
/** A sound's loop, made the first time (null: it couldn't be fetched; asked for again, it tries again) */
export function loadAmbient(sound: AmbientSound): Promise<AmbientLoop | null> {
	let p = making.get(sound);
	if (!p) {
		p = make(sound).catch(() => { making.delete(sound); return null; });
		making.set(sound, p);
	}
	return p;
}
/** A sound's loop if it's made, else null */
export const ambientNow = (sound: AmbientSound): AmbientLoop | null => buffers.get(sound) ?? null;

// Fades of equal power: where one ends as another starts (a loop's end folded onto its start),
// the sound stays as loud
const CURVE = 33;
const RISE = Float32Array.from({ length: CURVE }, (_, i) => Math.sin(((i / (CURVE - 1)) * Math.PI) / 2));
const FALL = RISE.slice().reverse();

// Near-Far START
// Near: more of the highs a distance takes away, wider, a little louder. Far: a window shuts, the highs
// going down to a murmur, narrower and quieter. AT_DB is what each sound needs at nine places of the knob,
// near to far, so that rain (all highs) and thunder (hardly any) come out as loud as each other: 2 dB up at
// Near, 5.5 down at Far. Worked out by scripts/audition-new-94/distance.py, with these filters.
const SHELF_HZ: Record<AmbientSound, number> = { rain: 2500, waves: 2500, crickets: 2500, wind: 1200, thunder: 400, coyotes: 1800, stream: 2000, birds: 2500, train: 900 };
const FAR_HZ: Record<AmbientSound, number> = { rain: 620, waves: 620, crickets: 2600, wind: 500, thunder: 300, coyotes: 900, stream: 900, birds: 2600, train: 400 };
const NEAR_SHELF_DB = 7.2, FAR_SHELF_DB = -12;
const AT_DB: Record<AmbientSound, readonly number[]> = {
	rain: [-4.1, -3, -2, -1, 0, 1.9, 4.5, 8.5, 15.4],
	waves: [-3.3, -2.4, -1.5, -0.7, 0, 1, 1.9, 3.1, 5.8],
	crickets: [-4.4, -3.3, -2.2, -1.1, 0, 1.3, 2.8, 5.9, 10],
	wind: [-2.2, -1.5, -0.9, -0.4, 0, 0, -0.2, 0.2, 1.8],
	thunder: [-0.6, -0.3, 0, 0, 0, -0.8, -1.7, -2.8, -3.7],
	coyotes: [0.7, 0.6, 0.4, 0.2, 0, -1, -1.9, -2.6, -0.4],
	stream: [-0.6, -0.3, -0.1, 0, 0, -0.7, -1.6, -2.3, -1.7],
	birds: [-2.9, -2.2, -1.4, -0.7, 0, 0.5, 1, 1.8, 3.5],
	train: [-0.7, -0.3, -0.1, 0, 0, -0.8, -1.8, -2.8, -3.9],
};
const clampSide = (d: number) => Math.min(1, Math.max(-1, d || 0));

/** A sound's filters and gain at `distance` (-1 near, 0 as it always was, 1 far): the highs' shelf in dB,
 * where the highs end (Infinity: they don't), its gain */
export function ambientPlace(sound: AmbientSound, distance: number): { shelfDb: number; hz: number; gain: number } {
	const d = clampSide(distance), at = (d + 1) * 4, i = Math.min(7, Math.floor(at)), t = AT_DB[sound];
	return {
		shelfDb: d < 0 ? -d * NEAR_SHELF_DB : d * FAR_SHELF_DB || 0,
		hz: d > 0 ? 22050 * (FAR_HZ[sound] / 22050) ** d : Infinity,
		gain: 10 ** ((t[i]! + (t[i + 1]! - t[i]!) * (at - i)) / 20),
	};
}
/** How wide they all are: 1 as they are, 0.25 at Far, 1.7 at Near */
export const ambientWidth = (distance: number): number => { const d = clampSide(distance); return d < 0 ? 1 - 0.7 * d : 1 - 0.75 * d; };

/** How fast a turned knob takes hold, live */
const GLIDE_S = 0.03;
const go = (p: AudioParam, v: number, t?: number) => { if (t === undefined) p.value = v; else p.setTargetAtTime(v, t, GLIDE_S); };

export type AmbientBus = {
	/** What the voices play into: the gain that breathes */
	breath: GainNode;
	/** Near-Far's width: at once, or gliding from `t` */
	spread: (distance: number, t?: number) => void;
};
/** What every sound plays through, before the Level: the gain that breathes, then their width (what's the same
 * in both ears, `mid`, added or taken away) */
export function createAmbientBus(ctx: BaseAudioContext, to: AudioNode, distance: number): AmbientBus {
	const breath = ctx.createGain(), side = ctx.createGain(), mid = ctx.createGain();
	mid.channelCount = 1;
	mid.channelCountMode = 'explicit';
	breath.connect(side).connect(to);
	breath.connect(mid).connect(to);
	const spread = (d: number, t?: number) => { const w = ambientWidth(d); go(side.gain, w, t); go(mid.gain, 1 - w, t); };
	spread(distance);
	return { breath, spread };
}
// Near-Far END

// Breathe START
// To the left the sounds swell once a bar, quietest at the bar line and full halfway through it; to the
// right they dip on each beat and rise until the next, as a pad ducked by a kick does. As far as the knob's
// turned: at the end 18 dB down at the lowest, and a third louder at the top, so they don't get quieter as a whole.
const LOW = 0.12, TOP = 1.35, DIP_S = 0.02;
/** The gain at `phase` of the bar (0 to 1) */
export function breatheAt(amount: number, phase: number): number {
	const a = clampSide(amount), beat = (phase * 4) % 1;
	const shape = a < 0 ? Math.sin(Math.PI * phase) ** 2 : Math.min(1, beat * 1.35) ** 1.5;
	return a ? 1 - Math.abs(a) + Math.abs(a) * TOP * (LOW + (1 - LOW) * shape) : 1;
}
/** Where a gain that breathes has got to (null: not since Play) */
export type BreathState = { t: number; v: number } | null;
/** Breathes through step `step` of `len`, which starts at `t`: straight lines from step to step. Both engines call it for
 * every step (the live one so a turned knob is heard at the next); at 0 it's back to full, and stays there */
export function breatheStep(gain: AudioParam, amount: number, step: number, len: number, t: number, stepS: number, last: BreathState): BreathState {
	if (!last) {
		// (Play after a Stop: the gain is wherever that caught it, and the knob may be back in the middle)
		gain.cancelScheduledValues(t);
		if (!amount) { gain.setValueAtTime(1, t); return { t, v: 1 }; }
		last = { t: t - 1, v: breatheAt(amount, step / len) };
	} else if (!amount && last.v === 1) return last;
	const steps = len / 4, events: PulseEvent[] = [{ at: 0, v: last.v, set: true }];
	if (amount > 0 && step % steps === 0) events.push({ at: DIP_S, v: breatheAt(amount, step / len) });
	// (a beat's end is its top, not the next one's dip)
	events.push({ at: stepS, v: breatheAt(amount, (step + 1) / len - (amount > 0 ? 1e-9 : 0)) });
	return applyPulse(gain, t, events, last);
}
// Breathe END

// The train's wheels START
/** Faster than this the pair would be a rattle: it's laid over the whole bar instead, as a train keeps its own pace */
const TRAIN_FAST_BPM = 130;
/** The wheel that meets a joint on step `step` of a bar (da-dum, da-dum: two bogies every two beats), which of the bar's pairs
 * it's of, and how many of them a bar has; null: none does */
export function trainWheel(step: number, bpm: number): { wheel: number; pair: number; pairs: number } | null {
	const wide = bpm > TRAIN_FAST_BPM ? 2 : 1, wheel = [0, 1, 3, 4].indexOf((step / wide) % 8);
	return wheel < 0 ? null : { wheel, pair: Math.floor(step / wide / 8), pairs: 2 / wide };
}
// The train's wheels END

export type AmbientVoice = {
	src: AudioBufferSourceNode; fall: GainNode; place: (distance: number, t?: number) => void;
	/** The train's wheel, if one meets a joint on step `step` of bar `bar`, at `t` (that step's own time, swing and all) */
	wheel?: (bar: number, step: number, t: number, bpm: number) => void;
};
export type AmbientStart = {
	gain?: number; // its own (ambientGain(): an older song's)
	fade?: number;
	distance?: number;
};

/** A sound coming in at `t`, over `fade` seconds; `place()` moves it nearer or farther as it plays */
export function startAmbient(ctx: BaseAudioContext, sound: AmbientSound, { loop, hits }: AmbientLoop, to: AudioNode, t: number,
	{ gain = 1, fade = AMBIENCE_FADE_S, distance = 0 }: AmbientStart = {}): AmbientVoice {
	const src = ctx.createBufferSource();
	src.buffer = loop;
	src.loop = true;
	const rise = ctx.createGain(), fall = ctx.createGain();
	rise.gain.value = 0;
	rise.gain.setValueCurveAtTime(gain === 1 ? RISE : RISE.map((v) => v * gain), t, fade);
	// In the middle each of the three passes the sound on as it is: a shelf at 0 dB, a filter open all the way
	const shelf = ctx.createBiquadFilter(), low = ctx.createBiquadFilter(), at = ctx.createGain();
	shelf.type = 'highshelf';
	shelf.frequency.value = SHELF_HZ[sound];
	low.type = 'lowpass';
	low.Q.value = -3; // (dB: no bump where it cuts)
	const place = (d: number, when?: number) => {
		const p = ambientPlace(sound, d);
		go(shelf.gain, p.shelfDb, when);
		go(low.frequency, Math.min(ctx.sampleRate / 2, p.hz), when);
		go(at.gain, p.gain, when);
	};
	place(distance);
	src.connect(rise).connect(fall).connect(shelf).connect(low).connect(at).connect(to);
	src.onended = () => { for (const n of [src, rise, fall, shelf, low, at]) n.disconnect(); };
	src.start(t);
	const wheel: AmbientVoice['wheel'] = hits && ((bar, step, at, bpm) => {
		const w = trainWheel(step, bpm);
		if (!w) return;
		const hit = ctx.createBufferSource();
		hit.buffer = hits[(((bar * w.pairs + w.pair) * 4) + w.wheel) % hits.length]!;
		hit.connect(rise);
		hit.onended = () => hit.disconnect();
		hit.start(Math.max(t, at));
	});
	return { src, fall, place, wheel };
}
/** ...and going out from `t`, over `fade` seconds (once: a sound that comes back is a new voice) */
export function stopAmbient(v: AmbientVoice, t: number, fade = AMBIENCE_FADE_S) {
	v.fall.gain.setValueCurveAtTime(FALL, t, fade);
	v.src.stop(t + fade);
}

/** Where each sound plays, from each bar's list: from the start of bar `from` to the start of bar
 * `to` (the export's; live, the bars come one at a time) */
export function ambientSpans(bars: readonly (readonly AmbientSound[])[]): { sound: AmbientSound; from: number; to: number }[] {
	const spans: { sound: AmbientSound; from: number; to: number }[] = [];
	const open = new Map<AmbientSound, number>();
	for (let b = 0; b <= bars.length; b++) {
		const now = bars[b] ?? [];
		for (const [sound, from] of open) if (!now.includes(sound)) { spans.push({ sound, from, to: b }); open.delete(sound); }
		for (const sound of now) if (!open.has(sound)) open.set(sound, b);
	}
	return spans;
}
