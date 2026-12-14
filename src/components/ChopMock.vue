<!-- src/components/ChopMock.vue -->
<!-- Item 65's placement mockups (?mock65=a|b|c; on the branch, no PR): the Chop controls in
     three shapes. 'unit': a box in the transport card. 'deck': a low strip over the pedals, in
     the Effects card's title. 'row': a fifth row of the rail's mixer. It makes no sound: only
     the controls and the screen move. -->
<template>
    <div class="chop-box" :class="[`is-${shape}`, `v-${variant}`]">
    <div class="chop" :class="{ off: !on }" role="group" aria-label="Chop" title="Chop: cuts what the machines send to the pedals">
        <!-- C1: on and off as a toggle cap, as the rail's Chain is -->
        <button v-if="variant === 'caption'" type="button" class="hw-cap hw-cap-sm hw-led-left ch-toggle" :class="{ 'hw-down': on }"
            role="switch" :aria-checked="on ? 'true' : 'false'" aria-label="Chop" :title="on ? 'Chop on' : 'Chop off'" @click="on = !on">Chop</button>
        <button type="button" class="ch-led" :class="{ lit: on }" role="switch" :aria-checked="on ? 'true' : 'false'"
            aria-label="Chop on" title="Chop: on or off" @click="on = !on"></button>
        <span class="ch-name">Chop</span>

        <div class="ch-screen" aria-hidden="true">
            <svg :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none">
                <line v-for="b in 3" :key="b" :x1="b * W / 4" :x2="b * W / 4" y1="0" :y2="H" class="ch-beat" />
                <path :d="gatePath" class="ch-gate" />
                <path v-if="fillPath" :d="fillPath" class="ch-fill-mark" />
            </svg>
            <span class="ch-bars"><i v-for="b in every" :key="b" :class="{ now: b === every && fill !== 'off' }"></i></span>
        </div>

        <div class="ch-step ch-cut">
            <span class="ch-cap">Cut</span>
            <button type="button" class="hw-cap hw-cap-sm ch-arr" aria-label="Previous cut" @click="cut = cycle(CUTS, cut, -1)">◂</button>
            <button type="button" class="ch-win" :title="CUT_TIPS[cut]" @click="cut = cycle(CUTS, cut, 1)">{{ CUT_WORDS[cut] }}</button>
            <button type="button" class="hw-cap hw-cap-sm ch-arr" aria-label="Next cut" @click="cut = cycle(CUTS, cut, 1)">▸</button>
        </div>

        <div class="ch-step ch-fill">
            <span class="ch-cap">Fill</span>
            <button type="button" class="hw-cap hw-cap-sm ch-arr" aria-label="Previous fill" @click="fill = cycle(FILLS, fill, -1)">◂</button>
            <button type="button" class="ch-win" :title="FILL_TIPS[fill]" @click="fill = cycle(FILLS, fill, 1)">{{ FILL_WORDS[fill] }}</button>
            <button type="button" class="hw-cap hw-cap-sm ch-arr" aria-label="Next fill" @click="fill = cycle(FILLS, fill, 1)">▸</button>
        </div>

        <div class="ch-every" role="radiogroup" aria-label="Fill every">
            <span class="ch-cap">Every</span>
            <button v-for="n in EVERY" :key="n" type="button" role="radio" class="hw-cap hw-cap-sm hw-led-mini ch-n"
                :class="{ 'hw-down': every === n }" :aria-checked="every === n ? 'true' : 'false'"
                :title="`A fill at the end of every ${n === 1 ? 'bar' : `${n} bars`}`" @click="every = n">{{ n }}</button>
            <button type="button" class="hw-cap hw-cap-sm ch-n1" :title="`A fill every ${every} bars`"
                @click="every = cycle(EVERY, every, 1)"><span class="ch-n1-num">{{ every }}</span><span class="ch-n1-unit"> bar{{ every > 1 ? 's' : '' }}</span></button>
        </div>

        <div class="ch-depth">
            <Knob v-model="depth" label="Depth" hideLabel size="mini" :min="0" :max="1" :step="0.01" :value-text="`${Math.round(depth * 100)}%`" />
            <span class="ch-cap">Depth</span>
        </div>
    </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import Knob from './Knob.vue';

withDefaults(defineProps<{
    shape: 'unit' | 'deck' | 'row';
    // C's look: like a machine's row (C), a row of its own with a Chop toggle like Chain's (C1), or
    // a grey plate with a ribbon like a pedal's (C2)
    variant?: 'machine' | 'caption' | 'plate';
}>(), { variant: 'machine' });

const CUTS = ['off', 's16', 's8', 'trance', 'scatter'] as const;
const FILLS = ['off', 'roll', 'stop', 'brake', 'spin'] as const;
const EVERY = [1, 2, 4, 8] as const;
type Cut = (typeof CUTS)[number];
type Fill = (typeof FILLS)[number];

const CUT_WORDS: Record<Cut, string> = { off: 'Off', s16: '1/16', s8: '1/8', trance: 'Trance', scatter: 'Scatter' };
const CUT_TIPS: Record<Cut, string> = {
    off: 'Nothing cut: the fills alone',
    s16: 'Open for half of each 16th',
    s8: 'Open for most of each 8th, softer edges',
    trance: 'A trance gate: a pattern of 16ths',
    scatter: 'A beat here and there repeats its first slice',
};
const FILL_WORDS: Record<Fill, string> = { off: 'Off', roll: 'Roll', stop: 'Stop', brake: 'Brake', spin: 'Spin' };
const FILL_TIPS: Record<Fill, string> = {
    off: 'No fill',
    roll: 'The last 8th repeats faster and faster',
    stop: 'A tape stop over the last beat',
    brake: 'A sudden brake over the last 8th',
    spin: 'Stops, then spins back up',
};

const on = ref(true);
const cut = ref<Cut>('s16');
const fill = ref<Fill>('roll');
const every = ref<(typeof EVERY)[number]>(4);
const depth = ref(1);

function cycle<T>(list: readonly T[], v: T, d: number): T {
    return list[(list.indexOf(v) + d + list.length) % list.length];
}

// The screen: the phrase's last bar (16 steps), the gate's open parts high, the closed ones as
// low as Depth leaves them; the fill drawn over its end. Under it, a dash a bar, the fill's lit.
const W = 160;
const H = 30;
const TRANCE = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0];
const fillFrom = computed(() => (fill.value === 'off' ? 16 : fill.value === 'stop' ? 12 : 14));

function openRuns(): Array<[number, number]> {
    const end = fillFrom.value;
    const runs: Array<[number, number]> = [];
    if (cut.value === 'off' || cut.value === 'scatter') runs.push([0, end]);
    else if (cut.value === 's16') for (let i = 0; i < end; i++) runs.push([i, i + 0.5]);
    else if (cut.value === 's8') for (let i = 0; i < end; i += 2) runs.push([i, Math.min(end, i + 1.2)]);
    else {
        let a = -1;
        for (let i = 0; i <= end; i++) {
            const o = i < end && TRANCE[i];
            if (o && a < 0) a = i;
            if (!o && a >= 0) { runs.push([a, i]); a = -1; }
        }
    }
    return runs;
}

const x = (s: number) => (s / 16) * W;
const top = 4;

const gatePath = computed(() => {
    const low = H - (H - top) * (1 - depth.value);
    const end = fillFrom.value;
    let d = `M0 ${low}`;
    for (const [a, b] of openRuns()) d += ` L${x(a)} ${low} L${x(a)} ${top} L${x(b)} ${top} L${x(b)} ${low}`;
    d += ` L${x(end)} ${low}`;
    // Scatter: two beats repeat a slice (drawn as its slices)
    if (cut.value === 'scatter') {
        for (const [a, n] of [[4, 4], [10, 2]] as Array<[number, number]>) {
            const len = 4 / n;
            for (let k = 0; k < n; k++) d += ` M${x(a + k * len) + 1} ${top + 6} L${x(a + k * len) + 1} ${H}`;
        }
    }
    return d;
});

const fillPath = computed(() => {
    const a = fillFrom.value;
    if (fill.value === 'off') return '';
    if (fill.value === 'roll') {
        let d = '';
        const slices = [[14, 15, 2], [15, 16, 4]] as Array<[number, number, number]>;
        for (const [s, e, n] of slices) for (let k = 0; k < n; k++) {
            const l = (e - s) / n;
            d += ` M${x(s + k * l)} ${H} L${x(s + k * l)} ${top} L${x(s + (k + 0.6) * l)} ${top} L${x(s + (k + 0.6) * l)} ${H}`;
        }
        return d;
    }
    const pts: string[] = [];
    for (let i = 0; i <= 20; i++) {
        const u = i / 20;
        let lvl = 1 - u;
        if (fill.value === 'brake') lvl = (1 - u) ** 2;
        if (fill.value === 'spin') lvl = u < 0.5 ? (1 - 2 * u) ** 2 : (2 * u - 1) ** 0.5;
        pts.push(`${x(a + u * (16 - a))} ${H - (H - top) * lvl}`);
    }
    return `M${x(a)} ${H} L${pts.join(' L')} L${W} ${H}`;
});
</script>

<style scoped>
.chop-box {
    container: chopbox / inline-size;
    min-width: 0;
}

.chop {
    --lcd-bg: #0c1118;
    --lcd-ink: #cfe0ff;
    position: relative;
    display: grid;
    align-items: center;
    gap: 6px;
    min-width: 0;
    font: 700 9px Cousine, ui-monospace, monospace;
    color: var(--pt-text, #e8e2ff);
}

:global(.theme-analog) .chop {
    --lcd-bg: #160f05;
    --lcd-ink: #ffcf8a;
}

.chop.off .ch-screen,
.chop.off .ch-step,
.chop.off .ch-every,
.chop.off .ch-depth {
    opacity: 0.45;
}

.ch-led {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    margin: -4px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    cursor: pointer;
}

.ch-led::before {
    content: "";
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--hw-led-off, #2b3a33);
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.6);
}

.ch-led.lit::before {
    background: var(--hw-led, #7dffb0);
    box-shadow: 0 0 6px var(--hw-led, #7dffb0);
}

.ch-name {
    font: 700 12px Cousine, ui-monospace, monospace;
    letter-spacing: 0.04em;
}

.ch-cap {
    font: 700 8px Cousine, ui-monospace, monospace;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--pt-text-dim, #b9a8d8);
}

.ch-screen {
    position: relative;
    min-width: 0;
    height: 30px;
    border-radius: 6px;
    background: var(--lcd-bg);
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.07), inset 0 1px 5px rgb(0 0 0 / 0.7);
    overflow: hidden;
}

.ch-screen svg {
    position: absolute;
    inset: 3px 4px 7px;
    width: calc(100% - 8px);
    height: calc(100% - 10px);
}

.ch-beat {
    stroke: var(--lcd-ink);
    stroke-opacity: 0.12;
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
}

.ch-gate {
    fill: none;
    stroke: var(--lcd-ink);
    stroke-width: 1.3;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
}

.ch-fill-mark {
    fill: color-mix(in oklab, var(--hw-led, #7dffb0), transparent 70%);
    stroke: var(--hw-led, #7dffb0);
    stroke-width: 1.3;
    vector-effect: non-scaling-stroke;
}

.ch-bars {
    position: absolute;
    left: 4px;
    right: 4px;
    bottom: 2px;
    display: flex;
    gap: 2px;
}

.ch-bars i {
    flex: 1;
    height: 2px;
    border-radius: 1px;
    background: var(--lcd-ink);
    opacity: 0.25;
}

.ch-bars i.now {
    background: var(--hw-led, #7dffb0);
    opacity: 1;
}

.ch-step,
.ch-every {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    min-width: 0;
}

.ch-step .ch-cap,
.ch-every .ch-cap {
    margin-right: 2px;
}

.ch-arr {
    width: 18px;
    height: 22px;
    padding: 0;
    font-size: 10px;
    line-height: 1;
}

.ch-win {
    width: 64px;
    height: 22px;
    padding: 0 4px;
    border: 0;
    border-radius: 5px;
    background: var(--lcd-bg);
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.07), inset 0 1px 5px rgb(0 0 0 / 0.7);
    color: var(--lcd-ink);
    font: 700 10px Cousine, ui-monospace, monospace;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    white-space: nowrap;
    cursor: pointer;
}

.ch-n {
    width: 18px;
    height: 20px;
    padding: 0;
    font: 700 9px Cousine, ui-monospace, monospace;
}

.ch-n1 {
    display: none;
    height: 20px;
    padding: 0 5px;
    font: 700 9px Cousine, ui-monospace, monospace;
    white-space: nowrap;
}

.ch-depth {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
}

/* A: a box in the transport card, as tall as the knobs: its name and screen, then Cut, then Fill
   with how often */
.is-unit .chop {
    grid-template-columns: 14px auto minmax(0, 1fr) auto auto;
    grid-template-areas:
        "led name screen screen screen"
        "cut cut cut . depth"
        "fill fill fill every depth";
    gap: 5px 6px;
    padding: 7px 10px;
    border-radius: 8px;
    background: var(--pt-inset, rgba(0, 0, 0, 0.3));
}

.is-unit .ch-led { grid-area: led; }
.is-unit .ch-name { grid-area: name; }
.is-unit .ch-screen { grid-area: screen; height: 26px; }
.is-unit .ch-cut { grid-area: cut; }
.is-unit .ch-fill { grid-area: fill; }
.is-unit .ch-every { grid-area: every; }
.is-unit .ch-every .ch-cap,
.is-unit .ch-n { display: none; }
.is-unit .ch-n1 { display: inline-block; height: 22px; }
.is-unit .ch-depth { grid-area: depth; align-self: end; }
.is-unit .ch-step .ch-cap { width: 26px; }
.is-unit .ch-win { flex: 1; width: 56px; }

/* B: a deck over the three pedals, as lo-fi's is under them */
.is-deck .chop {
    grid-template-columns: 8px auto minmax(60px, 1fr) auto auto auto auto;
    grid-template-areas: "led name screen cut fill every depth";
    gap: 6px;
    height: 30px;
    padding: 0 8px 0 8px;
    border-radius: 8px;
    background: linear-gradient(#c9cdd6, #9aa0ad);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 1px 0 rgba(0, 0, 0, 0.35);
    color: #1b1d24;
}

.is-deck .ch-led { grid-area: led; width: 10px; height: 10px; margin: 0; }
.is-deck .ch-led::before { width: 7px; height: 7px; }
.is-deck .ch-name { grid-area: name; font: 700 0.85rem Cousine, ui-monospace, monospace; letter-spacing: 0; text-transform: lowercase; }
.is-deck .ch-screen { grid-area: screen; }
.is-deck .ch-cut { grid-area: cut; }
.is-deck .ch-fill { grid-area: fill; }
.is-deck .ch-every { grid-area: every; }
.is-deck .ch-depth { grid-area: depth; }
.is-deck .ch-cap { color: #3b3f4a; }
.is-deck .ch-step,
.is-deck .ch-every {
    flex-direction: column;
    align-items: center;
    gap: 1px;
}
.is-deck .ch-step .ch-cap,
.is-deck .ch-every .ch-cap { margin: 0; font-size: 7px; line-height: 8px; }
.is-deck .ch-arr,
.is-deck .ch-n { display: none; }
.is-deck .ch-n1 { display: inline-block; }
.is-deck .ch-win { width: 54px; height: 18px; font-size: 9.5px; }
.is-deck .ch-n1 { height: 18px; }
.is-deck .ch-screen { height: 24px; }
.is-deck .ch-depth .ch-cap { display: none; }
.is-deck .ch-depth :deep(.knob-wrapper),
.is-deck .ch-depth :deep(.knob) { margin: 0; }

/* C: a fifth row of the rail's mixer, under Drift: its LED and name where theirs are, the
   steps' column its screen */
.is-row .chop {
    /* The screen starts where the machines' Steps do (their columns add up to 198 px too), so the
       cut lines up with their steps */
    grid-template-columns: 14px 46px 48px 48px 20px 22px minmax(0, 1fr);
    grid-template-areas: "led name cut fill every depth screen";
    gap: 6px;
    padding: 4px 8px;
    border-radius: 6px;
    background: var(--pt-inset, rgba(0, 0, 0, 0.3));
}

.is-row .ch-led { grid-area: led; }
.is-row .ch-name { grid-area: name; opacity: 0.9; }
.is-row .ch-cut { grid-area: cut; }
.is-row .ch-fill { grid-area: fill; }
.is-row .ch-every { grid-area: every; }
.is-row .ch-depth { grid-area: depth; }
.is-row .ch-screen { grid-area: screen; height: 24px; }
.is-row .ch-arr,
.is-row .ch-n,
.is-row .ch-n1-unit { display: none; }
.is-row .ch-step,
.is-row .ch-every,
.is-row .ch-depth {
    flex-direction: column;
    align-items: center;
    gap: 1px;
}
.is-row .ch-cap { margin: 0; font-size: 7px; line-height: 8px; }
.is-row .ch-depth :deep(.knob) { margin: 0; }
.is-row .ch-n1 { display: inline-block; width: 20px; height: 20px; padding: 0; }
.is-row .ch-win { width: 48px; height: 20px; padding: 0 2px; font-size: 9px; letter-spacing: 0.02em; }
.is-row .ch-depth .ch-cap { order: -1; }
</style>

<style scoped>
/* A, under 1200 px: a row of the card's width, on one line */
@container chopbox (min-width: 440px) {
    .is-unit .chop {
        grid-template-columns: auto auto minmax(80px, 1fr) auto auto auto auto;
        grid-template-areas: "led name screen cut fill every depth";
        gap: 8px;
        padding: 6px 10px;
    }

    .is-unit .ch-step .ch-cap { width: auto; }
    .is-unit .ch-win { flex: none; width: 60px; }
    .is-unit .ch-every { justify-self: auto; }
    .is-unit .ch-n { display: none; }
    .is-unit .ch-n1 { display: inline-block; }
    .is-unit .ch-arr { display: none; }
    .is-unit .ch-depth { align-self: center; }
    .is-unit .ch-depth .ch-cap { display: none; }
}
</style>

<style scoped>
/* C, in a narrow rail (beside the transport on a tablet, or a phone held upright): two lines, as
   the machines' rows have there, the screen and how often under the steppers */
@container chopbox (max-width: 340px) {
    .is-row .chop {
        grid-template-columns: 14px minmax(0, 1fr) auto auto;
        grid-template-areas:
            "led name cut fill"
            "screen screen every depth";
        gap: 4px 6px;
        padding: 4px 6px;
    }

    .is-row .ch-every .ch-cap,
    .is-row .ch-depth .ch-cap { display: none; }
    .is-row .ch-win { width: 54px; }
    .is-row .ch-n1 { width: auto; padding: 0 5px; }
    .is-row .ch-n1-unit { display: inline; }
    .is-row .ch-screen { height: 22px; }
}
</style>

<style scoped>
/* C1 and C2 sit apart from the machines (the rail's own gap, as Pattern's row does), take no
   click and never get the chosen outline */
.v-caption.is-row .chop,
.v-plate.is-row .chop {
    cursor: default;
}

/* C1: the Chop toggle (a cap with its light, as Chain's) where the machines' light and name are */
.v-caption .ch-led,
.v-caption .ch-name { display: none; }
.v-caption.is-row .chop { grid-template-areas: "tog tog cut fill every depth screen"; }
.v-caption .ch-toggle {
    grid-area: tog;
    justify-content: flex-start;
    height: 28px;
    padding: 0 8px;
    font: 700 10px Cousine, ui-monospace, monospace;
    letter-spacing: 0.04em;
    text-transform: uppercase;
}

/* C2: a grey plate, its name on a darker ribbon at its left end with its light, as the pedals' */
.v-plate.is-row .chop {
    padding: 0 8px 0 0;
    min-height: 40px;
    background: linear-gradient(#c9cdd6, #9aa0ad);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45), 0 1px 0 rgba(0, 0, 0, 0.35);
    overflow: hidden;
}
.v-plate .ch-led,
.v-plate .ch-name { z-index: 1; }
.v-plate .ch-led { margin: 0; }
/* The light's column a little wider (22 + 38 = the machines' 14 + 46 and a gap less), so the
   light sits in from the plate's edge and the screen still starts where the Steps do */
.v-plate.is-row .chop { grid-template-columns: 22px 38px 48px 48px 20px 22px minmax(0, 1fr); }
.v-plate.is-row .chop::before {
    content: "";
    grid-area: 1 / 1 / 2 / 3;
    align-self: stretch;
    margin-right: -4px;
    background: linear-gradient(#5d6270, #474b57);
    box-shadow: inset -1px 0 0 rgba(0, 0, 0, 0.35);
}
.v-plate .ch-name {
    font: 700 0.85rem Cousine, ui-monospace, monospace;
    letter-spacing: 0;
    text-transform: lowercase;
    color: #eef0f5;
}
.v-plate .ch-cap { color: #3b3f4a; }

@container chopbox (max-width: 340px) {
    .v-caption.is-row .chop {
        grid-template-areas:
            "tog tog cut fill"
            "screen screen every depth";
    }

    .v-caption .ch-toggle { justify-self: start; min-width: 66px; }

    /* the ribbon is the first line's name; the screen under it, in from the edge */
    .v-plate.is-row .chop {
        grid-template-columns: 22px minmax(0, 1fr) auto auto;
        padding: 0 6px 5px 0;
    }

    .v-plate.is-row .ch-screen { margin-left: 6px; }
}
</style>
