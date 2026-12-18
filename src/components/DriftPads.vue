<!-- src/components/DriftPads.vue -->
<!-- The Drift machine's pads (the plan's item 6; option A of the mockups): six touch plates, one
     per note of the key's chord in thirds (1 3 5 7 9 11), and under them its bars (4 or 8), each
     the chord it holds. A click on a bar picks the bar the plates edit; a click on a plate holds
     it in that bar or lets it go (one undo step). While stopped, either plays the picked bar's
     chord. While playing, the bar playing is lit. Each bar shows its plates as dashes, lowest at
     the bottom, and its chord's name. No line of text under the bars since PR 133 ("The plates
     edit bar 1 · a chord a bar..." confused more than it told: the picked bar is outlined, and
     each plate's title names its bar).
     Under the bars, the notes (the plan's item 43; option C of the mockups, "a roll of the
     notes"): each held note a line across its bars, lowest at the bottom, in its plate's colour,
     so a line running across a bar line is a note that carries on. A click on a bar line (its cap
     at the top lights) strikes the bar after it: its notes start again, the lines cut there. Oct ↑
     in a bar's corner lifts it an octave: its lines move up. A press and a drag across bar lines,
     or across the Oct ↑ keys, sets each the way the first went; one undo step. -->
<template>
    <div class="drift-pads">
        <div class="dr-plates" role="group" :aria-label="`Plates, bar ${picked + 1}`">
            <button v-for="(p, k) in plates" :key="k" type="button" class="dr-plate" :class="{ held: chords[picked]?.[k] }"
                :style="{ '--h': p.hue }" :aria-pressed="chords[picked]?.[k] ? 'true' : 'false'"
                :aria-label="`${p.name} (${p.deg}) in bar ${picked + 1}`"
                :title="chords[picked]?.[k] ? `${p.name}: held in bar ${picked + 1} (click to let it go)` : `Hold ${p.name} in bar ${picked + 1}`"
                @click="emit('toggle', picked, k)">
                <span class="dr-plate-deg">{{ p.deg }}</span>
                <span class="dr-plate-glow" aria-hidden="true"></span>
                <span class="dr-plate-name">{{ p.name }}<small>{{ p.octave }}</small></span>
                <span class="dr-plate-led" aria-hidden="true"></span>
            </button>
        </div>
        <div class="dr-board" :style="{ '--n': length }">
            <div class="dr-len" role="radiogroup" aria-label="Drift bars">
                <span class="dr-cap" aria-hidden="true">Bars</span>
                <button v-for="n in DRIFT_LENGTHS" :key="n" type="button" role="radio" class="hw-cap hw-cap-sm hw-led-top dr-lenbtn"
                    :class="{ 'hw-down': !follow && length === n }" :aria-checked="!follow && length === n ? 'true' : 'false'" :aria-label="`${n} bars`"
                    @click="emit('length', n)">{{ n }}</button>
                <!-- Following the patterns (item 53): bars A–F (A–D until item 70), the slot playing picks the bar -->
                <button type="button" role="radio" class="hw-cap hw-cap-sm hw-led-top dr-lenbtn dr-follow"
                    :class="{ 'hw-down': follow }" :aria-checked="follow ? 'true' : 'false'" aria-label="A–F: a bar for each pattern"
                    :title="follow ? 'A bar for each pattern: A plays bar A, B bar B…' : 'A bar for each pattern (the chain picks them)'"
                    @click="emit('follow')">A–F</button>
            </div>
            <div class="dr-bars" role="radiogroup" aria-label="Bar the plates edit">
                <button v-for="b in bars" :key="b" type="button" role="radio" class="dr-bar"
                    :class="{ picked: b === picked, now: b === playing, struck: strikes[b], lifted: lifts[b] }" :aria-checked="b === picked ? 'true' : 'false'"
                    :aria-label="`Bar ${barName(b)}: ${labels[b] || 'nothing held'}${strikes[b] ? ', struck' : ''}${lifts[b] ? ', an octave up' : ''}`" @click="emit('pick', b)">
                    <span class="dr-bar-n">{{ barName(b) }}</span>
                    <span class="dr-bar-dots" aria-hidden="true"><i v-for="(p, k) in plates" :key="k" :class="{ on: chords[b]?.[k] }" :style="{ '--h': p.hue }"></i></span>
                    <span class="dr-bar-chord">{{ labels[b] || '—' }}</span>
                    <span v-if="lifts[b]" class="dr-bar-oct" aria-hidden="true">Oct ↑</span>
                </button>
            </div>
            <span class="dr-label" aria-hidden="true">Notes<small>click a bar line: its notes start again</small></span>
            <div class="dr-roll" role="group" aria-label="Drift's notes: Strike and Lift" @pointerdown="paintDown" @pointermove="paintMove"
                @pointerup="paintUp" @pointercancel="paintUp">
                <div v-for="b in bars" :key="b" class="dr-cell" :class="{ lifted: lifts[b], now: b === playing }">
                    <i v-for="(p, k) in plates" v-show="chords[b]?.[k]" :key="k" class="dr-line"
                        :class="{ in: joined[b][k], out: joined[(b + 1) % length][k] }" :style="{ '--h': p.hue, '--k': k }"></i>
                    <button type="button" class="dr-join" :class="{ lit: strikes[b], idle: !carried[b].some(Boolean) }" data-mark="strike" :data-bar="b"
                        :aria-pressed="strikes[b] ? 'true' : 'false'" :aria-label="`Strike bar ${barName(b)}`" :title="strikeTitle(b)"
                        @click="keyClick($event, 'strike', b)"><span class="dr-join-line"></span><span class="dr-join-cap"></span></button>
                    <button type="button" class="dr-oct" :class="{ lit: lifts[b] }" data-mark="lift" :data-bar="b"
                        :aria-pressed="lifts[b] ? 'true' : 'false'" :aria-label="`Lift bar ${barName(b)} an octave`"
                        :title="lifts[b] ? `Bar ${b + 1} plays an octave up (click: back down)` : `Play bar ${b + 1} an octave up`"
                        @click="keyClick($event, 'lift', b)">Oct ↑</button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { DRIFT_LENGTHS } from '../audio/drift';
import { carriesOn } from '../lib/machines/drift';
import { SLOT_NAMES } from '../lib/patterns/slots';

type Mark = 'strike' | 'lift';
const props = defineProps<{
    plates: { name: string; octave: string; deg: string; hue: number }[];
    chords: boolean[][];
    length: number;
    labels: string[];   // each bar's chord name ('' for nothing held)
    picked: number;     // the bar the plates edit
    playing: number;    // the bar playing, −1 while stopped
    strikes: boolean[]; // Strike and Lift per bar (item 43)
    lifts: boolean[];
    follow?: boolean;   // following the patterns (item 53): bars A–F
}>();
const emit = defineEmits<{
    (e: 'toggle', bar: number, plate: number): void;
    (e: 'pick', bar: number): void;
    (e: 'length', n: number): void;
    (e: 'follow'): void;
    (e: 'mark', kind: Mark, bar: number, on: boolean): void;
}>();

// The roll: which notes carry on from the bar before into each bar (as they play: not across a
// Lift's octave), and which still join there once a Strike cuts them
const bars = computed(() => Array.from({ length: props.length }, (_, b) => b));
const carried = computed(() => bars.value.map((b) =>
    carriesOn(props.chords, props.length, (b - 1 + props.length) % props.length, { lifts: props.lifts })));
const joined = computed(() => carried.value.map((c, b) => c.map((v) => v && !props.strikes[b])));
// A bar's name: 1–8, or A–F while it follows the patterns (item 53; six since item 70)
const barName = (b: number) => (props.follow ? SLOT_NAMES[b] ?? String(b + 1) : String(b + 1));
function strikeTitle(b: number) {
    const names = props.plates.filter((_, k) => carried.value[b][k]).map((p) => p.name).join(' ');
    if (props.strikes[b]) return `Bar ${b + 1} starts its notes again (click: ${names ? `${names} carry on` : 'off'})`;
    return names ? `${names} carry on into bar ${barName(b)}: click to start them again` : `Strike bar ${barName(b)}: its notes start again`;
}

// A press on a bar line or an Oct ↑ sets it (the way it isn't), and a drag sets the others of
// its kind it crosses that way; a keyboard's Enter or Space (a click with no pointer) toggles
let paint: { kind: Mark; on: boolean; last: number } | null = null;
const list = (kind: Mark) => (kind === 'strike' ? props.strikes : props.lifts);
function markAt(e: PointerEvent): { kind: Mark; bar: number } | null {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-mark]') as HTMLElement | null;
    return el ? { kind: el.dataset.mark as Mark, bar: Number(el.dataset.bar) } : null;
}
function paintDown(e: PointerEvent) {
    const at = markAt(e);
    if (!at || e.button !== 0) return;
    paint = { kind: at.kind, on: !list(at.kind)[at.bar], last: at.bar };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    emit('mark', at.kind, at.bar, paint.on);
}
function paintMove(e: PointerEvent) {
    if (!paint) return;
    const at = markAt(e);
    if (!at || at.kind !== paint.kind || at.bar === paint.last) return;
    // A quick move skips keys between: they're set too
    const lo = Math.min(at.bar, paint.last), hi = Math.max(at.bar, paint.last);
    paint.last = at.bar;
    for (let b = lo; b <= hi; b++) if (!!list(paint.kind)[b] !== paint.on) emit('mark', paint.kind, b, paint.on);
}
function paintUp() { paint = null; }
function keyClick(e: MouseEvent, kind: Mark, bar: number) {
    if (e.detail === 0) emit('mark', kind, bar, !list(kind)[bar]);
}
</script>

<style scoped>
.drift-pads {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 4px 12px 6px 4px;
}

/* The plates: brushed metal, a held one lit in its note's colour */
.dr-plates {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 8px;
    min-height: 96px;
}

.dr-plate {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: flex-start;
    min-width: 0;
    padding: 8px 10px;
    border-radius: 10px;
    border: 1px solid rgba(255, 255, 255, .16);
    background:
        repeating-linear-gradient(90deg, rgba(255, 255, 255, .025) 0 1px, transparent 1px 3px),
        linear-gradient(160deg, #3c4150, #1d2029 70%);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .18), inset 0 -3px 8px rgba(0, 0, 0, .45), 0 2px 0 rgba(0, 0, 0, .5);
    color: #dfe4f2;
    overflow: hidden;
    cursor: pointer;
    text-align: left;
    transition: transform .06s;
}

.dr-plate:active {
    transform: translateY(1px);
}

.dr-plate-glow {
    position: absolute;
    inset: 0;
    opacity: 0;
    background: radial-gradient(ellipse at 50% 85%, hsl(var(--h) 90% 60% / .75), transparent 70%);
    transition: opacity .5s;
    pointer-events: none;
}

.dr-plate.held {
    border-color: hsl(var(--h) 90% 66%);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .25), 0 0 14px hsl(var(--h) 90% 60% / .55), 0 2px 0 rgba(0, 0, 0, .5);
}

.dr-plate.held .dr-plate-glow {
    opacity: 1;
}

.dr-plate-deg {
    position: relative;
    font: 700 9px Cousine, ui-monospace, monospace;
    letter-spacing: .08em;
    color: rgba(223, 228, 242, .65);
}

.dr-plate-name {
    position: relative;
    display: flex;
    flex-direction: column;
    font: 700 20px Cousine, ui-monospace, monospace;
    line-height: 1;
}

.dr-plate-name small {
    font-size: 9px;
    font-weight: 400;
    letter-spacing: .06em;
    margin-top: 3px;
    opacity: .75;
}

.dr-plate-led {
    position: absolute;
    top: 9px;
    right: 9px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--hw-led-off, #2c3a33);
    box-shadow: inset 0 1px 1px rgba(0, 0, 0, .5);
}

.dr-plate.held .dr-plate-led {
    background: var(--hw-led, #5dffb0);
    box-shadow: 0 0 6px var(--hw-led, #5dffb0);
}

/* The bars under the plates, and under them the roll (item 43): a column of captions, then the
   bars and the roll in line */
.dr-board {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    column-gap: 10px;
    row-gap: 6px;
    align-items: center;
}

.dr-len {
    display: flex;
    align-items: center;
    gap: 4px;
}

.dr-cap {
    font: 700 9px Cousine, ui-monospace, monospace;
    letter-spacing: .1em;
    text-transform: uppercase;
    color: var(--pt-text-dim, #b9a8d8);
    margin-right: 2px;
}

.dr-lenbtn {
    min-width: 30px;
    font: 700 10px Cousine, ui-monospace, monospace;
}

.dr-follow {
    min-width: 38px;
}

.dr-bars {
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    gap: 5px;
    min-width: 0;
}

.dr-bar {
    position: relative;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 5px 7px;
    border-radius: 6px;
    border: 1px solid rgba(255, 255, 255, .1);
    background: var(--pt-inset, #14101f);
    color: var(--pt-text, #fff);
    min-width: 0;
    cursor: pointer;
}

.dr-bar.picked {
    border-color: var(--hw-led, #5dffb0);
    box-shadow: 0 0 0 1px var(--hw-led, #5dffb0);
}

.dr-bar.now {
    background: color-mix(in oklab, var(--pt-inset, #14101f) 78%, #fff);
}

.dr-bar-n {
    font: 700 9px Cousine, ui-monospace, monospace;
    color: var(--pt-text-dim, #b9a8d8);
}

.dr-bar-dots {
    display: flex;
    flex-direction: column-reverse;
    gap: 1px;
    flex: none;
}

.dr-bar-dots i {
    width: 14px;
    height: 3px;
    border-radius: 1px;
    background: rgba(255, 255, 255, .1);
}

.dr-bar-dots i.on {
    background: hsl(var(--h) 85% 62%);
}

.dr-bar-chord {
    font: 700 12px Cousine, ui-monospace, monospace;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
}

/* A struck bar: its left edge lit; a lifted one: Oct ↑ on its top edge */
.dr-bar.struck {
    box-shadow: inset 3px 0 0 var(--hw-led, #5dffb0);
}

.dr-bar.struck.picked {
    box-shadow: inset 3px 0 0 var(--hw-led, #5dffb0), 0 0 0 1px var(--hw-led, #5dffb0);
}

.dr-bar-oct {
    position: absolute;
    top: -6px;
    right: 6px;
    z-index: 1;
    padding: 1px 4px;
    border-radius: 3px;
    font: 700 8px Cousine, ui-monospace, monospace;
    color: #0b0a12;
    background: var(--hw-led, #5dffb0);
    box-shadow: 0 0 0 2px #0b0a12;
    white-space: nowrap;
}

.dr-label {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    font: 700 9px Cousine, ui-monospace, monospace;
    letter-spacing: .1em;
    text-transform: uppercase;
    color: var(--pt-text-dim, #b9a8d8);
    text-align: right;
    line-height: 1.2;
}

.dr-label small {
    max-width: 100px;
    margin-top: 2px;
    font-size: 8.5px;
    font-weight: 400;
    letter-spacing: 0;
    text-transform: none;
    opacity: .8;
}

/* The roll: a cell per bar, a lane per plate (lowest at the bottom) */
.dr-roll {
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    grid-auto-rows: 68px;
    border-radius: 6px;
    background: linear-gradient(180deg, #0b0a12, #15131f);
    box-shadow: inset 0 1px 3px rgba(0, 0, 0, .8), 0 1px 0 rgba(255, 255, 255, .06);
    /* a drag sets bar lines or Oct ↑ keys; up or down scrolls the page (a phone held upright) */
    touch-action: pan-y;
}

.dr-cell {
    position: relative;
    min-width: 0;
    border-left: 1px solid rgba(255, 255, 255, .07);
}

.dr-cell:first-child {
    border-left: 0;
}

.dr-cell.now {
    background: rgba(255, 255, 255, .045);
}

.dr-cell.lifted {
    background: linear-gradient(180deg, color-mix(in oklab, var(--hw-led, #5dffb0) 12%, transparent), transparent 70%);
}

.dr-line {
    position: absolute;
    left: 9px;
    right: 9px;
    bottom: calc(7px + var(--k) * 5px);
    height: 4px;
    border-radius: 2px;
    background: hsl(var(--h) 85% 62%);
    box-shadow: 0 0 5px hsl(var(--h) 85% 62% / .5);
    pointer-events: none;
    transition: bottom .15s;
}

.dr-cell.lifted .dr-line {
    bottom: calc(14px + var(--k) * 5px);
}

/* A note carried across the bar line: flush with it (in), and on to the next bar (out) */
.dr-line.in {
    left: -1px;
    border-top-left-radius: 0;
    border-bottom-left-radius: 0;
}

.dr-line.out {
    right: 0;
    border-top-right-radius: 0;
    border-bottom-right-radius: 0;
}

/* The bar line before each bar: 20 px wide to click, a cap at its top that lights while struck */
.dr-join {
    position: absolute;
    left: -10px;
    top: 0;
    bottom: 0;
    width: 20px;
    border: 0;
    padding: 0;
    background: transparent;
    cursor: pointer;
    z-index: 1;
}

.dr-cell:first-child .dr-join {
    left: 0;
}

.dr-join-line {
    position: absolute;
    left: 50%;
    top: 16px;
    bottom: 3px;
    border-left: 2px dashed rgba(255, 255, 255, .14);
    transform: translateX(-1px);
}

.dr-join-cap {
    position: absolute;
    left: 50%;
    top: 3px;
    width: 10px;
    height: 12px;
    border-radius: 3px;
    transform: translateX(-50%);
    background: linear-gradient(180deg, #3a3550, #221e33);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .15), 0 1px 0 #000;
}

.dr-cell:first-child .dr-join-line,
.dr-cell:first-child .dr-join-cap {
    left: 7px;
}

.dr-join.idle .dr-join-cap {
    opacity: .55;
}

.dr-join:hover .dr-join-line {
    border-left-color: rgba(255, 255, 255, .45);
}

.dr-join:hover .dr-join-cap {
    opacity: 1;
    background: linear-gradient(180deg, #4a4466, #2b2640);
}

.dr-join.lit .dr-join-line {
    border-left: 3px solid var(--hw-led, #5dffb0);
    box-shadow: 0 0 6px var(--hw-led, #5dffb0);
}

.dr-join.lit .dr-join-cap {
    opacity: 1;
    background: var(--hw-led, #5dffb0);
    box-shadow: 0 0 6px var(--hw-led, #5dffb0);
}

.dr-join:focus-visible,
.dr-oct:focus-visible {
    outline: 2px solid hsl(var(--pt-accent) 80% 62%);
    outline-offset: -2px;
}

.dr-oct {
    position: absolute;
    top: 4px;
    right: 5px;
    z-index: 2;
    height: 18px;
    padding: 0 6px;
    border: 0;
    border-radius: 4px;
    font: 700 9px Cousine, ui-monospace, monospace;
    white-space: nowrap;
    background: rgba(255, 255, 255, .07);
    color: rgba(255, 255, 255, .45);
    cursor: pointer;
}

.dr-oct:hover {
    background: rgba(255, 255, 255, .13);
    color: rgba(255, 255, 255, .8);
}

.dr-oct.lit {
    background: var(--hw-led, #5dffb0);
    color: #0b0a12;
}

@media (prefers-reduced-motion: reduce) {
    .dr-line {
        transition: none;
    }
}

/* 8 bars on a narrow screen: two rows of 4, the roll's too (a note carried from bar 4 to 5 runs
   off the first row's end and in at the second's start) */
@media (max-width: 639.98px) {
    .dr-board[style*="--n: 8"] .dr-roll {
        grid-template-columns: repeat(4, minmax(0, 1fr));
    }

    .dr-board[style*="--n: 8"] .dr-roll {
        grid-auto-rows: 60px;
    }

    .dr-board[style*="--n: 8"] .dr-cell:nth-child(4n + 1) {
        border-left: 0;
    }

    .dr-board[style*="--n: 8"] .dr-cell:nth-child(4n + 1) .dr-join {
        left: 0;
    }

    .dr-board[style*="--n: 8"] .dr-cell:nth-child(4n + 1) :is(.dr-join-line, .dr-join-cap) {
        left: 7px;
    }

    .dr-board[style*="--n: 8"] .dr-cell:nth-child(n + 5) {
        border-top: 1px solid rgba(255, 255, 255, .07);
    }
}

@media (max-width: 639.98px) {
    .dr-plates {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        min-height: 0;
    }

    .dr-plate {
        min-height: 58px;
    }

    .dr-board {
        grid-template-columns: minmax(0, 1fr);
        row-gap: 4px;
    }

    .dr-bars {
        grid-template-columns: repeat(4, minmax(0, 1fr));
    }

    .dr-label {
        flex-direction: row;
        align-items: baseline;
        gap: 6px;
        margin-top: 4px;
        text-align: left;
    }

    .dr-label small {
        max-width: none;
    }
}
</style>
