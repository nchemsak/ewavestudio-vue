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
    <div class="sd" :class="mock70 ? `m70 m70-${mock70}` : undefined" role="group" aria-label="Where the song is">
        <div class="sd-bar">
            <span class="sd-k">Bar<b v-if="mock70 === 'a'" class="m70-pat" :style="slotStyle(nowSlot)"> · {{ MOCK_NAMES[nowSlot] }}</b></span>
            <b class="sd-bar-num">{{ barText }}</b>
            <span class="sd-of" :class="{ off: !songOn }" :aria-hidden="songOn ? undefined : 'true'">of {{ songOn ? vBars : 0 }}</span>
        </div>
        <div class="sd-side">
            <div class="sd-line">
                <span class="sd-k">Time</span>
                <span v-if="mock70 === 'c'" class="m70-lcd" aria-hidden="true"><b v-for="(n, i) in MOCK_NAMES" :key="n"
                    :class="{ lit: i === nowSlot }" :style="slotStyle(i)">{{ n }}</b></span>
                <span class="sd-k sd-key">{{ keyText }}</span>
            </div>
            <div class="sd-time" :title="songOn ? `The song: ${vBars} bars at ${tempo} BPM` : undefined">
                <b class="sd-now">{{ clock(elapsed) }}</b><span v-if="songOn" class="sd-total"> / {{ clock(songSeconds) }}</span>
            </div>
        </div>
        <!-- MOCK70: B, the song's parts as a strip, each its colour, the one playing lit -->
        <div v-if="mock70 === 'b'" class="m70-strip" aria-hidden="true">
            <i v-for="(p, i) in MOCK_STRIP" :key="i" :class="{ now: p.now }" :style="[slotStyle(p.slot), { flexGrow: p.bars }]"></i>
            <b class="m70-head" :style="{ left: `${(MOCK_SONG_BAR - 0.5) / MOCK_SONG_BARS * 100}%` }"></b>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { clockText, songSeconds as songLength } from '../lib/patterns/songClock';
import { mock70, slotStyle, MOCK_NAMES, MOCK_CHAIN, MOCK_PLAYING, MOCK_STRIP, MOCK_SONG_BAR, MOCK_SONG_BARS } from '../lib/patterns/mock70';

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
const beat = computed(() => (mock70 ? 3 : Math.floor(Math.max(0, props.step) / 4) + 1));
const going = computed(() => !!mock70 || (props.playing && props.step >= 0));
// While the chain plays, the song's bar (item 53): "12.2 of 44"
const barNow = computed(() => (mock70 ? MOCK_SONG_BAR : props.songBar >= 0 ? props.songBar + 1 : bars.value));
const nowSlot = MOCK_CHAIN[MOCK_PLAYING] ?? 0;
const barText = computed(() => (going.value ? `${barNow.value}.${beat.value}` : '–.–'));
const songOn = computed(() => !!mock70 || (props.chainOn && props.songBars > 0));

// The clock (item 59): from the bar and step playing, so it agrees with the bar counter (and
// starts again with the song when the chain comes round)
const secPerStep = computed(() => 60 / Math.max(1, props.tempo) / 4);
const vBars = computed(() => (mock70 ? MOCK_SONG_BARS : props.songBars));
const vStep = computed(() => (mock70 ? 8 : props.step));
const elapsed = computed(() => (going.value ? ((barNow.value - 1) * props.steps + vStep.value) * secPerStep.value : 0));
const songSeconds = computed(() => songLength(vBars.value, props.tempo, props.steps));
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
/* MOCK70 START: item 70's mockups */
.m70 {
    position: relative;
}

.m70 [style*="--slot-dk"] {
    --slot: var(--slot-dk);
}

/* A: the pattern playing after Bar, its letter in its colour */
.m70-pat {
    color: var(--slot);
    opacity: 1;
    font-weight: 700;
}

.m70-a .sd-k:has(.m70-pat) {
    opacity: 1;
}

/* B: the song as a strip along the display's foot, each part in its colour, the one playing lit
   and where it is marked */
.m70-strip {
    position: absolute;
    left: 14px;
    right: 14px;
    bottom: 4px;
    display: flex;
    gap: 2px;
    height: 4px;
}

.m70-strip i {
    flex: 1 1 0;
    min-width: 0;
    border-radius: 1px;
    background: color-mix(in oklab, var(--slot), #0c1118 55%);
}

.m70-strip i.now {
    background: var(--slot);
    box-shadow: 0 0 6px var(--slot);
}

.m70-head {
    position: absolute;
    top: -3px;
    width: 2px;
    height: 10px;
    margin-left: -1px;
    border-radius: 1px;
    background: #fff;
}

/* C: A–F printed in the glass, the one playing lit in its colour */
.m70-lcd {
    display: inline-flex;
    gap: 6px;
    margin-left: auto;
    font-size: 10px;
}

.m70-lcd b {
    color: currentColor;
    opacity: 0.16;
}

.m70-lcd b.lit {
    color: var(--slot);
    opacity: 1;
    text-shadow: 0 0 6px var(--slot);
}

.m70-c .sd-key {
    margin-left: 14px;
}
/* MOCK70 END */
</style>
