// src/audio/drumFile.ts
// Your own sound file in a Drums slot (item 118, the maintainer's note 5 after PR 233): whatever the browser can
// play, made a sound like the kit's: mono, from where it starts, its first FILE_MAX_S seconds, as loud as the kit
// (its peak at −1 dBFS, and never louder than the kit's kick). It's kept in the song (drums.ts's kept sounds); the file
// itself goes nowhere. A chunk of its own, fetched when a file is picked or dropped. All but readDrumFile() pure,
// unit-tested.
import { kWeighted } from './drums';
import { encodeSample, type SampleData } from './sample';

export const FILE_MAX_BYTES = 10 * 1024 * 1024;
export const FILE_MAX_S = 5;
const RATE = 44100;
const PEAK = 0.891; // −1 dBFS, as the kit's
/** The kit's kick at its loudest 0.1 s, K-weighted (its mean square); of the kit only Sub and China are louder */
const LOUDEST = 10 ** (-7.8 / 10);
const PRE_S = 0.005, FADE_S = 0.01, CUT_FADE_S = 0.06;

/** A file's name as its sound's: no ending, no underscores, as long as a saved one may be */
export const fileSoundName = (file: string) =>
	file.replace(/^.*[\\/]/, '').replace(/\.[a-z0-9]{1,5}$/i, '').replace(/[_\s]+/g, ' ').trim().slice(0, 24).trim() || 'Your file';

/** Both ears as one, or the louder one alone where they'd cancel each other out */
function toMono(channels: readonly Float32Array[]): Float32Array {
	const n = channels[0]?.length ?? 0, mono = new Float32Array(n), energy = (x: Float32Array) => x.reduce((a, v) => a + v * v, 0);
	for (const c of channels) for (let i = 0; i < n; i++) mono[i]! += c[i]! / channels.length;
	if (channels.length < 2) return mono;
	const each = channels.map(energy), most = Math.max(...each);
	return energy(mono) < most * 0.1 ? channels[each.indexOf(most)]! : mono;
}

/** A file's sound as a drum (`cut`: it went on after FILE_MAX_S), or null if it's silent */
export function fileToSound(channels: readonly Float32Array[], sampleRate: number): { sound: SampleData; cut: boolean } | null {
	const x = toMono(channels), s = (t: number) => Math.round(t * sampleRate);
	let peak = 0;
	for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]!));
	if (peak < 1e-4) return null;
	// Where it starts: past what's silent, or as quiet as its first 50 ms; a sound that swells keeps its swell
	const quiet = Math.sqrt(x.subarray(0, s(0.05)).reduce((a, v) => a + v * v, 0) / Math.max(1, Math.min(x.length, s(0.05))));
	const over = Math.min(0.1 * peak, Math.max(0.002 * peak, 2.5 * quiet));
	let on = 0;
	while (Math.abs(x[on]!) < over) on++;
	const from = Math.max(0, on - s(PRE_S)), out = x.slice(from, from + s(FILE_MAX_S));
	peak = 0;
	for (const v of out) peak = Math.max(peak, Math.abs(v));
	// Its end: where it stays 46 dB under its peak, or cut, with a fade
	let end = out.length;
	while (end > 1 && Math.abs(out[end - 1]!) < peak * 0.005) end--;
	end = Math.min(out.length, end + s(FADE_S));
	const cut = from + s(FILE_MAX_S) < x.length && end === out.length, fade = Math.min(end, s(cut ? CUT_FADE_S : FADE_S));
	// How loud: its loudest 0.1 s, as an ear hears it
	const k = kWeighted(out.subarray(0, end), sampleRate), w = s(0.1);
	let sum = 0, loud = 0;
	for (let i = 0; i < k.length; i++) { sum += k[i]! ** 2 - (i >= w ? k[i - w]! ** 2 : 0); loud = Math.max(loud, sum / w); }
	const gain = Math.min(PEAK / peak, Math.sqrt(LOUDEST / Math.max(loud, 1e-12)));
	const made = out.slice(0, end);
	for (let i = 0; i < end; i++) made[i]! *= gain * Math.min(1, (end - 1 - i) / fade);
	return { sound: { data: encodeSample(made), sampleRate }, cut };
}

export type FileProblem = 'big' | 'unplayable' | 'silent';
/** A file picked or dropped, read here in the page */
export async function readDrumFile(file: File): Promise<{ name: string; sound: SampleData; cut: boolean } | FileProblem> {
	if (file.size > FILE_MAX_BYTES) return 'big';
	let buffer: AudioBuffer;
	try { buffer = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await file.arrayBuffer()); } catch { return 'unplayable'; }
	const made = fileToSound(Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c)), buffer.sampleRate);
	return made ? { ...made, name: fileSoundName(file.name) } : 'silent';
}
