<!-- src/components/simple/BassWaves.vue -->
<!-- The Simple view's Pads page for Bass (the plan's item 97): its sounds' keys (Saw, Square, and
     item 105's Churn, Growl and Wobble) and Sub, where the Synth has its waves (nothing until then). The same
     as its Sound page's (BassSound.vue). -->
<template>
    <div class="bw">
        <div class="bw-keys" role="radiogroup" aria-label="Bass wave">
            <button v-for="w in BASS_TILES" :key="w.id" type="button" class="bw-key hw-cap" :class="{ 'hw-down': tile === w.id }" role="radio"
                :aria-checked="tile === w.id ? 'true' : 'false'" :title="w.tip" @click="Object.assign(sound, tileSets(w.id))">
                <svg viewBox="0 0 60 30" aria-hidden="true"><path :d="w.icon" :class="{ fine: w.fine }" /></svg>{{ w.name }}</button>
        </div>
        <div class="bw-sub" title="Sub: a smooth, low wave under it">
            <svg viewBox="0 0 60 30" aria-hidden="true"><path :d="SUB_ICON" /></svg>
            <div class="bw-knob">
                <Knob v-model="sound.sub" label="Sub" :value-text="pct" :min="0" :max="1" :step="0.01" size="small" />
                <span>{{ pct }}</span>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import Knob from '../Knob.vue';
import { BASS_TILES, bassTile, SUB_ICON, tileSets } from '../../lib/bassTiles';

const props = defineProps<{ sound: any }>(); // Bass's settings (lib/machines/bass.ts), their refs unwrapped
const tile = computed(() => bassTile(props.sound));
const pct = computed(() => `${Math.round(props.sound.sub * 100)}%`);
</script>

<style scoped>
.bw {
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
    gap: var(--sp-2);
    padding: var(--sp-2);
    border-radius: var(--r-2);
    background: var(--c-well);
}
.bw-keys { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: var(--sp-2); min-height: 0; }
/* Two over three */
.bw-key { grid-column: span 2; }
.bw-key:nth-child(-n + 2) { grid-column: span 3; }
.bw-key { display: grid; grid-template-rows: minmax(0, auto) auto; align-content: center; justify-items: center; gap: var(--sp-1); min-width: 0; min-height: 0; padding: 0; border: 0; border-radius: var(--r-2); font: 700 var(--fs-2) var(--pt-font); }
.bw svg { width: 60px; height: 30px; min-height: 0; overflow: visible; }
.bw path { fill: none; stroke: var(--mc); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.bw path.fine { stroke-width: 2.2; }
.theme-sunrise .bw path { stroke: #c98400; }
/* The one that's on, lit as every chosen key is */
.bw-key.hw-down { background: color-mix(in srgb, var(--hw-led) 20%, var(--c-key)); box-shadow: inset 0 0 0 2px var(--hw-led); }
.bw-key:focus-visible { outline: 2px solid var(--pt-ring); outline-offset: 2px; }
/* The sub's wave beside its knob */
.bw-sub { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: center; justify-items: center; gap: var(--sp-2); padding: var(--sp-1) 0; }
.bw-knob { display: grid; justify-items: center; gap: var(--sp-1); font-size: var(--fs-3); }
.bw-knob :deep(.knob-wrapper.knob-small) { width: var(--knob); }
.bw-knob :deep(.knob-label) { font-size: var(--fs-2) !important; letter-spacing: .04em; }
/* Low (a small tablet), or upright: the three side by side, the sub's wave left out */
@media (max-height: 699.98px), (orientation: portrait) {
    .bw { grid-template-columns: minmax(0, 4fr) minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); }
    .bw svg { width: 40px; height: 20px; }
    .bw-sub { grid-template-columns: minmax(0, 1fr); padding: 0; }
    .bw-sub svg { display: none; }
}
/* (upright it's a row of its own height; its container would have none) */
@media (orientation: portrait) {
    .bw { height: 124px; }
    .bw-keys { grid-template-columns: repeat(5, minmax(0, 1fr)); }
    .bw-key:nth-child(n) { grid-column: auto; }
}
@media (orientation: portrait) and (max-height: 1099.98px) {
    .bw { height: 100px; }
    .bw-knob { gap: 0; }
}
</style>
