// src/audio/ambience.ts
// Ambient sounds (the plan's item 82, part 2; settings in src/lib/machines/ambience.ts, the
// sounds themselves in ambienceSounds.ts, a chunk of its own): what the live engine and the
// export share. A sound is a loop, played from its start each time it comes in (at the bar line of
// the first bar whose pattern has it), through two gains of its own, one fading it in and one
// fading it out, then the Level and straight to the master, round every pedal and Chop: rain
// outside the window, not part of the band. A sound that's off isn't in the graph at all.
import type { AmbientSound } from '../lib/machines/ambience';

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
const buffers = new Map<AmbientSound, AudioBuffer>();
const making = new Map<AmbientSound, Promise<AudioBuffer | null>>();
/** Longest it works before the page gets a turn, ms: the notes are laid 100 ms ahead */
const TURN_MS = 5;
/** A turn for the page, not slowed in a hidden tab as a timer is */
const turn = () => new Promise<void>((done) => {
	const c = new MessageChannel();
	c.port1.onmessage = () => { c.port1.close(); done(); };
	c.port2.postMessage(0);
});

async function make(sound: AmbientSound): Promise<AudioBuffer> {
	const { makeAmbient } = await import('./ambienceSounds');
	const slices = makeAmbient(sound);
	for (;;) {
		const end = performance.now() + TURN_MS;
		do {
			const x = slices.next();
			if (x.done) {
				const { channels, sampleRate } = x.value;
				const b = new AudioBuffer({ length: channels[0].length, numberOfChannels: 2, sampleRate });
				channels.forEach((c, i) => b.copyToChannel(c, i));
				buffers.set(sound, b);
				return b;
			}
		} while (performance.now() < end);
		await turn();
	}
}
/** A sound's loop, made the first time (null: it couldn't be fetched; asked for again, it tries again) */
export function loadAmbient(sound: AmbientSound): Promise<AudioBuffer | null> {
	let p = making.get(sound);
	if (!p) {
		p = make(sound).catch(() => { making.delete(sound); return null; });
		making.set(sound, p);
	}
	return p;
}
/** A sound's loop if it's made, else null */
export const ambientNow = (sound: AmbientSound): AudioBuffer | null => buffers.get(sound) ?? null;

// Fades of equal power: where one ends as another starts (a loop's end folded onto its start),
// the sound stays as loud
const CURVE = 33;
const RISE = Float32Array.from({ length: CURVE }, (_, i) => Math.sin(((i / (CURVE - 1)) * Math.PI) / 2));
const FALL = RISE.slice().reverse();

export type AmbientVoice = { src: AudioBufferSourceNode; fall: GainNode };

/** A sound coming in at `t`, over `fade` seconds, at its own `gain` (ambientGain(): an older song's) */
export function startAmbient(ctx: BaseAudioContext, buffer: AudioBuffer, to: AudioNode, t: number, gain = 1, fade = AMBIENCE_FADE_S): AmbientVoice {
	const src = ctx.createBufferSource();
	src.buffer = buffer;
	src.loop = true;
	const rise = ctx.createGain(), fall = ctx.createGain();
	rise.gain.value = 0;
	rise.gain.setValueCurveAtTime(gain === 1 ? RISE : RISE.map((v) => v * gain), t, fade);
	src.connect(rise).connect(fall).connect(to);
	src.onended = () => { src.disconnect(); rise.disconnect(); fall.disconnect(); };
	src.start(t);
	return { src, fall };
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
