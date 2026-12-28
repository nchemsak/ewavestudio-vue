<!-- src/components/simple/BassWaves.vue -->
<!-- The Simple view's Pads page for Bass (the plan's item 97): its Saw and Square keys and Sub, where
     the Synth has its waves (nothing until then). The same three as its Sound page's (BassSound.vue). -->
<template>
    <div class="bw">
        <div class="bw-keys" role="radiogroup" aria-label="Bass wave">
            <button v-for="w in WAVES" :key="w.id" type="button" class="bw-key hw-cap" :class="{ 'hw-down': sound.wave === w.id }" role="radio"
                :aria-checked="sound.wave === w.id ? 'true' : 'false'" @click="sound.wave = w.id">
                <svg viewBox="0 0 60 30" aria-hidden="true"><path :d="w.d" /></svg>{{ w.name }}</button>
        </div>
        <div class="bw-sub" title="Sub: a smooth, low wave under it, an octave down">
            <svg viewBox="0 0 60 30" aria-hidden="true"><path d="M2 15 C 9 2, 23 2, 30 15 S 51 28, 58 15" /></svg>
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

const props = defineProps<{ sound: any }>(); // Bass's settings (lib/machines/bass.ts), their refs unwrapped
const WAVES = [
    { id: 'saw', name: 'Saw', d: 'M2 26 L20 4 L20 26 L39 4 L39 26 L58 4' },
    { id: 'square', name: 'Square', d: 'M2 26 L2 4 L16 4 L16 26 L30 26 L30 4 L44 4 L44 26 L58 26' },
] as const;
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
.bw-keys { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--sp-2); min-height: 0; }
.bw-key { display: grid; grid-template-rows: minmax(0, auto) auto; align-content: center; justify-items: center; gap: var(--sp-2); min-height: 0; border: 0; border-radius: var(--r-2); font: 700 var(--fs-4) var(--pt-font); }
.bw svg { width: 84px; height: 42px; min-height: 0; overflow: visible; }
.bw path { fill: none; stroke: var(--mc); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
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
    .bw { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); }
    .bw svg { width: 60px; height: 30px; }
    .bw-key { font-size: var(--fs-3); }
    .bw-sub { grid-template-columns: minmax(0, 1fr); padding: 0; }
    .bw-sub svg { display: none; }
}
/* (upright it's a row of its own height; its container would have none) */
@media (orientation: portrait) {
    .bw { height: 124px; }
}
@media (orientation: portrait) and (max-height: 1099.98px) {
    .bw { height: 100px; }
    .bw-knob { gap: 0; }
}
</style>
