<!-- src/components/ShapePad.vue -->
<!-- A card's screen that you drag (PR 77, option C of the plain cards' mockups): Envelope, Pitch,
     Filter, FM and Unison each draw what their settings do (src/lib/shapeViews.ts) in the slot,
     as SVG in a `w` × `h` box, and a drag on the picture changes them. The pad only reports
     where the pointer is, in the box's own units; its card decides what that sets. Every
     setting also has a mini knob beside the pad (for fine steps, the keyboard and MIDI learn),
     so the pad is for the pointer only: it takes no focus and is hidden from screen readers.
     The cards' shared styles (the card, its mini knobs, FM's and Unison's ribbon and keys) are
     in this file's second <style> block.
     With `reach` (Drift's swarm screen, item 52), a press takes hold only near a grip, with any
     pointer, and a click anywhere else is the card's (`miss`: Drift's plays the chord). -->
<template>
    <div class="sp-pad" :class="{ dragging, 'is-disabled': disabled, 'has-reach': reach != null, 'is-near': near }" aria-hidden="true"
        @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp" @pointerleave="near = false" @touchmove="onTouchMove" @click="onClick">
        <!-- Behind the curve: what the sound does (the spectrum on Filter, the hit on Envelope;
             src/components/cardViews.ts) -->
        <slot name="under" />
        <svg :viewBox="`0 0 ${w} ${h}`" preserveAspectRatio="none">
            <slot />
        </svg>
        <span v-for="p in handles" :key="p.id" class="sp-handle" :class="{ on: dragging && active === p.id }"
            :style="{ left: `${(p.x / w) * 100}%`, top: `${(p.y / h) * 100}%` }"></span>
        <!-- On a touch screen, a grip for a pad that has none (FM, Unison): where its value is -->
        <span v-if="touchGrip && !handles.length" class="sp-handle sp-touch-grip" :class="{ on: dragging }"
            :style="{ left: `${(touchGrip.x / w) * 100}%`, top: `${(touchGrip.y / h) * 100}%` }"></span>
        <span v-if="title || readout" class="sp-title" :class="{ right: titleRight }">{{ title }}<small v-if="readout" class="sp-read" :style="{ '--n': Math.max(...lines.map((l) => l.length)) }"><template
            v-for="(line, l) in lines" :key="l"><b v-if="l"></b><template
            v-for="(part, i) in line.split(' · ')" :key="i"><i v-if="i"> · </i><span>{{ part }}</span></template></template></small></span>
        <span v-if="hint" class="sp-hint">{{ hint }}</span>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';

export type PadHandle = { id: string; x: number; y: number };
export type PadPoint = { x: number; y: number };

const props = withDefaults(defineProps<{
    w: number;
    h: number;
    handles?: PadHandle[];   // the round grips, in the box's units
    active?: string;         // the grip being dragged
    title?: string;
    readout?: string;        // the settings in numbers, under the title
    titleRight?: boolean;
    hint?: string;           // what a drag does ("↕ amount"), where there are no grips
    touchGrip?: PadPoint | null; // a pad without grips: where a touch takes hold (shown on touch screens only)
    disabled?: boolean;
    reach?: number | null;   // px: a press takes hold only this near a grip; elsewhere a click is `miss`
}>(), { handles: () => [], active: '', title: '', readout: '', titleRight: false, hint: '', touchGrip: null, disabled: false, reach: null });
// The readout's own lines (the swarm's has two)
const lines = computed(() => props.readout.split('\n'));

const emit = defineEmits<{
    (e: 'start', p: PadPoint): void;
    (e: 'move', p: PadPoint): void;
    (e: 'end'): void;
    (e: 'miss'): void;
}>();

const dragging = ref(false);
// With `reach`: the pointer is near a grip (the cursor offers to grab it), and the last press
// took hold of nothing (its click is the card's)
const near = ref(false);
let missed = false;

function point(e: PointerEvent): PadPoint {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * props.w, y: ((e.clientY - r.top) / r.height) * props.h };
}
// A touch screen (PR 107): a finger scrolling the page shouldn't turn a setting where it lands,
// so a touch only takes hold within TOUCH_REACH px of a grip (a pad's own, or its touchGrip);
// anywhere else the page scrolls (touch-action: pan-y). A mouse or a pen drags from anywhere,
// as before.
const TOUCH_REACH = 22;
function nearGrip(e: PointerEvent, reach = TOUCH_REACH): boolean {
    const grips = props.handles.length ? props.handles : (props.touchGrip ? [props.touchGrip] : []);
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return grips.some((g) => Math.hypot(r.left + (g.x / props.w) * r.width - e.clientX,
        r.top + (g.y / props.h) * r.height - e.clientY) <= reach);
}
function onDown(e: PointerEvent) {
    missed = false;
    if (props.disabled || e.button > 0) return;
    if (props.reach != null && !nearGrip(e, Math.max(props.reach, e.pointerType === 'touch' ? TOUCH_REACH : 0))) {
        missed = true;
        return;
    }
    if (e.pointerType === 'touch' && !nearGrip(e)) return;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture?.(e.pointerId);
    // Marked at once (the class follows a tick later), so phone mode's swipe between pages,
    // which hears this press next, leaves a drag on the screen alone
    el.dataset.held = '';
    dragging.value = true;
    const p = point(e);
    emit('start', p);
    emit('move', p);
}
function onMove(e: PointerEvent) {
    if (dragging.value) emit('move', point(e));
    else if (props.reach != null && e.pointerType !== 'touch') near.value = nearGrip(e, props.reach);
}
// A click listener makes the screen a target for the browser's touch adjustment, which moves a
// finger to the nearest clickable element: without it, a finger on FM's grip at the screen's
// bottom edge (its default Amount) pressed the ratio key under it instead
function onClick() {
    if (missed && !props.disabled) emit('miss');
    missed = false;
}
// While a grip is held, the page mustn't scroll under the finger (pan-y would let it)
function onTouchMove(e: TouchEvent) {
    if (dragging.value && e.cancelable) e.preventDefault();
}
function onUp(e: PointerEvent) {
    delete (e.currentTarget as HTMLElement).dataset.held;
    if (!dragging.value) return;
    dragging.value = false;
    emit('end');
}
</script>

<script lang="ts">
// The grip nearest a point: the one a drag that starts there takes hold of
export function nearestHandle(handles: PadHandle[], p: PadPoint): string {
    return handles.reduce((a, b) => (Math.hypot(a.x - p.x, a.y - p.y) <= Math.hypot(b.x - p.x, b.y - p.y) ? a : b)).id;
}
</script>

<style>
/* ── the screen ── in each theme's screen colours, as the LFO card's */
.sp-pad {
    --sp-bg: #0c1118;
    --sp-ink: #cfe0ff;
    --sp-line: var(--sp-ink); /* the screen's own ink, as the LFO card's (the accent until PR 93) */
    position: relative;
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    border-radius: 6px;
    background: var(--sp-bg);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.07), inset 0 2px 10px rgba(0, 0, 0, 0.7), 0 0 0 2px rgba(0, 0, 0, 0.45);
    overflow: hidden;
    cursor: grab;
    /* A finger scrolls the page from anywhere but a grip (onDown, onTouchMove) */
    touch-action: pan-y pinch-zoom;
    user-select: none;
    -webkit-user-select: none;
}

.theme-analog .sp-pad {
    --sp-bg: #160f05;
    --sp-ink: #ffcf8a;
}

/* With `reach`: a click away from the grips is the card's (Drift's plays the chord) */
.sp-pad.has-reach {
    cursor: pointer;
}

.sp-pad.has-reach.is-near {
    cursor: grab;
}

.sp-pad.has-reach.dragging {
    cursor: grabbing;
}

.sp-pad.dragging {
    cursor: grabbing;
    box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--sp-ink), transparent 30%), inset 0 2px 10px rgba(0, 0, 0, 0.7), 0 0 0 2px rgba(0, 0, 0, 0.45);
}

.sp-pad.is-disabled {
    cursor: default;
}

.sp-under {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
}

.sp-pad svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
}

.sp-line {
    fill: none;
    stroke: var(--sp-line);
    stroke-width: 1.7;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
}

.sp-line.sp-fill {
    fill: color-mix(in oklab, var(--sp-line), transparent 82%);
}

.sp-line.sp-voice {
    stroke-opacity: 0.75;
}

/* Where something starts before it settles (the filter envelope), and softer steps */
.sp-ghost {
    fill: none;
    stroke: var(--sp-line);
    stroke-opacity: 0.6;
    stroke-dasharray: 3 3;
    vector-effect: non-scaling-stroke;
}

.sp-axis {
    stroke: var(--sp-ink);
    stroke-opacity: 0.28;
    stroke-dasharray: 2 3;
    vector-effect: non-scaling-stroke;
}

.sp-dot {
    fill: var(--sp-ink);
}

/* The LFO's movement, in its own colour (as on the knobs) */
.sp-lfo {
    fill: none;
    stroke: var(--lfo-mod);
    stroke-width: 1.5;
    vector-effect: non-scaling-stroke;
}

.sp-lfo-range {
    fill: var(--lfo-mod);
    fill-opacity: 0.14;
}

.is-off .sp-line,
.is-disabled .sp-line {
    stroke-opacity: 0.4;
}

.is-off .sp-dot {
    fill-opacity: 0.4;
}

.sp-handle {
    position: absolute;
    width: 11px;
    height: 11px;
    margin: -5.5px 0 0 -5.5px;
    border-radius: 50%;
    background: var(--sp-bg);
    box-shadow: 0 0 0 2px var(--sp-line), 0 0 8px color-mix(in oklab, var(--sp-line), transparent 45%);
    pointer-events: none;
}

.sp-handle.on {
    background: var(--sp-line);
}

.is-disabled .sp-handle {
    display: none;
}

/* FM's and Unison's grip, for a finger only: a mouse drags them from anywhere */
.sp-touch-grip {
    display: none;
}

@media (pointer: coarse) {
    .sp-touch-grip {
        display: block;
    }

    .is-disabled .sp-touch-grip {
        display: none;
    }
}

.sp-title,
.sp-hint {
    position: absolute;
    line-height: 1;
    text-transform: uppercase;
    color: var(--sp-ink);
    pointer-events: none;
    white-space: nowrap;
}

/* A halo of the screen's own dark keeps the words clear of the curve and the grips under them (item 85) */
.sp-title,
.sp-hint {
    text-shadow: 0 0 2px var(--sp-bg), 0 0 2px var(--sp-bg), 0 0 4px var(--sp-bg), 0 0 4px var(--sp-bg), 0 0 6px var(--sp-bg);
}

/* Filter's grip lives at the top of its screen, so its numbers are at the foot */
.filter-card .sp-title {
    bottom: 6px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
}

.sp-title {
    left: 6px;
    top: 5px;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.14em;
}

.sp-title.right {
    left: auto;
    right: 6px;
    text-align: right;
}

/* The numbers ("−23 st · 246 ms") on one line, or, where they don't fit (`--n` letters of the
   monospace's `1ch`), one under the other and no dot between them */
.sp-title:has(.sp-read) {
    left: 6px;
    right: 6px;
}

.sp-title .sp-read {
    display: flex;
    flex-wrap: wrap;
    --over: calc((var(--n) * 1ch + var(--clear, 0px) - 100%) * 999);
}

/* On the right, clear of the handle in the screen's left corner */
.sp-title.right .sp-read {
    --clear: 14px;
    justify-content: flex-end;
}

.sp-read span {
    flex: none;
    min-width: clamp(0px, var(--over), 100%);
}

/* A line of its own from here */
.sp-read b {
    flex: 0 0 100%;
}

.sp-read i {
    flex: none;
    width: clamp(0px, -1 * var(--over), 3ch);
    overflow: hidden;
    font-style: normal;
    white-space: pre;
}

.sp-title small {
    display: block;
    margin-top: 2.5px;
    font-size: 10px;
    line-height: 11px;
    font-weight: 400;
    letter-spacing: 0;
}

.sp-hint {
    right: 5px;
    top: 5px;
    font-size: 10px;
    letter-spacing: 0;
    opacity: 0.75;
}

/* Unison's is two words long: under its numbers, as FM's ratio is; its keys a hair closer, "4 VOICES"
   in one */
.uni-unit .sp-hint {
    left: 6px;
    right: auto;
    top: 18px;
}

.uni-unit .sp-key {
    letter-spacing: -0.03em;
}

/* ── the cards ── a screen and its mini knobs, side by side, in a card as tall as before */
/* (.module: over DrumSequencer's own .pt-card padding) */
.module .pt-card.sp-card {
    min-height: 115px;
    padding: 9px 10px;
}

.sp-body {
    flex: 1 1 auto;
    display: flex;
    align-items: stretch;
    gap: 8px;
    min-width: 0;
    min-height: 0;
}

.sp-minis {
    flex: none;
    display: grid;
    grid-template-columns: auto;
    align-content: center;
    justify-items: center;
    gap: 2px 6px;
}

.sp-minis.four {
    grid-template-columns: auto auto;
}

.sp-mini {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
}

.sp-mini>span:not(.custom-tooltip) {
    font-size: 10px;
    line-height: 9.775px;
    letter-spacing: 0;
    color: var(--pt-text, inherit);
    opacity: 0.85;
    white-space: nowrap;
}

.sp-minis .sp-wide {
    grid-column: 1 / -1;
    display: flex;
    justify-content: center;
    line-height: 1;
}

/* A small toggle under the mini knobs (Pitch's Random) */
.sp-pill {
    --hw-led-size: 5px;
    flex: none;
    padding: 1px 5px 1px 4px;
    border-radius: 5px;
    border: 1px solid transparent;
    font: inherit;
    font-size: 10px;
    line-height: 11.2px;
    letter-spacing: 0.04em;
}

.sp-pill:disabled {
    cursor: default;
    opacity: 0.35;
}

/* ── FM and Unison ── a ribbon switch on the left edge (as Noise's and the LFO's), the screen
   with its choices as keys under it, the mini knobs on the right */
.module .pt-card.sp-unit {
    min-height: 115px;
    padding: 0;
    overflow: hidden;
}

.sp-unit .sp-body {
    gap: 0;
}

.sp-ribbon {
    flex: none;
    position: relative;
    width: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 0;
    cursor: pointer;
    background: linear-gradient(180deg, var(--pt-surface-3, #26263a), var(--pt-surface-1, #151522));
    color: color-mix(in oklab, var(--pt-text, #e5e9ff), transparent 20%);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04), 1px 0 0 rgba(0, 0, 0, 0.7);
    transition: filter 120ms ease;
}

.sp-ribbon:hover {
    filter: brightness(1.06);
}

.sp-ribbon:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: -3px;
}

/* On: only its LED lights, as Noise's (PR 93; the ribbon was filled with the accent until then) */
.sp-ribbon.is-on {
    color: var(--pt-text);
}

.sp-ribbon-led {
    position: absolute;
    top: 9px;
    left: 50%;
    width: 6px;
    height: 6px;
    margin-left: -3px;
    border-radius: 50%;
    background: var(--hw-led-off, rgb(255 255 255 / 0.2));
    box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.35);
}

.sp-ribbon.is-on .sp-ribbon-led {
    background: var(--hw-led, #5effb0);
    box-shadow: 0 0 6px var(--hw-led, #5effb0), 0 0 1px var(--hw-led, #5effb0);
}

.sp-ribbon-label {
    writing-mode: vertical-rl;
    transform: rotate(180deg);
    letter-spacing: 0.2em;
    font-size: 11px;
    font-weight: 600;
}

.sp-face {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: stretch;
    gap: 12px;
    padding: 10px 14px 10px 12px;
}

.sp-screencol {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 5px;
}

/* The choices as soft keys under the screen, as the F-keys under the main one */
.sp-keys {
    flex: none;
    display: flex;
    gap: 4px;
}

.sp-key {
    flex: 1 1 0;
    min-width: 0;
    height: 18px;
    padding: 0 2px;
    border: 0;
    border-radius: 4px;
    /* the caps' colours, per theme (PR 79; they were Dark's in every theme) */
    background: linear-gradient(180deg, var(--cap-hi), var(--cap-lo));
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.1);
    color: color-mix(in oklab, var(--cap-ink) 72%, transparent);
    font: inherit;
    font-size: 10px;
    letter-spacing: 0;
    text-transform: uppercase;
    white-space: nowrap;
    cursor: pointer;
}

.sp-key:hover {
    filter: brightness(1.15);
}

.sp-key:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 1px;
}

/* The chosen key stays down, its label lit in the LEDs' colour, as every other switch (PR 93;
   lit in the accent until then) */
.sp-key.on {
    color: var(--hw-led);
    background: linear-gradient(180deg, color-mix(in oklab, var(--pt-surface-2), black 30%), color-mix(in oklab, var(--pt-surface-2), black 10%));
    box-shadow: inset 0 2px 4px rgb(0 0 0 / 0.6), inset 0 0 0 1px rgb(255 255 255 / 0.06), 0 0 8px color-mix(in oklab, var(--hw-led), transparent 80%);
    text-shadow: 0 0 6px color-mix(in oklab, var(--hw-led), transparent 40%);
}

/* An off card's keys are still read, and pressed (3.1 : 1 at half, until item 85) */
.is-off .sp-key {
    opacity: 0.8;
}

.is-off .sp-mini {
    opacity: 0.85; /* 0.75 until PR 93: FM's Freq, dimmed twice, measured 4.6 : 1 */
}

/* Compact (phone mode's Sound page, PR 106): no screen, so a low card: the ribbon, the keys
   and the mini knobs on one line, the ribbon's name smaller */
.module .pt-card.sp-unit.sp-compact {
    min-height: 0;
}

.sp-compact .sp-face {
    align-items: center;
    gap: 6px;
    padding: 6px 6px 6px 7px;
}

.sp-compact .sp-keys {
    gap: 3px;
}

.sp-compact .sp-screencol {
    justify-content: center;
}

.sp-compact .sp-key {
    height: 24px;
    padding: 0 1px;
    letter-spacing: 0.03em;
}

.sp-compact .sp-key-unit {
    display: none;
}

.sp-compact .sp-minis {
    grid-auto-flow: column;
}

.sp-compact .sp-ribbon {
    width: 26px;
}

.sp-compact .sp-ribbon-led {
    top: 6px;
}

.sp-compact .sp-ribbon-label {
    margin-top: 10px;
    font-size: 10px;
    letter-spacing: 0;
}

/* Plain (the Full view since item 117, A of three mockups): no screen, the knobs over the keys, or over
   Pitch's Scatter under its name */
.sp-plain .sp-face {
    flex-direction: column-reverse; /* the knobs over the keys; Tab goes that way too where the browser can */
    reading-flow: flex-visual;
    justify-content: space-evenly;
    gap: 8px;
    padding: 9px 10px;
}

.sp-plain .sp-screencol {
    flex: none;
}

.sp-plain .sp-minis {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-evenly;
    gap: 8px 4px;
}

.sp-plain .sp-mini {
    zoom: 1.2;
}

.sp-plain .sp-keys {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
}

.sp-plain .sp-key {
    height: 21px;
}

/* Voices: named once, over three short keys */
.uni-unit.sp-plain .sp-keys {
    display: flex;
    flex-wrap: wrap;
}

.uni-unit.sp-plain .sp-keys::before {
    content: "Voices";
    flex: 0 0 100%;
    margin-bottom: -2px;
    font-size: 11px;
    line-height: 14px;
    text-align: center;
}

.uni-unit.sp-plain .sp-key-unit {
    display: none;
}

.sp-cap {
    flex: none;
    font: 700 11px/12px var(--pt-font);
    letter-spacing: .1em;
    text-align: center;
    text-transform: uppercase;
}

.sp-card.sp-plain .sp-minis {
    flex: 1;
    align-content: space-evenly;
}

.sp-card.sp-plain .sp-pill {
    align-self: center;
}
</style>
