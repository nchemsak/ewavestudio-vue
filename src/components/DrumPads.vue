<!-- src/components/DrumPads.vue -->
<!-- The Drums machine's pads (the plan's item 5; option A of the mockups): a row per slot, its
     LED (a click mutes the slot), its name (a click picks the row: Pattern Tools' fills and
     Loudness, and the slot's card, work on it) and its 16 steps. A click turns a step on or off;
     a lit step dragged up or down sets its velocity, its fill showing how loud; a drag sideways
     paints the row's steps on or off (PR 127). Each change is
     one undo step (a drag too: the pointer is held). Under 640 px a row's steps are two rows of 8.
     A step's variations (the plan's item 34; option A of two mockups) show on it (DrumMarks.vue):
     ×3 for its repeats, a speckled cloud for a chance or a ghost, squares for the bar it plays on,
     a dashed outline for a ghost. Its ⋮ (in its corner while the mouse is over it; on a touch
     screen on a lit step), a right-click or the context-menu key opens its pop-up (DrumSequencer's
     PadSettingsPopover). With a brush picked (`brush`: ×1–×4 repeats, or Ghost), a press paints
     it on the steps of the row the pointer crosses, the first step deciding (one that has it
     already takes it off, as the Synth's Repeats brush), turning them on. -->
<template>
    <div class="drum-pads" :class="{ brushing: !!brush }" :data-brush="brush ?? undefined">
        <div class="dp-numbers" aria-hidden="true">
            <span class="dp-head"></span>
            <span v-for="i in n" :key="i" class="dp-num" :class="{ beat: (i - 1) % 4 === 0 }">{{ i }}</span>
        </div>
        <div v-for="(row, k) in rows" :key="k" class="dp-row" :class="{ picked: k === picked }" :style="{ '--h': hues[k] }"
            role="group" :aria-label="`${names[k]} steps`">
            <div class="dp-head">
                <button type="button" class="dp-led" :class="{ lit: !slots[k].muted }" role="switch" :aria-checked="!slots[k].muted ? 'true' : 'false'"
                    :aria-label="`${names[k]} on`" :title="`Turn ${names[k]} ${slots[k].muted ? 'on' : 'off'}`"
                    @click="emit('toggle-mute', k)"></button>
                <button type="button" class="dp-name" :aria-pressed="k === picked ? 'true' : 'false'" :aria-label="`Pick ${names[k]}`"
                    :title="k === picked ? `${names[k]}: Pattern Tools work on this row` : `Pick ${names[k]} for Pattern Tools`"
                    @click="emit('pick', k)"><span>{{ names[k] }}</span><small>{{ sources[k] }}</small></button>
            </div>
            <div v-for="(on, i) in row.steps" :key="i" class="dp-wrap" :class="{ on }">
                <button type="button" class="dp-cell"
                    :class="{ on, beat: i % 4 === 0, now: i === currentStep, dim: slots[k].muted || (solo && drummerPart(k) != null), ghost: on && row.ghosts[i], chancy: on && (row.ghosts[i] || row.chances[i] < 100) }"
                    :style="on ? { '--v': `${Math.round((row.ghosts[i] ? GHOST_VEL : (row.velocities[i] ?? 1)) * 100)}%` } : undefined"
                    :aria-pressed="on ? 'true' : 'false'" :aria-label="`${names[k]}, step ${i + 1}`"
                    :aria-description="on ? cellBits(k, i) : undefined" :title="cellTitle(k, i)"
                    :tabindex="i === (at[k] ?? 0) ? 0 : -1" @focus="at[k] = i" @keydown="along(k, i, $event)"
                    @pointerdown="down(k, i, $event)" @keydown.enter.prevent="!$event.repeat && press(k, i)" @contextmenu.prevent="openStep(k, i, $event)"
                    @keydown.up.prevent="nudge(k, i, $event.shiftKey ? 0.25 : 0.05)" @keydown.down.prevent="nudge(k, i, $event.shiftKey ? -0.25 : -0.05)" @keydown.space.stop
                    @click.prevent="isPlainClick($event) && press(k, i)"><span class="dp-fill"></span>
                    <DrumMarks v-if="on" :repeats="row.repeats[i]" :chance="row.chances[i]" :every="row.every[i]" :ghost="row.ghosts[i]"
                        :vel="row.velocities[i] ?? 1" :seed="k * 31 + i" />
                </button>
                <button type="button" class="dp-more" :tabindex="i === (at[k] ?? 0) ? 0 : -1" :aria-label="`${names[k]}, step ${i + 1}: settings`"
                    :title="`${names[k]}, step ${i + 1}: repeats, chance, which bars, ghost`" @pointerdown.stop @click.stop="openStep(k, i, $event)">⋮</button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { drummerPart } from '../lib/machines/drummer';
import { EVERY_SHORT } from './everyChoices';
import { computed, reactive } from 'vue';
import DrumMarks from './DrumMarks.vue';
import { arrowTo, isPlainClick } from '../lib/press';
import { GHOST_VEL, hasVariation, type DrumRow } from '../audio/drums';
import type { DrumSlot } from '../lib/machines/drums';

export type DrumBrush = number | 'ghost' | null;

const props = defineProps<{
    rows: DrumRow[];
    slots: DrumSlot[];
    names: string[];   // each slot's sound's name
    sources: string[]; // where it came from: "Kit", "Kept", "File"
    hues: number[];    // each slot's colour
    picked: number;
    currentStep: number;
    solo?: boolean;    // a drum solo plays in place of the kick, the snare and the hats (item 113): they're dimmed
    brush?: DrumBrush; // ×1–×4 repeats or Ghost, picked in the header
}>();
const emit = defineEmits<{
    (e: 'update:rows', rows: DrumRow[]): void;
    (e: 'pick', slot: number): void;
    (e: 'toggle-mute', slot: number): void;
    (e: 'open-step', p: { slot: number; step: number; rect: DOMRect }): void;
}>();

const n = computed(() => props.rows[0]?.steps.length ?? 16);

// What a step plays, in words: its loudness (or a ghost), repeats, chance and bars (its tip, and
// what a screen reader says after its name)
function cellBits(k: number, i: number) {
    const r = props.rows[k];
    const bits = [r.ghosts[i] ? 'ghost' : `${Math.round((r.velocities[i] ?? 1) * 100)}%`];
    if (r.repeats[i] > 1) bits.push(`×${r.repeats[i]}`);
    if (!r.ghosts[i] && r.chances[i] < 100) bits.push(`${r.chances[i]}% of the time`);
    if (r.every[i] !== 'all') bits.push(EVERY_SHORT[r.every[i]].toLowerCase());
    return bits.join(', ');
}
function cellTitle(k: number, i: number) {
    const r = props.rows[k], name = `${props.names[k]}, step ${i + 1}`;
    return r.steps[i] ? `${name}: ${cellBits(k, i)} (drag up or down${hasVariation(r, i) ? '' : '; ⋮ or right-click for more'})` : name;
}

// One Tab stop a row (item 86), as the Synth's pads are one: the step last used, and its ⋮; the
// arrow keys, Home and End go along the row
const at = reactive<Record<number, number>>({});
function along(k: number, i: number, e: KeyboardEvent) {
    const to = arrowTo(e, i, 0, n.value - 1);
    if (to == null) return;
    e.preventDefault();
    at[k] = to;
    (e.currentTarget as HTMLElement).closest('.dp-row')?.querySelectorAll<HTMLElement>('.dp-cell')[to]?.focus();
}

// Its pop-up, under the step
function openStep(k: number, i: number, e: Event) {
    const cell = (e.currentTarget as HTMLElement).closest('.dp-wrap')?.querySelector('.dp-cell');
    if (cell) emit('open-step', { slot: k, step: i, rect: cell.getBoundingClientRect() });
}

function setRow(k: number, f: (r: DrumRow) => DrumRow) {
    emit('update:rows', props.rows.map((r, j) => (j === k ? f(r) : r)));
}
function toggle(k: number, i: number) {
    setRow(k, (r) => ({ ...r, steps: r.steps.map((s, j) => (j === i ? !s : s)) }));
}
// One press of a step, from Enter or a plain click (press.ts): on or off, or the brush on it
function press(k: number, i: number) {
    if (props.brush) brushStep(k, i, !(props.rows[k].steps[i] && hasBrush(props.rows[k], i)));
    else toggle(k, i);
}

// Up and down on a focused lit step: its velocity, 5 % a press (Shift: 25 %)
function nudge(k: number, i: number, d: number) {
    if (!props.rows[k].steps[i]) return;
    const v = Math.round(Math.min(1, Math.max(0.05, (props.rows[k].velocities[i] ?? 1) + d)) * 100) / 100;
    setRow(k, (r) => ({ ...r, velocities: r.velocities.map((x, j) => (j === i ? v : x)) }));
}

// The brush on step j: on it goes (or off, `set` false), and the step is turned on
function brushStep(k: number, j: number, set: boolean) {
    const b = props.brush;
    setRow(k, (r) => ({
        ...r,
        steps: r.steps.map((s, m) => (m === j ? true : s)),
        repeats: b === 'ghost' ? r.repeats : r.repeats.map((x, m) => (m === j ? (set ? (b as number) : 1) : x)),
        ghosts: b === 'ghost' ? r.ghosts.map((x, m) => (m === j ? set : x)) : r.ghosts,
    }));
}
const hasBrush = (r: DrumRow, j: number) => (props.brush === 'ghost' ? r.ghosts[j] : r.repeats[j] === props.brush);

// The step of a row under the pointer, by its column
function stepUnder(el: HTMLElement, x: number) {
    let j = -1;
    el.closest('.dp-row')?.querySelectorAll<HTMLElement>('.dp-cell').forEach((c, m) => {
        const r = c.getBoundingClientRect();
        if (x >= r.left - 2 && x <= r.right + 2) j = m;
    });
    return j;
}

// A press on a step (PR 127): the first move decides. Up or down on a lit step sets its velocity
// (60 px: the whole range); sideways paints the steps of its row the pointer crosses the way the
// first one went, on or off (it stays in its row); no move at all is a click, which toggles.
// With a brush, a press paints it at once, along the row as the pointer goes.
const DRAG_PX = 60;
function down(k: number, i: number, e: PointerEvent) {
    if (e.button !== 0) return;
    const row = props.rows[k];
    const el = e.currentTarget as HTMLElement;
    try { el.setPointerCapture(e.pointerId); } catch { /* */ }
    const listen = (move: (ev: PointerEvent) => void, end?: (ev: PointerEvent) => void) => {
        const up = (ev: PointerEvent) => {
            el.removeEventListener('pointermove', move);
            el.removeEventListener('pointerup', up);
            el.removeEventListener('pointercancel', up);
            end?.(ev);
        };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', up);
    };
    if (props.brush) {
        // The first step decides: one that has the brush already takes it off
        const set = !(row.steps[i] && hasBrush(row, i));
        brushStep(k, i, set);
        let last = i;
        listen((ev) => {
            const j = stepUnder(el, ev.clientX);
            if (j < 0 || j === last) return;
            last = j;
            brushStep(k, j, set);
        });
        return;
    }
    const lit = row.steps[i];
    const from = row.velocities[i] ?? 1;
    const x0 = e.clientX, y0 = e.clientY;
    let mode: 'vel' | 'paint' | null = null;
    let paintOn = false;
    let last = i;
    const setStep = (j: number, on: boolean) => {
        if (props.rows[k].steps[j] !== on) setRow(k, (r) => ({ ...r, steps: r.steps.map((s, m) => (m === j ? on : s)) }));
    };
    listen((ev) => {
        const dx = ev.clientX - x0, dy = y0 - ev.clientY;
        if (!mode) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 4) return;
            if (lit && Math.abs(dy) > Math.abs(dx)) mode = 'vel';
            else {
                mode = 'paint';
                paintOn = !lit;
                setStep(i, paintOn);
            }
        }
        if (mode === 'vel') {
            const v = Math.round(Math.min(1, Math.max(0.05, from + dy / DRAG_PX)) * 100) / 100;
            if (v !== props.rows[k].velocities[i]) setRow(k, (r) => ({ ...r, velocities: r.velocities.map((x, j) => (j === i ? v : x)) }));
            return;
        }
        const j = stepUnder(el, ev.clientX);
        if (j < 0 || j === last) return;
        last = j;
        setStep(j, paintOn);
    }, (ev) => { if (!mode && ev.type === 'pointerup') toggle(k, i); });
}
</script>

<style scoped>
.drum-pads {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 4px 12px 6px 4px;
}

.dp-numbers,
.dp-row {
    display: grid;
    grid-template-columns: 96px repeat(16, minmax(0, 1fr));
    gap: 4px;
    align-items: center;
}

.dp-num {
    font: 700 10px/10px var(--pt-font);
    text-align: center;
    color: var(--pt-text-dim, #b9a8d8);
}

.dp-num.beat {
    color: var(--pt-text, #fff);
}

.dp-head {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
}

.dp-led {
    flex: none;
    width: 9px;
    height: 9px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--hw-led-off, #2c3a33);
    box-shadow: inset 0 1px 1px rgba(0, 0, 0, .5);
    cursor: pointer;
}

.dp-led.lit {
    background: var(--hw-led, #5dffb0);
    box-shadow: 0 0 6px var(--hw-led, #5dffb0);
}

.dp-name {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 3px 6px;
    border: 0;
    border-radius: 6px;
    background: none;
    font: 700 11px var(--pt-font);
    color: hsl(var(--h) 85% 72%);
    text-align: left;
    white-space: nowrap;
    overflow: hidden;
    cursor: pointer;
}

/* (a file's own name can be long: item 118) */
.dp-name span {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
}

.dp-name small {
    font-weight: 400;
    font-size: 10px;
    line-height: 9px;
    letter-spacing: .04em;
    text-transform: uppercase;
    color: var(--pt-text-dim, #b9a8d8);
}

.dp-row.picked .dp-name {
    background: hsl(var(--h) 60% 30% / .45);
    box-shadow: inset 0 0 0 1px hsl(var(--h) 80% 60%);
}

/* The cells are the pads' rubber (PR 127, the silicone look): standing 3 px proud on a lip,
   lit from inside in the sound's colour as high as the velocity, sinking while held */
.dp-cell {
    position: relative;
    height: 52px;
    padding: 0;
    border: 0;
    border-radius: 7px;
    background:
        radial-gradient(120% 70% at 50% 0%, rgba(255, 255, 255, .09), transparent 60%),
        linear-gradient(180deg, var(--pad-hi, #363142) 0%, var(--pad-lo, #27232f) 100%);
    box-shadow:
        0 3px 0 var(--pad-lip, #15121c),
        0 5px 7px rgba(0, 0, 0, .5),
        inset 0 1px 0 rgba(255, 255, 255, .14);
    overflow: hidden;
    cursor: pointer;
    touch-action: none;
    transition: transform 70ms ease-out, box-shadow 70ms ease-out;
}

/* Each beat's cell a shade lighter rubber */
.dp-cell.beat {
    background:
        radial-gradient(120% 70% at 50% 0%, rgba(255, 255, 255, .12), transparent 60%),
        linear-gradient(180deg, var(--pad-beat-hi, #423c50) 0%, var(--pad-beat-lo, #2f2a3a) 100%);
}

.dp-cell.on {
    box-shadow:
        0 3px 0 var(--pad-lip, #15121c),
        0 5px 10px hsl(var(--h) 90% 55% / .35),
        inset 0 1px 0 rgba(255, 255, 255, .18);
}

.dp-cell:active {
    transform: translateY(2px);
    box-shadow:
        0 1px 0 var(--pad-lip, #15121c),
        0 2px 3px rgba(0, 0, 0, .6),
        inset 0 2px 4px rgba(0, 0, 0, .45);
}

.dp-cell.now {
    outline: 2px solid rgba(255, 255, 255, .8);
    outline-offset: 1px;
}

.dp-cell.on.dim {
    opacity: .4;
}

.dp-fill {
    position: absolute;
    inset: 0;
    opacity: 0;
    pointer-events: none;
    background:
        radial-gradient(90% 55% at 50% 100%, hsl(var(--h) 95% 72% / .85), transparent 75%),
        linear-gradient(to top,
            hsl(var(--h) 80% 55% / .9) 0%,
            hsl(var(--h) 80% 55% / .55) calc(var(--v, 100%) - 12%),
            transparent calc(var(--v, 100%) + 4%));
}

.dp-cell.on .dp-fill {
    opacity: 1;
}

/* A step's variations (item 34): its wrapper holds the ⋮ beside the cell (a button can't hold
   one); a chance or a ghost dims the glow, its specks show it instead (DrumMarks.vue) */
.dp-wrap {
    position: relative;
    min-width: 0;
}

/* A block, so the wrapper is as tall as the cell (inline, a line's descender space sat under
   it and the card grew 28 px) */
.dp-wrap .dp-cell {
    display: block;
    width: 100%;
}

.dp-cell.chancy .dp-fill {
    opacity: .28;
}

.dp-cell.ghost .dp-fill {
    opacity: .22;
}

/* The ⋮: in the step's corner while the mouse is over it (it opens the step's pop-up); on a
   touch screen, on a lit step */
.dp-more {
    position: absolute;
    top: 3px;
    right: 3px;
    z-index: 3;
    width: 13px;
    height: 16px;
    padding: 0;
    border: 0;
    border-radius: 3px;
    background: color-mix(in srgb, var(--well-hi, #0c0a12) 82%, transparent);
    color: var(--key-ink, #e8e2f5);
    font: 700 10px/16px var(--pt-font);
    opacity: 0;
    cursor: pointer;
    transition: opacity .12s;
}

.dp-wrap:hover .dp-more,
.dp-wrap:has(.dp-cell:focus-visible) .dp-more,
.dp-more:focus-visible {
    opacity: 1;
}

.brushing .dp-more {
    display: none;
}

@media (pointer: coarse) {
    .dp-wrap.on .dp-more {
        opacity: .8;
    }
}

/* With a brush picked: the cursor carries it (×3, ghost), as the Synth's pads' does */
.brushing[data-brush="1"] .dp-cell {
    cursor: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='32' viewBox='0 0 40 32'%3E%3Cpath d='M3 2v15.5l4.2-3.8 2.9 6.8 2.7-1.2-2.9-6.6H15z' fill='%23fff' stroke='%23000' stroke-width='1.2' stroke-linejoin='round'/%3E%3Crect x='12.5' y='17.5' width='26' height='13' rx='4' fill='%2315101f' stroke='%23fff' stroke-width='1.2'/%3E%3Ctext x='25.5' y='27.6' font-family='Arial%2CHelvetica%2Csans-serif' font-size='8' font-weight='700' fill='%23fff' text-anchor='middle'%3E%C3%971%3C/text%3E%3C/svg%3E") 3 2, copy;
}

.brushing[data-brush="2"] .dp-cell {
    cursor: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='32' viewBox='0 0 40 32'%3E%3Cpath d='M3 2v15.5l4.2-3.8 2.9 6.8 2.7-1.2-2.9-6.6H15z' fill='%23fff' stroke='%23000' stroke-width='1.2' stroke-linejoin='round'/%3E%3Crect x='12.5' y='17.5' width='26' height='13' rx='4' fill='%2315101f' stroke='%23fff' stroke-width='1.2'/%3E%3Ctext x='25.5' y='27.6' font-family='Arial%2CHelvetica%2Csans-serif' font-size='8' font-weight='700' fill='%23fff' text-anchor='middle'%3E%C3%972%3C/text%3E%3C/svg%3E") 3 2, copy;
}

.brushing[data-brush="3"] .dp-cell {
    cursor: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='32' viewBox='0 0 40 32'%3E%3Cpath d='M3 2v15.5l4.2-3.8 2.9 6.8 2.7-1.2-2.9-6.6H15z' fill='%23fff' stroke='%23000' stroke-width='1.2' stroke-linejoin='round'/%3E%3Crect x='12.5' y='17.5' width='26' height='13' rx='4' fill='%2315101f' stroke='%23fff' stroke-width='1.2'/%3E%3Ctext x='25.5' y='27.6' font-family='Arial%2CHelvetica%2Csans-serif' font-size='8' font-weight='700' fill='%23fff' text-anchor='middle'%3E%C3%973%3C/text%3E%3C/svg%3E") 3 2, copy;
}

.brushing[data-brush="4"] .dp-cell {
    cursor: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='32' viewBox='0 0 40 32'%3E%3Cpath d='M3 2v15.5l4.2-3.8 2.9 6.8 2.7-1.2-2.9-6.6H15z' fill='%23fff' stroke='%23000' stroke-width='1.2' stroke-linejoin='round'/%3E%3Crect x='12.5' y='17.5' width='26' height='13' rx='4' fill='%2315101f' stroke='%23fff' stroke-width='1.2'/%3E%3Ctext x='25.5' y='27.6' font-family='Arial%2CHelvetica%2Csans-serif' font-size='8' font-weight='700' fill='%23fff' text-anchor='middle'%3E%C3%974%3C/text%3E%3C/svg%3E") 3 2, copy;
}

.brushing[data-brush="ghost"] .dp-cell {
    cursor: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='32' viewBox='0 0 40 32'%3E%3Cpath d='M3 2v15.5l4.2-3.8 2.9 6.8 2.7-1.2-2.9-6.6H15z' fill='%23fff' stroke='%23000' stroke-width='1.2' stroke-linejoin='round'/%3E%3Crect x='12.5' y='17.5' width='26' height='13' rx='4' fill='%2315101f' stroke='%23fff' stroke-width='1.2'/%3E%3Ctext x='25.5' y='27.6' font-family='Arial%2CHelvetica%2Csans-serif' font-size='8' font-weight='700' fill='%23fff' text-anchor='middle'%3Eghost%3C/text%3E%3C/svg%3E") 3 2, copy;
}

@media (prefers-reduced-motion: reduce) {
    .dp-cell {
        transition: none;
    }
}

.dp-cell:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 1px;
}

/* Narrow: a slot's row wraps into two rows of 8 */
@media (max-width: 639.98px) {

    .dp-numbers,
    .dp-row {
        grid-template-columns: repeat(8, minmax(0, 1fr));
    }

    .dp-numbers .dp-num:nth-child(n + 10),
    .dp-numbers .dp-head {
        display: none;
    }

    .dp-row .dp-head {
        grid-column: 1 / -1;
    }

    .dp-cell {
        height: 30px;
    }
}
</style>
