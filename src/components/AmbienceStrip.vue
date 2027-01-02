<!-- src/components/AmbienceStrip.vue -->
<!-- The ambient sounds in the Simple view (the plan's item 82): on its FX page, a sky-blue strip
     under the lo-fi deck, as wide as it: a big key with a picture for each sound (Thunder's only in a song that
     has it, item 118), on or off for the pattern showing, Near-Far and Breathe (item 94) and their level as Stairs, as the instruments' are. Not on a phone, which
     plays them. (The Full view's are AmbienceRow.vue.) Our own drawings, as MachinePicture's. -->
<template>
    <div class="ambs" role="group" :aria-label="`Ambient sounds in pattern ${name}`">
        <span class="ambs-side" aria-hidden="true"><span>ambience</span></span>
        <div class="ambs-mid" :class="{ more, nine: ambientKeys(lists).length > 8 }">
            <button v-for="s in ambientKeys(lists)" :key="s" type="button" class="ambs-key" :class="{ on: on.includes(s) }" :data-sound="s"
                :aria-pressed="on.includes(s) ? 'true' : 'false'" :aria-label="`${AMBIENT_NAMES[s]} in pattern ${name}`"
                :title="AMBIENT_NAMES[s]" @click="emit('toggle', s)">
                <svg viewBox="0 0 50 50" aria-hidden="true">
                    <template v-if="s === 'rain'"><path class="l" fill="#dbe9f7" :d="CLOUD" /><path class="r" stroke="#2f8be0" d="M17 34l-2.500 7M26 34l-2.500 7M35 34l-2.500 7" /></template>
                    <template v-else-if="s === 'waves'"><path class="l" fill="#4aa8ee" d="M3 40V27c5-9 11-9 15.500-1.500C22 31 27 31 30 25c3.500-6.500 10-8 17-1v16z" /><path class="r" stroke="#fff" d="M8 34c4-4 7-4 11 0s7 4 11 0 7-4 11 0" /><circle class="l" fill="#ffd257" cx="37" cy="11" r="6" /></template>
                    <template v-else-if="s === 'crickets'"><path class="r" stroke="#4f9e54" d="M4 41c12-5 30-5 42 0" /><path class="n" d="M19 29L12 12 5 37M25 35l-2 6M32 35l2.500 6M37 21.500c1.500-6 5-9 10-9M39 22.500c2.500-3 5-4 8-3.500" /><path class="l" fill="#7ccf62" d="M9 32c5-8 17-10 25-5 3.600 2.500 2.800 7-1 7.800-8 1.700-17 1-24-2.800z" /><circle class="l" fill="#7ccf62" cx="36" cy="26.500" r="5" /><circle class="i" cx="37.500" cy="25.500" r="1.500" /></template>
                    <template v-else-if="s === 'wind'"><path class="r w1" :d="GUST" /><path class="r" stroke="#bfe3ee" :d="GUST" /></template>
                    <template v-else-if="s === 'coyotes'"><circle class="l" fill="#ffe7a0" cx="9.500" cy="11" r="6.500" /><path class="l" fill="#d99a5c" d="M38 4l-9 5-5 .3L18 4l1 8.500C13.500 19 11 27 11.500 36 9.500 38 9 42 10.500 45h18c-.3-4 .5-7 2.800-10l1.700 10h6c.6-7-.3-13.500-2.600-19.500.4-3.500-.2-6.500-1.700-9.500l9-6-6.500-.6z" /><circle class="i" cx="27" cy="15" r="1.700" /></template>
                    <template v-else-if="s === 'stream'"><path class="l" fill="#8fce6a" d="M3 46V16c9-7 35-7 44 0v30z" /><path class="l" fill="#4aa8ee" d="M26 11c2 6-15 8-15 16 0 7 13 8 13 19h17c0-13-15-14-15-19 0-6 10-8 8-16z" /><path class="r" stroke="#fff" d="M17 27c0 3 3 5 6 7" /></template>
                    <template v-else-if="s === 'birds'"><path class="n" d="M5 43h40M19 43v-6M26 43v-6" /><path class="l" fill="#f4a04c" d="M4 32c5-1 8-4 9-9C15 15 21 10 28 10c5 0 9 3 9 8l7 2-7 3.500C37 32 30 38 21 38c-7 0-12-2-17-6z" /><path class="n" d="M17 27c5 3 9 2 13-2" /><circle class="i" cx="30" cy="17" r="1.900" /></template>
                    <template v-else-if="s === 'train'"><path class="r" stroke="#b0784a" d="M15 13h20M12 22h26M9 32h32M6 42h38" /><path class="n" d="M20 5L10 46M30 5l10 41" /></template>
                    <template v-else><path class="l" fill="#8a90b8" :d="CLOUD" /><path class="l" fill="#ffd23c" d="M27 21l-9 12.500h6.500L21 45l13-15h-7l4-9z" /></template>
                </svg>
            </button>
            <div class="ambs-turn" title="How far away they are: left, all around you; right, behind a closed window">
                <Knob v-model="distance" label="Ambience near to far" hideLabel size="small" :value-text="distanceWords(distance)"
                    :min="-1" :max="1" :step="0.01" bipolar :useThemeArc="true" /><span aria-hidden="true">near–far</span></div>
            <div class="ambs-turn" title="They move with the song: left, they swell once a bar; right, they dip on every beat">
                <Knob v-model="breathe" label="Ambience breathe" hideLabel size="small" :value-text="breatheWords(breathe)"
                    :min="-1" :max="1" :step="0.01" bipolar :useThemeArc="true" /><span aria-hidden="true">breathe</span></div>
            <Stairs class="ambs-level" :level="level" label="Ambience level" @level="(v: number) => { level = v; }" />
            <button type="button" class="ambs-key ambs-more" :class="{ on: more }" :aria-expanded="more ? 'true' : 'false'" aria-label="Ambience near to far, breathe and level"
                title="Near–far, breathe and level" @click="more = !more">⋯</button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import Knob from './Knob.vue';
import Stairs from './Stairs.vue';
import { AMBIENT_NAMES, ambientKeys, breatheWords, distanceWords, type AmbientSound, type SlotAmbience } from '../lib/machines/ambience';
import { SLOT_NAMES } from '../lib/patterns/slots';

const props = defineProps<{ lists: SlotAmbience; slotIndex: number }>();
const emit = defineEmits<{ (e: 'toggle', s: AmbientSound): void }>();
const level = defineModel<number>('level', { required: true });
const distance = defineModel<number>('distance', { required: true });
const breathe = defineModel<number>('breathe', { required: true });
const on = computed(() => props.lists[props.slotIndex] ?? []);
const name = computed(() => SLOT_NAMES[props.slotIndex]);
const more = ref(false); // on a small tablet: the knobs and the level, in the sounds' place
const CLOUD = 'M12 29h26a8.500 8.500 0 0 0 1.500-16.900A13 13 0 0 0 14.500 11 9.200 9.200 0 0 0 12 29z';
const GUST = 'M6 18h23a6 6 0 1 0-6-6M6 27h34a6 6 0 1 1-6 6M6 36h15';
</script>

<style scoped>
/* A pedal of its own colour, sky blue; in Dark and Analog a muted one, as the pedals' are there
   (_themes.scss) */
.ambs {
    container: ambs / inline-size;
    --amb-hi: #c3e6fb;
    --amb-lo: #93caf0;
    --amb-side-hi: #3d6f96;
    --amb-side-lo: #2c5676;
    --amb-key: #fff;
    --amb-key-on: #fff7d8;
    --amb-key-edge: #a9bccf;
    --amb-stair: #2c6fa8;
    display: flex;
    align-items: stretch;
    height: var(--pv-amb-h, 88px);
    border-radius: 10px;
    overflow: hidden;
    background: linear-gradient(var(--amb-hi), var(--amb-lo));
    box-shadow: 0 6px 14px rgb(0 0 0 / .3);
    user-select: none;
}
.theme-dark .ambs,
.theme-analog .ambs {
    --amb-hi: #a5bccb;
    --amb-lo: #7996a9;
    --amb-side-hi: #355066;
    --amb-side-lo: #263d50;
    --amb-key: #e9edef;
    --amb-key-on: #f8f0d2;
    --amb-key-edge: #63798a;
    --amb-stair: #1d4a70;
}
.theme-analog .ambs {
    --amb-hi: #a9b9b8;
    --amb-lo: #80979a;
    --amb-side-hi: #3b5257;
    --amb-side-lo: #2b3f44;
    --amb-key: #efebe1;
    --amb-key-edge: #687c7f;
}
.ambs-side {
    flex: none;
    width: 112px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(var(--amb-side-hi), var(--amb-side-lo));
    color: #eef8ff;
    font-size: var(--fs-3);
}
.ambs-mid {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0 16px;
}
.ambs-key {
    position: relative;
    flex: 1 1 0;
    min-width: var(--touch);
    max-width: 92px;
    height: calc(100% - 22px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    border-radius: 14px;
    background: var(--amb-key);
    box-shadow: 0 4px 0 var(--amb-key-edge);
    cursor: pointer;
}
.ambs-key svg { width: 48px; max-width: 94%; height: 84%; opacity: .6; filter: saturate(.55); }
.ambs-key.on { background: var(--amb-key-on); box-shadow: inset 0 0 0 3px #0f8a5b, 0 1px 0 var(--amb-key-edge); transform: translateY(3px); }
.ambs-key.on svg { opacity: 1; filter: none; }
/* Lit: a light in its corner, in a green that shows on white */
.ambs-key.on::after {
    content: '';
    position: absolute;
    right: 7px;
    top: 7px;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: #0f8a5b;
}
.ambs-key:active { transform: translateY(3px); box-shadow: 0 1px 0 var(--amb-key-edge); }
.ambs-key:focus-visible { outline: 3px solid #14507a; outline-offset: 2px; }
.ambs-key .l { stroke: #241f3a; stroke-width: 2.4; stroke-linejoin: round; }
.ambs-key .n { fill: none; stroke: #241f3a; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.ambs-key .r { fill: none; stroke-width: 3.4; stroke-linecap: round; }
.ambs-key .w1 { stroke: #241f3a; stroke-width: 7.4; }
.ambs-key .i { fill: #241f3a; }
.ambs-turn {
    --pv-knob: 52px;
    flex: none;
    min-width: var(--touch);
    display: flex;
    flex-direction: column;
    align-items: center;
    font-size: var(--fs-1);
    line-height: 1.1;
    white-space: nowrap;
    color: #16304a;
}
.ambs-turn :deep(.knob) { margin: 0; }
.ambs-level {
    flex: 1.6 1 0;
    min-width: 96px;
    max-width: 170px;
    margin-left: 6px;
    --stair-on: var(--amb-stair) !important;
    --stair-off: rgb(44 86 118 / .24);
}
.ambs-mid.nine .ambs-key { min-width: 38px; } /* (an old song's thunder, item 118) */
.ambs-more { display: none; font-size: 24px; line-height: 1; color: #16304a; }
/* Little room to spare: the name on end, then the gaps, give way, not the keys */
@container ambs (max-width: 860px) {
    .ambs-side { width: 24px; }
    .ambs-side span { writing-mode: vertical-rl; transform: rotate(180deg); font-size: 11px; line-height: 1; }
    .ambs-mid { gap: 8px; padding: 0 12px; }
    .ambs-level { min-width: 80px; margin-left: 2px; }
}
@container ambs (max-width: 690px) {
    .ambs-mid { gap: 5px; padding: 0 8px; }
    .ambs-turn { --pv-knob: 44px; font-size: 11px; }
    .ambs-level { min-width: 66px; margin-left: 1px; }
}
/* Beside the Just A key on a short or narrow page (_playView.scss): lower */
@media (max-height: 760px), (max-width: 640px), (orientation: portrait) and (max-height: 1159.98px) {
    .ambs-key { height: var(--touch); border-radius: 10px; margin-top: -3px; }
    .ambs-key svg { width: 36px; }
    .ambs-key.on::after { right: 4px; top: 4px; width: 7px; height: 7px; }
    .ambs-turn { --pv-knob: 40px; font-size: 11px; line-height: 1; }
}
@container ambs (max-width: 620px) {
    .ambs-mid { gap: 3px; padding: 0 5px; }
    /* 10 px, not 11: some machines draw each letter a whole number of pixels wide (docs/effects.md) */
    .ambs-turn { font-size: 10px; }
    .ambs-level { min-width: 58px; }
}
/* A small tablet: the sounds, or with ⋯ what's turned */
@container ambs (max-width: 573.98px) {
    .ambs-more { display: flex; flex: none; width: var(--touch); }
    .ambs-mid:not(.more) :is(.ambs-turn, .ambs-level),
    .ambs-mid.more .ambs-key:not(.ambs-more) { display: none; }
    .ambs-mid.more { gap: 14px; justify-content: flex-end; }
    .ambs-mid.more .ambs-turn { font-size: 11px; }
}
@container ambs (max-width: 460px) {
    .ambs-side { display: none; }
    .ambs-mid { gap: 2px; padding: 0 4px; }
}
</style>
