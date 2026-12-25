<!-- src/components/PartBoxes.vue -->
<!-- The four boxes under the pads in the Full view from 1200 px (the plan's item 83; F and H of its
     mockups, with G's key): Song, Compose, Sound and Pedals, each with a live picture of its part.
     One part is open under them, joined to its box, and a cord runs from the pads to it: a click on
     another box moves the plug over and opens that part. They're the tabs the narrower Full view
     has (DrumSequencer's PANEL_TABS), made big.
     The cables are on the backs (CableBacks.vue): "See the back", on the open box, turns its part
     round; All cables, at the gap's right end where the cord never comes, turns all four round at
     once. A box itself only ever shows its part's front (item 85): the open one, clicked again,
     brings it into sight. docs/cables.md. -->
<template>
    <div ref="root" class="parts" :class="{ away: turned === 'all', back: turned === 'part' }">
        <div class="parts-boxes" role="tablist" aria-label="Parts" :inert="turned === 'all'" @keydown="onKeydown">
            <button v-for="(p, i) in parts" :id="`part-${p.id}`" :key="p.id" type="button" role="tab" class="parts-box"
                :class="{ on: p.id === open }" :style="{ '--i': i }" :aria-selected="p.id === open ? 'true' : 'false'"
                :aria-controls="p.panel" :tabindex="p.id === open ? 0 : -1"
                :title="p.id === open ? undefined : `Open ${p.name}`" @click="emit('open', p.id)">
                <i class="parts-jack" :data-part="p.id" aria-hidden="true"></i>
                <span class="parts-screen" aria-hidden="true">
                    <span v-if="p.id === 'song'" class="parts-chain"><i v-for="(c, k) in cells" :key="k" :style="c.style"
                        :class="{ now: c.now, empty: c.empty }">{{ c.name }}</i></span>
                    <svg v-else-if="p.id === 'compose'" viewBox="0 0 98 40">
                        <rect v-for="(k, n) in WHITES" :key="k" :x="n * 14 + 0.5" y="0" width="13" height="40" rx="2" :class="k === keyRoot ? 'key-on' : 'key-white'" />
                        <rect v-for="(x, k) in BLACKS" :key="k" :x="x" y="0" width="8" height="25" rx="1.5" :class="k === keyRoot ? 'key-on' : 'key-black'" />
                    </svg>
                    <svg v-else-if="p.id === 'sound'" viewBox="0 0 120 40" preserveAspectRatio="none" :data-machine="machine.id"><path :ref="(el) => { wave = el as SVGPathElement | null; }" class="parts-wave" d="M0 20 H120" /></svg>
                    <span v-else class="parts-pedals"><i v-for="f in pedals" :key="f.id" :class="[f.id, { lit: f.on }]"></i></span>
                </span>
                <span class="parts-words"><b>{{ p.name }}</b><small v-if="p.id !== open">{{ p.says }}</small></span>
            </button>
        </div>

        <!-- Turns the open part round: on its box, but a button of its own, not in the box's -->
        <button v-show="turned !== 'all'" ref="turnKey" type="button" class="hw-cap hw-cap-sm parts-turn" :style="{ '--at': openAt }" :aria-label="turnTitle"
            :title="turnTitle" @click="emit('turn')"><svg viewBox="0 0 20 14" aria-hidden="true"><path
                d="M16.5 5.2C15.4 3.3 12.9 2 10 2 5.9 2 2.5 4.2 2.5 7S5.9 12 10 12c1.4 0 2.7-.3 3.8-.7" /><path d="M17.4 1.5v4h-4" /></svg>See the {{ cables === 'part' ? 'front' : 'back' }}</button>

        <button type="button" class="hw-cap hw-led-left parts-all" :class="{ 'hw-down': cables === 'all' }" :aria-pressed="cables === 'all' ? 'true' : 'false'"
            :title="cables === 'all' ? 'Turn them back' : 'Turn all four round: every cable at once'" @click="emit('all')">All cables</button>

        <svg class="parts-cords" :width="size.w" :height="size.h" aria-hidden="true">
            <CordShape v-for="(c, i) in cords" :key="c.id" :d="paths[i] ?? ''" :r="backs[i] ?? ''" :colour="c.colour" :width="c.width" :plugs="plugs[i]" />
        </svg>
        <CordLights ref="lights" class="parts-cords" :cords="cords" :width="size.w" :height="size.h" />
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';
import CordLights from './CordLights.vue';
import CordShape from './CordShape.vue';
import { useCords } from '../composables/useCords';
import { chainCells, SLOT_NAMES, slotColour, type Chain } from '../lib/patterns/slots';
import { everyViewFrame, wakeViews, watchOnScreen, type OnScreen } from '../lib/viewClock';
import type { CablesView, PartId } from '../lib/cables';

const props = defineProps<{
    open: PartId;
    /** The backs asked for, and the ones the pieces show (they follow a moment later) */
    cables: CablesView;
    turned: CablesView;
    chain: Chain;
    cell: number;           // the chain's cell playing (−1: none)
    songBars: number;       // the chain's bars; 0 while Chain is off
    keyRoot: string;        // A
    keyName: string;        // A minor
    machine: { id: string; name: string };  // the instrument on the pads
    sound: string;          // its Sound preset's name
    pedals: { id: string; name: string; on: boolean }[];
    /** The sound's: the instrument's level now, and whether anything sounds */
    level: () => number;
    active: () => boolean;
    /** Refs, so a step doesn't redraw the boxes: the light on the cord follows them */
    clock: { step: Ref<number>; playing: Ref<boolean> };
}>();
const emit = defineEmits<{ (e: 'open', part: PartId): void; (e: 'turn'): void; (e: 'all'): void }>();

// THE BOXES START
const cells = computed(() => {
    // (with nothing in the chain, the one pattern playing over and over)
    const used = chainCells(props.chain).length > 0;
    return props.chain.map((c, i) => {
        const slot = used ? c : i ? null : 0;
        return { name: slot == null ? '' : SLOT_NAMES[slot], style: slotColour(slot), now: i === props.cell, empty: slot == null };
    });
});
const parts = computed<{ id: PartId; name: string; says: string; panel: string }[]>(() => {
    const on = props.pedals.filter((f) => f.on).map((f) => f.name);
    return [
        { id: 'song', name: 'Song', says: props.songBars ? `Mixer · ${props.songBars} bars` : 'Mixer and patterns', panel: 'song-panel' },
        { id: 'compose', name: 'Compose', says: props.keyName, panel: 'compose-panel' },
        { id: 'sound', name: 'Sound', says: `${props.machine.name} · ${props.sound}`, panel: 'sound-panel' },
        { id: 'fx', name: 'Pedals', says: on.length ? `${on.join(', ')} on` : 'All off', panel: 'effects-panel' },
    ];
});
const openAt = computed(() => parts.value.findIndex((p) => p.id === props.open));
const turnTitle = computed(() => `See the ${props.cables === 'part' ? 'front' : 'back'} of ${parts.value[openAt.value]?.name}`);

// Left/Right, Home and End move between the boxes, as in any tab list
function onKeydown(e: KeyboardEvent) {
    const n = parts.value.length, at = openAt.value;
    const next = e.key === 'ArrowRight' ? (at + 1) % n : e.key === 'ArrowLeft' ? (at + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    emit('open', parts.value[next].id);
    nextTick(() => document.getElementById(`part-${parts.value[next].id}`)?.focus());
}
const turnKey = ref<HTMLButtonElement | null>(null);
defineExpose({ focusTurnKey: () => turnKey.value?.focus({ preventScroll: true }) });

// Compose's picture: an octave, the key's note lit
const WHITES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const BLACKS: Record<string, number> = { 'C#': 10, Eb: 24, 'F#': 52, Ab: 66, Bb: 80 };

// Sound's: a wave as tall as the instrument is loud now
let wave: SVGPathElement | null = null;
let phase = 0, loud = 0;
let screen: OnScreen | null = null;
function drawWave(_now: number, dt: number) {
    if (screen && !screen.on()) return false;
    const on = props.active();
    loud += ((on ? Math.min(1, props.level() * 1.25) : 0) - loud) * Math.min(1, dt / 90);
    phase += dt * 0.009;
    const tall = 3 + loud * 15;
    let d = '';
    for (let x = 0; x <= 120; x += 4) d += `${d ? 'L' : 'M'}${x} ${(20 - tall * Math.sin(x / 9 + phase) * (0.62 + 0.38 * Math.sin(x / 21 - phase * 0.6))).toFixed(1)}`;
    wave?.setAttribute('d', d);
    return on || loud > 0.01;
}
// THE BOXES END

// THE CORD START
// From under the pads' middle to the open box, across the gap over the boxes (the root's padding)
const root = ref<HTMLElement | null>(null), lights = ref<InstanceType<typeof CordLights> | null>(null);
const size = ref({ w: 0, h: 0 });
const { cords, paths, backs, plugs, set, run, push } = useCords(lights);
// (a low window's gap is lower: smaller plugs on a thinner cord, which hangs less)
const TALL = { plug: 0.82, width: 9.5, reach: [24, 22], sag: [6, 8] }, LOW = { plug: 0.62, width: 7.5, reach: [9, 13], sag: [3, 4] };
function lay(move = false) {
    const o = root.value?.getBoundingClientRect(), jack = root.value?.querySelector(`.parts-jack[data-part="${props.open}"]`)?.getBoundingClientRect();
    if (!o || !jack?.width) return set([]);
    size.value = { w: Math.round(o.width), h: Math.round(o.height) };
    const from = { x: o.width / 2, y: 0 }, to = { x: jack.left + jack.width / 2 - o.left, y: jack.top - o.top };
    const k = to.y < 70 ? LOW : TALL, out = 30 * k.plug; // (a plug is 30 long)
    set([{
        id: 'open', colour: 'var(--hw-led)', width: k.width,
        a: { x: from.x, y: from.y + out, dx: 0, dy: 1 }, b: { x: to.x, y: to.y - out, dx: 0, dy: -1 },
        hang: { reach: k.reach[0] + k.reach[1] * Math.min(1, Math.abs(from.x - to.x) / 420), sagA: k.sag[0], sagB: k.sag[1] },
        plugs: [{ kind: 'side', ...from, turn: 90, size: k.plug }, { kind: 'side', ...to, turn: 270, size: k.plug }],
    }], move);
}
watch(() => props.open, () => nextTick(() => lay(true)));
// (measured flat: a box on its side has no width, and turned away it's hidden)
watch(() => props.turned, (to, was) => { if (was === 'all' && to !== 'all') setTimeout(() => lay(), 700); });
// A light on every beat, and a push as Play starts
watch(() => (props.clock.playing.value ? props.clock.step.value : -1), (s, was) => {
    if (s < 0 || props.turned === 'all') return;
    if (was === -1) push('open', 60, 60);
    if (s % 4 === 0) run('open');
});
watch(() => props.clock.playing.value, () => wakeViews());
// THE CORD END

let ro: ResizeObserver | null = null, stop = () => { };
onMounted(() => {
    lay();
    if (root.value) {
        ro = new ResizeObserver(() => { if (props.turned !== 'all') lay(); });
        ro.observe(root.value, { box: 'border-box' }); // (the gap is its padding)
        screen = watchOnScreen(root.value);
    }
    stop = everyViewFrame(drawWave);
});
onBeforeUnmount(() => { ro?.disconnect(); screen?.stop(); stop(); });
</script>

<style scoped>
.parts {
    --gap: 16px;
    position: relative;
    padding-top: var(--parts-gap); /* the gap the cord hangs in (DrumSequencer's .ds-grid) */
}

.parts-boxes {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--gap);
}

.parts-box {
    position: relative;
    display: grid;
    grid-template-columns: 124px minmax(0, 1fr);
    align-items: center;
    gap: 14px;
    padding: 14px 16px 12px;
    border: 1px solid var(--piece-edge);
    border-radius: 16px;
    background: var(--piece-body);
    box-shadow: inset 0 1px 0 var(--piece-hi), 0 2px 0 rgb(0 0 0 / .55), 0 10px 20px rgb(0 0 0 / .38);
    color: var(--pt-text);
    text-align: left;
    cursor: pointer;
}

.parts-box:not(.on):hover {
    translate: 0 -2px;
}

/* These two are on the page itself, which is lavender in Synthwave, where the accent's ring was lost
   (item 86): a white one in a dark line, which shows on any */
.parts-box:focus-visible,
.parts-box.on:focus-visible,
.parts-all:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 0;
    box-shadow: 0 0 0 4px #1b1231, 0 10px 20px rgb(0 0 0 / .38);
}

/* The open one joins its part below: no bottom edge, its body going on over the 12 px between them */
.parts-box.on {
    border-radius: 16px 16px 0 0;
    box-shadow: inset 0 1px 0 var(--piece-hi), 0 -2px 18px color-mix(in oklab, var(--hw-led), transparent 86%);
}

.parts-box.on::after {
    content: "";
    position: absolute;
    left: -1px;
    right: -1px;
    top: 100%;
    height: 17px;
    border-inline: 1px solid var(--piece-edge);
    background: var(--pt-surface-2);
    z-index: 1;
}

/* While its back shows, the box is the back's metal too (it changes as the part is edge on) */
.parts-box > * {
    position: relative;
    z-index: 3;
}

.parts-box.on::before {
    content: "";
    position: absolute;
    inset: -1px -1px -18px;
    border: 1px solid rgb(255 255 255 / .12);
    border-bottom: 0;
    border-radius: 16px 16px 0 0;
    background: linear-gradient(180deg, color-mix(in oklab, var(--back-metal), white 9%), color-mix(in oklab, var(--back-metal), white 6%));
    opacity: 0;
    transition: opacity .08s .2s;
    z-index: 2;
}

.back .parts-box.on::before {
    opacity: 1;
}

.parts-words {
    display: grid;
    gap: 7px;
    min-width: 0;
}

.parts-words b {
    font: 700 17px/1 var(--pt-font);
    letter-spacing: .1em;
    text-transform: uppercase;
}

.parts-words small {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font: 700 11px/1.25 var(--pt-font);
    opacity: .72;
}

/* (its key is under its name, where the others say what they hold) */
.parts-box.on .parts-words {
    align-self: start;
    margin-top: 3px;
}

.parts-box.on b {
    color: var(--hw-led);
    text-shadow: 0 0 10px color-mix(in oklab, var(--hw-led), transparent 45%);
}

/* The two keys. "See the back": on the open box, whose number `--at` is, beside its picture */
.parts-turn {
    position: absolute;
    left: calc(var(--at) * (100% + var(--gap)) / 4 + 155px);
    bottom: 14px;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 25px;
    padding: 0 10px 0 8px;
    border-radius: 7px;
    font: 700 11.5px/1 var(--pt-font);
    white-space: nowrap;
    z-index: 4;
}

.parts-turn svg {
    width: 17px;
    height: 12px;
}

.parts-turn path {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
}

.parts-all {
    position: absolute;
    top: 30px;
    right: 0;
    display: inline-flex;
    align-items: center;
    gap: 9px;
    height: 36px;
    padding: 0 16px 0 15px;
    border-radius: 9px;
    font: 700 13px var(--pt-font);
    z-index: 4;
}

/* In a low window's gap (DrumSequencer's --parts-gap) */
@media (max-height: 719.98px) {
    .parts-all {
        top: 7px;
        height: 34px;
    }
}

/* A narrower box: its key keeps clear of its edge */
@media (max-width: 1320px) {
    .parts { --gap: 12px; }

    .parts-box {
        gap: 10px;
        padding-inline: 12px;
    }

    .parts-turn {
        left: calc(var(--at) * (100% + var(--gap)) / 4 + 147px);
        gap: 5px;
        padding: 0 8px 0 7px;
        font-size: 11px;
    }
}

/* All four turn away for the backs (CableBacks' four plates turn in), and the cord goes */
[data-turning] .parts-box {
    transform: perspective(2400px) rotateY(0deg);
    -webkit-backface-visibility: hidden;
    backface-visibility: hidden;
    transition: transform .46s cubic-bezier(.45, .05, .3, 1) calc(var(--i) * 65ms), visibility 0s;
}

[data-turning] .away .parts-box {
    transform: perspective(2400px) rotateY(180deg);
    visibility: hidden;
    transition: transform .46s cubic-bezier(.45, .05, .3, 1) calc(var(--i) * 65ms), visibility 0s .72s;
}

.parts-cords {
    position: absolute;
    top: 0;
    left: 0;
    overflow: visible;
    pointer-events: none;
    transition: opacity .15s .5s;
    z-index: 5;
}

.away .parts-cords {
    opacity: 0;
    transition: opacity .12s;
}

/* A socket on the box's top edge: its nut, seen from the side */
.parts-box > .parts-jack {
    position: absolute;
    left: 50%;
    top: -7px;
    width: 26px;
    height: 7px;
    margin-left: -13px;
    border-radius: 3px 3px 0 0;
    background: linear-gradient(90deg, #5d6270, #e6e9f0 40%, #9aa0ae 60%, #4b4f5c);
    box-shadow: 0 -1px 0 rgb(0 0 0 / .4);
}

/* THE PICTURES START */
.parts-screen {
    display: grid;
    place-items: stretch;
    height: 54px;
    padding: 7px;
    border-radius: 8px;
    background: #0f141b;
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .07), inset 0 2px 10px rgb(0 0 0 / .6);
}

.parts-screen svg {
    width: 100%;
    height: 40px;
}

.key-white { fill: #e8e6ef; }
.key-black { fill: #0c0a12; stroke: #3a3644; }
.key-on { fill: var(--hw-led); }

.parts-wave {
    fill: none;
    stroke: var(--mc);
    stroke-width: 2.2;
    vector-effect: non-scaling-stroke;
    filter: drop-shadow(0 0 4px var(--mc));
}

.parts-chain {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 2px;
}

.parts-chain i {
    display: grid;
    place-items: center;
    border-radius: 2.5px;
    font: 700 10px/1 var(--pt-font);
    color: rgb(0 0 0 / .8);
    background: color-mix(in oklab, var(--slot, #555), #0f141b 22%);
}

.parts-chain i.empty { background: rgb(255 255 255 / .07); }
.parts-chain i.now { outline: 1.5px solid #fff; background: var(--slot); }

.parts-pedals {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 6px;
}

.parts-pedals i {
    position: relative;
    border-radius: 4px;
    background: var(--pc);
    opacity: .6;
    box-shadow: inset 0 -9px 0 rgb(0 0 0 / .28);
}

.parts-pedals i::before {
    content: "";
    position: absolute;
    top: 5px;
    left: 50%;
    width: 6px;
    height: 6px;
    margin-left: -3px;
    border-radius: 50%;
    background: #4a1016;
}

.parts-pedals i.lit { opacity: 1; }
.parts-pedals i.lit::before { background: #ff4545; box-shadow: 0 0 6px 1px #ff4545; }
.parts-pedals .delay { --pc: #f2857c; }
.parts-pedals .drive { --pc: #ecc561; }
.parts-pedals .reverb { --pc: #b9a2e4; }
.parts-pedals .tape { --pc: #6cc9bd; }
/* THE PICTURES END */

@media (prefers-reduced-motion: reduce) {
    .parts-box, .parts-box::before, .parts-cords { transition: none !important; }
    .parts-box:not(.on):hover { translate: none; }
}
</style>
