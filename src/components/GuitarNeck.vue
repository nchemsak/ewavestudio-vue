<!-- src/components/GuitarNeck.vue -->
<!-- The guitar helper's neck (item 98, look B of three mockups), lying down as tablature has it: the
     thickest string along the bottom, the neck's end at the left (at the right for a left-handed one).
     Chords: a dot for each finger, numbered (1 the pointer), which slides to where it goes next; a dashed
     ring there meanwhile, whole on the last beats; a circle for an open string, a cross for one that isn't
     played, which is dimmed from end to end (item 118). Under it the frets' own numbers, behind a capo too, those
     with a dot on a guitar brighter. The capo as a capo. Play along (item 111; until then Solo, twelve frets of every note that
     fits): the four frets where the hand stays, five notes that always fit, the chord's own green and
     larger, a little house on the key's. GuitarHelper.vue has the rest. -->
<template>
    <div ref="host" class="gn">
        <svg class="gn-svg" :class="{ still }" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="label">
            <text v-for="f in numbered" :key="`n${f}`" :x="mid(f)" :y="H - 5" :style="{ fontSize: `${letters}px` }" class="gn-fretno" :class="{ mark: DOTS.includes(f + behind) }">{{ f + behind }}</text>
            <!-- The wood -->
            <rect v-if="hand" x="0" y="6" :width="W" height="308" rx="16" class="gn-board" />
            <rect v-else :x="left ? z - 30 : 0" y="6" :width="(left ? W - z : a) + 30" height="308" rx="24" :class="capo ? 'gn-board' : 'gn-head'" />
            <rect :x="a" y="6" :width="z - a" height="308" class="gn-board" />
            <rect :x="a" y="6" :width="z - a" height="22" class="gn-shine" />
            <circle v-for="(d, i) in marks" :key="`d${i}`" :cx="mid(d[0])" :cy="d[1]" r="10" class="gn-mark" :class="{ faint: hand }" />
            <rect v-for="f in frets" :key="`f${f}`" :x="x(f) - 3" y="6" width="6" height="308" class="gn-fret" />
            <rect v-if="!hand && !capo" :x="x(0) - 6" y="3" width="12" height="314" rx="2" class="gn-nut" />
            <g v-for="i in 6" :key="`s${i}`" class="gn-str" :class="{ out: !hand && shape?.frets[i - 1] === null }">
                <rect x="0" :y="y(i - 1) + 2" :width="W" :height="thick(i - 1)" class="gn-shade" />
                <rect x="0" :y="y(i - 1) - thick(i - 1) / 2" :width="W" :height="thick(i - 1)" class="gn-string" :class="{ wound: i < 4 }" />
            </g>
            <g v-if="capo && !hand" class="gn-capo"><rect :x="x(0) - 16" y="0" width="32" height="320" rx="14" /><rect :x="x(0) - 7" y="14" width="5" height="292" rx="2" /></g>

            <!-- Play along: any of these, in any order -->
            <template v-if="hand">
                <g v-for="n in hand.notes" :key="`${n.string}-${n.fret}`" class="gn-note" :class="{ chord: n.chord }" :transform="`translate(${mid(n.fret)} ${y(n.string)})`">
                    <circle :r="n.chord ? 22 : 15" />
                    <path v-if="n.home" d="M-10 10V-1L0-10.500 10-1V10z" />
                </g>
            </template>
            <!-- Chords: the strings left open or out, where each finger goes next, and the fingers -->
            <template v-else-if="shape">
                <template v-for="(f, i) in shape.frets" :key="`o${i}`">
                    <circle v-if="f === 0" :cx="mid(0)" :cy="y(i)" r="10" class="gn-open" />
                    <path v-else-if="f == null" :d="`M${mid(0) - 8} ${y(i) - 8}l16 16m0 -16l-16 16`" class="gn-out" />
                </template>
                <g v-for="p in ghosts" :key="`g${p.k}`" class="gn-ghost" :class="{ soon }">
                    <rect :x="p.x - 5" :y="p.y - 5" width="66" :height="p.h + 10" rx="26" />
                    <text v-if="!p.under" :x="p.x + 28" :y="p.y + p.h / 2 + number * .34" :style="{ fontSize: `${number}px` }" text-anchor="middle">{{ p.k }}</text>
                </g>
                <g v-for="p in fingers" :key="`k${p.k}`" class="gn-finger" :style="{ transform: `translate(${p.x}px, ${p.y}px)`, opacity: p.on ? 1 : 0 }">
                    <rect width="56" :height="p.h" rx="21" class="gn-dot" />
                    <text x="28" :y="p.h / 2 + number * .34" :style="{ fontSize: `${number}px` }" class="gn-num">{{ p.k }}</text>
                </g>
            </template>
        </svg>
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { shapeWords, type GuitarShape, type HandPlace } from '../lib/guitar';

const props = defineProps<{
    shape: GuitarShape | null;  // the chord now
    next: GuitarShape | null;   // the one after it
    soon: boolean;              // on its last beats
    hand: HandPlace | null;     // Play along's place on the neck; null: Chords
    names: readonly string[];   // the notes' names in this key, C first
    to: number;                 // how many frets it shows
    capo: number;               // the capo's fret (0: none)
    left: boolean;
    name: string;               // the chord's, for a screen reader
}>();

const named = (on: (n: HandPlace['notes'][number]) => boolean) => [...new Set(props.hand!.notes.filter(on).map((n) => n.pc))].map((pc) => props.names[pc]!.replace('#', '♯').replace(/b$/, '♭')).join(', ');
const label = computed(() => (props.hand ? `Frets ${props.hand.from} to ${props.hand.to}: ${named(() => true)}. Best over ${props.name}: ${named((n) => n.chord) || 'any of them'}`
    : props.shape ? `${props.name}: the strings from the lowest, ${shapeWords(props.shape)}${props.capo ? `, counted from the capo on fret ${props.capo}` : ''}` : props.name));

// As wide as the room it has, 320 units high and the numbers' line under it, so the drawing is never stretched; on a
// small neck all its numbers are larger beside it, so they're never under 11 px. As it opens, or its window is pulled
// larger, the fingers are at their places at once (`still`): they only slide from chord to chord
const host = ref<HTMLElement | null>(null);
const W = ref(1200), letters = ref(26), still = ref(true);
const H = computed(() => 326 + letters.value), number = computed(() => Math.max(32, letters.value)); // (a finger's)
let frame = 0;
let watcher: ResizeObserver | undefined;
function measure() {
    const r = host.value?.getBoundingClientRect();
    if (!r?.width || !r.height) return;
    letters.value = Math.round(Math.max(26, (326 * 11) / Math.max(40, r.height - 11)));
    W.value = Math.round(Math.min(2300, Math.max(760, (H.value * r.width) / r.height)));
    still.value = true;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => { still.value = false; }); });
}
onMounted(() => {
    measure();
    if (typeof ResizeObserver !== 'undefined' && host.value) (watcher = new ResizeObserver(measure)).observe(host.value);
});
onBeforeUnmount(() => { watcher?.disconnect(); cancelAnimationFrame(frame); });

// Where a fret and a string are: the frets closer together up the neck, as on a guitar
const away = (f: number) => 1 - 2 ** (-f / 12);
const first = computed(() => (props.hand ? props.hand.from - 1 : 0)), last = computed(() => props.hand?.to ?? props.to); // (the first fret's bar, and the last)
function x(f: number) {
    const lead = props.hand ? 16 : 104, v = lead + ((away(f) - away(first.value)) / (away(last.value) - away(first.value))) * (W.value - lead - 12);
    return props.left ? W.value - v : v;
}
const mid = (f: number) => (f === 0 ? (props.left ? W.value - 60 : 60) : (x(f - 1) + x(f)) / 2);
const y = (string: number) => 278 - string * 47.2;
const thick = (string: number) => 4.4 - string * 0.55;
const a = computed(() => Math.min(x(first.value), x(last.value)));
const z = computed(() => Math.max(x(first.value), x(last.value)));
const frets = computed(() => Array.from({ length: last.value - first.value + (props.hand ? 1 : 0) }, (_, i) => first.value + i + (props.hand ? 0 : 1)));
const numbered = computed(() => Array.from({ length: last.value - first.value }, (_, i) => first.value + i + 1));
// The dots every neck has, and the frets' numbers, at their own frets behind a capo too (a chord's are counted from it)
const DOTS = [3, 5, 7, 9, 12, 15], behind = computed(() => (props.hand ? 0 : props.capo));
const marks = computed(() => DOTS.flatMap((d): [number, number][] => {
    const f = d - behind.value;
    return f <= first.value || f > last.value ? [] : d === 12 ? [[f, 113], [f, 207]] : [[f, 160]];
}));

// A finger: one string, or several (a barre)
type Finger = { k: number; x: number; y: number; h: number };
function fingerAt(s: GuitarShape | null, k: number): Finger | null {
    const on = s ? s.fingers.flatMap((g, i) => (g === k ? [i] : [])) : [];
    if (!s || !on.length) return null;
    const top = y(on[on.length - 1]!);
    return { k, x: mid(s.frets[on[0]!]!) - 28, y: top - 21, h: y(on[0]!) - top + 42 };
}
// (its number left out where a finger is on it now: it peeped out from under)
const ghosts = computed(() => [1, 2, 3, 4].flatMap((k) => {
    const at = fingerAt(props.next, k);
    if (!at) return [];
    const middle = at.y + at.h / 2;
    return [{ ...at, under: fingers.value.some((f) => f.on && f.x === at.x && Math.abs(f.y + f.h / 2 - middle) < f.h / 2 + 12) }];
}));
// A finger that lifts fades where it was, and comes back from there
const were: Record<number, Finger> = {};
const fingers = computed(() => [1, 2, 3, 4].map((k) => {
    const at = fingerAt(props.shape, k);
    if (at) were[k] = at;
    return { ...(at ?? were[k] ?? fingerAt(props.next, k) ?? { k, x: mid(1) - 28, y: y(3) - 21, h: 42 }), on: !!at };
}));
</script>

<style scoped>
.gn { width: 100%; height: 100%; min-height: 0; }
.gn-svg { display: block; width: 100%; height: 100%; font-family: var(--pt-font); }
.gn-fretno { fill: var(--pt-muted); font-weight: 600; text-anchor: middle; }
.gn-fretno.mark { fill: var(--pt-text); font-weight: 800; }
.gn-head { fill: #6b3a1d; }
.gn-board { fill: #3b2117; }
.gn-shine { fill: #fff; opacity: .05; }
.gn-mark { fill: #e9dcc0; opacity: .5; }
.gn-mark.faint { opacity: .18; } /* (among Play along's notes they looked like more of them) */
.gn-fret { fill: #b9b4a8; }
.gn-nut { fill: #f3ead6; }
.gn-shade { fill: #000; opacity: .28; }
.gn-string { fill: #ddd8cc; }
.gn-string.wound { fill: #c9a46a; }
/* One that isn't played: dimmed from end to end, its × in full */
.gn-str { transition: opacity .2s; }
.gn-str.out { opacity: .22; }
.gn-capo rect { fill: #17171a; }
.gn-capo rect + rect { fill: #5a5a62; }
/* Sunrise's is a lighter wood */
.theme-sunrise .gn-head { fill: #c98b4b; }
.theme-sunrise .gn-board { fill: #8a5a34; }
.theme-sunrise .gn-string { fill: #fff8e6; }

/* What to do: the LEDs' green on wood, in every theme */
.gn-open { fill: none; stroke: #fff4dc; stroke-width: 4; }
.gn-out { fill: none; stroke: #fff4dc; stroke-width: 4; opacity: .85; }
.gn-dot, .gn-note.chord circle { fill: #9be3b4; }
.gn-num { fill: #0f1a13; font-weight: 800; text-anchor: middle; }
.gn-note circle { fill: #d3c4ab; }
.gn-note path { fill: #0f1a13; }
.gn-finger { transition: transform .28s cubic-bezier(.3, .8, .3, 1), opacity .2s; }
.gn-ghost rect { fill: none; stroke: #fff4dc; stroke-width: 3; stroke-dasharray: 7 6; opacity: .5; }
.gn-ghost text { fill: #fff4dc; font-weight: 700; opacity: .55; }
.gn-ghost.soon rect { opacity: 1; stroke-dasharray: none; }
.gn-ghost.soon text { opacity: 1; }

@media (prefers-reduced-motion: reduce) {
    .gn-finger, .gn-str { transition: none; }
}
.still :is(.gn-finger, .gn-str) { transition: none; }
</style>
