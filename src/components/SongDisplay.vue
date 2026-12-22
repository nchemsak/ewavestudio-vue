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
     where the song is.
     Item 71 (way A of three mockups, the maintainer's 3: the headings sat at three heights, with a
     gap in the middle): three columns, BAR · TIME · KEY, the headings on one line, the values on
     one line, and under the bar and the time the song's bars and length ("of 44", "of 1:28"). -->
<template>
    <div class="sd" :class="mock80 && songOn ? `m80-sd m80-sd-${mock80}` : undefined" role="group" aria-label="Where the song is"
        @pointermove="m80Move" @pointerleave="m80Hover = null" @click="m80Click">
        <div class="sd-col sd-bar">
            <span class="sd-k">Bar</span>
            <b class="sd-v sd-bar-num">{{ barText }}</b>
            <span class="sd-sub sd-of" :class="{ off: !songOn }" :aria-hidden="songOn ? undefined : 'true'">of {{ songOn ? songBars : 0 }}<b v-if="mock80 && m80NextPart" class="m80-nextword"> · next {{ letter(m80NextPart.slot) }}</b></span>
        </div>
        <div class="sd-col sd-time" :title="songOn ? `The song: ${songBars} bars at ${tempo} BPM` : undefined">
            <span class="sd-k">Time</span>
            <b class="sd-v sd-now">{{ clock(elapsed) }}</b>
            <span class="sd-sub sd-total" :class="{ off: !songOn }" :aria-hidden="songOn ? undefined : 'true'">of {{ clock(songOn ? songSeconds : 0) }}</span>
        </div>
        <div class="sd-col">
            <span class="sd-k">Key</span>
            <b class="sd-v sd-key" :class="{ long: keyText.length > 6 }">{{ keyText }}</b>
        </div>
        <!-- The song's parts (item 70), each in its pattern's colour, the one playing lit -->
        <div v-if="songOn" ref="stripEl" class="sd-strip" aria-hidden="true">
            <i v-for="p in strip" :key="p.cell" :class="{ now: p.cell === chainCell, 'm80-hover': mock80 && p.cell === m80Hover, 'm80-next': mock80 && p.cell === m80Next }"
                :style="[slotColour(p.slot), { left: `${p.from * 100}%`, width: `calc(${p.bars * 100}% - 2px)` }]"><span v-if="mock80 === 'b' || (mock80 === 'a' && p.cell === m80Hover)">{{ letter(p.slot) }}</span></i>
            <b v-if="songBar >= 0" class="sd-head" :style="{ left: `${headAt * 100}%` }"></b>
            <!-- MOCK 80 (c): a ghost head where a click would land, a ▼ where the song goes next -->
            <b v-if="mock80 === 'c' && m80HoverPart" class="m80-ghost" :style="{ left: `${m80HoverPart.from * 100}%` }"></b>
            <b v-if="mock80 === 'c' && m80NextPart" class="m80-flag" :style="{ left: `${m80NextPart.from * 100}%` }">▼</b>
            <!-- MOCK 80 (a): the part under the mouse named over it -->
            <span v-if="mock80 === 'a' && m80HoverPart" class="m80-tip" :style="{ left: `${(m80HoverPart.from + m80HoverPart.bars / 2) * 100}%` }">Jump to {{ letter(m80HoverPart.slot) }} · bar {{ barOf(m80HoverPart) }}</span>
        </div>
        <span v-if="mock80 === 'c' && songOn && (m80HoverPart || m80NextPart)" class="m80-chip">{{ m80HoverPart && m80HoverPart !== m80NextPart ? `▸ ${letter(m80HoverPart.slot)} · bar ${barOf(m80HoverPart)}` : `next ▸ ${letter(m80NextPart!.slot)} · bar ${barOf(m80NextPart!)}` }}</span>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { clockText, songSeconds as songLength } from '../lib/patterns/songClock';
import { slotColour, type Chain } from '../lib/patterns/slots';
import { mock80 } from '../lib/mock80';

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

// "A min"; the root alone ("A") with no scale (the column's heading says Key)
const SCALES: Record<string, string> = {
    major: 'maj', naturalMinor: 'min', pentMajor: 'pent maj', pentMinor: 'pent min',
    lydian: 'lydian', dorian: 'dorian', mixolydian: 'mixolyd',
};
const keyText = computed(() => (SCALES[props.keyScale] ? `${props.keyRoot} ${SCALES[props.keyScale]}` : props.keyRoot));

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

// MOCK 80 START (no PR): a jump from the strip, only shown (marked as next until the song gets
// there). a and b: the strip's parts; c: the display's foot, a seek bar
const stripEl = ref<HTMLElement | null>(null);
const m80Hover = ref<number | null>(null);
const m80Next = ref<number | null>(null);
const letter = (slot: number) => 'ABCDEF'[slot] ?? '?';
const barOf = (p: { from: number }) => Math.round(p.from * Math.max(1, props.songBars)) + 1;
function partAt(e: PointerEvent | MouseEvent) {
    const el = stripEl.value;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    // a: the strip and a little round it; b: its ribbon; c: the display's bottom half
    const reach = mock80 === 'c' ? r.bottom - (e.currentTarget as HTMLElement).getBoundingClientRect().height / 2 : r.top - (mock80 === 'b' ? 4 : 10);
    if (e.clientY < reach || e.clientY > r.bottom + 6) return null;
    const f = (e.clientX - r.left) / r.width;
    return strip.value.find((p) => f >= p.from && f < p.from + p.bars) ?? null;
}
function m80Move(e: PointerEvent) { if (mock80 && songOn.value) m80Hover.value = partAt(e)?.cell ?? null; }
function m80Click(e: MouseEvent) { const p = mock80 && songOn.value ? partAt(e) : null; if (p) m80Next.value = p.cell; }
watch(() => props.chainCell, (c) => { if (c === m80Next.value) m80Next.value = null; });
const m80HoverPart = computed(() => strip.value.find((p) => p.cell === m80Hover.value) ?? null);
const m80NextPart = computed(() => strip.value.find((p) => p.cell === m80Next.value) ?? null);
// MOCK 80 END
</script>

<style scoped>
/* An LCD as the steppers' windows (amber in Analog): three columns (item 71) */
.sd {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr);
    gap: 14px;
    width: 100%;
    max-width: 430px;
    padding: 9px 14px 11px;
    border-radius: 8px;
    background: #0c1118;
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .07), inset 0 2px 8px rgb(0 0 0 / .75);
    color: #cfe0ff;
    font-family: Cousine, ui-monospace, monospace;
}

.theme-analog .sd {
    background: #160f05;
    color: #ffcf8a;
}

.sd-col {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
}

.sd-k {
    font-size: 9px;
    letter-spacing: .1em;
    text-transform: uppercase;
    opacity: .6;
}

.sd-v {
    font-size: 26px;
    line-height: 1;
    letter-spacing: .04em;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}

/* The key a little smaller than the numbers; a long one ("A pent min") smaller still, so it
   keeps its column */
.sd-key {
    font-size: 22px;
}

.sd-key.long {
    font-size: 16px;
    line-height: 22px;
}

/* The song's bars and length (items 53 and 59): "of 44", "of 1:28" */
.sd-sub {
    font-size: 9px;
    letter-spacing: .08em;
    opacity: .6;
}

/* They keep their line while Chain is off (item 59), so the display is one height */
.sd-sub.off {
    visibility: hidden;
}

/* Under 1200 px as wide as the card, on top of it (item 71, the maintainer's note 15): the
   numbers bigger */
@media (max-width: 1199.98px) {
    .sd {
        max-width: none;
    }
}

@media (min-width: 720px) and (max-width: 1199.98px) {
    .sd-v {
        font-size: 34px;
    }

    .sd-key {
        font-size: 28px;
    }

    .sd-key.long {
        font-size: 20px;
        line-height: 34px;
    }
}

/* The song's parts (item 70): a strip along the foot, each in its pattern's colour, dim, the one
   playing lit; a white mark where the song is */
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
</style>
