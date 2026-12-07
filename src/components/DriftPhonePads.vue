<!-- src/components/DriftPhonePads.vue -->
<!-- Phone mode's Pads page for the Drift machine (the plan's item 6, part 3; option C of the
     mockups): the six plates, 3 × 2 at every size so they're big enough to play, over the bars.
     As on the desktop (DriftPads.vue) a tap on a bar picks the bar the plates edit (and plays it
     while stopped), and a tap on a plate holds it there or lets it go. Each bar shows its plates
     as dashes, lowest at the bottom, and its chord's name; a dash that runs off a bar's right edge
     is a note that carries on into the next bar without starting again (the last bar's, round
     into bar 1). The bar playing is lighter. With 8 bars on a short screen the bars are shown
     four at a time (1–4 | 5–8), so the plates keep their size. -->
<template>
    <div class="pl-drift" :class="{ halves }">
        <div class="pdr-plates" role="group" :aria-label="`Plates, bar ${picked + 1}`">
            <button v-for="(p, k) in plates" :key="k" type="button" class="pdr-plate" :class="{ held: chords[picked]?.[k] }"
                :style="{ '--h': p.hue }" :aria-pressed="chords[picked]?.[k] ? 'true' : 'false'"
                :aria-label="`${p.name} (${p.deg}) in bar ${picked + 1}`" @click="emit('toggle', picked, k)">
                <span class="pdr-deg">{{ p.deg }}</span>
                <span class="pdr-glow" aria-hidden="true"></span>
                <span class="pdr-name">{{ p.name }}<small>{{ p.octave }}</small></span>
                <span class="pdr-led" aria-hidden="true"></span>
            </button>
        </div>
        <div class="pdr-strip" :class="{ 'pm-p1': mock === 'p1' }">
            <!-- ITEM 43 MOCKUP P1 (not for a PR): the rows' switch, a strip under the bars -->
            <div v-if="mock === 'p1'" class="pm-switch" role="radiogroup" aria-label="Drift rows">
                <button v-for="r in MOCK_ROWS" :key="r.id" type="button" role="radio" class="pm-sw" :class="{ on: row === r.id }"
                    :aria-checked="row === r.id ? 'true' : 'false'" @click="row = r.id">
                    <svg v-if="r.id === 'strike'" viewBox="0 0 16 12" aria-hidden="true"><line x1="3" x2="3" y1="1" y2="11" class="pm-hm" /><line x1="6" x2="15" y1="4" y2="4" /><line x1="6" x2="15" y1="8" y2="8" /></svg>
                    <svg v-else viewBox="0 0 16 12" aria-hidden="true"><path d="M3 8 L8 3 L13 8" /></svg>
                    {{ r.label }}</button>
            </div>
            <div v-if="mock === 'p1'" class="pm-col">
            <div v-if="halves" class="pdr-halves" role="radiogroup" aria-label="Bars shown">
                <button v-for="h in [0, 1]" :key="h" type="button" role="radio" class="pdr-half"
                    :class="{ on: half === h, now: playing >= 0 && Math.floor(playing / 4) === h }"
                    :aria-checked="half === h ? 'true' : 'false'" @click="half = h">{{ h ? '5–8' : '1–4' }}</button>
            </div>
            <div class="pdr-bars" :class="{ eight: length > 4 && !halves }" role="radiogroup" aria-label="Bar the plates edit">
                <button v-for="b in shownBars" :key="b" type="button" role="radio" class="pdr-bar"
                    :class="{ picked: b === picked, now: b === playing, struck: strikes?.[b] }" :aria-checked="b === picked ? 'true' : 'false'"
                    :aria-label="`Bar ${b + 1}: ${labels[b] || 'nothing held'}`" @click="emit('pick', b)">
                    <span class="pdr-bn">{{ b + 1 }}</span>
                    <span class="pdr-chord" :class="{ empty: !labels[b] }">{{ labels[b] || (b === picked ? 'tap a plate' : '—') }}</span>
                    <span v-if="lifts?.[b]" class="pm-tag" aria-hidden="true">8va</span>
                    <span class="pdr-dots" aria-hidden="true"><i v-for="(p, k) in plates" :key="k"
                        :class="{ on: chords[b]?.[k], carry: carry[b]?.[k] }" :style="{ '--h': p.hue }"></i></span>
                </button>
            </div>
            <div v-if="mock === 'p1'" class="pm-strip" :style="{ '--n': shownBars.length }" @pointerdown="pmDown" @pointermove="pmMove" @pointerup="pmUp" @pointercancel="pmUp">
                <button v-for="b in shownBars" :key="b" type="button" class="pm-key" :class="[row, { lit: rowList[b], off: row === 'strike' ? !carriedIn[b].some(Boolean) : !chords[b]?.some(Boolean) }]"
                    :data-i="b" :aria-pressed="rowList[b] ? 'true' : 'false'" :aria-label="`${row === 'strike' ? 'Strike' : 'Lift'} on bar ${b + 1}`" @click.prevent>
                    <svg v-if="row === 'strike'" viewBox="0 0 40 20" preserveAspectRatio="xMinYMid meet" aria-hidden="true">
                        <line v-for="(c, k) in carriedIn[b]" v-show="c" :key="k" :x1="rowList[b] ? 9 : 0" :x2="rowList[b] ? 28 : 24"
                            :y1="17 - k * 2.6" :y2="17 - k * 2.6" :style="{ '--h': plates[k].hue }" class="pm-run" :class="{ fresh: rowList[b] }" />
                        <line x1="4" x2="4" y1="2" y2="18" class="pm-hm" />
                    </svg>
                    <svg v-else viewBox="0 0 30 20" aria-hidden="true"><path d="M8 13 L15 6 L22 13" class="pm-arrow" /><text x="15" y="19.5" class="pm-8va">8va</text></svg>
                </button>
            </div>
            </div>
            <!-- ITEM 43 MOCKUP P1 END -->
            <template v-else>
            <div v-if="halves" class="pdr-halves" role="radiogroup" aria-label="Bars shown">
                <button v-for="h in [0, 1]" :key="h" type="button" role="radio" class="pdr-half"
                    :class="{ on: half === h, now: playing >= 0 && Math.floor(playing / 4) === h }"
                    :aria-checked="half === h ? 'true' : 'false'" @click="half = h">{{ h ? '5–8' : '1–4' }}</button>
            </div>
            <div class="pdr-bars" :class="{ eight: length > 4 && !halves }" role="radiogroup" aria-label="Bar the plates edit">
                <button v-for="b in shownBars" :key="b" type="button" role="radio" class="pdr-bar"
                    :class="{ picked: b === picked, now: b === playing, struck: mock && strikes?.[b] }" :aria-checked="b === picked ? 'true' : 'false'"
                    :aria-label="`Bar ${b + 1}: ${labels[b] || 'nothing held'}`" @click="emit('pick', b)">
                    <span class="pdr-bn">{{ b + 1 }}</span>
                    <span class="pdr-chord" :class="{ empty: !labels[b] }">{{ labels[b] || (b === picked ? 'tap a plate' : '—') }}</span>
                    <span v-if="mock && lifts?.[b]" class="pm-tag" aria-hidden="true">8va</span>
                    <span class="pdr-dots" aria-hidden="true"><i v-for="(p, k) in plates" :key="k"
                        :class="{ on: chords[b]?.[k], carry: carry[b]?.[k] }" :style="{ '--h': p.hue }"></i></span>
                </button>
            </div>
            <!-- ITEM 43 MOCKUP P2 (not for a PR): the picked bar's two switches beside the bars -->
            <div v-if="mock === 'p2'" class="pm-pick" role="group" :aria-label="`Bar ${picked + 1}`">
                <button type="button" class="pm-tog" :class="{ on: strikes?.[picked] }" :aria-pressed="strikes?.[picked] ? 'true' : 'false'"
                    :aria-label="`Strike bar ${picked + 1}`" @click="emit('mockset', 'strike', picked, !strikes?.[picked])"><i></i>STRIKE</button>
                <button type="button" class="pm-tog" :class="{ on: lifts?.[picked] }" :aria-pressed="lifts?.[picked] ? 'true' : 'false'"
                    :aria-label="`Lift bar ${picked + 1}`" @click="emit('mockset', 'lift', picked, !lifts?.[picked])"><i></i>LIFT ↑</button>
            </div>
            </template>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { carriesOn } from '../lib/machines/drift';

const props = defineProps<{
    plates: { name: string; octave: string; deg: string; hue: number }[];
    chords: boolean[][];
    length: number;
    labels: string[];   // each bar's chord name ('' for nothing held)
    picked: number;     // the bar the plates edit
    playing: number;    // the bar playing, −1 while stopped
    // ITEM 43 MOCKUPS (not for a PR)
    mock?: 'p1' | 'p2' | null;
    strikes?: boolean[];
    lifts?: boolean[];
}>();
const emit = defineEmits<{
    (e: 'toggle', bar: number, plate: number): void;
    (e: 'pick', bar: number): void;
    (e: 'mockset', kind: 'strike' | 'lift', bar: number, on: boolean): void;
}>();

// Short screens (the first iPhone SE, 320 px tall): 8 bars in two rows would squash the plates
const shortQuery = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(max-height: 359.98px)') : null;
const short = ref(!!shortQuery?.matches);
const onShort = (e: MediaQueryListEvent) => { short.value = e.matches; };
onMounted(() => shortQuery?.addEventListener('change', onShort));
onBeforeUnmount(() => shortQuery?.removeEventListener('change', onShort));
const halves = computed(() => short.value && props.length > 4);
const half = ref(0);
// The half shown follows the picked bar (a progression picks bar 1, Copy the next bar)
watch(() => props.picked, (b) => { half.value = b >= 4 ? 1 : 0; }, { immediate: true });
const shownBars = computed(() => {
    const all = Array.from({ length: props.length }, (_, b) => b);
    return halves.value ? all.slice(half.value * 4, half.value * 4 + 4) : all;
});
const carry = computed(() => Array.from({ length: props.length }, (_, b) => {
    // ITEM 43 MOCKUPS: a note doesn't carry into a struck bar, nor across a Lift's octave
    const nx = (b + 1) % props.length;
    return carriesOn(props.chords, props.length, b).map((c) => c && !props.strikes?.[nx] && !!props.lifts?.[b] === !!props.lifts?.[nx]);
}));
// ITEM 43 MOCKUP P1 START
const MOCK_ROWS = [{ id: 'strike', label: 'STRIKE' }, { id: 'lift', label: 'LIFT' }] as const;
const row = ref<'strike' | 'lift'>('strike');
const rowList = computed(() => (row.value === 'strike' ? props.strikes : props.lifts) ?? []);
const carriedIn = computed(() => Array.from({ length: props.length }, (_, b) => {
    const n = props.length, p = (b - 1 + n) % n;
    return props.plates.map((_, k) => n > 1 && !!props.chords[p]?.[k] && !!props.chords[b]?.[k] && !!props.lifts?.[p] === !!props.lifts?.[b]);
}));
let pm: { on: boolean; last: number } | null = null;
const pmAt = (e: PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.pm-key') as HTMLElement | null;
    return el?.dataset.i != null ? +el.dataset.i : null;
};
function pmDown(e: PointerEvent) {
    const i = pmAt(e);
    if (i == null) return;
    pm = { on: !rowList.value[i], last: i };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    emit('mockset', row.value, i, pm.on);
}
function pmMove(e: PointerEvent) {
    if (!pm) return;
    const i = pmAt(e);
    if (i == null || i === pm.last) return;
    const lo = Math.min(i, pm.last), hi = Math.max(i, pm.last);
    pm.last = i;
    for (let k = lo; k <= hi; k++) if (!!rowList.value[k] !== pm.on) emit('mockset', row.value, k, pm.on);
}
function pmUp() { pm = null; }
// ITEM 43 MOCKUP P1 END
</script>

<style scoped>
.pl-drift {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-height: 0;
    min-width: 0;
}

/* The plates: brushed metal, a held one lit in its note's colour (DriftPads' look) */
.pdr-plates {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-template-rows: repeat(2, minmax(0, 1fr));
    gap: 6px;
    min-height: 0;
}

.pdr-plate {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: flex-start;
    min-width: 0;
    min-height: 0;
    padding: 6px 9px;
    border-radius: 10px;
    border: 1px solid rgba(255, 255, 255, .16);
    background:
        repeating-linear-gradient(90deg, rgba(255, 255, 255, .025) 0 1px, transparent 1px 3px),
        linear-gradient(160deg, #3c4150, #1d2029 70%);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .18), inset 0 -3px 8px rgba(0, 0, 0, .45), 0 2px 0 rgba(0, 0, 0, .5);
    color: #dfe4f2;
    font: inherit;
    overflow: hidden;
    text-align: left;
    touch-action: manipulation;
    transition: transform .06s;
}

.pdr-plate:active {
    transform: translateY(1px);
}

.pdr-glow {
    position: absolute;
    inset: 0;
    opacity: 0;
    background: radial-gradient(ellipse at 50% 85%, hsl(var(--h) 90% 60% / .75), transparent 70%);
    transition: opacity .5s;
    pointer-events: none;
}

.pdr-plate.held {
    border-color: hsl(var(--h) 90% 66%);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .25), 0 0 14px hsl(var(--h) 90% 60% / .55), 0 2px 0 rgba(0, 0, 0, .5);
}

.pdr-plate.held .pdr-glow {
    opacity: 1;
}

.pdr-deg {
    position: relative;
    font: 700 9px Cousine, ui-monospace, monospace;
    letter-spacing: .08em;
    color: rgba(223, 228, 242, .65);
}

.pdr-name {
    position: relative;
    display: flex;
    flex-direction: column;
    font: 700 24px Cousine, ui-monospace, monospace;
    line-height: 1;
}

.pdr-name small {
    font-size: 9px;
    font-weight: 400;
    margin-top: 3px;
    opacity: .75;
}

.pdr-led {
    position: absolute;
    top: 8px;
    right: 8px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--hw-led-off, #2c3a33);
}

.pdr-plate.held .pdr-led {
    background: var(--hw-led, #5dffb0);
    box-shadow: 0 0 6px var(--hw-led, #5dffb0);
}

@media (prefers-reduced-motion: reduce) {
    .pdr-glow {
        transition: none;
    }
}

/* The bars */
.pdr-strip {
    display: flex;
    gap: 5px;
    flex: none;
    min-width: 0;
}

.pdr-halves {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 2px;
    border-radius: 8px;
    background: rgba(0, 0, 0, .35);
}

.pdr-half {
    position: relative;
    flex: 1;
    min-width: 36px;
    border: 0;
    border-radius: 6px;
    padding: 0 4px;
    background: rgba(255, 255, 255, .05);
    color: var(--pt-text-dim, #cbbde6);
    font: 700 9px Cousine, ui-monospace, monospace;
}

.pdr-half.on {
    color: var(--pt-text, #fff);
    background: rgba(255, 255, 255, .15);
    box-shadow: inset 0 0 0 1px var(--hw-led, #5dffb0);
}

/* The half the playing bar is in: a dot */
.pdr-half.now::after {
    content: "";
    position: absolute;
    top: 3px;
    right: 3px;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: var(--pl-now, #fff);
}

.pdr-bars {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 5px;
    min-width: 0;
}

.pdr-bar {
    position: relative;
    display: flex;
    align-items: center;
    gap: 5px;
    height: 36px;
    padding: 0 0 0 6px;
    border-radius: 7px;
    border: 1px solid rgba(255, 255, 255, .1);
    background: var(--pt-inset, #14101f);
    color: var(--pt-text, #fff);
    font: inherit;
    min-width: 0;
    text-align: left;
    touch-action: manipulation;
}

.pdr-bars.eight .pdr-bar {
    height: 30px;
}

.pdr-bar.picked {
    border-color: var(--hw-led, #5dffb0);
    box-shadow: 0 0 0 1px var(--hw-led, #5dffb0);
}

.pdr-bar.now {
    background: color-mix(in oklab, var(--pt-inset, #14101f) 70%, #fff);
}

.pdr-bn {
    font: 700 9px Cousine, ui-monospace, monospace;
    color: var(--pt-muted, #b9a8d8);
}

.pdr-chord {
    flex: 1;
    font: 700 12px Cousine, ui-monospace, monospace;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
}

/* The picked bar while it holds nothing: what to do, quieter */
.pdr-bar.picked .pdr-chord.empty {
    font-weight: 400;
    font-size: 10px;
    color: var(--pt-muted, #b9a8d8);
}

/* Its plates as dashes at its right edge, lowest at the bottom; a note that carries on into the
   next bar runs off the edge, across the gap */
.pdr-dots {
    display: flex;
    flex-direction: column-reverse;
    gap: 1px;
    flex: none;
    align-items: flex-start;
    padding-right: 5px;
}

.pdr-dots i {
    width: 10px;
    height: 3px;
    border-radius: 1px;
    background: rgba(255, 255, 255, .1);
}

.pdr-dots i.on {
    background: hsl(var(--h) 85% 62%);
}

.pdr-dots i.carry {
    width: 21px;
    margin-right: -11px;
    border-radius: 1px 0 0 1px;
    background: linear-gradient(90deg, hsl(var(--h) 85% 62%) 50%, hsl(var(--h) 85% 62% / .35));
}

/* A narrow phone (the bars about 60 px wide): the bar's number tucked into its corner, so the
   chord's name has the room ("Cmaj7"), and the dashes narrower */
@media (max-width: 699.98px) {
    .pdr-bar {
        padding-left: 5px;
        gap: 3px;
    }

    .pdr-bn {
        position: absolute;
        top: 1px;
        left: 4px;
        font-size: 7px;
    }

    .pdr-chord {
        padding-top: 6px;
        font-size: 11px;
    }

    .pdr-bar.picked .pdr-chord.empty {
        font-size: 8px;
        white-space: normal;
        line-height: 1.05;
    }

    .pdr-dots {
        padding-right: 4px;
    }

    .pdr-dots i {
        width: 8px;
    }

    .pdr-dots i.carry {
        width: 18px;
        margin-right: -10px;
    }

    .pdr-half {
        min-width: 32px;
    }
}
/* ITEM 43 MOCKUPS START (not for a PR) */
.pdr-bar.struck {
    box-shadow: inset 3px 0 0 var(--hw-led, #5dffb0);
}

.pdr-bar.struck.picked {
    box-shadow: inset 3px 0 0 var(--hw-led, #5dffb0), 0 0 0 1px var(--hw-led, #5dffb0);
}

.pm-tag {
    position: absolute;
    top: -6px;
    right: 6px;
    z-index: 1;
    box-shadow: 0 0 0 2px #0b0a12;
    padding: 1px 3px;
    border-radius: 3px;
    font: 700 7px Cousine, ui-monospace, monospace;
    color: #0b0a12;
    background: var(--hw-led, #5dffb0);
}

.pm-p1 {
    align-items: stretch;
}

.pm-col {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
}

.pm-col > .pdr-halves {
    flex-direction: row;
}

.pm-switch {
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding: 3px;
    border-radius: 8px;
    background: rgba(0, 0, 0, .35);
}

.pm-sw {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-width: 50px;
    border: 0;
    border-radius: 6px;
    background: rgba(255, 255, 255, .05);
    color: var(--pt-text-dim, #cbbde6);
    font: 700 8px Cousine, ui-monospace, monospace;
    letter-spacing: .06em;
}

.pm-sw svg {
    width: 16px;
    height: 12px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linecap: round;
}

.pm-sw.on {
    color: var(--hw-led, #5dffb0);
    background: rgba(255, 255, 255, .13);
    box-shadow: inset 0 0 0 1px var(--hw-led, #5dffb0);
}

.pm-strip {
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    grid-auto-rows: 26px;
    gap: 5px;
    border-radius: 7px;
    padding: 2px;
    background: linear-gradient(180deg, #0b0a12, #15131f);
    box-shadow: inset 0 1px 3px rgba(0, 0, 0, .8);
    touch-action: none;
}

.pdr-bars.eight ~ .pm-strip,
.pm-strip[style*="--n: 8"] {
    grid-template-columns: repeat(4, minmax(0, 1fr));
}

.pm-key {
    display: flex;
    align-items: center;
    border: 0;
    border-radius: 5px;
    padding: 0 6px;
    background: transparent;
    color: rgba(255, 255, 255, .2);
    min-width: 0;
}

.pm-key.off {
    opacity: .5;
}

.pm-key.lit {
    color: var(--hw-led, #5dffb0);
    background: rgba(93, 255, 176, .07);
}

.pm-key svg {
    width: 100%;
    height: 20px;
    overflow: visible;
}

.pm-key.lift svg {
    width: 30px;
    margin: 0 auto;
}

.pm-hm {
    stroke: currentColor;
    stroke-width: 2.5;
    stroke-linecap: round;
}

.pm-key.lit .pm-hm,
.pm-key.lit .pm-arrow {
    filter: drop-shadow(0 0 3px var(--hw-led, #5dffb0));
}

.pm-run {
    stroke: hsl(var(--h) 85% 62% / .55);
    stroke-width: 2;
}

.pm-run.fresh {
    stroke: hsl(var(--h) 85% 62%);
    stroke-linecap: round;
}

.pm-arrow {
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
}

.pm-8va {
    font: 700 6px Cousine, ui-monospace, monospace;
    fill: currentColor;
    text-anchor: middle;
}

/* P2: the picked bar's two switches */
.pm-pick {
    display: flex;
    flex-direction: column;
    gap: 3px;
    flex: none;
}

.pm-tog {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 70px;
    padding: 0 8px;
    border: 0;
    border-radius: 6px;
    background: linear-gradient(180deg, #2a2440, #1b1630);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .1), 0 2px 0 #0b0916;
    color: var(--pt-text-dim, #cbbde6);
    font: 700 9px Cousine, ui-monospace, monospace;
    letter-spacing: .05em;
}

.pm-tog i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--hw-led-off, #2c3a33);
}

.pm-tog.on {
    color: var(--pt-text, #fff);
    transform: translateY(1px);
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, .5);
}

.pm-tog.on i {
    background: var(--hw-led, #5dffb0);
    box-shadow: 0 0 5px var(--hw-led, #5dffb0);
}
/* ITEM 43 MOCKUPS END */
</style>
