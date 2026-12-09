// src/components/driftTips.ts
// What each of the Drift machine's keys does, in its tooltip and, for Pulse, its accessible name
// (DriftSound.vue, the desktop's Sound section; DriftSoundPage.vue, the phone's and the Play
// view's)

import type { DriftGrain, DriftVoicing } from '../audio/drift';
import type { MotionShape } from '../audio/driftMotion';
import type { PulseMode } from '../audio/driftPulse';
import type { SpinShape } from '../audio/driftSpin';

export const VOICING_TIPS: Record<DriftVoicing, string> = {
    close: 'Close: the chord as the plates stack it, in thirds',
    open: 'Open: every other note of the chord, from the lowest, an octave up: wider, airier',
    lowroot: 'Low root: the chord\'s root doubled an octave under it: fuller, a bass under the pad',
};

export const PULSE_TIPS: Record<PulseMode, string> = {
    off: 'Pulse off: the chords held as they are',
    '1/4': 'Pulse: a gate every beat, open for its first half',
    '1/8': 'Pulse: a gate every 1/8, open for its first half',
    '1/16': 'Pulse: a gate every step, open for its first half',
    '1/32': 'Pulse: a gate every half step, open for its first half: a fast flutter',
    duck: 'Pulse: Duck, a dip at every hit of the Drums machine\'s slot 1 (heard or muted), back up by the next',
};

export const SHAPE_TIPS: Record<MotionShape, string> = {
    circle: 'Circle: the filter and the spread together, round the point you set',
    sweep: 'Sweep: the filter up and back down, the spread as set',
    wander: 'Wander: the filter and the spread, smoothly at random, the same path each cycle',
    swell: 'Swell: the filter closes at each new chord and opens again over Attack',
};

export const GRAIN_TIPS: Record<DriftGrain, string> = {
    fine: 'Fine: each voice in short, soft grains, many a second (the next notes)',
    drops: 'Drops: the chord in struck drops, left and right in turn, in runs on the bars (the keys beside it)',
};

export const SPIN_TIPS: Record<SpinShape, string> = {
    spin: 'Spin: a roulette ball, fast at first and slowing to rest before the next run',
    bounce: 'Bounce: a dropped ball, each bounce sooner and softer until it rests',
    rise: 'Rise: slow at first, then faster and louder into the next run',
};
