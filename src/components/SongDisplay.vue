<!-- src/components/SongDisplay.vue -->
<!-- The transport's display (item 50, option A), where the preset boxes were: where the song is.
     The bar and beat since Play (–.– while stopped; while the chain plays, the song's bar, "of 44"
     under it: item 53), the pattern showing (A–D), the key, and the chain's 16 cells with their
     ×N, the one playing lit in the LEDs' colour (dimmed while Chain is off). It
     only shows: the chain is set in the rail, the key in the Melody Maker. Counted here from the step playing: a bar each time
     the step goes back round. -->
<template>
    <div class="sd" role="group" aria-label="Where the song is">
        <div class="sd-bar">
            <span class="sd-k">Bar</span>
            <b class="sd-bar-num">{{ barText }}</b>
            <span v-if="chainOn && songBars" class="sd-of">of {{ songBars }}</span>
        </div>
        <div class="sd-side">
            <div class="sd-line">
                <span class="sd-k">Pattern</span><b class="sd-slot">{{ slotName }}</b>
                <span class="sd-k sd-key">{{ keyText }}</span>
            </div>
            <div class="sd-cells" :class="{ off: !chainOn }" aria-hidden="true">
                <i v-for="(c, i) in chain" :key="i" :class="{ now: i === chainPlaying, filled: c != null }">{{ c == null ? '' : slotNames[c] }}<sub v-if="c != null && (repeats[i] ?? 1) > 1">{{ repeats[i] }}</sub></i>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';

const props = defineProps<{
    playing: boolean;
    step: number;          // the step playing (−1 before the first)
    slotName: string;      // the pattern showing: A–D
    keyRoot: string;       // the Melody Maker's key: A
    keyScale: string;      // and scale: naturalMinor
    chain: ReadonlyArray<number | null>; // the chain's cells: a slot, or empty
    chainOn: boolean;
    chainPlaying: number;  // the cell playing, −1 if none
    repeats: readonly number[]; // each cell ×1, ×2, ×4 or ×8 (item 53)
    songBar: number;       // the song's bar playing, from 0 (−1: the chain isn't playing)
    songBars: number;      // the song's bars
    slotNames: readonly string[];
}>();

// "A min"; the root alone ("Key A") with no scale
const SCALES: Record<string, string> = {
    major: 'maj', naturalMinor: 'min', pentMajor: 'pent maj', pentMinor: 'pent min',
    lydian: 'lydian', dorian: 'dorian', mixolydian: 'mixolyd',
};
const keyText = computed(() => (SCALES[props.keyScale] ? `${props.keyRoot} ${SCALES[props.keyScale]}` : `Key ${props.keyRoot}`));

// Bars since Play: one more each time the step goes back round
const bars = ref(0);
watch(() => props.playing, (on) => { bars.value = on ? 1 : 0; }, { immediate: true });
watch(() => props.step, (now, before) => {
    if (props.playing && before != null && before >= 0 && now >= 0 && now < before) bars.value++;
});
const beat = computed(() => Math.floor(Math.max(0, props.step) / 4) + 1);
// While the chain plays, the song's bar (item 53): "12.2 of 44"
const barText = computed(() => (props.playing && props.step >= 0 ? `${props.songBar >= 0 ? props.songBar + 1 : bars.value}.${beat.value}` : '–.–'));
</script>

<style scoped>
/* An LCD as the steppers' windows (amber in Analog) */
.sd {
    display: flex;
    align-items: stretch;
    gap: 14px;
    width: 100%;
    max-width: 430px;
    padding: 10px 14px;
    border-radius: 8px;
    background: #0c1118;
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .07), inset 0 2px 8px rgb(0 0 0 / .75);
    color: #cfe0ff;
    font-family: Cousine, ui-monospace, monospace;
}

:global(.theme-analog) .sd {
    background: #160f05;
    color: #ffcf8a;
}

.sd-k {
    font-size: 9px;
    letter-spacing: .1em;
    text-transform: uppercase;
    opacity: .6;
}

.sd-bar {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-width: 76px;
}

.sd-bar-num {
    font-size: 30px;
    line-height: 1;
    letter-spacing: .04em;
    font-variant-numeric: tabular-nums;
}

.sd-side {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 7px;
    min-width: 0;
}

.sd-line {
    display: flex;
    align-items: baseline;
    gap: 8px;
}

.sd-slot {
    font-size: 15px;
}

.sd-key {
    margin-left: auto;
    font-size: 10px;
    opacity: .8;
}

/* The song's length under the bar: "of 44" (item 53) */
.sd-of {
    margin-top: 3px;
    font-size: 9px;
    letter-spacing: .08em;
    opacity: .6;
}

/* The chain's 16 cells (item 53), each its letter and, above ×1, its ×N small beside it */
.sd-cells {
    display: grid;
    grid-template-columns: repeat(16, minmax(0, 1fr));
    gap: 2px;
}

.sd-cells i sub {
    font-size: 7px;
    vertical-align: baseline;
    margin-left: 1px;
    opacity: .8;
}

.sd-cells i {
    height: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 3px;
    font: 700 10px Cousine, ui-monospace, monospace;
    font-style: normal;
    background: rgb(255 255 255 / .05);
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .08);
}

.sd-cells i.filled { background: rgb(255 255 255 / .12); }
.sd-cells.off i { opacity: .55; }
.sd-cells i.now { background: var(--hw-led, #5dffb0); color: #0c1118; opacity: 1; }

/* Under 1200 px a row of its own under the knobs and Play: as wide as the card */
@media (max-width: 1199.98px) {
    .sd { max-width: none; }
}
</style>
