<!-- src/components/SongDisplay.vue -->
<!-- The transport's display (item 50, option A), where the preset boxes were: where the song is.
     The bar and beat since Play (–.– while stopped; while the chain plays, the song's bar, "of 44"
     under it: item 53), the time and the key. It only shows. Counted here from the step playing:
     a bar each time the step goes back round.
     Item 59 (the maintainer's 8): the pattern showing and the chain's 16 cells are gone (they
     looked as though a click would do something; the rail's A–F and chain show both), and a clock
     is in their place: the time into the song since Play, and while Chain is on the whole song's
     length ("0:24 / 1:28"), both at the tempo now (swing moves notes, not bar lines). "of 44"
     keeps its line while Chain is off, so the display is one height.
     Item 70 (look B of its mockups): while Chain is on, the song as a strip along its foot, each
     cell a part as long as its bars, in its pattern's colour, the one playing lit and a mark
     where the song is. -->
<template>
    <!-- Item 71's mockups (3): a, three columns; b, two, the key on the headings' line; c, the
         headings printed on the panel over the window -->
    <div v-if="mock71" class="sd71" :class="`sd71-${mock71}`" role="group" aria-label="Where the song is">
        <div v-if="mock71 === 'c'" class="sd71-legend" aria-hidden="true"><span>Bar</span><span>Time</span><span>Key</span></div>
        <div class="sd sd71-lcd">
            <div v-if="mock71 === 'b'" class="sd71-heads"><span class="sd-k">Bar</span><span class="sd-k">Time</span><span class="sd-k sd71-keyhead">{{ keyText }}</span></div>
            <div class="sd71-cols">
                <div class="sd71-col">
                    <span v-if="mock71 === 'a'" class="sd-k">Bar</span>
                    <b class="sd71-v">{{ barText }}</b>
                    <span class="sd-of" :class="{ off: !songOn }">of {{ songOn ? songBars : 0 }}</span>
                </div>
                <div class="sd71-col">
                    <span v-if="mock71 === 'a'" class="sd-k">Time</span>
                    <b class="sd71-v">{{ clock(elapsed) }}</b>
                    <span class="sd-of" :class="{ off: !songOn }">of {{ clock(songSeconds) }}</span>
                </div>
                <div v-if="mock71 !== 'b'" class="sd71-col sd71-keycol">
                    <span v-if="mock71 === 'a'" class="sd-k">Key</span>
                    <b class="sd71-v sd71-key">{{ keyText }}</b>
                    <span class="sd-of off">·</span>
                </div>
            </div>
            <div v-if="songOn" class="sd-strip" aria-hidden="true">
                <i v-for="p in strip" :key="p.cell" :class="{ now: p.cell === chainCell }"
                    :style="[slotColour(p.slot), { left: `${p.from * 100}%`, width: `calc(${p.bars * 100}% - 2px)` }]"></i>
                <b v-if="songBar >= 0" class="sd-head" :style="{ left: `${headAt * 100}%` }"></b>
            </div>
        </div>
    </div>
    <div v-else class="sd" role="group" aria-label="Where the song is">
        <div class="sd-bar">
            <span class="sd-k">Bar</span>
            <b class="sd-bar-num">{{ barText }}</b>
            <span class="sd-of" :class="{ off: !songOn }" :aria-hidden="songOn ? undefined : 'true'">of {{ songOn ? songBars : 0 }}</span>
        </div>
        <div class="sd-side">
            <div class="sd-line">
                <span class="sd-k">Time</span>
                <span class="sd-k sd-key">{{ keyText }}</span>
            </div>
            <div class="sd-time" :title="songOn ? `The song: ${songBars} bars at ${tempo} BPM` : undefined">
                <b class="sd-now">{{ clock(elapsed) }}</b><span v-if="songOn" class="sd-total"> / {{ clock(songSeconds) }}</span>
            </div>
        </div>
        <!-- The song's parts (item 70), each in its pattern's colour, the one playing lit -->
        <div v-if="songOn" class="sd-strip" aria-hidden="true">
            <i v-for="p in strip" :key="p.cell" :class="{ now: p.cell === chainCell }"
                :style="[slotColour(p.slot), { left: `${p.from * 100}%`, width: `calc(${p.bars * 100}% - 2px)` }]"></i>
            <b v-if="songBar >= 0" class="sd-head" :style="{ left: `${headAt * 100}%` }"></b>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { clockText, songSeconds as songLength } from '../lib/patterns/songClock';
import { slotColour, type Chain } from '../lib/patterns/slots';
import { mock71 } from '../lib/mock71';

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
    chain: Chain;          // the chain's cells (item 70: the strip)
    repeats: number[];     // and their repeats
    chainCell: number;     // the cell playing (−1: none)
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

// The strip (item 70): each filled cell from where it starts in the song, as a share of it
const strip = computed(() => {
    const total = Math.max(1, props.songBars);
    let at = 0;
    return props.chain.flatMap((slot, cell) => {
        if (slot == null) return [];
        const n = props.repeats[cell] ?? 1;
        const part = { cell, slot, from: at / total, bars: n / total };
        at += n;
        return [part];
    });
});
// Where the song is: the bar playing and the step into it
const headAt = computed(() => Math.min(1, (Math.max(0, props.songBar) + Math.max(0, props.step) / Math.max(1, props.steps)) / Math.max(1, props.songBars)));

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
/* The song's parts (item 70): a strip along the foot, each in its pattern's colour, dim, the one
   playing lit; a white mark where the song is */
.sd {
    position: relative;
}

.sd-strip {
    position: absolute;
    left: 14px;
    right: 14px;
    bottom: 4px;
    height: 4px;
}

.sd-strip i {
    position: absolute;
    top: 0;
    bottom: 0;
    min-width: 1px;
    border-radius: 1px;
    background: color-mix(in oklab, var(--slot), #0c1118 55%);
}

.sd-strip i.now {
    background: var(--slot);
    box-shadow: 0 0 6px var(--slot);
}

.sd-head {
    position: absolute;
    top: -3px;
    width: 2px;
    height: 10px;
    margin-left: -1px;
    border-radius: 1px;
    background: #fff;
}

/* Item 71's mockups (3) */
.sd71 {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 100%;
    max-width: 430px;
}

.sd71 .sd71-lcd {
    flex-direction: column;
    gap: 4px;
    max-width: none;
    padding: 9px 14px 11px;
}

.sd71-cols {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 14px;
}

.sd71-b .sd71-cols,
.sd71-b .sd71-heads {
    grid-template-columns: 1fr 1.3fr auto;
}

.sd71-b .sd71-cols {
    grid-template-columns: 1fr 1.3fr;
}

.sd71-heads {
    display: grid;
    grid-template-columns: 1fr 1.3fr auto;
    gap: 14px;
}

.sd71-keyhead {
    font-size: 10px;
    opacity: .85;
}

.sd71-col {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
}

.sd71-v {
    font-size: 26px;
    line-height: 1;
    letter-spacing: .04em;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}

.sd71-key {
    font-size: 22px;
}

.sd71 .sd-of {
    margin-top: 0;
}

/* c: the headings printed on the panel, over the window */
.sd71-legend {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 14px;
    padding: 0 14px;
    font: 700 10px Cousine, ui-monospace, monospace;
    letter-spacing: .16em;
    text-transform: uppercase;
    color: var(--pt-text, #fff);
    opacity: .75;
}

@media (max-width: 1199.98px) {
    .sd71 { max-width: none; }
}
</style>
