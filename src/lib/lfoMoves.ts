// src/lib/lfoMoves.ts
// Where the LFO is in its swing, −1 at the bottom to 1 at the top, for the picture on the key of what
// it moves in the Simple view (simple/LfoTiles.vue, item 103), from lfoView (src/lib/lfoVisual.ts), or
// null while it's at rest. Pure, unit-tested.
import type { LfoView } from './lfoVisual';

export function lfoLean(v: LfoView, target: string): number | null {
    const [now, range] = target === 'pitch' ? [v.bend, v.bendRange ? [-v.bendRange, v.bendRange] : null]
        : target === 'pwm' ? [v.pulseWidth, v.pulseRange]
        : target === 'amp' ? [v.level, v.levelRange]
        : target === 'fm' ? [v.fmAmount, v.fmAmountRange]
        : [v.cutoff, v.cutoffRange];
    if (now == null || !range || !(range[1] > range[0])) return null;
    return Math.min(1, Math.max(-1, ((now - range[0]) / (range[1] - range[0])) * 2 - 1));
}
