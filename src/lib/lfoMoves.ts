// src/lib/lfoMoves.ts
// The Play view's tiles of what the LFO can move (simple/LfoTiles.vue, item 97): for each LFO target, its name, the knob
// it moves, how to write that knob's value, and where a value sits along the knob's turn (0..1).
// The values are lfoView's (src/lib/lfoVisual.ts), on each control's own scale.

import { PULSE_WIDTH_MIN, PULSE_WIDTH_MAX } from '../audio/waves';

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

// The filter's Cutoff goes from 100 Hz to 10 kHz (FilterModule.vue); drawn by octaves, so the
// low end, where most of the swing is heard, isn't squashed into the knob's first notch
const CUT_LO = 100;
const CUT_HI = 10000;
const hz = (x: number) => (x >= 1000 ? `${(x / 1000).toFixed(1)} kHz` : `${Math.round(x)} Hz`);

export type LfoMovesInfo = {
    name: string;                  // the target, as the patch bay names it
    knob: string;                  // the control it moves
    text: (v: number) => string;   // a value, as the control writes it
    norm: (v: number) => number;   // a value's place along the knob's turn
    idle: string;                  // why nothing swings when the LFO is on (its target silent)
};

const INFO: Record<string, LfoMovesInfo> = {
    filter: {
        name: 'Filter', knob: 'Cutoff', text: hz, idle: 'Filter off',
        norm: (v) => clamp01(Math.log(Math.max(CUT_LO, v) / CUT_LO) / Math.log(CUT_HI / CUT_LO)),
    },
    // lfoView's bend is in octaves, −1..1
    pitch: {
        name: 'Pitch', knob: 'Bend', idle: '',
        text: (v) => { const st = Math.round(v * 12); return `${st > 0 ? '+' : st < 0 ? '−' : '±'}${Math.abs(st)} st`; },
        norm: (v) => clamp01((v + 1) / 2),
    },
    pwm: {
        name: 'Pulse', knob: 'Width', text: (v) => `${Math.round(v)}%`, idle: 'no Pulse pads',
        norm: (v) => clamp01((v - PULSE_WIDTH_MIN) / (PULSE_WIDTH_MAX - PULSE_WIDTH_MIN)),
    },
    amp: { name: 'Level', knob: 'Volume', text: (v) => `${Math.round(v * 100)}%`, norm: (v) => clamp01(v), idle: 'silent' },
    // The FM card's Amount knob goes from 0 to 50 (FMModule.vue)
    fm: { name: 'FM', knob: 'Amount', text: (v) => v.toFixed(1), norm: (v) => clamp01(v / 50), idle: 'FM off' },
};

export const lfoMovesInfo = (target: string): LfoMovesInfo => INFO[target] ?? INFO.filter;
