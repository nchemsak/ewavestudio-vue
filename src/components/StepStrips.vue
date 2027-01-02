<!-- The rows under a machine's pads (the plan's item 42; option C of two rounds of mockups): slim
     recessed strips, a key per step that draws what it does, lit while on. The Synth's are
     Accent (a "›"), Slide (an arc into the next step, rising or falling with the notes) and
     Noise (specks in the Noise card's colour); Bass's Accent, Slide and Tie (a bar into the next
     step). A press decides by the key it lands on (on or off) and a drag along the strip sets
     every key it crosses that way, as the pads paint; one undo step (the pointer is held).
     Enter on a focused key toggles it, and so does a click with no press before it (a screen
     reader's: src/lib/press.ts); a row is one Tab stop, the arrow keys going along it (item 86). A step that's off has its key dimmed (it can
     still be set; Bass's steps a held note carries into aren't dimmed, `carried`).
     The phone (PhoneLayout, option P1) shows one row at a time (`only`), `compact`, a strip of 8
     under each row of pads (`from`, `to`). A narrow Full view (item 71) has a strip of 8 under
     each row of pads too, named under both (item 109, the maintainer's note 7 after PR 229: named under the
     first alone, it looked like a mistake). A row's name is a slot: the Synth's Noise is a key there
     (NoiseSteps.vue, item 117). -->
<template>
    <div class="rs" :class="{ compact }">
        <div v-for="row in shown" :key="row.id" class="rs-row" role="group" :aria-label="row.label"
            :title="row.hint && !compact ? `${row.label}: ${row.hint}${waits(row) ? '. The Noise card is off: a click here turns it on' : ''}` : undefined">
            <span v-if="!compact" class="rs-cap"><slot :name="row.id">{{ row.label }}</slot><em v-if="waits(row)" class="rs-off">· off</em></span>
            <div class="rs-strip" :data-row="row.id" :style="{ '--cols': cols }"
                @pointerdown="down($event, row)" @pointermove="move($event, row)" @pointerup="up" @pointercancel="up">
                <button v-for="i in indices" :key="i" type="button" class="rs-key"
                    :class="{ lit: values[row.id][i], off: !steps[i] && !carried?.[i], [row.kind]: true }" :data-i="i"
                    :aria-pressed="values[row.id][i] ? 'true' : 'false'" :aria-label="`${row.label} on step ${i + 1}`"
                    :tabindex="i === stop(row.id) ? 0 : -1" @focus="at[row.id] = i" @keydown="along($event, row.id, i)"
                    @click.prevent="isPlainClick($event) && emit('set', row.id, i, !values[row.id][i])"
                    @keydown.enter.prevent="!$event.repeat && emit('set', row.id, i, !values[row.id][i])">
                    <svg v-if="row.kind === 'accent'" class="rs-acc" viewBox="0 0 12 10" aria-hidden="true"><path d="M2 1 L10 5 L2 9" /></svg>
                    <svg v-else-if="row.kind === 'slide' || row.kind === 'tie'" class="rs-arc" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
                        <path :d="values[row.id][i] ? linkPath(row.kind, i) : 'M21 10 L29 10'" />
                        <path v-if="values[row.id][i] && row.kind === 'slide' && !wraps(i)" :d="head(i)" />
                    </svg>
                    <svg v-else class="rs-specks" viewBox="0 0 18 10" aria-hidden="true" :style="{ '--tint': noiseTint }">
                        <circle v-for="(d, k) in SPECKS" :key="k" :cx="d[0]" :cy="d[1]" :r="d[2]" />
                    </svg>
                </button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue';
import { arrowTo, isPlainClick } from '../lib/press';

// hint: what the row does, its tip (beside its name until item 85)
export type StripRow = { id: string; label: string; hint?: string; short?: string; kind: 'accent' | 'slide' | 'tie' | 'noise' };

const props = defineProps<{
    rows: StripRow[];
    values: Record<string, boolean[]>;
    steps: boolean[];
    pitches: number[];
    // Steps a note carries into (Bass's ties and slides): not dimmed
    carried?: boolean[];
    noiseOn?: boolean;
    noiseTint?: string;
    // Show this row only (the phone)
    only?: string | null;
    compact?: boolean;
    // Keys per line (16, or 8 for two lines)
    cols?: number;
    // Only these steps (the phone: a strip of 8 under each row of pads)
    from?: number;
    to?: number;
}>();
const emit = defineEmits<{ (e: 'set', id: string, i: number, on: boolean): void }>();

const shown = computed(() => (props.only ? props.rows.filter((r) => r.id === props.only) : props.rows));
// The Noise row while the Noise card is off: a key set on it turns the card on
const waits = (row: StripRow) => row.kind === 'noise' && !props.noiseOn;
const cols = computed(() => props.cols ?? 16);
const n = computed(() => props.steps.length);
const indices = computed(() => {
    const a: number[] = [];
    for (let i = props.from ?? 0; i < (props.to ?? n.value); i++) a.push(i);
    return a;
});
// Each row's Tab stop: the key last used
const at = reactive<Record<string, number>>({});
const stop = (id: string) => (indices.value.includes(at[id]) ? at[id] : indices.value[0]);
function along(e: KeyboardEvent, id: string, i: number) {
    const to = arrowTo(e, i, indices.value[0], indices.value.at(-1)!);
    if (to == null) return;
    e.preventDefault();
    at[id] = to;
    (e.currentTarget as HTMLElement).parentElement?.querySelector<HTMLElement>(`[data-i="${to}"]`)?.focus();
}
const SPECKS = [[2, 3, 0.9], [6, 7, 0.8], [9, 2, 1], [12, 6, 0.8], [15, 3, 0.9], [4, 9, 0.7], [11, 9, 0.7], [16, 8, 0.6], [7, 4, 0.6]];

// The arc reaches the next key on its line; at the line's end it runs to the edge
const wraps = (i: number) => (i + 1) % cols.value === 0;
function dir(i: number) {
    const a = props.pitches[i], b = props.pitches[(i + 1) % n.value];
    return b > a * 1.001 ? 1 : b < a / 1.001 ? -1 : 0;
}
function linkPath(kind: string, i: number) {
    if (wraps(i)) return 'M25 10 L50 10';
    if (kind === 'tie') return 'M25 10 L75 10';
    const d = dir(i);
    const y0 = d > 0 ? 15 : d < 0 ? 5 : 10, y1 = d > 0 ? 5 : d < 0 ? 15 : 10;
    return `M25 ${y0} C 45 ${y0}, 55 ${y1}, 72 ${y1}`;
}
function head(i: number) {
    const y = dir(i) > 0 ? 5 : dir(i) < 0 ? 15 : 10;
    return `M66 ${y - 4} L74 ${y} L66 ${y + 4}`;
}

// Painting: the first key decides, a drag carries it along the strip
let paint: { id: string; on: boolean; last: number } | null = null;
function keyAt(e: PointerEvent): number | null {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.rs-key') as HTMLElement | null;
    return el && el.dataset.i != null ? +el.dataset.i : null;
}
function down(e: PointerEvent, row: StripRow) {
    const i = keyAt(e);
    if (i == null) return;
    const on = !props.values[row.id][i];
    paint = { id: row.id, on, last: i };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    emit('set', row.id, i, on);
}
function move(e: PointerEvent, row: StripRow) {
    if (!paint || paint.id !== row.id) return;
    const i = keyAt(e);
    if (i == null || i === paint.last) return;
    // A quick flick along a line skips keys between two moves: they're set too
    const sameLine = Math.floor(i / cols.value) === Math.floor(paint.last / cols.value);
    const from = sameLine ? Math.min(i, paint.last + Math.sign(i - paint.last)) : i;
    const to = sameLine ? Math.max(i, paint.last + Math.sign(i - paint.last)) : i;
    paint.last = i;
    for (let k = from; k <= to; k++) {
        if (props.values[row.id][k] !== paint.on) emit('set', row.id, k, paint.on);
    }
}
function up() { paint = null; }
</script>

<style scoped>
.rs {
    display: flex;
    flex-direction: column;
    gap: 3px;
}

.rs-row {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding-right: 12px;
}

.compact .rs-row {
    padding-right: 0;
}

/* In two lines of 8 the pads have nothing at their right, so the rows haven't either, and each key is under
   its pad (item 109: they ran 12 px short, step 8's half a key out) */
@media (max-width: 639.98px) {
    .rs-row {
        padding-right: 0;
    }
}

.rs-cap {
    padding-left: 4px;
    font: 700 10px/10px var(--pt-font);
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--pt-text-dim, #b9a8d8);
}

.rs-off {
    margin-left: 6px;
    font-style: normal;
    font-weight: 400;
    text-transform: none;
    letter-spacing: 0;
    opacity: .8;
}

.rs-strip {
    display: grid;
    grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
    grid-auto-rows: 20px;
    border-radius: 6px;
    background: linear-gradient(180deg, var(--well-hi, #0b0a12), var(--well-lo, #15131f));
    box-shadow: inset 0 1px 3px rgba(0, 0, 0, .8), 0 1px 0 rgba(255, 255, 255, .06);
    /* a finger drawn along paints; up or down scrolls the page (the Full view on a phone) */
    touch-action: pan-y;
    /* the last key's arc runs to the edge, and no further */
    overflow: clip;
}

.compact .rs-strip {
    grid-auto-rows: 26px;
    border-radius: 7px;
}

.rs-key {
    position: relative;
    border: 0;
    padding: 0;
    background: transparent;
    display: grid;
    place-items: center;
    cursor: pointer;
    color: rgba(255, 255, 255, .16);
}

.rs-key+.rs-key {
    box-shadow: inset 1px 0 0 rgba(255, 255, 255, .05);
}

.rs-key:hover {
    background: rgba(255, 255, 255, .04);
}

.rs-key:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: -2px;
}

.rs-key.off {
    opacity: .5;
}

.rs-key.lit {
    color: var(--hw-led, #5dffb0);
}

.rs-acc {
    width: 10px;
    height: 9px;
}

.compact .rs-acc {
    width: 12px;
    height: 11px;
}

.rs-acc path {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
}

.rs-key.lit .rs-acc,
.rs-key.lit .rs-arc {
    filter: drop-shadow(0 0 3px var(--hw-led, #5dffb0));
}

.rs-arc {
    position: absolute;
    left: 0;
    top: 0;
    width: 200%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
    z-index: 1;
}

.rs-arc path {
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
}

.rs-key.tie.lit .rs-arc path {
    stroke-width: 4;
}

.rs-specks {
    width: 18px;
    height: 10px;
    fill: currentColor;
}

.rs-key.lit .rs-specks {
    fill: var(--tint, #fff);
    filter: drop-shadow(0 0 2px var(--tint));
}

.rs-key.lit.noise {
    background: color-mix(in oklab, var(--tint, #fff) 10%, transparent);
}
</style>
