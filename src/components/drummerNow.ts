// src/components/drummerNow.ts
// What DrumSequencer tells Drums' Sound section of the drummer (item 106): whether its kit is here, and
// the bar playing (the song's first while stopped), for the picture of what it plays
// 'loading': its drums are fetched for the first time on this page; 'waiting': once more, which takes a moment
export type DrummerState = 'off' | 'loading' | 'waiting' | 'ready' | 'failed';
export type DrummerNow = {
    state: DrummerState;
    bar: number;
    phrase: number | null; // where it is in the drummer's eight (null: counted from Play)
    step: number; // the one playing (−1: none)
    swing: number;
    tempo: number;
};
