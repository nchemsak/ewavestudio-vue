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
     one line, and under the bar and the time the song's bars and length ("of 44", "of 1:28").
     Item 80 (look A of three mockups, the maintainer's note 4): a jump. The strip a little taller;
     the part under the mouse (or focused: arrows move along, Enter or Space picks) lifts and shows
     its letter, "Jump to A · bar 17" over it. A click asks for it: playing, the song goes there at
     the next bar line; stopped, Play starts there. Until then it's ringed, "· next A" beside "of
     56"; clicked again, the jump is taken back.
     Item 92 (the maintainer's note 6 after PR 214): what Roll a song made stays under KEY, in the
     LEDs' colour ("Daydream · Gaze"), for as long as the song does.
     Item 112 (way A of three mockups, the maintainer's note 4 after PR 234): on a tablet, larger, the strip
     tall enough to have each part's letter on it, where there's room.
     Item 102 (note 8 after PR 224: "Deep sea" beside "Underwater · Lagoon"): both names for every kind,
     as BAR and TIME take only the room their numbers need; on a display too narrow for the longest, the
     second name for every kind. -->
<template>
    <div class="sd" :class="{ aim: aimed != null }" role="group" aria-label="Where the song is"
        @pointermove="onMove" @pointerleave="hover = null" @click="onClick">
        <div class="sd-col sd-bar">
            <span class="sd-k">Bar</span>
            <b class="sd-v sd-bar-num">{{ barText }}</b>
            <span class="sd-sub sd-of" :class="{ off: !songOn }" :aria-hidden="songOn ? undefined : 'true'">of {{ songOn ? songBars : 0 }}<b v-if="nextPart" class="sd-next"> · next {{ letter(nextPart.slot) }}</b></span>
        </div>
        <div class="sd-col sd-time" :title="songOn ? `The song: ${songBars} bars at ${tempo} BPM` : undefined">
            <span class="sd-k">Time</span>
            <b class="sd-v sd-now">{{ clock(elapsed) }}</b>
            <span class="sd-sub sd-total" :class="{ off: !songOn }" :aria-hidden="songOn ? undefined : 'true'">of {{ clock(songOn ? songSeconds : 0) }}</span>
        </div>
        <div class="sd-col sd-keycol">
            <span class="sd-k">Key</span>
            <b class="sd-v sd-key" :class="{ long: keyText.length > 6 }">{{ keyText }}</b>
            <!-- What was rolled (item 92): "Daydream · Gaze"; "Gaze" on a narrow display -->
            <span v-if="rolled" class="sd-sub sd-roll" :title="rolledTip"><span v-if="rolled.style" class="sd-style">{{ rolled.style }}&nbsp;·&nbsp;</span><span
                class="sd-kind">{{ rolled.kind }}</span></span>
            <span v-else class="sd-sub off" aria-hidden="true">&nbsp;</span>
        </div>
        <!-- The song's parts (item 70), each in its pattern's colour, the one playing lit; each a
             jump (item 80), one stop for Tab, the arrows along -->
        <div v-if="songOn" ref="stripEl" class="sd-strip" role="toolbar" aria-label="Jump in the song" @keydown="onKey">
            <button v-for="p in strip" :key="p.cell" type="button" class="sd-part"
                :class="{ now: p.cell === chainCell, lift: p.cell === aimed, next: p.cell === next }"
                :style="[slotColour(p.slot), { left: `${p.from * 100}%`, width: `calc(${p.bars * 100}% - 2px)` }]"
                :tabindex="p.cell === tabCell ? 0 : -1" :aria-label="partLabel(p)" :aria-pressed="p.cell === next ? 'true' : 'false'"
                @focus="onFocus($event, p.cell)" @blur="focused = null" @click.stop="emit('jump', p.cell)"><span class="sd-letter" :class="{ slim: p.bars < .045 }">{{ letter(p.slot) }}</span></button>
            <b v-if="songBar >= 0" class="sd-head" :style="{ left: `${headAt * 100}%` }"></b>
            <span v-if="aimedPart" class="sd-tip" aria-hidden="true"
                :style="{ left: `clamp(52px, ${(aimedPart.from + aimedPart.bars / 2) * 100}%, calc(100% - 52px))` }">{{ tipText }}</span>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { clockText, songSeconds as songLength } from '../lib/patterns/songClock';
import type { Rolled } from '../lib/styles/rolled';
import { SLOT_NAMES, slotColour, type Chain } from '../lib/patterns/slots';

const emit = defineEmits<{ jump: [cell: number] }>();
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
    next: number | null;   // the cell a jump goes to (item 80), or none
    rolled?: Rolled | null; // what Roll a song or the Song dice made (item 92), or nothing
}>();
const rolledTip = computed(() => (props.rolled ? `Rolled: ${[[props.rolled.style, props.rolled.kind].filter(Boolean).join(' · '), props.rolled.more].filter(Boolean).join(': ')}` : undefined));

// "A min"; the root alone ("A") with no scale (the column's heading says Key)
const SCALES: Record<string, string> = {
    major: 'maj', naturalMinor: 'min', pentMajor: 'pent maj', pentMinor: 'pent min',
    lydian: 'lydian', dorian: 'dorian', mixolydian: 'mixolyd', harmonicMinor: 'harm min', phrygian: 'phrygian',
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
        const part = { cell, slot, from: at / total, bars: n / total, bar: at + 1 };
        at += n;
        return [part];
    });
});
// A jump (item 80): the part under the mouse (up to 10 px over the strip, and its foot), or the
// one focused; the one asked for
type Part = (typeof strip.value)[number];
const stripEl = ref<HTMLElement | null>(null);
const hover = ref<number | null>(null);
const focused = ref<number | null>(null);
const aimed = computed(() => hover.value ?? focused.value);
const aimedPart = computed(() => strip.value.find((p) => p.cell === aimed.value) ?? null);
const nextPart = computed(() => strip.value.find((p) => p.cell === props.next) ?? null);
const letter = (slot: number) => SLOT_NAMES[slot] ?? '?';
function partAt(e: MouseEvent): number | null {
    const el = stripEl.value;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (e.clientY < r.top - 10 || e.clientY > r.bottom + 4 || e.clientX < r.left || e.clientX > r.right) return null;
    const x = (e.clientX - r.left) / Math.max(1, r.width);
    return strip.value.find((p) => x >= p.from && x < p.from + p.bars)?.cell ?? strip.value[strip.value.length - 1]?.cell ?? null;
}
// Focused from the keys only: a part clicked keeps the focus, but not its name once the mouse goes
function onFocus(e: FocusEvent, cell: number) {
    focused.value = (e.target as HTMLElement).matches(':focus-visible') ? cell : null;
}
function onMove(e: PointerEvent) { hover.value = songOn.value ? partAt(e) : null; }
function onClick(e: MouseEvent) {
    const cell = songOn.value ? partAt(e) : null;
    if (cell != null) emit('jump', cell);
}
// One stop for Tab: the part asked for, else the one playing, else the first
const tabCell = computed(() => (nextPart.value ?? strip.value.find((p) => p.cell === props.chainCell) ?? strip.value[0])?.cell ?? -1);
function onKey(e: KeyboardEvent) {
    const all = [...(stripEl.value?.querySelectorAll<HTMLElement>('.sd-part') ?? [])];
    const i = all.indexOf(e.target as HTMLElement);
    if (i < 0) return;
    const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? strip.value.length - 1 : null;
    if (to == null) return;
    e.preventDefault();
    const n = Math.max(0, Math.min(strip.value.length - 1, to));
    all[n]?.focus();
}
const partLabel = (p: Part) => `${letter(p.slot)}, bar ${p.bar}${p.cell === props.chainCell ? ', playing' : ''}`;
const tipText = computed(() => {
    const p = aimedPart.value;
    if (!p) return '';
    if (p.cell === props.next) return 'Take the jump back';
    return `${props.playing ? 'Jump to' : 'Start at'} ${letter(p.slot)} · bar ${p.bar}`;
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
/* An LCD as the steppers' windows (amber in Analog): three columns (item 71) */
.sd {
    position: relative;
    container: sd / inline-size;
    display: grid;
    /* KEY all that's left, for what was rolled under it (items 92 and 102); BAR holds "128.4", TIME "9:59" */
    grid-template-columns: minmax(84px, max-content) minmax(70px, max-content) minmax(0, 1fr);
    gap: 11px;
    width: 100%;
    max-width: 430px;
    padding: 9px 12px 11px;
    border-radius: 8px;
    background: #0c1118;
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .07), inset 0 2px 8px rgb(0 0 0 / .75);
    color: #cfe0ff;
    font-family: var(--pt-font);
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
    font-size: 10px;
    line-height: 13.5px;
    letter-spacing: .1em;
    text-transform: uppercase;
    opacity: .7;
}

.sd-v {
    font-size: 26px;
    line-height: 1;
    letter-spacing: .04em;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}

/* The key a little smaller than the numbers; a long one ("A pent min") smaller still, so it
   keeps its column. On a line as tall as BAR's and TIME's whatever its size, so the words under
   it stay on theirs (item 96, the maintainer's note 3 after PR 217: a long key's line was 4 px
   shorter, so what was rolled moved up as the key changed) */
.sd-key {
    font-size: 22px;
    line-height: 26px;
}

.sd-key.long {
    font-size: 16px;
}

/* The song's bars and length (items 53 and 59): "of 44", "of 1:28" */
.sd-sub {
    font-size: 10px;
    line-height: 13.5px;
    letter-spacing: .04em;
    opacity: .7;
}

/* "· next A" comes and goes without moving TIME and KEY */
.sd-of {
    contain: inline-size;
    letter-spacing: .02em;
    white-space: nowrap;
}

/* What was rolled (item 92), lit, on one line: both names, or the kind's alone where the display is too
   narrow for the longest (167 px, "Experimental · Machine room"), whichever was rolled (item 102: it went
   by each name's length until then, so some had both and some one) */
.sd-roll {
    overflow: hidden;
    color: var(--hw-led, #5effb0);
    letter-spacing: .02em;
    opacity: 1;
    text-overflow: ellipsis;
    white-space: nowrap;
}

/* (its width inside its padding: BAR's 84, TIME's 70, two gaps and the longest) */
@container sd (max-width: 343.98px) {
    .sd-style {
        display: none;
    }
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

/* The song's parts (item 70): a strip along the foot, each in its pattern's colour, dim, the one
   playing lit; a white mark where the song is */
.sd-strip {
    position: absolute;
    left: 12px;
    right: 12px;
    bottom: 4px;
    height: 6px;
}

/* A jump (item 80): over the strip, a pointer; the part aimed at lifts, its letter on it */
.sd.aim {
    cursor: pointer;
}

.sd-part {
    position: absolute;
    top: 0;
    bottom: 0;
    min-width: 1px;
    padding: 0;
    border: 0;
    border-radius: 1px;
    background: color-mix(in oklab, var(--slot), #0c1118 55%);
    color: #0c1118;
    font: 700 10px/1 var(--pt-font);
    cursor: pointer;
}

.sd-part.now {
    background: var(--slot);
    box-shadow: 0 0 6px var(--slot);
}

.sd-part.lift {
    z-index: 2;
    top: -10px;
    bottom: -2px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 3px;
    background: var(--slot);
}

/* The part a jump goes to: ringed */
.sd-part.next {
    z-index: 1;
    box-shadow: 0 0 0 2px #fff;
}

.sd-part:focus-visible {
    outline: none;
}

/* Its letter: on a part aimed at, and on a tablet's wide strip (below) */
.sd-letter {
    display: none;
}

.sd-part.lift .sd-letter {
    display: block;
}

.sd-strip:focus-within .sd-part:focus-visible {
    box-shadow: 0 0 0 2px #fff, 0 0 0 4px #4a90ff;
}

.sd-next {
    color: #fff;
    font-weight: 700;
}

.sd-tip {
    position: absolute;
    z-index: 3;
    bottom: 20px;
    transform: translateX(-50%);
    padding: 2px 6px;
    border-radius: 4px;
    background: #e8f0ff;
    color: #0c1118;
    font: 700 10px/1.3 var(--pt-font);
    white-space: nowrap;
    pointer-events: none;
}

.sd-head {
    position: absolute;
    z-index: 2;
    top: -2px;
    width: 2px;
    height: 10px;
    margin-left: -1px;
    border-radius: 1px;
    background: #fff;
    pointer-events: none;
}

/* A tablet's (item 112): larger numbers where there's room for them and both names under KEY, and the
   strip tall enough for its letters. Its groove is there while there's no song too, so the card's pieces stay
   where they are */
@media (min-width: 720px) and (max-width: 1199.98px) {
    .sd {
        gap: 13px;
        padding: 12px 12px 45px;
    }

    .sd-v {
        font-size: 29px;
    }

    .sd-key {
        font-size: 24px;
        line-height: 29px;
    }

    .sd-key.long {
        font-size: 18px;
    }

    .sd-k {
        font-size: 11px;
    }

    .sd-sub:not(.sd-roll) {
        font-size: 12px;
    }

    @container sd (min-width: 344px) {
        .sd-v {
            font-size: 33px;
        }

        .sd-key {
            font-size: 27px;
            line-height: 33px;
        }

        .sd-key.long {
            font-size: 20px;
        }
    }

    .sd-strip,
    .sd::after {
        bottom: 12px;
        height: 22px;
    }

    .sd::after {
        content: "";
        position: absolute;
        left: 12px;
        right: 12px;
        border-radius: 4px;
        background: rgb(255 255 255 / .035);
        pointer-events: none;
    }

    .sd-part {
        z-index: 1;
        border-radius: 4px;
        font-size: 11px;
        color: rgb(255 255 255 / .88);
    }

    .sd-part:not(.lift) .sd-letter:not(.slim) {
        display: block;
    }

    .sd-part.now,
    .sd-part.lift {
        color: #0c1118;
    }

    .sd-part.lift {
        top: -5px;
        bottom: -4px;
        min-width: 16px;
        border-radius: 5px;
    }

    .sd-tip {
        bottom: 30px;
    }

    .sd-head {
        height: 26px;
    }
}

@media (min-width: 900px) and (max-width: 1199.98px) {
    .sd {
        gap: 24px;
    }

    .sd-roll {
        font-size: 12px;
    }
}
</style>
