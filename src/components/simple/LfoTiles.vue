<!-- src/components/simple/LfoTiles.vue -->
<!-- What the LFO moves (the plan's item 103, look A of three): on the Simple view's Mod page, in the
     patch bay's place, a key for each of the five things it can move, its name over a picture of what
     that does to a wave. A tap picks one, ringed in the LFO's amber, and while something plays its
     picture moves as the LFO does (it reads `lfoView`, 30 times a second). No knobs on them (item 97's
     dials looked like ones to turn) and no words, but for why a greyed-out one does nothing. -->
<template>
    <div class="lt">
        <span class="lt-cap" aria-hidden="true">What it moves</span>
        <div class="lt-tiles" role="radiogroup" aria-label="LFO Target">
            <button v-for="t in tiles" :key="t.value" type="button" class="lt-tile" :class="{ on: t.value === target, idle: t.why }" role="radio" :data-target="t.value"
                :aria-checked="t.value === target ? 'true' : 'false'" :aria-label="t.why ? `${t.aria || t.label} (${t.why})` : t.aria || t.label" :title="t.why ? t.idleTitle : t.title"
                :disabled="!enabled" @click="emit('pick', t.value)">
                <b>{{ t.label }}</b>
                <svg viewBox="0 0 90 44" aria-hidden="true">
                    <path :d="t.value === 'pwm' ? pulse(t.value === target ? lean : 0) : WAVES[t.value]" class="wv" :style="t.value === target ? moved(t.value) : undefined" />
                    <path v-for="m in MARKS[t.value]" :key="m" :d="m" class="mk" />
                    <path v-if="t.value === 'filter'" d="M4 14h12c8 0 9-10 15-10s7 34 26 36" class="mk dash" />
                </svg>
                <span v-if="t.why" class="lt-why">{{ t.why }}</span>
            </button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { LfoView } from '../../lib/lfoVisual';
import { lfoLean } from '../../lib/lfoMoves';

const props = defineProps<{
    targets: { value: string; label: string; aria?: string; title: string; idle?: () => boolean; idleTitle?: string; why?: string }[]; // LFOGroup's
    target: string;
    lfoView: LfoView;
    enabled: boolean;   // the LFO's switch
    filterOn: boolean;  // the filter's: off, the LFO moves nothing there
}>();
const emit = defineEmits<{ (e: 'pick', target: string): void }>();

const tiles = computed(() => props.targets.map((t) => (t.value === 'filter' && !props.filterOn ? { ...t, why: 'Filter off', idleTitle: 'Only affects notes while the filter is on. It is off now.' }
    : { ...t, why: t.idle?.() ? t.why : '' })));

// A wave as each one changes it: bent up and down, its top cut off, louder and softer, made of metal
// (Pulse's is drawn by pulse(), as wide as it is now)
const WAVES: Record<string, string> = {
    pitch: 'M4 22c3-14 6-14 9 0s6 14 9 0 5-14 8 0 5 14 7 0 4-14 6 0 4 14 5.5 0 3.5-14 5 0 4 14 5.5 0 5-14 8 0 6 14 9 0 7-14 10 0',
    filter: 'M4 14h34c10 0 11-10 17-10s7 34 31 36',
    amp: 'M6 25v-6M14 31V13M22 37V7M30 40V4M38 37V7M46 31V13M54 25v-6M62 31V13M70 37V7M78 40V4M86 37V7',
    fm: 'M4 22c2-12 4-12 6 0s4 16 6 0 2-20 4 0 3 8 5 0 3-20 5 0 3 22 5 0 3-8 5 0 3 20 5 0 3-22 5 0 3 8 5 0 3-18 5 0 3 16 5 0 3-10 5 0 3 14 5 0 3-8 6 0',
};
const MARKS: Record<string, string[]> = { pitch: ['M70 8l6-6 6 6M76 2v11M12 36l6 6 6-6M18 42V31'], filter: ['M38 34h-14m5-5-5 5 5 5'], pwm: ['M10 22h8M44 22h8'] };
const pulse = (lean: number) => { const w = 18 + 6 * lean; return `M4 38V8h${w}V38H38V8h${w}V38H72V8h${Math.min(14, w)}`; };

const lean = computed(() => lfoLean(props.lfoView, props.target) ?? 0);
const moved = (t: string) => ({ transform: { pitch: `scaleX(${1 - lean.value * 0.14})`, filter: `translateX(${lean.value * 7}px)`, amp: `scaleY(${0.75 + lean.value * 0.25})`, fm: `scaleY(${0.8 + lean.value * 0.2})` }[t] ?? 'none' });
</script>

<style scoped>
.lt {
    --amb: #e9a13a;
    container: lt / size;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    gap: var(--sp-2);
    min-width: 0;
    min-height: 0;
    font-family: var(--pt-font);
}

/* The Sunrise theme's amber is deeper, to read on paper */
.theme-sunrise .lt { --amb: #a86100; }

.lt-cap { font-size: var(--fs-2); font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--amb); line-height: 1.2; }
.lt-tiles { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: var(--sp-2); min-height: 0; }

/* The picture takes what the name leaves; on a key that says why it's off, what the words leave too */
.lt-tile {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) 15px;
    justify-items: center;
    align-items: center;
    gap: 2px;
    min-width: 0;
    min-height: 0;
    padding: var(--sp-2);
    border: 0;
    border-radius: var(--r-2);
    background: var(--c-key);
    box-shadow: var(--e-1);
    color: var(--c-text);
}

.lt-tile:not(:disabled):active { transform: translateY(2px); }
.lt-tile:disabled { cursor: default; }
.lt-tile.on { background: color-mix(in oklab, var(--amb) 16%, var(--c-key)); box-shadow: inset 0 0 0 3px var(--amb); }
.lt-tile b { font: 700 var(--fs-4) var(--pt-font); letter-spacing: .04em; }
.lt-tile.on b { color: var(--amb); }
.lt-tile svg { grid-row: 2 / 4; width: 100%; height: 100%; max-height: 56px; min-height: 0; overflow: visible; }
.lt-tile.idle svg { grid-row: 2; }
.lt-tile:disabled > *, .lt-tile.idle > :not(.lt-why) { opacity: .5; }
.lt-why { font-size: var(--fs-2); line-height: 15px; white-space: nowrap; color: var(--c-muted); }
.wv, .mk { fill: none; stroke: currentColor; stroke-width: 3.2; stroke-linecap: round; stroke-linejoin: round; }
.wv { opacity: .78; transform-origin: 45px 22px; }
.lt-tile.on .wv { opacity: 1; }
.mk { stroke: var(--amb); stroke-width: 2.8; }
.mk.dash { stroke-dasharray: 1 5.5; opacity: .75; }
.lt-tile:focus-visible { outline: 2px solid var(--pt-ring); outline-offset: 2px; }

/* Low (a small tablet): no caption over the keys */
@container lt (max-height: 100px) {
    .lt-cap { display: none; }
    .lt-tiles { grid-row: 1 / 3; }
    .lt-tile { padding-block: var(--sp-1); }
}
/* Narrow (a small tablet upright): the names a size down */
@container lt (max-width: 520px) {
    .lt-tile { padding-inline: var(--sp-1); }
    .lt-why { font-size: var(--fs-1); }
}
</style>
