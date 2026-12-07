<!-- MOCKUP (item 42), not for a PR: the Synth's rows under its pads, three looks behind
     ?mock42=a|b|c. Accent and Slide are local to the mockup (nothing plays them yet); Noise is
     the real noise mask (a click turns the Noise card on, as its buttons do). -->
<template>
    <div class="sr" :data-look="look">
        <!-- What Slide does, drawn under the notes' names (A and B; C draws it in its own row) -->
        <div v-if="look !== 'c'" class="sr-links" aria-hidden="true">
            <span v-for="(s, i) in slideLinks" :key="i" class="sr-link-cell">
                <svg v-if="s" class="sr-link" viewBox="0 0 100 20" preserveAspectRatio="none">
                    <path :d="slidePath(i)" /><path :d="slideHead(i)" />
                </svg>
            </span>
        </div>

        <!-- A: three rows of caps with an LED, as Bass's -->
        <div v-if="look === 'a'" class="sr-rows">
            <div v-for="row in ROWS" :key="row.id" class="sr-row" role="group" :aria-label="row.label">
                <span class="sr-cap">{{ row.label }} <small>{{ row.id === 'noise' && !noiseOn ? 'the Noise card is off: a click turns it on' : row.hint }}</small></span>
                <button v-for="(on, i) in rowValues(row.id)" :key="i" type="button"
                    class="sr-tog hw-cap hw-cap-sm" :class="{ 'hw-down': on, off: !steps[i] }"
                    :aria-pressed="on ? 'true' : 'false'" :aria-label="`${row.label} on step ${i + 1}`"
                    @click="toggle(row.id, i)"><i class="sr-led" :class="{ lit: on, noise: row.id === 'noise' }"></i></button>
            </div>
        </div>

        <!-- B: one row, and a switch picking what it edits; the pads carry every mark -->
        <div v-else-if="look === 'b'" class="sr-one">
            <div class="sr-one-head">
                <span class="sr-cap">Row</span>
                <div class="sr-switch" role="radiogroup" aria-label="What the row edits">
                    <button v-for="row in ROWS" :key="row.id" type="button" role="radio" class="sr-key hw-cap hw-cap-sm hw-led-left"
                        :class="{ on: lane === row.id }" :aria-checked="lane === row.id ? 'true' : 'false'"
                        @click="lane = row.id">{{ row.label }}</button>
                </div>
                <span class="sr-hint">{{ laneRow.id === 'noise' && !noiseOn ? 'the Noise card is off: a click turns it on' : laneRow.long }}</span>
            </div>
            <div class="sr-row sr-row-big" role="group" :aria-label="laneRow.label">
                <button v-for="(on, i) in rowValues(lane)" :key="i" type="button"
                    class="sr-tog sr-tog-big hw-cap hw-cap-sm" :class="{ 'hw-down': on, off: !steps[i] }"
                    :aria-pressed="on ? 'true' : 'false'" :aria-label="`${laneRow.label} on step ${i + 1}`"
                    @click="toggle(lane, i)"><i class="sr-led" :class="{ lit: on, noise: lane === 'noise' }"></i></button>
            </div>
        </div>

        <!-- C: three slim strips, each key drawing what it does: an accent's >, a slide's arc
             reaching into the next step, a noise step's specks -->
        <div v-else class="sr-strips">
            <div v-for="row in ROWS" :key="row.id" class="sr-strip-row" role="group" :aria-label="row.label">
                <span class="sr-cap sr-cap-c">{{ row.label }}<small v-if="row.id === 'noise' && !noiseOn"> · the Noise card is off: a click turns it on</small></span>
                <div class="sr-strip">
                    <button v-for="(on, i) in rowValues(row.id)" :key="i" type="button" class="sr-sym"
                        :class="{ lit: on, off: !steps[i], [row.id]: true }" :aria-pressed="on ? 'true' : 'false'"
                        :aria-label="`${row.label} on step ${i + 1}`" @click="toggle(row.id, i)">
                        <svg v-if="row.id === 'accents'" class="sr-acc" viewBox="0 0 12 10" aria-hidden="true"><path d="M2 1 L10 5 L2 9" /></svg>
                        <svg v-else-if="row.id === 'slides'" class="sr-arc" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
                            <path :d="on ? arcC(i) : 'M21 10 L29 10'" />
                            <path v-if="on" :d="headC(i)" />
                        </svg>
                        <svg v-else class="sr-specks" :style="{ '--tint': noiseTint }" viewBox="0 0 18 10" aria-hidden="true">
                            <circle v-for="(d, k) in SPECKS" :key="k" :cx="d[0]" :cy="d[1]" :r="d[2]" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

const props = defineProps<{
    look: 'a' | 'b' | 'c';
    steps: boolean[];
    pitches: number[];
    accents: boolean[];
    slides: boolean[];
    noiseMask: boolean[];
    noiseOn: boolean;
    noiseTint: string;
}>();
const emit = defineEmits<{
    (e: 'toggle', id: 'accents' | 'slides' | 'noise', i: number): void;
}>();

type RowId = 'accents' | 'slides' | 'noise';
const ROWS: { id: RowId; label: string; hint: string; long: string }[] = [
    { id: 'accents', label: 'Accent', hint: 'a harder hit', long: 'Accent: a harder hit, louder, its sweeps further' },
    { id: 'slides', label: 'Slide', hint: 'into the next note', long: 'Slide: the next hit starts on this note and glides to its own' },
    { id: 'noise', label: 'Noise', hint: 'which steps get noise', long: 'Noise: which steps get noise' },
];
const lane = ref<RowId>('accents');
// A noise step's specks, at fixed places
const SPECKS = [[2, 3, 0.9], [6, 7, 0.8], [9, 2, 1], [12, 6, 0.8], [15, 3, 0.9], [4, 9, 0.7], [11, 9, 0.7], [16, 8, 0.6], [7, 4, 0.6]];
const laneRow = computed(() => ROWS.find((r) => r.id === lane.value)!);
const n = computed(() => props.steps.length);

function rowValues(id: RowId) {
    if (id === 'noise') return props.steps.map((_, i) => props.noiseOn && (props.noiseMask[i] ?? true));
    return props[id];
}
function toggle(id: RowId, i: number) { emit('toggle', id, i); }

// A slide joins a step that's on to the next one that's on
const slideLinks = computed(() => props.steps.map((on, i) => !!(props.slides[i] && on && props.steps[(i + 1) % n.value])));
function dir(i: number) {
    const a = props.pitches[i], b = props.pitches[(i + 1) % n.value];
    return b > a * 1.001 ? 1 : b < a / 1.001 ? -1 : 0;
}
function slidePath(i: number) {
    const d = dir(i);
    const y0 = d >= 0 ? 16 : 4, y1 = d > 0 ? 4 : d < 0 ? 16 : 10;
    return `M8 ${d === 0 ? 10 : y0} C 35 ${d === 0 ? 10 : y0}, 60 ${y1}, 92 ${y1}`;
}
function slideHead(i: number) {
    const y = dir(i) > 0 ? 4 : dir(i) < 0 ? 16 : 10;
    return `M84 ${y - 3} L93 ${y} L85 ${y + 5}`;
}
// C: the arc runs from this key's middle into the next key (the svg is twice the key's width)
function arcC(i: number) {
    if (i === n.value - 1) return 'M25 10 L48 10';
    const d = dir(i);
    const y0 = d > 0 ? 15 : d < 0 ? 5 : 10, y1 = d > 0 ? 5 : d < 0 ? 15 : 10;
    return `M25 ${y0} C 45 ${y0}, 55 ${y1}, 72 ${y1}`;
}
function headC(i: number) {
    const y = dir(i) > 0 ? 5 : dir(i) < 0 ? 15 : 10;
    return `M66 ${y - 4} L74 ${y} L66 ${y + 4}`;
}
</script>

<style scoped>
.sr {
    position: relative;
}

.sr-links {
    position: absolute;
    left: 0;
    right: 12px;
    top: 4px;
    height: 18px;
    display: grid;
    grid-template-columns: repeat(16, 1fr);
    pointer-events: none;
}

.sr-link-cell {
    position: relative;
}

.sr-link {
    position: absolute;
    top: -2px;
    height: 20px;
    overflow: visible;
    left: calc(50% + 12px);
    width: calc(100% - 20px);
}

.sr-link path {
    fill: none;
    stroke: var(--hw-led, #5dffb0);
    stroke-width: 2;
    vector-effect: non-scaling-stroke;
}

.sr-cap {
    padding-left: 4px;
    font: 700 9px Cousine, ui-monospace, monospace;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--pt-text-dim, #b9a8d8);
}

.sr-cap small {
    font-weight: 400;
    text-transform: none;
    letter-spacing: 0;
    opacity: .8;
    margin-left: 4px;
}

/* A */
.sr-rows {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-top: 30px;
}

.sr-row {
    display: grid;
    grid-template-columns: repeat(16, minmax(0, 1fr));
    row-gap: 2px;
    align-items: center;
    padding-right: 12px;
}

.sr-row .sr-cap {
    grid-column: 1 / -1;
}

.sr-tog {
    justify-self: center;
    width: 30px;
    max-width: 100%;
    height: 18px;
    padding: 0;
    display: grid;
    place-items: center;
}

.sr-tog.off {
    opacity: .45;
}

.sr-led {
    display: inline-block;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--hw-led-off, #2c3a33);
    box-shadow: inset 0 1px 1px rgba(0, 0, 0, .5);
}

.sr-led.lit {
    background: var(--hw-led, #5dffb0);
    box-shadow: 0 0 6px var(--hw-led, #5dffb0);
}

/* B */
.sr-one {
    padding-top: 34px;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.sr-one-head {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-right: 12px;
}

.sr-switch {
    display: flex;
    gap: 5px;
}

.sr-key {
    height: 22px;
    padding: 0 9px 0 22px;
    font: 700 9px Cousine, ui-monospace, monospace;
    letter-spacing: .08em;
    text-transform: uppercase;
}

.sr-hint {
    margin-left: auto;
    font: 400 10px Cousine, ui-monospace, monospace;
    color: var(--pt-text-dim, #b9a8d8);
    opacity: .85;
}

.sr-tog-big {
    width: 34px;
    height: 30px;
}

.sr-tog-big .sr-led {
    width: 9px;
    height: 9px;
}

/* C */
.sr-strips {
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding-top: 28px;
}

.sr-strip-row {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding-right: 12px;
}

.sr-cap-c {
    font-size: 8.5px;
}

.sr-strip {
    display: grid;
    grid-template-columns: repeat(16, minmax(0, 1fr));
    height: 20px;
    border-radius: 6px;
    background: linear-gradient(180deg, #0b0a12, #15131f);
    box-shadow: inset 0 1px 3px rgba(0, 0, 0, .8), 0 1px 0 rgba(255, 255, 255, .06);
    overflow: visible;
}

.sr-sym {
    position: relative;
    border: 0;
    padding: 0;
    background: transparent;
    display: grid;
    place-items: center;
    cursor: pointer;
    color: rgba(255, 255, 255, .16);
}

.sr-sym+.sr-sym {
    box-shadow: inset 1px 0 0 rgba(255, 255, 255, .05);
}

.sr-sym:nth-child(4n+1)+.sr-sym {
    box-shadow: inset 1px 0 0 rgba(255, 255, 255, .05);
}

.sr-sym:hover {
    background: rgba(255, 255, 255, .04);
}

.sr-sym.off {
    opacity: .5;
}

.sr-sym.lit {
    color: var(--hw-led, #5dffb0);
}

.sr-acc {
    width: 10px;
    height: 9px;
}

.sr-acc path {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
}

.sr-sym.lit .sr-acc {
    filter: drop-shadow(0 0 3px var(--hw-led, #5dffb0));
}

.sr-arc {
    position: absolute;
    left: 0;
    top: 0;
    width: 200%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
    z-index: 1;
}

.sr-arc path {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
}

.sr-sym.lit .sr-arc {
    filter: drop-shadow(0 0 3px var(--hw-led, #5dffb0));
}

.sr-specks {
    width: 18px;
    height: 10px;
    fill: currentColor;
}

.sr-sym.lit .sr-specks {
    fill: var(--tint, #fff);
    filter: drop-shadow(0 0 2px var(--tint));
}

.sr-sym.lit.noise {
    background: color-mix(in oklab, var(--tint, #fff) 10%, transparent);
}

/* Two rows of 8 pads (a narrow screen): the rows go two rows of 8 too */
@media (max-width: 639.98px) {
    .sr-links {
        display: none;
    }

    .sr-rows {
        padding-top: 24px;
    }

    .sr-one {
        padding-top: 22px;
    }

    .sr-one-head {
        flex-wrap: wrap;
        padding-right: 0;
    }

    .sr-hint {
        flex-basis: 100%;
        margin-left: 0;
        padding-left: 4px;
    }

    .sr-row,
    .sr-strip {
        grid-template-columns: repeat(8, minmax(0, 1fr));
        padding-right: 0;
    }

    .sr-strip {
        height: auto;
        grid-auto-rows: 20px;
    }
}
</style>
