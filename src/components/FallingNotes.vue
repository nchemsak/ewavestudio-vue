<!-- src/components/FallingNotes.vue
     The Melody Maker's screen as falling notes (item 99, look C of three, a switch beside B's): the
     bar stood on its end over the piano, each note in its key's column, and while playing it comes
     down so that a note reaches its key as it sounds. A chunk of its own. Only the group's transform
     changes with the playhead, set by hand, so nothing is drawn again by Vue 30 times a second. With
     prefers-reduced-motion it stands still (`view.line`), and the note playing glows. Over the bar's end
     is the next one: the same again, or in a song the next pattern's (`next`, item 116). -->
<template>
    <svg class="mm-fall" :viewBox="`0 0 ${width} ${H}`" preserveAspectRatio="none" aria-hidden="true">
        <rect v-for="l in lanes" :key="l.x" :x="l.x" y="0" :width="l.w" :height="H" class="fall-lane" :class="l.kind" />
        <g ref="moving">
            <line v-for="b in 8" :key="'b' + b" x1="0" :x2="width" :y1="H - (b - 1) * 4 * U" :y2="H - (b - 1) * 4 * U" class="fall-beat" :class="{ bar: b === 5 }" />
            <rect v-for="n in ghosts" :key="n.key" :x="n.x" :y="n.y" :width="n.w" :height="n.h" rx="6" ry="2.5" class="mm-ghost" />
            <rect v-for="n in notes" :key="n.key" :x="n.x" :y="n.y" :width="n.w" :height="n.h" rx="6" ry="2.5" class="fall-note"
                :class="{ 'is-playing': n.hit === playing }" :style="{ color: n.colour }" />
        </g>
    </svg>
</template>

<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue';
import type { PlayView } from '../composables/usePlayhead';
import { padHue } from '../lib/padColour';
import { foldTo, midiOf, pianoColumn, type RollNote, type RollSeg } from '../lib/melody/roll';

const props = defineProps<{
    segs: readonly RollSeg[];     // the hits of the bar at the keys (roll.ts, useBarShown.ts)
    next?: readonly RollSeg[] | null; // the bar after this one, where it's another pattern
    ghost: readonly RollNote[];   // what an arpeggio would write
    low: number;                  // the piano's lowest C (MIDI)
    octaves: number;
    scale: readonly boolean[];    // the scale's notes, from C
    root: number;                 // the key's, 0 = C
    swing?: number;
    playing: string | null;       // the hit the playhead is in
    view?: PlayView | null;
}>();

const U = 10; // a step's height
const H = 16 * U;
const width = computed(() => props.octaves * 700);
const column = (hz: number) => pianoColumn(foldTo(Math.round(midiOf(hz)), props.low, props.octaves * 12) - props.low);

const lanes = computed(() => Array.from({ length: props.octaves * 12 }, (_, i) => {
    const c = pianoColumn(i), pc = i % 12;
    return { x: c.x * 100, w: c.w * 100, kind: pc === props.root ? 'root' : props.scale[pc] ? 'in' : c.black ? 'black' : '' };
}).sort((a, b) => b.w - a.w)); // the black keys' lanes over the white ones'

// A note from `start` to `end` (steps from the bar's start), in the bar standing over the piano and in the
// next one, which follows it down; one that rings past the bar's end is still sounding as it starts again
const box = (hz: number, start: number, end: number) => { const c = column(hz); return { x: c.x * 100 + 8, w: c.w * 100 - 16, y: H - end * U + 0.6, h: Math.max(2, (end - start) * U - 1.2) }; };
const drawn = (s: RollSeg, by: number, upTo = Infinity) => ({
    key: `${s.i}:${s.k}:${by}`, hit: by === 16 ? '' : `${s.i}:${s.k}`, colour: `hsl(${padHue(s.hz)} 90% 62%)`, ...box(s.hz, s.start + by, Math.min(s.end + by, upTo)),
});
const notes = computed(() => {
    const now = props.segs, next = props.next;
    if (!next) return now.flatMap((s) => (s.end > 16 ? [-16, 0, 16] : [0, 16]).map((by) => drawn(s, by)));
    const cut = 16 + Math.min(16, ...next.map((s) => s.start)); // (the next pattern's first hit cuts this one's last)
    return [...now.flatMap((s) => (s.end > 16 ? [-16, 0] : [0]).map((by) => drawn(s, by, cut))), ...next.map((s) => drawn(s, 16))];
});
const ghosts = computed(() => props.ghost.flatMap((g) => [0, 16].map((by) => {
    const at = g.i + (g.i % 2 ? props.swing ?? 0 : 0) + by;
    return { key: `g${g.i}:${by}`, ...box(g.hz, at, at + 1) };
})));

const moving = ref<SVGGElement | null>(null);
watchEffect(() => {
    const at = props.view?.line ? props.view.pos ?? 0 : 0;
    moving.value?.setAttribute('transform', `translate(0 ${(at * U).toFixed(1)})`);
}, { flush: 'post' });
</script>

<style scoped>
/* Over the piano's keys, whose box has 6 px at its sides (MelodyMaker.vue's .mm-kb) */
.mm-fall {
    position: absolute;
    inset: 0 6px;
    width: calc(100% - 12px);
    height: 100%;
}
.fall-lane { fill: var(--mm-lcd-ink); fill-opacity: 0.015; }
.fall-lane.black { fill: #000; fill-opacity: 0.16; }
.theme-sunrise .fall-lane.black { fill-opacity: 0.045; }
.fall-lane.in { fill-opacity: 0.07; }
.fall-lane.root { fill: var(--hw-led); fill-opacity: 0.16; }
.fall-beat { stroke: var(--mm-lcd-ink); stroke-opacity: 0.14; vector-effect: non-scaling-stroke; }
.fall-beat.bar { stroke-opacity: 0.5; }
.fall-note { fill: currentColor; fill-opacity: 0.85; }
.fall-note.is-playing { fill-opacity: 1; stroke: #fff; stroke-width: 1.5; vector-effect: non-scaling-stroke; }
.mm-ghost { fill: none; stroke: var(--mm-lcd-ink); stroke-opacity: 0.75; stroke-dasharray: 2 2; vector-effect: non-scaling-stroke; }
</style>
