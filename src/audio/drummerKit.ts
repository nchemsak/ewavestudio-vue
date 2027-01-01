// src/audio/drummerKit.ts
// The drummer's two kits (the plan's item 106; docs/drums.md, "The drummer"): 67 takes of nine drums
// each, from soft to hard, by the close microphones and by the room's, in one sound file a kit
// (src/assets/drummer/, about 1.6 MB), fetched when a drummer with that kit is first on and kept by
// the service worker then. `recorded` is a real drummer's: Virtuosity Drums (CC0 1.0), played by
// Austin McMahon in Boston. `made` has nothing recorded in it: its hits were worked out in code.
// Both are made by scripts/audition-drummer-106/, with the list of where each take is.
import recordedUrl from '../assets/drummer/recorded.mp3?url';
import madeUrl from '../assets/drummer/made.mp3?url';
import { MADE_TAKES, RECORDED_TAKES, type TakeList } from './drummerTakes';
import type { DrummerKit } from '../lib/machines/drummer';

export type TakePart = { at: number; seconds: number; gain: number };
export type Take = { hard: number; close: TakePart; room: TakePart };
export type DrummerTakes = { buffer: AudioBuffer; drums: Record<string, Take[]> };

const KITS: Record<DrummerKit, { url: string; takes: TakeList }> = {
	recorded: { url: recordedUrl, takes: RECORDED_TAKES },
	made: { url: madeUrl, takes: MADE_TAKES },
};

// The file's first sound is a 10 ms burst of a 2 kHz tone, 50 ms in: an MP3 decoder may leave some
// silence in front of what it gives back, and how much is each browser's own
const MARK_AT = .05, MARK_S = .01, MARK_HZ = 2000, LOOK_S = .18;
/** How much later than it should the file starts, in seconds */
export function decodedLate(x: ArrayLike<number>, sampleRate: number): number {
	const n = Math.round(MARK_S * sampleRate), to = Math.min(x.length, Math.round(LOOK_S * sampleRate)) - n;
	const mark = Float32Array.from({ length: n }, (_, i) => (.5 - .5 * Math.cos((2 * Math.PI * i) / n)) * Math.sin((2 * Math.PI * MARK_HZ * i) / sampleRate));
	let best = 0, at = 0;
	for (let k = 0; k < to; k++) {
		let sum = 0;
		for (let i = 0; i < n; i++) sum += mark[i]! * x[k + i]!;
		if (sum > best) { best = sum; at = k; }
	}
	return best ? at / sampleRate - MARK_AT : 0;
}

/** The takes' places in the decoded file */
export function takesIn(list: TakeList, late: number): Record<string, Take[]> {
	return Object.fromEntries(Object.entries(list).map(([drum, rows]) => [drum, rows.map(([hard, closeAt, closeS, closeGain, roomAt, roomS, roomGain]) => ({
		hard, close: { at: closeAt + late, seconds: closeS, gain: closeGain }, room: { at: roomAt + late, seconds: roomS, gain: roomGain },
	}))]));
}

// One kit at a time is kept (40 MB, decoded)
let now: { id: DrummerKit; takes: DrummerTakes } | null = null;
let loading: { id: DrummerKit; kit: Promise<DrummerTakes> } | null = null;

/** A kit, fetched and decoded the first time (an AudioBuffer plays in any context, so an export uses the same one) */
export function loadDrummerKit(id: DrummerKit, sampleRate = 48000): Promise<DrummerTakes> {
	if (now?.id === id) return Promise.resolve(now.takes);
	if (loading?.id === id) return loading.kit;
	const kit = (async () => {
		const res = await fetch(KITS[id].url);
		if (!res.ok) throw new Error(`The drummer's kit: ${res.status}`);
		const buffer = await new OfflineAudioContext(2, 1, sampleRate).decodeAudioData(await res.arrayBuffer());
		const takes = { buffer, drums: takesIn(KITS[id].takes, decodedLate(buffer.getChannelData(0), buffer.sampleRate)) };
		if (loading?.id === id) { now = { id, takes }; loading = null; }
		return takes;
	})();
	kit.catch(() => { if (loading?.id === id) loading = null; }); // (asked for again the next time)
	loading = { id, kit };
	return kit;
}
/** The kit if it's here, else null */
export const drummerKitNow = (id: DrummerKit): DrummerTakes | null => (now?.id === id ? now.takes : null);
