// src/lib/export/midiNotes.ts
// MIDI's note numbers: what a played key or a pad is in Hz, and each drum's note. Apart from the MIDI
// file's writer (midi.ts), which only Export audio needs, so the app starts without it (item 82:
// the main chunk was at Vite's 800 kB, docs/checks.md).

// A slot's note by its place (a kept sound's), and each kit sound's General MIDI note
export const DRUM_NOTES = [36, 38, 45, 42];
const KIT_GM_NOTES: Record<string, number> = {
	kick: 36, sub: 35, subclick: 36, round: 35, snare: 38, clap: 39, rim: 37,
	tom: 45, conga: 64, wood: 76, shaker: 82, closed: 42, open: 46, metal: 56, hat: 42, crash: 49, china: 52, pang: 55, crack: 40, sizzle: 57,
};
/** The General MIDI drum note for a slot's sound ('kit:tom'…), else its place's */
export function drumNote(ref: string, slot: number): number {
	return (ref.startsWith('kit:') ? KIT_GM_NOTES[ref.slice(4)] : undefined) ?? DRUM_NOTES[slot] ?? 36;
}

export function midiNoteOf(hz: number): number {
	return Math.max(0, Math.min(127, Math.round(69 + 12 * Math.log2(hz / 440))));
}

export function midiToHz(note: number): number {
	return 440 * 2 ** ((note - 69) / 12);
}

// The MIDI notes whose pitch lies within [minHz, maxHz] (the pads' range), low to high
export function notesInRange(minHz: number, maxHz: number): number[] {
	const out: number[] = [];
	for (let n = 0; n <= 127; n++) {
		const hz = midiToHz(n);
		if (hz >= minHz && hz <= maxHz) out.push(n);
	}
	return out;
}
