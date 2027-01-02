<!-- src/components/ChopRow.vue -->
<!-- Chop (the plan's item 65; C1 of the placement mockups): the rail's row under the machines,
     set apart from them as the patterns are. A fifth pedal that cuts the sound in time before the
     other pedals (src/audio/chop.ts), each machine's Pedals deciding how much of it. Not a machine:
     a click picks nothing. The Chop toggle (a cap with its light, as Chain's) where the machines'
     light and name are; Cut and Fill, windows that open their list; Every, a cap that steps 1, 2,
     4, 8 and At change (item 75: "Chg", "At change" where there's room; Shift+click back);
     Depth, a mini knob; and a small screen where the machines' steps are: the bar, its open parts
     high, the fill over its end, a dash a bar of the fill's cycle (the fill's bar lit, the bar
     playing bright; At change one dash, lit on a bar that ends a change) and the playhead. While
     the chain plays, the screen shows what its bar asks (`song`: nothing in a cell Chop is left
     out of). DrumSequencer applies the changes (`set`). -->
<template>
    <div class="chop-box">
    <div ref="root" class="chop-row" :class="{ off: !chop.enabled }" role="group" aria-label="Chop">
        <button type="button" class="hw-cap hw-cap-sm hw-led-left cr-toggle" :class="{ 'hw-down': chop.enabled }"
            role="switch" :aria-checked="chop.enabled ? 'true' : 'false'" aria-label="Chop"
            :title="chop.enabled ? 'Chop on' : 'Chop off'" @click="set({ enabled: !chop.enabled })">Chop</button>

        <div v-for="k in (['cut', 'fill'] as const)" :key="k" class="cr-pick" :class="`cr-${k}`">
            <span class="cr-cap" aria-hidden="true">{{ k === 'cut' ? 'Cut' : 'Fill' }}</span>
            <button :ref="(el) => { winEls[k] = el as HTMLButtonElement | null; }" type="button" class="cr-win"
                :aria-label="`${k === 'cut' ? 'Cut' : 'Fill'}: ${words(k, chop[k])}`" aria-haspopup="listbox"
                :aria-expanded="open === k ? 'true' : 'false'" :title="tips(k, chop[k])" @click="toggle(k)"
                @keydown="onWinKey(k, $event)">{{ k === 'fill' ? chopFillWindow(chop.fill) : words(k, chop[k]) }}</button>
            <div v-if="open === k" :ref="(el) => { listEl = el as HTMLElement | null; }" class="cr-list" :class="{ up }" role="listbox"
                :aria-label="k === 'cut' ? 'Cut' : 'Fill'">
                <button v-for="v in (k === 'cut' ? cutsOffered(chop.cut) : CHOP_FILLS)" :key="v" type="button" role="option" class="cr-item"
                    :class="{ on: v === chop[k] }" :aria-selected="v === chop[k] ? 'true' : 'false'"
                    @click="choose(k, v)"><b>{{ words(k, v) }}</b><small>{{ tips(k, v) }}</small></button>
            </div>
        </div>

        <div class="cr-every">
            <span class="cr-cap" aria-hidden="true">Every</span>
            <button type="button" class="hw-cap hw-cap-sm cr-n" :aria-label="`Fill ${everyWords}`"
                :title="atChange ? 'A fill at each change: on the last bar before the song moves to another pattern, and on its last (Shift+click: back)'
                    : `A fill every ${barsWord(everyN)} (Shift+click: back)`"
                @click="set({ every: stepIn(CHOP_EVERY, chop.every, $event.shiftKey ? -1 : 1) })"><template v-if="atChange"><span
                class="cr-chg">Chg</span><span class="cr-n-unit">At change</span></template><template v-else><span>{{ everyN }}</span><span
                class="cr-n-unit"> bar{{ everyN > 1 ? 's' : '' }}</span></template></button>
        </div>

        <div class="cr-depth" :title="`Depth ${pct(chop.depth)}`">
            <span class="cr-cap" aria-hidden="true">Depth</span>
            <span v-if="turning" class="cr-pop">{{ pct(chop.depth) }}</span>
            <Knob midi-id="chop.depth" :modelValue="chop.depth" @update:modelValue="(v: number) => set({ depth: v })"
                label="Chop depth" hideLabel size="mini" :value-text="pct(chop.depth)" :min="0" :max="1" :step="0.01"
                :useThemeArc="true" @knobStart="turning = true" @knobEnd="turning = false" />
        </div>

        <div class="cr-screen" :title="summary" aria-hidden="true">
            <svg :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none">
                <line v-for="b in 3" :key="b" :x1="x(b * 4)" :x2="x(b * 4)" y1="0" :y2="H" class="cr-beat" />
                <path :d="view.gate" class="cr-gate" />
                <path v-if="view.slices" :d="view.slices" class="cr-gate" />
                <path v-if="view.fill" :d="view.fill" class="cr-fill" />
                <line v-if="head >= 0" :x1="x(head)" :x2="x(head)" y1="0" :y2="H" class="cr-head" />
            </svg>
            <span class="cr-bars"><i v-for="b in everyN" :key="b"
                :class="{ fill: b === everyN && chop.fill !== 'off' && (!atChange || !!view.move), half: halfBar === b - 1, now: playing && b - 1 === cycleBar }"></i></span>
        </div>
    </div>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import Knob from './Knob.vue';
import { useLayer } from '../composables/useLayer';
import {
    cutsOffered, CHOP_CUT_TIPS, CHOP_CUT_WORDS, CHOP_EVERY, CHOP_FILLS, CHOP_FILL_TIPS, CHOP_FILL_WORDS, chopFillWindow, chopMoves, stepIn, type Chop,
    type ChopSongBar,
} from '../lib/machines/chop';
import { barMove, CLIMB, cutRepeats, ECHO_STEPS, ECHOES, gateWindows, moveStart } from '../audio/chop';
import { pageFloor } from '../lib/pageFloor';

const props = defineProps<{
    chop: Chop;
    playing: boolean;
    step: number;   // the step playing (−1 stopped)
    bar: number;    // the bar playing, counted from Play (−1 stopped), as the engine counts Chop's
    tempo: number;
    swing: number;
    song?: ChopSongBar | null; // the chain's bar playing (item 75): Chop there or not, a change after it
}>();
const emit = defineEmits<{ (e: 'set', v: Partial<Chop>): void }>();
const set = (v: Partial<Chop>) => emit('set', v);

type Kind = 'cut' | 'fill';
const words = (k: Kind, v: string) => (k === 'cut' ? CHOP_CUT_WORDS : CHOP_FILL_WORDS)[v as never] as string;
const tips = (k: Kind, v: string) => (k === 'cut' ? CHOP_CUT_TIPS : CHOP_FILL_TIPS)[v as never] as string;
const barsWord = (n: number) => (n === 1 ? 'bar' : `${n} bars`);
const pct = (v: number) => `${Math.round(v * 100)}%`;
const turning = ref(false);
// Every: 1, 2, 4 or 8 bars, or At change (item 75), whose cycle is a bar
const atChange = computed(() => props.chop.every === 'change');
const everyN = computed(() => (typeof props.chop.every === 'number' ? props.chop.every : 1));
const everyWords = computed(() => (atChange.value ? 'at each change' : `every ${barsWord(everyN.value)}`));

// The lists: a click elsewhere or Esc closes one; ↑ ↓ move through it; ← → on a window step it.
// One opens upwards where the window ends too soon (item 83: the rail is under the pads)
const open = ref<Kind | null>(null);
const up = ref(false);
const root = ref<HTMLElement | null>(null);
const winEls: Record<Kind, HTMLButtonElement | null> = { cut: null, fill: null };
let listEl: HTMLElement | null = null;
function toggle(k: Kind) {
    if (open.value === k) { close(); return; }
    open.value = k;
    up.value = false;
    nextTick(() => {
        const list = listEl?.getBoundingClientRect(), key = winEls[k]?.getBoundingClientRect();
        up.value = !!list && !!key && list.bottom > pageFloor() - 8 && key.top > list.height + 12;
    });
}
function choose(k: Kind, v: string) {
    close();
    set({ [k]: v } as Partial<Chop>);
}
function close() { open.value = null; }
function onWinKey(k: Kind, e: KeyboardEvent) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const list = k === 'cut' ? cutsOffered(props.chop.cut) : CHOP_FILLS;
    set({ [k]: stepIn<string>(list, props.chop[k], e.key === 'ArrowRight' ? 1 : -1) } as Partial<Chop>);
}
function onDown(e: PointerEvent) {
    if (root.value && !root.value.contains(e.target as Node)) close();
}
watch(open, (on) => (on ? document.addEventListener('pointerdown', onDown) : document.removeEventListener('pointerdown', onDown)));
onBeforeUnmount(() => document.removeEventListener('pointerdown', onDown));
useLayer(open, () => listEl, close, { list: true });

// The screen: the bar playing (stopped, the cycle's last, with the full fill), in steps
const W = 160;
const H = 30;
const TOP = 3;
const x = (s: number) => (s / 16) * W;
const cycleBar = computed(() => (props.bar < 0 ? -1 : props.bar % everyN.value));
const shownBar = computed(() => (props.playing && props.bar >= 0 ? props.bar : everyN.value - 1));
// Roll every 2 bars or more: the short roll's bar halfway
const halfBar = computed(() => (props.chop.fill === 'roll' && everyN.value >= 2 ? everyN.value / 2 - 1 : -1));
const head = computed(() => (props.playing && props.chop.enabled && props.step >= 0 ? props.step + 0.5 : -1));

const view = computed(() => {
    // What the bar asks (item 75): playing, the chain's marks and changes; stopped, a change
    // (At change shows its fill)
    const c = { ...chopMoves(props.chop, props.playing ? props.song ?? null : { on: true, change: true }), depth: props.chop.depth };
    const stepS = 60 / Math.max(1, props.tempo) / 4;
    const move = barMove(c, shownBar.value, stepS);
    const from = move ? moveStart(move, 16, 1) : null;
    const low = H - (H - TOP) * (1 - c.depth);
    const y = (open: boolean) => (open ? TOP : low);
    // The gate: open (high) or shut (as low as Depth leaves it), its edges drawn upright
    let gate = `M0 ${y(true)}`;
    let at = 0;
    for (const w of gateWindows(c.cut, { t0: 0, stepS: 1, swing: props.swing, steps: 16 }, from)) {
        if (w.a > at + 1e-6) gate += ` L${x(at)} ${y(false)} L${x(w.a)} ${y(false)}`;
        gate += ` L${x(w.a)} ${y(true)} L${x(Math.min(w.b, from ?? 16))} ${y(true)}`;
        at = Math.min(w.b, from ?? 16);
        if (!w.open) gate += ` L${x(at)} ${y(false)}`;
    }
    if (at < (from ?? 16)) gate += ` L${x(from ?? 16)} ${y(false)}`;
    // Scatter, Spread and Skip: a tick at each repeat (the plan's own, cutRepeats())
    let slices = '';
    for (const r of cutRepeats(c.cut, { t0: 0, stepS: 1, swing: props.swing, steps: 16, bar: shownBar.value }, from, false)) {
        for (let s = r.from; s < r.to - 1e-6; s += r.len) if (s - r.src > 1e-6) slices += ` M${x(s)} ${TOP + 7} L${x(s)} ${H}`;
    }
    // The fill over the bar's end: a roll's or a climb's slices, an echo's, a bar at half speed, or the stop's speed falling (and spinning back)
    let fill = '';
    if (move === 'roll' || move === 'short') {
        const parts: [number, number, number][] = move === 'roll' ? [[8, 12, 2], [12, 14, 2], [14, 16, 4]] : [[14, 16, 4]];
        for (const [s, e, n] of parts) for (let k = 0; k < n; k++) {
            const l = (e - s) / n;
            fill += ` M${x(s + k * l)} ${H} L${x(s + k * l)} ${TOP} L${x(s + (k + 0.6) * l)} ${TOP} L${x(s + (k + 0.6) * l)} ${H}`;
        }
    } else if (move === 'climb') {
        // (its slices higher and higher, as it sounds)
        for (let k = 0; k < CLIMB; k++) {
            const s = from! + k, top = H - (H - TOP) * (0.25 + (0.75 * k) / (CLIMB - 1));
            fill += ` M${x(s)} ${H} L${x(s)} ${top} L${x(s + 0.6)} ${top} L${x(s + 0.6)} ${H}`;
        }
    } else if (move === 'echo') {
        // (beat 3's slice, then its echoes, each lower)
        for (let k = 0; from! + k * ECHO_STEPS < 16; k++) {
            const s = from! + k * ECHO_STEPS, e = Math.min(16, s + ECHO_STEPS * 0.8), top = H - (H - TOP) * (k ? ECHOES[k - 1]! : 1);
            fill += ` M${x(s)} ${H} L${x(s)} ${top} L${x(e)} ${top} L${x(e)} ${H}`;
        }
    } else if (move === 'half') {
        // (the bar's first two beats, each twice as long, lower down)
        const top = H - (H - TOP) * 0.55;
        for (const s of [0, 8]) fill += ` M${x(s)} ${H} L${x(s)} ${top} L${x(s + 6)} ${top} L${x(s + 6)} ${H}`;
    } else if (move) {
        const pts: string[] = [];
        for (let i = 0; i <= 20; i++) {
            const u = i / 20;
            const lvl = move === 'brake' ? (1 - u) ** 2 : 1 - u;
            pts.push(`${x(from! + u * (16 - from!))} ${H - (H - TOP) * lvl}`);
        }
        fill = `M${x(from!)} ${H} L${pts.join(' L')} L${W} ${H}`;
        if (move === 'spin') fill += ` M${x(15.2)} ${H} L${W} ${TOP + 8}`;
    }
    return { gate, slices, fill, move };
});

const summary = computed(() => {
    const c = props.chop;
    const cut = c.cut === 'off' ? 'No cut' : `Cut ${CHOP_CUT_WORDS[c.cut]}`;
    const fill = c.fill === 'off' ? 'no fill' : `${CHOP_FILL_WORDS[c.fill].toLowerCase()} ${everyWords.value}`;
    return `Chop ${c.enabled ? 'on' : 'off'}: ${cut}, ${fill}, depth ${pct(c.depth)}`;
});
</script>

<style scoped>
/* A row of the rail of its own, apart from the machines: their columns, so the screen starts
   where their steps do (14 + 46 = the toggle, then 46 + 34 + 29 + 29 = their Level, Pedals, FX
   and S with a gap less: item 85, as wide as SCATTER, BRAKE, EVERY and DEPTH at 10 px); in a
   container, so a narrow rail puts it on two lines */
.chop-box {
    container: chop-row / inline-size;
    min-width: 0;
}

.chop-row {
    --lcd-bg: #0c1118;
    --lcd-ink: #cfe0ff;
    position: relative;
    display: grid;
    grid-template-columns: 14px 46px 46px 34px 29px 29px minmax(0, 1fr);
    grid-template-areas: "tog tog cut fill every depth screen";
    align-items: center;
    gap: 6px;
    min-width: 0;
    padding: 4px 8px;
    border-radius: 6px;
    background: var(--pt-inset, rgba(0, 0, 0, 0.3));
    font: 700 10px var(--pt-font);
    color: var(--pt-text, #e8e2ff);
}

/* Off, the controls fade, but not Cut's and Fill's lists: those open solid and on top (item 74,
   note 6b: faded with their boxes, they were see-through, and under the things nearby) */
.chop-row.off .cr-pick > .cr-cap,
.chop-row.off .cr-win,
.chop-row.off .cr-every,
.chop-row.off .cr-depth {
    opacity: 0.7; /* 0.45 until item 85: 2.7 : 1 */
}

.chop-row.off .cr-screen {
    opacity: 0.45;
}

.cr-toggle {
    grid-area: tog;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    height: 28px;
    padding: 0 8px;
    font: 700 10px var(--pt-font);
    letter-spacing: 0.04em;
    text-transform: uppercase;
}

.cr-cut { grid-area: cut; }
.cr-fill { grid-area: fill; }
.cr-every { grid-area: every; }
.cr-depth { grid-area: depth; }
.cr-screen { grid-area: screen; }

.cr-pick,
.cr-every,
.cr-depth {
    position: relative;
    align-self: start; /* the four captions on one line */
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
    min-width: 0;
}

.cr-cap {
    font: 700 10px/8px var(--pt-font);
    letter-spacing: 0;
    text-transform: uppercase;
    color: var(--pt-text-dim, #b9a8d8);
}

/* The windows and the screen are the Melody Maker's and the presets' (an LCD; amber in Analog) */
.theme-analog .chop-row {
    --lcd-bg: #160f05;
    --lcd-ink: #ffcf8a;
}

.cr-win {
    width: 100%;
    height: 20px;
    padding: 0 2px;
    border: 0;
    border-radius: 5px;
    background: var(--lcd-bg);
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.07), inset 0 1px 5px rgb(0 0 0 / 0.7);
    color: var(--lcd-ink);
    font: 700 10px var(--pt-font);
    letter-spacing: 0;
    text-transform: uppercase;
    white-space: nowrap;
    cursor: pointer;
}

.cr-win:hover,
.cr-win[aria-expanded="true"] {
    box-shadow: inset 0 0 0 1px hsl(var(--pt-accent) 80% 65% / .55), inset 0 1px 5px rgb(0 0 0 / 0.7);
}

.cr-win:focus-visible,
.cr-item:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 1px;
}

.cr-list {
    position: absolute;
    left: 0;
    top: calc(100% + 4px);
    z-index: 40;
    width: 200px;
    display: flex;
    flex-direction: column;
    padding: 4px;
    border-radius: 8px;
    background: var(--lcd-bg);
    box-shadow: 0 0 0 1px hsl(var(--pt-accent) 80% 65% / 0.6), 0 10px 24px rgb(0 0 0 / 0.6);
}

.cr-list.up {
    top: auto;
    bottom: calc(100% + 4px);
}

/* Fill's list opens leftwards, so it stays in the rail */
.cr-fill .cr-list { left: auto; right: -40px; }

.cr-item {
    display: flex;
    flex-direction: column;
    gap: 1px;
    padding: 4px 8px;
    border: 0;
    border-radius: 5px;
    background: none;
    color: var(--lcd-ink);
    text-align: left;
    cursor: pointer;
}

.cr-item b {
    font: 700 10.5px var(--pt-font);
    letter-spacing: .06em;
    text-transform: uppercase;
}

.cr-item small {
    font: 400 10px/12px var(--pt-font);
    opacity: 0.75;
}

.cr-item:hover { background: rgb(255 255 255 / .08); }
.cr-item.on b { color: var(--hw-led, #5dffb0); }

.cr-n {
    width: 20px;
    height: 20px;
    padding: 0;
    font: 700 10px var(--pt-font);
    white-space: nowrap;
}

.cr-n-unit { display: none; }

/* At change (item 75): "Chg" on the small cap; "At change" where the unit shows */
.cr-chg { font-size: 10px; letter-spacing: -0.06em; }

.cr-depth :deep(.knob) { margin: 0; }

/* The value while Depth turns, as the rail's Level and Pedals */
.cr-pop {
    position: absolute;
    left: 50%;
    bottom: calc(100% - 6px);
    transform: translateX(-50%);
    padding: 2px 6px;
    font-size: 12px;
    line-height: 1.2;
    background: rgba(0, 0, 0, 0.85);
    color: #fff;
    border-radius: 4px;
    white-space: nowrap;
    pointer-events: none;
    user-select: none;
    z-index: 5;
}

.cr-screen {
    position: relative;
    min-width: 0;
    height: 24px;
    border-radius: 6px;
    background: var(--lcd-bg);
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.07), inset 0 1px 5px rgb(0 0 0 / 0.7);
    overflow: hidden;
}

.cr-screen svg {
    position: absolute;
    inset: 3px 4px 7px;
    width: calc(100% - 8px);
    height: calc(100% - 10px);
}

.cr-beat {
    stroke: var(--lcd-ink);
    stroke-opacity: 0.12;
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
}

.cr-gate {
    fill: none;
    stroke: var(--lcd-ink);
    stroke-width: 1.3;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
}

.cr-fill {
    fill: color-mix(in oklab, var(--hw-led, #7dffb0), transparent 70%);
    stroke: var(--hw-led, #7dffb0);
    stroke-width: 1.3;
    vector-effect: non-scaling-stroke;
}

.cr-head {
    stroke: var(--hw-led, #7dffb0);
    stroke-opacity: 0.8;
    stroke-width: 1.5;
    vector-effect: non-scaling-stroke;
}

/* A dash a bar of the fill's cycle: the fill's bar lit, the short roll's half lit, the bar playing bright */
.cr-bars {
    position: absolute;
    left: 4px;
    right: 4px;
    bottom: 2px;
    display: flex;
    gap: 2px;
}

.cr-bars i {
    flex: 1;
    height: 2px;
    border-radius: 1px;
    background: var(--lcd-ink);
    opacity: 0.25;
}

.cr-bars i.half { background: var(--hw-led, #7dffb0); opacity: 0.45; }
.cr-bars i.fill { background: var(--hw-led, #7dffb0); opacity: 0.8; }
.cr-bars i.now { opacity: 1; box-shadow: 0 0 3px currentColor; }

/* A narrow rail (beside the transport on a tablet, a phone held upright): two lines, as the
   machines' rows have there, the screen and Every and Depth under the toggle and the windows */
@container chop-row (max-width: 340px) {
    .chop-row {
        grid-template-columns: 14px minmax(0, 1fr) auto auto;
        grid-template-areas:
            "tog tog cut fill"
            "screen screen every depth";
        gap: 4px 6px;
        padding: 4px 6px;
    }

    .cr-toggle { justify-self: start; min-width: 66px; }
    .cr-every .cr-cap,
    .cr-depth .cr-cap { display: none; }
    .cr-win { width: 54px; }
    .cr-n { width: auto; padding: 0 5px; }
    .cr-n-unit { display: inline; }
    .cr-n .cr-chg { display: none; }
    .cr-screen { height: 22px; }
    .cr-list { width: 180px; }
    .cr-cut .cr-list { left: auto; right: -20px; }
    .cr-fill .cr-list { right: 0; }
}
</style>
