// src/components/everyChoices.ts
// Every's choices, as every view shows them: a Synth or Bass pad's (item 75), a Drums step's
// (item 34) and the phone's. `dots` are its bars as squares, the ones it plays in filled; the last
// two (item 82) are what songs that keep changing write, a part that joins for bars 3 and 4 and a
// hit that stops for the 4th.
import { DRUM_EVERY, everyBars, type DrumEvery } from '../audio/drums';

const LONG: Record<DrumEvery, string> = {
    all: 'Every bar', '1/2': 'The 1st bar of every 2', '2/2': 'The 2nd bar of every 2', '1/4': 'The 1st bar of every 4',
    '4/4': 'The 4th bar of every 4', '1-3/4': 'The first 3 bars of every 4', '3-4/4': 'The last 2 bars of every 4',
};
export const EVERY_SHORT: Record<string, string> = {
    all: 'Every bar', '1/2': 'Bar 1 of 2', '2/2': 'Bar 2 of 2', '1/4': 'Bar 1 of 4', '4/4': 'Bar 4 of 4', '1-3/4': 'Bars 1–3 of 4', '3-4/4': 'Bars 3–4 of 4',
};
export const EVERY: { id: DrumEvery; long: string; dots: boolean[] }[] = DRUM_EVERY.map((id) => ({ id, long: LONG[id], dots: everyBars(id) ?? [true] }));
