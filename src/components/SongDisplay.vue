<!-- src/components/SongDisplay.vue -->
<!-- The transport's display (item 50, option A), where the preset boxes were: where the song is.
     The bar and beat since Play (–.– while stopped; while the chain plays, the song's bar, "of 44"
     under it: item 53), the time and the key. It only shows. Counted here from the step playing:
     a bar each time the step goes back round.
     Item 59 (the maintainer's 8): the pattern showing and the chain's 16 cells are gone (they
     looked as though a click would do something; the rail's A–D and chain show both), and a clock
     is in their place: the time into the song since Play, and while Chain is on the whole song's
     length ("0:24 / 1:28"), both at the tempo now (swing moves notes, not bar lines). "of 44"
     keeps its line while Chain is off, so the display is one height. -->
<template>
    <div class="sd" role="group" aria-label="Where the song is">
        <div class="sd-bar">
            <span class="sd-k">Bar</span>
            <b class="sd-bar-num">{{ barText }}</b>
            <span class="sd-of" :class="{ off: !songOn }" :aria-hidden="songOn ? undefined : 'true'">of {{ songOn ? songBars : 0 }}</span>
        </div>
        <div class="sd-side">
            <div class="sd-line">
                <span class="sd-k">Time</span>
                <slot name="style" /><!-- MOCK64 -->
                <span class="sd-k sd-key">{{ keyText }}</span>
            </div>
            <div class="sd-time" :title="songOn ? `The song: ${songBars} bars at ${tempo} BPM` : undefined">
                <b class="sd-now">{{ clock(elapsed) }}</b><span v-if="songOn" class="sd-total"> / {{ clock(songSeconds) }}</span>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { clockText, songSeconds as songLength } from '../lib/patterns/songClock';

const props = defineProps<{
    playing: boolean;
    step: number;          // the step playing (−1 before the first)
    steps: number;         // steps in a bar (16)
    tempo: number;         // BPM
    keyRoot: string;       // the Melody Maker's key: A
    keyScale: string;      // and scale: naturalMinor
    chainOn: boolean;
    songBar: number;       // the song's bar playing, from 0 (−1: the chain isn't playing)
    songBars: number;      // the song's bars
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
const going = computed(() => props.playing && props.step >= 0);
// While the chain plays, the song's bar (item 53): "12.2 of 44"
const barNow = computed(() => (props.songBar >= 0 ? props.songBar + 1 : bars.value));
const barText = computed(() => (going.value ? `${barNow.value}.${beat.value}` : '–.–'));
const songOn = computed(() => props.chainOn && props.songBars > 0);

// The clock (item 59): from the bar and step playing, so it agrees with the bar counter (and
// starts again with the song when the chain comes round)
const secPerStep = computed(() => 60 / Math.max(1, props.tempo) / 4);
const elapsed = computed(() => (going.value ? ((barNow.value - 1) * props.steps + props.step) * secPerStep.value : 0));
const songSeconds = computed(() => songLength(props.songBars, props.tempo, props.steps));
const clock = clockText;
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

/* "of 44" keeps its line while Chain is off (item 59), so the display is one height */
.sd-of.off {
    visibility: hidden;
}

/* The clock (item 59): the time into the song, and its length beside it, smaller */
.sd-time {
    display: flex;
    align-items: baseline;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
}

.sd-now {
    font-size: 24px;
    line-height: 1;
    letter-spacing: .04em;
}

.sd-total {
    margin-left: 4px;
    font-size: 15px;
    opacity: .7;
}

/* Under 1200 px a row of its own under the knobs and Play: as wide as the card */
@media (max-width: 1199.98px) {
    .sd { max-width: none; }
}
</style>
