<!-- src/components/simple/LfoTiles.vue -->
<!-- What the LFO moves (the plan's item 97, look A of two): the Simple view's Mod page has the five
     things it can move side by side in the patch bay's place, each with a dial of the setting it moves.
     A tap picks one; the one it moves is ringed in the LFO's amber, the swing an arc round its dial and
     a dot riding it. (Item 72's "Moves" box had the one dial, under the knobs, and a cable picked it.)
     The dials are pictures: the real knobs are on the Synth's Sound page. Reads `lfoView` (30 times a
     second while something plays), like the Full view's indicators. -->
<template>
    <div class="lt">
        <span class="lt-cap" aria-hidden="true">What it moves: tap one</span>
        <div class="lt-tiles" role="radiogroup" aria-label="LFO Target">
            <button v-for="t in tiles" :key="t.value" type="button" class="lt-tile" :class="{ on: t.on, idle: t.idle }" role="radio" :data-target="t.value"
                :aria-checked="t.on ? 'true' : 'false'" :aria-label="t.aria" :title="t.title" :disabled="!enabled" @click="emit('pick', t.value)">
                <b>{{ t.info.name }}</b>
                <svg viewBox="0 0 100 92" aria-hidden="true">
                    <path :d="arc(0, 1)" class="trk" />
                    <path v-if="t.range" :d="arc(t.range[0], t.range[1])" class="swing" />
                    <circle cx="50" cy="50" r="28" class="cap" />
                    <line :x1="pt(t.at, 25).x" :y1="pt(t.at, 25).y" :x2="pt(t.at, 13).x" :y2="pt(t.at, 13).y" class="ptr" />
                    <circle v-if="t.range" :cx="pt(t.now, 41).x" :cy="pt(t.now, 41).y" r="6.500" class="dot" />
                </svg>
                <span class="lt-val">{{ t.words }}</span>
            </button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { LfoView } from '../../lib/lfoVisual';
import { lfoMovesInfo } from '../../lib/lfoMoves';

const props = defineProps<{
    targets: { value: string; label: string; aria?: string; title: string; idle?: () => boolean; idleTitle?: string }[]; // LFOGroup's
    target: string;
    lfoView: LfoView;
    enabled: boolean;   // the LFO's switch
    depth: number;      // 0: it moves nothing
    cutoff: number;     // the Synth's Cutoff (Hz)
    volume: number;     // 0..1
    pulseWidth: number; // %
    fmAmount: number;   // the FM card's Amount
}>();
const emit = defineEmits<{ (e: 'pick', target: string): void }>();

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
// The setting the user left; for the one it moves, where the LFO has it now, and the whole swing
const left = computed<Record<string, number>>(() => ({ filter: props.cutoff, pitch: 0, pwm: props.pulseWidth, amp: props.volume, fm: props.fmAmount }));
const moving = computed(() => {
    const v = props.lfoView, t = props.target;
    const now = { filter: v.cutoff, pitch: v.bend, pwm: v.pulseWidth, amp: v.level, fm: v.fmAmount }[t] ?? left.value[t];
    const range = t === 'pitch' ? (v.bendRange ? [-v.bendRange, v.bendRange] : null)
        : { filter: v.cutoffRange, pwm: v.pulseRange, amp: v.levelRange, fm: v.fmAmountRange }[t] ?? null;
    return { now, range: range as [number, number] | null };
});
// Why nothing swings: the LFO off, at no depth, or its target silent (the lfoView's ranges are
// null then: the filter off, no pulse notes, FM off)
const still = (idle: string) => (!props.enabled ? 'LFO off' : !(props.depth > 0) ? 'Depth 0' : idle);

const tiles = computed(() => props.targets.map((t) => {
    const info = lfoMovesInfo(t.value), on = t.value === props.target, idle = !!t.idle?.();
    const at = (v: number) => clamp01(info.norm(v));
    const range = on && moving.value.range ? moving.value.range.map(at).sort((a, b) => a - b) : null;
    const now = on ? moving.value.now : left.value[t.value];
    const words = on && !range && still(info.idle) ? still(info.idle) : idle ? info.idle : `${info.knob} ${info.text(now)}`;
    return { ...t, info, on, idle, at: at(left.value[t.value]), now: at(now), range, aria: t.aria || t.label, title: idle ? t.idleTitle : t.title,
        words: words.charAt(0).toUpperCase() + words.slice(1) };
}));

// A knob's turn: 270°, from the bottom left round to the bottom right
const ang = (t: number) => ((135 + t * 270) * Math.PI) / 180;
const pt = (t: number, r: number) => ({ x: 50 + Math.cos(ang(t)) * r, y: 50 + Math.sin(ang(t)) * r });
function arc(a: number, b: number) {
    const p = pt(a, 41), q = pt(Math.max(b, a + 0.004), 41);
    return `M${p.x} ${p.y} A41 41 0 ${(b - a) * 270 > 180 ? 1 : 0} 1 ${q.x} ${q.y}`;
}
</script>

<style scoped>
.lt {
    --amb: #e08a00;
    container: lt / size;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    gap: var(--sp-2);
    min-width: 0;
    min-height: 0;
    font-family: var(--pt-font);
}

/* The Sunrise theme's amber is deeper, to read on paper */
.theme-sunrise .lt { --amb: #b86a00; }

.lt-cap { font-size: var(--fs-2); font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--amb); line-height: 1.2; }
.lt-tiles { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: var(--sp-2); min-height: 0; }

.lt-tile {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    justify-items: center;
    align-items: center;
    gap: var(--sp-1);
    min-width: 0;
    min-height: 0;
    padding: var(--sp-2) var(--sp-1);
    border: 0;
    border-radius: var(--r-2);
    background: var(--c-key);
    box-shadow: var(--e-1);
    color: var(--c-text);
}

.lt-tile:not(:disabled):active { transform: translateY(2px); }
.lt-tile:disabled { cursor: default; }
.lt-tile.on { background: color-mix(in oklab, var(--amb) 16%, var(--c-key)); box-shadow: inset 0 0 0 3px var(--amb); }
.lt-tile:disabled > *, .lt-tile.idle:not(.on) > svg { opacity: .5; }
.lt-tile b { font: 700 var(--fs-4) var(--pt-font); letter-spacing: .04em; }
.lt-tile.on b { color: var(--amb); }
.lt-tile svg { width: 100%; height: 100%; max-height: 116px; min-height: 0; }
.lt-val { font-size: var(--fs-2); line-height: 1.2; font-variant-numeric: tabular-nums; white-space: nowrap; color: var(--c-muted); }
.lt-tile.on .lt-val { color: var(--c-text); }
.trk { fill: none; stroke: color-mix(in oklab, currentColor 16%, transparent); stroke-width: 6.5; stroke-linecap: round; }
.swing { fill: none; stroke: var(--amb); stroke-width: 6.5; stroke-linecap: round; opacity: .6; }
.cap { fill: var(--c-key); stroke: color-mix(in oklab, currentColor 24%, transparent); stroke-width: 1.5; }
.ptr { stroke: currentColor; stroke-width: 4; stroke-linecap: round; }
.dot { fill: var(--amb); stroke: #fff; stroke-width: 2.4; }
.lt-tile:focus-visible { outline: 2px solid var(--pt-ring); outline-offset: 2px; }

/* Narrow (a small tablet upright): the value on two lines */
@container lt (max-width: 520px) {
    .lt-val { white-space: normal; text-align: center; min-height: 2.4em; }
}
/* Low (a small tablet): no caption, the dial beside the name and the value */
@container lt (max-height: 130px) {
    .lt-cap { display: none; }
    .lt-tiles { grid-row: 1 / 3; }
    .lt-tile { grid-template-columns: minmax(0, 44px) minmax(0, auto); grid-template-rows: auto auto; justify-content: center; align-content: center; column-gap: var(--sp-1); }
    .lt-tile svg { grid-area: 1 / 1 / 3 / 2; height: 44px; }
    .lt-val { white-space: normal; text-align: left; min-height: 0; }
}
</style>
