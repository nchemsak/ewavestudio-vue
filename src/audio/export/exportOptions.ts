// src/audio/export/exportOptions.ts
// File → Export audio…'s choices (ExportDialog.vue), apart from exportFiles.ts, which makes the
// files: the app starts with these, and fetches the export engine when it's first used (item
// 62, as the main chunk reached Vite's 800 kB: docs/checks.md)
import type { Ending } from '../../lib/export/names';

export const EXPORT_BARS = [1, 2, 4, 8] as const;
export type ExportBars = typeof EXPORT_BARS[number];

// What plays: the pattern showing, its bars times over, or the chain (PR 111), once through,
// a bar per filled cell
export type ExportPlay = 'pattern' | 'chain';

export type ExportOptions = {
	play: ExportPlay;
	bars: ExportBars;
	ending: Ending;
	mix: boolean;
	stems: boolean;      // dry, delay, reverb, noise, tape
	machineStems?: boolean; // a file per machine, rhythm, bass, drums and drift (and the lo-fi pedal's noise)
	midi: boolean;
	oneShot: boolean;
	oneShotHz: number;   // the one-shot's note
	normalize: boolean;
};

/** How it ends unless another is chosen: a pattern loops, the song rings out (item 86) */
export const endingFor = (play: ExportPlay): Ending => (play === 'chain' ? 'tail' : 'loop');

export const DEFAULT_EXPORT_OPTIONS: Omit<ExportOptions, 'oneShotHz'> = {
	play: 'pattern', bars: 1, ending: 'loop', mix: true, stems: false, machineStems: false, midi: false, oneShot: false, normalize: true,
};
