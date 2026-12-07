<!-- src/components/DriftPads.vue -->
<!-- The Drift machine's pads (the plan's item 6; option A of the mockups): six touch plates, one
     per note of the key's chord in thirds (1 3 5 7 9 11), and under them its bars (4 or 8), each
     the chord it holds. A click on a bar picks the bar the plates edit; a click on a plate holds
     it in that bar or lets it go (one undo step). While stopped, either plays the picked bar's
     chord. While playing, the bar playing is lit. Each bar shows its plates as dashes, lowest at
     the bottom, and its chord's name. No line of text under the bars since PR 133 ("The plates
     edit bar 1 · a chord a bar..." confused more than it told: the picked bar is outlined, and
     each plate's title names its bar). -->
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
        <!-- ITEM 43 MOCKUPS START (not for a PR): A strips, B the picked bar's switches, C a roll -->
        <div v-if="mock === 'a' || mock === 'c'" class="drm-board" :class="`drm-${mock}`" :style="{ '--n': length }">
            <div class="dr-len" role="radiogroup" aria-label="Drift bars">
                <span class="dr-cap" aria-hidden="true">Bars</span>
                <button v-for="n in DRIFT_LENGTHS" :key="n" type="button" role="radio" class="hw-cap hw-cap-sm hw-led-top dr-lenbtn"
                    :class="{ 'hw-down': length === n }" :aria-checked="length === n ? 'true' : 'false'" :aria-label="`${n} bars`"
                    @click="emit('length', n)">{{ n }}</button>
            </div>
            <div class="dr-bars" :style="{ '--n': length }" role="radiogroup" aria-label="Bar the plates edit">
                <button v-for="i in length" :key="i" type="button" role="radio" class="dr-bar"
                    :class="{ picked: i - 1 === picked, now: i - 1 === playing, struck: strikes?.[i - 1], lifted: lifts?.[i - 1] }"
                    :aria-checked="i - 1 === picked ? 'true' : 'false'"
                    :aria-label="`Bar ${i}: ${labels[i - 1] || 'nothing held'}`" @click="emit('pick', i - 1)">
                    <span class="dr-bar-n">{{ i }}</span>
                    <span class="dr-bar-dots" aria-hidden="true"><i v-for="(p, k) in plates" :key="k" :class="{ on: chords[i - 1]?.[k] }" :style="{ '--h': p.hue }"></i></span>
                    <span class="dr-bar-chord">{{ labels[i - 1] || '—' }}</span>
                    <span v-if="lifts?.[i - 1]" class="drm-tag" aria-hidden="true">8va</span>
                </button>
            </div>
            <template v-if="mock === 'a'">
                <span class="drm-label">Strike<small>notes start again</small></span>
                <div class="drm-strip" :style="{ '--n': length }" @pointerdown="paintDown($event, 'strike')" @pointermove="paintMove($event, 'strike')"
                    @pointerup="paintUp" @pointercancel="paintUp">
                    <button v-for="b in bars" :key="b" type="button" class="drm-key strike" :class="{ lit: strikes?.[b], off: !carried[b].some(Boolean) }" :data-i="b"
                        :aria-pressed="strikes?.[b] ? 'true' : 'false'" :aria-label="`Strike on bar ${b + 1}`"
                        :title="carried[b].some(Boolean) ? (strikes?.[b] ? `Bar ${b + 1} starts every note again` : `${carriedNames(b)} carry on into bar ${b + 1}: click to start them again`) : `Nothing carries on into bar ${b + 1}`"
                        @click.prevent @keydown.enter.prevent="emit('mockset', 'strike', b, !strikes?.[b])">
                        <svg class="drm-sk" viewBox="0 0 44 22" aria-hidden="true">
                            <line v-for="(c, k) in carried[b]" v-show="c" :key="k" :x1="strikes?.[b] ? 9 : -6" :x2="strikes?.[b] ? 40 : 34"
                                :y1="19 - k * 3.2" :y2="19 - k * 3.2" :style="{ '--h': plates[k].hue }" class="drm-run" :class="{ fresh: strikes?.[b] }" />
                            <line x1="4" x2="4" y1="1.5" y2="20.5" class="drm-hammer" />
                        </svg>
                        <span class="drm-say">{{ carried[b].some(Boolean) ? `${carriedNames(b)} ${strikes?.[b] ? 'again' : 'carry on'}` : '' }}</span>
                    </button>
                </div>
                <span class="drm-label">Lift<small>an octave up</small></span>
                <div class="drm-strip" :style="{ '--n': length }" @pointerdown="paintDown($event, 'lift')" @pointermove="paintMove($event, 'lift')"
                    @pointerup="paintUp" @pointercancel="paintUp">
                    <button v-for="b in bars" :key="b" type="button" class="drm-key lift" :class="{ lit: lifts?.[b], off: !chords[b]?.some(Boolean) }" :data-i="b"
                        :aria-pressed="lifts?.[b] ? 'true' : 'false'" :aria-label="`Lift on bar ${b + 1}`"
                        @click.prevent @keydown.enter.prevent="emit('mockset', 'lift', b, !lifts?.[b])">
                        <svg class="drm-lk" viewBox="0 0 16 12" aria-hidden="true"><path d="M3 9 L8 3 L13 9" class="drm-arrow" /></svg><span class="drm-say">8va</span>
                    </button>
                </div>
            </template>
            <template v-else>
                <span class="drm-label">Notes<small>click a bar line to strike · 8va lifts</small></span>
                <div class="drm-roll" :style="{ '--n': length }">
                    <div v-for="b in bars" :key="b" class="drm-cell" :class="{ lifted: lifts?.[b], now: b === playing }">
                        <i v-for="(p, k) in plates" v-show="chords[b]?.[k]" :key="k" class="drm-line"
                            :class="{ in: joined[b][k], out: joined[(b + 1) % length][k] }" :style="{ '--h': p.hue, '--k': k }"></i>
                        <button type="button" class="drm-join" :class="{ lit: strikes?.[b], off: !carried[b].some(Boolean) }"
                            :aria-pressed="strikes?.[b] ? 'true' : 'false'" :aria-label="`Strike on bar ${b + 1}`"
                            :title="strikes?.[b] ? `Bar ${b + 1} starts every note again` : `Strike bar ${b + 1}: its notes start again`"
                            @click="emit('mockset', 'strike', b, !strikes?.[b])"><span></span></button>
                        <button type="button" class="drm-oct" :class="{ lit: lifts?.[b] }" :aria-pressed="lifts?.[b] ? 'true' : 'false'"
                            :aria-label="`Lift on bar ${b + 1}`" :title="`Bar ${b + 1} an octave up`"
                            @click="emit('mockset', 'lift', b, !lifts?.[b])">8va</button>
                    </div>
                </div>
            </template>
        </div>
        <div v-else class="dr-barrow" :class="{ 'drm-b': mock === 'b' }">
            <!-- ITEM 43 MOCKUPS END -->
            <div class="dr-len" role="radiogroup" aria-label="Drift bars">
                <span class="dr-cap" aria-hidden="true">Bars</span>
                <button v-for="n in DRIFT_LENGTHS" :key="n" type="button" role="radio" class="hw-cap hw-cap-sm hw-led-top dr-lenbtn"
                    :class="{ 'hw-down': length === n }" :aria-checked="length === n ? 'true' : 'false'" :aria-label="`${n} bars`"
                    @click="emit('length', n)">{{ n }}</button>
            </div>
            <div class="dr-bars" :style="{ '--n': length }" role="radiogroup" aria-label="Bar the plates edit">
                <button v-for="i in length" :key="i" type="button" role="radio" class="dr-bar"
                    :class="{ picked: i - 1 === picked, now: i - 1 === playing, struck: mock && strikes?.[i - 1], lifted: mock && lifts?.[i - 1] }" :aria-checked="i - 1 === picked ? 'true' : 'false'"
                    :aria-label="`Bar ${i}: ${labels[i - 1] || 'nothing held'}`" @click="emit('pick', i - 1)">
                    <span class="dr-bar-n">{{ i }}</span>
                    <span class="dr-bar-dots" aria-hidden="true"><i v-for="(p, k) in plates" :key="k" :class="{ on: chords[i - 1]?.[k] }" :style="{ '--h': p.hue }"></i></span>
                    <span class="dr-bar-chord">{{ labels[i - 1] || '—' }}</span>
                    <span v-if="mock && lifts?.[i - 1]" class="drm-tag" aria-hidden="true">8va</span>
                </button>
            </div>
        </div>
        <!-- ITEM 43 MOCKUP B: the picked bar's switches, as the plates edit the picked bar -->
        <div v-if="mock === 'b'" class="drm-pickrow" role="group" :aria-label="`Bar ${picked + 1}`">
            <span class="drm-label">Bar {{ picked + 1 }}</span>
            <button type="button" class="hw-cap hw-cap-sm hw-led-left drm-tog" :class="{ 'hw-down': strikes?.[picked] }" :aria-pressed="strikes?.[picked] ? 'true' : 'false'"
                @click="emit('mockset', 'strike', picked, !strikes?.[picked])">Strike<small>{{ carried[picked].some(Boolean) ? `${carriedNames(picked)} start again` : 'its notes start again' }}</small></button>
            <button type="button" class="hw-cap hw-cap-sm hw-led-left drm-tog" :class="{ 'hw-down': lifts?.[picked] }" :aria-pressed="lifts?.[picked] ? 'true' : 'false'"
                @click="emit('mockset', 'lift', picked, !lifts?.[picked])">Lift<small>an octave up</small></button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { DRIFT_LENGTHS } from '../audio/drift';

const props = defineProps<{
    plates: { name: string; octave: string; deg: string; hue: number }[];
    chords: boolean[][];
    length: number;
    labels: string[];   // each bar's chord name ('' for nothing held)
    picked: number;     // the bar the plates edit
    playing: number;    // the bar playing, −1 while stopped
    // ITEM 43 MOCKUPS (not for a PR)
    mock?: 'a' | 'b' | 'c' | null;
    strikes?: boolean[];
    lifts?: boolean[];
}>();
const emit = defineEmits<{
    (e: 'toggle', bar: number, plate: number): void;
    (e: 'pick', bar: number): void;
    (e: 'length', n: number): void;
    (e: 'mockset', kind: 'strike' | 'lift', bar: number, on: boolean): void;
}>();

// ITEM 43 MOCKUPS START: which notes carry on from the bar before into each bar (held in both,
// both lifted or neither), and which still join once a Strike cuts them
const bars = computed(() => Array.from({ length: props.length }, (_, b) => b));
const carried = computed(() => bars.value.map((b) => {
    const n = props.length, p = (b - 1 + n) % n;
    return props.plates.map((_, k) => n > 1 && !!props.chords[p]?.[k] && !!props.chords[b]?.[k] && !!props.lifts?.[p] === !!props.lifts?.[b]);
}));
const joined = computed(() => carried.value.map((c, b) => c.map((v) => v && !props.strikes?.[b])));
const carriedNames = (b: number) => props.plates.filter((_, k) => carried.value[b][k]).map((p) => p.name).join(' ');
let paint: { kind: 'strike' | 'lift'; on: boolean; last: number } | null = null;
const keyAt = (e: PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.drm-key') as HTMLElement | null;
    return el?.dataset.i != null ? +el.dataset.i : null;
};
const list = (kind: 'strike' | 'lift') => (kind === 'strike' ? props.strikes : props.lifts) ?? [];
function paintDown(e: PointerEvent, kind: 'strike' | 'lift') {
    const i = keyAt(e);
    if (i == null) return;
    paint = { kind, on: !list(kind)[i], last: i };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    emit('mockset', kind, i, paint.on);
}
function paintMove(e: PointerEvent, kind: 'strike' | 'lift') {
    if (!paint || paint.kind !== kind) return;
    const i = keyAt(e);
    if (i == null || i === paint.last) return;
    const lo = Math.min(i, paint.last), hi = Math.max(i, paint.last);
    paint.last = i;
    for (let k = lo; k <= hi; k++) if (!!list(kind)[k] !== paint.on) emit('mockset', kind, k, paint.on);
}
function paintUp() { paint = null; }
// ITEM 43 MOCKUPS END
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

/* The bars under the plates */
.dr-barrow {
    display: flex;
    gap: 10px;
    align-items: stretch;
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

.dr-bars {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    gap: 5px;
    min-width: 0;
}

.dr-bar {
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

/* 8 bars on a narrow card: two rows of 4 */
@container (max-width: 700px) {
    .dr-bars[style*="--n: 8"] {
        grid-template-columns: repeat(4, minmax(0, 1fr));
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

    .dr-barrow {
        flex-direction: column;
        gap: 6px;
    }

    .dr-bars {
        grid-template-columns: repeat(4, minmax(0, 1fr));
    }
}
/* ITEM 43 MOCKUPS START (not for a PR) */
.drm-board {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    column-gap: 10px;
    row-gap: 6px;
    align-items: center;
}

.drm-label {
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

.drm-label small {
    font-weight: 400;
    letter-spacing: 0;
    text-transform: none;
    font-size: 8.5px;
    opacity: .8;
    max-width: 110px;
}

.dr-bar.struck {
    box-shadow: inset 3px 0 0 var(--hw-led, #5dffb0);
}

.dr-bar.struck.picked {
    box-shadow: inset 3px 0 0 var(--hw-led, #5dffb0), 0 0 0 1px var(--hw-led, #5dffb0);
}

.dr-bar {
    position: relative;
}

.drm-tag {
    position: absolute;
    top: -6px;
    right: 6px;
    z-index: 1;
    box-shadow: 0 0 0 2px #0b0a12;
    padding: 1px 4px;
    border-radius: 3px;
    font: 700 8px Cousine, ui-monospace, monospace;
    color: #0b0a12;
    background: var(--hw-led, #5dffb0);
}

.drm-strip {
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    grid-auto-rows: 26px;
    gap: 5px;
    border-radius: 6px;
    padding: 2px;
    background: linear-gradient(180deg, #0b0a12, #15131f);
    box-shadow: inset 0 1px 3px rgba(0, 0, 0, .8), 0 1px 0 rgba(255, 255, 255, .06);
    touch-action: pan-y;
}

.drm-key {
    border: 0;
    padding: 0 6px;
    border-radius: 4px;
    background: transparent;
    display: flex;
    align-items: center;
    cursor: pointer;
    color: rgba(255, 255, 255, .18);
    min-width: 0;
}

.drm-key:hover {
    background: rgba(255, 255, 255, .04);
}

.drm-key.off {
    opacity: .5;
}

.drm-key.lit {
    color: var(--hw-led, #5dffb0);
    background: rgba(93, 255, 176, .06);
}

.drm-key {
    gap: 6px;
    overflow: clip;
}

.drm-sk {
    flex: none;
    width: 44px;
    height: 22px;
    overflow: visible;
}

.drm-key.lift {
    justify-content: center;
}

.drm-lk {
    flex: none;
    width: 16px;
    height: 12px;
}

.drm-say {
    font: 700 9px Cousine, ui-monospace, monospace;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
}

.drm-strip[style*="--n: 8"] .drm-key.strike .drm-say {
    display: none;
}

.drm-key.strike:not(.lit) .drm-say {
    color: rgba(255, 255, 255, .38);
}

.drm-hammer {
    stroke: currentColor;
    stroke-width: 2.5;
    stroke-linecap: round;
    opacity: .5;
}

.drm-key.lit .drm-hammer {
    opacity: 1;
    filter: drop-shadow(0 0 3px var(--hw-led, #5dffb0));
}

.drm-run {
    stroke: hsl(var(--h) 85% 62% / .5);
    stroke-width: 2.2;
}

.drm-run.fresh {
    stroke: hsl(var(--h) 85% 62%);
    stroke-linecap: round;
}

.drm-arrow {
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
}

.drm-8va {
    font: 700 6px Cousine, ui-monospace, monospace;
    fill: currentColor;
    text-anchor: middle;
}

.drm-key.lit .drm-arrow {
    filter: drop-shadow(0 0 3px var(--hw-led, #5dffb0));
}

/* C: a roll of the notes, a run joined across a bar line unless the bar strikes */
.drm-roll {
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    border-radius: 6px;
    background: linear-gradient(180deg, #0b0a12, #15131f);
    box-shadow: inset 0 1px 3px rgba(0, 0, 0, .8), 0 1px 0 rgba(255, 255, 255, .06);
    height: 64px;
}

.drm-cell {
    position: relative;
    border-left: 1px solid rgba(255, 255, 255, .07);
}

.drm-cell:first-child {
    border-left: 0;
}

.drm-cell.now {
    background: rgba(255, 255, 255, .04);
}

.drm-cell.lifted {
    background: linear-gradient(180deg, rgba(93, 255, 176, .09), transparent 60%);
}

.drm-line {
    position: absolute;
    left: 7px;
    right: 7px;
    bottom: calc(8px + var(--k) * 6px);
    height: 4px;
    border-radius: 2px;
    background: hsl(var(--h) 85% 62%);
    box-shadow: 0 0 5px hsl(var(--h) 85% 62% / .5);
}

.drm-cell.lifted .drm-line {
    bottom: calc(16px + var(--k) * 6px);
}

.drm-line.in {
    left: -1px;
    border-top-left-radius: 0;
    border-bottom-left-radius: 0;
}

.drm-line.out {
    right: 0;
    border-top-right-radius: 0;
    border-bottom-right-radius: 0;
}

.drm-join {
    position: absolute;
    left: -8px;
    top: 0;
    bottom: 0;
    width: 15px;
    border: 0;
    padding: 0;
    background: transparent;
    cursor: pointer;
    z-index: 1;
}

.drm-cell:first-child .drm-join {
    left: 0;
}

.drm-join span {
    position: absolute;
    left: 50%;
    top: 3px;
    bottom: 3px;
    width: 0;
    border-left: 2px dashed rgba(255, 255, 255, .12);
    transform: translateX(-1px);
}

.drm-cell:first-child .drm-join span {
    left: 3px;
}

.drm-join:hover span {
    border-left-color: rgba(255, 255, 255, .4);
}

.drm-join.lit span {
    border-left: 3px solid var(--hw-led, #5dffb0);
    box-shadow: 0 0 6px var(--hw-led, #5dffb0);
}

.drm-oct {
    position: absolute;
    top: 3px;
    right: 4px;
    border: 0;
    border-radius: 3px;
    padding: 1px 4px;
    font: 700 8px Cousine, ui-monospace, monospace;
    background: rgba(255, 255, 255, .06);
    color: rgba(255, 255, 255, .35);
    cursor: pointer;
}

.drm-oct.lit {
    background: var(--hw-led, #5dffb0);
    color: #0b0a12;
}

/* B: the picked bar's two switches */
.drm-pickrow {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-left: 2px;
}

.drm-pickrow .drm-label {
    min-width: 82px;
}

.drm-tog {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
    font: 700 10px Cousine, ui-monospace, monospace;
    padding-top: 5px;
    padding-bottom: 5px;
}

.drm-tog small {
    font-weight: 400;
    font-size: 9px;
    opacity: .75;
}

@media (max-width: 639.98px) {
    .drm-board {
        grid-template-columns: minmax(0, 1fr);
        row-gap: 4px;
    }

    .drm-board .dr-bars {
        grid-template-columns: repeat(4, minmax(0, 1fr));
    }

    .drm-label {
        flex-direction: row;
        align-items: baseline;
        gap: 6px;
        margin-top: 2px;
    }

    .drm-label small {
        max-width: none;
    }

    .drm-strip[style*="--n: 8"],
    .drm-roll[style*="--n: 8"] {
        grid-template-columns: repeat(4, minmax(0, 1fr));
    }

    .drm-key.lift .drm-say {
        display: none;
    }
}

@container (max-width: 700px) {
    .drm-board .dr-bars[style*="--n: 8"],
    .drm-strip[style*="--n: 8"],
    .drm-roll[style*="--n: 8"] {
        grid-template-columns: repeat(4, minmax(0, 1fr));
    }

    .drm-roll[style*="--n: 8"] {
        height: auto;
        grid-auto-rows: 52px;
    }
}
/* ITEM 43 MOCKUPS END */
</style>
