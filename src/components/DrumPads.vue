<!-- src/components/DrumPads.vue -->
<!-- The Drums machine's pads (the plan's item 5; option A of the mockups): a row per slot, its
     LED (a click mutes the slot), its name (a click picks the row: Pattern Tools' Step Fills and
     Humanize, and the slot's card, work on it) and its 16 steps. A click turns a step on or off;
     a lit step dragged up or down sets its velocity, its fill showing how loud; a drag sideways
     paints the row's steps on or off (PR 127). Each change is
     one undo step (a drag too: the pointer is held). Under 640 px a row's steps are two rows of 8. -->
<template>
    <div class="drum-pads">
        <div class="dp-numbers" aria-hidden="true">
            <span class="dp-head"></span>
            <span v-for="i in n" :key="i" class="dp-num" :class="{ beat: (i - 1) % 4 === 0 }">{{ i }}</span>
        </div>
        <div v-for="(row, k) in rows" :key="k" class="dp-row" :class="{ picked: k === picked }" :style="{ '--h': hues[k] }"
            role="group" :aria-label="`${names[k]} steps`">
            <div class="dp-head">
                <button type="button" class="dp-led" :class="{ lit: !slots[k].muted }" role="switch" :aria-checked="!slots[k].muted ? 'true' : 'false'"
                    :aria-label="`${names[k]} on`" :title="slots[k].muted ? `${names[k]} is muted: click to hear it` : `Mute ${names[k]}`"
                    @click="emit('toggle-mute', k)"></button>
                <button type="button" class="dp-name" :aria-pressed="k === picked ? 'true' : 'false'" :aria-label="`Pick ${names[k]}`"
                    :title="k === picked ? `${names[k]}: Step Fills and Humanize work on this row` : `Pick ${names[k]} for Step Fills and Humanize`"
                    @click="emit('pick', k)">{{ names[k] }}<small>{{ sources[k] }}</small></button>
            </div>
            <div v-for="(on, i) in row.steps" :key="i" class="dp-wrap">
            <button type="button" class="dp-cell"
                :class="{ on, beat: i % 4 === 0, now: i === currentStep, dim: slots[k].muted, ...varClass(k, i, on) }"
                :style="on ? { '--v': `${Math.round((varOf(k, i)?.ghost ? 0.3 : (row.velocities[i] ?? 1)) * 100)}%` } : undefined"
                :aria-pressed="on ? 'true' : 'false'" :aria-label="`${names[k]}, step ${i + 1}`"
                :title="on ? `${names[k]}, step ${i + 1}: ${Math.round((row.velocities[i] ?? 1) * 100)}% (drag up or down)` : `${names[k]}, step ${i + 1}`"
                @pointerdown="down(k, i, $event)" @keydown.enter.prevent="toggle(k, i)" @contextmenu="look === 'b' ? openStep(k, i, $event) : undefined"
                @keydown.up.prevent="nudge(k, i, $event.shiftKey ? 0.25 : 0.05)" @keydown.down.prevent="nudge(k, i, $event.shiftKey ? -0.25 : -0.05)" @keydown.space.stop
                @click.prevent>
                <template v-if="on && varOf(k, i) && look === 'b' && (varOf(k, i)?.repeats ?? 1) > 1">
                    <span v-for="h in varOf(k, i)!.repeats" :key="h" class="dp-fill dp-slice" :style="{ left: `${((h - 1) / varOf(k, i)!.repeats) * 100}%`, width: `${100 / varOf(k, i)!.repeats}%` }"></span>
                </template>
                <span v-else class="dp-fill"></span>
                <svg v-if="on && look === 'a' && speckled(k, i)" class="dp-specks" viewBox="0 0 40 52" preserveAspectRatio="none" aria-hidden="true">
                    <circle v-for="(d, m) in specks(k, i)" :key="m" :cx="d[0]" :cy="d[1]" r="1.5" />
                </svg>
                <span v-if="on && look === 'a' && (varOf(k, i)?.repeats ?? 1) > 1" class="dp-x">×{{ varOf(k, i)!.repeats }}</span>
                <span v-if="on && look === 'a' && everyDots(k, i)" class="dp-bars"><i v-for="(lit, m) in everyDots(k, i)!" :key="m" :class="{ lit }"></i></span>
                <span v-if="on && look === 'b' && printed(k, i)" class="dp-print">{{ printed(k, i) }}</span>
            </button>
            <button v-if="look === 'a'" type="button" class="dp-more" :aria-label="`${names[k]}, step ${i + 1}: settings`" @pointerdown.stop @click.stop="openStep(k, i, $event)">⋮</button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { DrumRow } from '../audio/drums';
import type { DrumSlot } from '../lib/machines/drums';

// MOCKUP (item 34): a step's variations, and the two looks
type DrumVar = { repeats: number; chance: number; every: string; ghost: boolean };
const props = defineProps<{
    vars?: Record<string, DrumVar>;
    look?: 'a' | 'b' | null;
    brush?: number | 'ghost' | null;
    rows: DrumRow[];
    slots: DrumSlot[];
    names: string[];   // each slot's sound's name
    sources: string[]; // where it came from: "Kit", "Kept"
    hues: number[];    // each slot's colour
    picked: number;
    currentStep: number;
}>();
const emit = defineEmits<{
    (e: 'update:rows', rows: DrumRow[]): void;
    (e: 'pick', slot: number): void;
    (e: 'toggle-mute', slot: number): void;
    (e: 'open-step', p: { slot: number; step: number; rect: DOMRect }): void;
    (e: 'brush-step', p: { slot: number; step: number }): void;
}>();
const varOf = (k: number, i: number) => props.vars?.[`${k}:${i}`];
function varClass(k: number, i: number, on: boolean) {
    const v = on ? varOf(k, i) : undefined;
    return { ghost: !!v?.ghost, chancy: !!v && (v.chance < 100 || v.ghost), [`look-${props.look}`]: !!props.look };
}
const speckled = (k: number, i: number) => { const v = varOf(k, i); return !!v && (v.chance < 100 || v.ghost); };
function specks(k: number, i: number) {
    const v = varOf(k, i)!;
    const chance = v.ghost ? 50 : v.chance;
    const vel = v.ghost ? 0.3 : (props.rows[k].velocities[i] ?? 1);
    let s = 11 + k * 31 + i * 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const out: number[][] = [];
    for (let m = 0; m < Math.round(chance * 0.45); m++) out.push([3 + r() * 34, 52 - r() ** 1.4 * (52 * vel + 6)]);
    return out;
}
function everyDots(k: number, i: number) {
    const e = varOf(k, i)?.every;
    if (!e || e === 'all') return null;
    const [a, b] = e.split('/').map(Number);
    return Array.from({ length: b }, (_, m) => m === a - 1);
}
function printed(k: number, i: number) {
    const v = varOf(k, i);
    if (!v) return '';
    const bits: string[] = [];
    if (v.ghost) bits.push('g');
    else if (v.chance < 100) bits.push(`${v.chance}`);
    if (v.every !== 'all') bits.push(v.every);
    return bits.join(' ');
}
function openStep(k: number, i: number, e: MouseEvent) {
    e.preventDefault();
    const cell = (e.currentTarget as HTMLElement).closest('.dp-wrap')!.querySelector('.dp-cell')!;
    emit('open-step', { slot: k, step: i, rect: cell.getBoundingClientRect() });
}

const n = computed(() => props.rows[0]?.steps.length ?? 16);

function setRow(k: number, f: (r: DrumRow) => DrumRow) {
    emit('update:rows', props.rows.map((r, j) => (j === k ? f(r) : r)));
}
function toggle(k: number, i: number) {
    setRow(k, (r) => ({ ...r, steps: r.steps.map((s, j) => (j === i ? !s : s)) }));
}

// Up and down on a focused lit step: its velocity, 5 % a press (Shift: 25 %)
function nudge(k: number, i: number, d: number) {
    if (!props.rows[k].steps[i]) return;
    const v = Math.round(Math.min(1, Math.max(0.05, (props.rows[k].velocities[i] ?? 1) + d)) * 100) / 100;
    setRow(k, (r) => ({ ...r, velocities: r.velocities.map((x, j) => (j === i ? v : x)) }));
}

// A press on a step (PR 127): the first move decides. Up or down on a lit step sets its velocity
// (60 px: the whole range); sideways paints the steps of its row the pointer crosses the way the
// first one went, on or off (it stays in its row); no move at all is a click, which toggles.
const DRAG_PX = 60;
function down(k: number, i: number, e: PointerEvent) {
    if (e.button !== 0) return;
    if (props.brush) { emit('brush-step', { slot: k, step: i }); return; }
    const row = props.rows[k];
    const lit = row.steps[i];
    const from = row.velocities[i] ?? 1;
    const x0 = e.clientX, y0 = e.clientY;
    let mode: 'vel' | 'paint' | null = null;
    let paintOn = false;
    let last = i;
    const el = e.currentTarget as HTMLElement;
    try { el.setPointerCapture(e.pointerId); } catch { /* */ }
    const setStep = (j: number, on: boolean) => {
        if (props.rows[k].steps[j] !== on) setRow(k, (r) => ({ ...r, steps: r.steps.map((s, m) => (m === j ? on : s)) }));
    };
    const move = (ev: PointerEvent) => {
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
        // The step of this row under the pointer, by its column
        const cells = el.closest('.dp-row')?.querySelectorAll<HTMLElement>('.dp-cell');
        if (!cells) return;
        let j = -1;
        cells.forEach((c, m) => {
            const r = c.getBoundingClientRect();
            if (ev.clientX >= r.left - 2 && ev.clientX <= r.right + 2) j = m;
        });
        if (j < 0 || j === last) return;
        last = j;
        setStep(j, paintOn);
    };
    const up = (ev: PointerEvent) => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
        if (!mode && ev.type === 'pointerup') toggle(k, i);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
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
    font: 700 9px Cousine, ui-monospace, monospace;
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
    font: 700 11px Cousine, ui-monospace, monospace;
    color: hsl(var(--h) 85% 72%);
    text-align: left;
    white-space: nowrap;
    overflow: hidden;
    cursor: pointer;
}

.dp-name small {
    font-weight: 400;
    font-size: 8px;
    letter-spacing: .06em;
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
        linear-gradient(180deg, #363142 0%, #27232f 100%);
    box-shadow:
        0 3px 0 #15121c,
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
        linear-gradient(180deg, #423c50 0%, #2f2a3a 100%);
}

.dp-cell.on {
    box-shadow:
        0 3px 0 #15121c,
        0 5px 10px hsl(var(--h) 90% 55% / .35),
        inset 0 1px 0 rgba(255, 255, 255, .18);
}

.dp-cell:active {
    transform: translateY(2px);
    box-shadow:
        0 1px 0 #15121c,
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

/* MOCKUP (item 34) START */
.dp-wrap { position: relative; min-width: 0; }
.dp-wrap .dp-cell { width: 100%; }
.dp-more {
    position: absolute; top: 3px; right: 3px; z-index: 3;
    width: 13px; height: 16px; padding: 0; border: 0; border-radius: 3px;
    background: rgba(12, 10, 18, .82); color: #e8e2f5; font: 700 10px/16px Cousine, monospace;
    opacity: 0; cursor: pointer; transition: opacity .12s;
}
.dp-wrap:hover .dp-more, .dp-more:focus-visible, .dp-wrap.hover .dp-more { opacity: 1; }
.dp-cell.chancy .dp-fill { opacity: .28; }
.dp-cell.ghost .dp-fill { opacity: .22; }
.dp-specks { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.dp-specks circle { fill: hsl(var(--h) 95% 74%); filter: drop-shadow(0 0 2px hsl(var(--h) 95% 60%)); }
.dp-cell.ghost.look-a::after {
    content: ""; position: absolute; inset: 4px; border-radius: 5px;
    border: 1.5px dashed hsl(var(--h) 85% 70% / .8); pointer-events: none;
}
.dp-x {
    position: absolute; left: 3px; top: 3px; z-index: 2; padding: 0 3px; border-radius: 3px;
    background: rgba(10, 8, 16, .72); color: #fff; font: 700 8.5px/13px Cousine, monospace;
}
.dp-bars { position: absolute; left: 0; right: 0; bottom: 5px; display: flex; justify-content: center; gap: 2px; pointer-events: none; }
.dp-bars i { width: 5px; height: 5px; border-radius: 1px; background: rgba(0, 0, 0, .45); box-shadow: inset 0 0 0 1px rgba(255,255,255,.35); }
.dp-bars i.lit { background: #fff; box-shadow: 0 0 4px #fff; }
.dp-slice { right: auto; transform: scaleX(.78); }
.look-b.chancy .dp-fill { opacity: .45; }
.look-b.ghost .dp-fill { opacity: 1; background: none; box-shadow: inset 0 0 0 2px hsl(var(--h) 85% 70%); border-radius: 50%; inset: auto 30% 6px; height: 12px; }
.dp-print {
    position: absolute; left: 0; right: 0; top: 4px; text-align: center; pointer-events: none;
    font: 700 8.5px Cousine, monospace; color: #fff; text-shadow: 0 1px 2px #000;
}
/* MOCKUP (item 34) END */

@media (prefers-reduced-motion: reduce) {
    .dp-cell {
        transition: none;
    }
}

.dp-cell:focus-visible {
    outline: 2px solid var(--pt-accent, #ff4fd8);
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
