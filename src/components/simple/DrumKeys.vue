<!-- src/components/simple/DrumKeys.vue -->
<!-- The Simple view's Pads page for Drums (the plan's item 97, look A of two): four keys to pick a drum
     by, each in its drum's colour with its hit's picture, the one picked lit. What's under them, Tune,
     Decay, the hit and Snap, is that drum's and takes its colour (PhoneLayout.vue). A key pressed
     while nothing plays plays its hit, so you hear which drum it is. -->
<template>
    <div class="dk" role="radiogroup" aria-label="Drum to change">
        <button v-for="(n, k) in names" :key="k" type="button" class="dk-key" :class="{ on: k === picked, pale: paleHue(hues[k]) }" role="radio"
            :style="{ '--h': hues[k] }" :aria-checked="k === picked ? 'true' : 'false'" :aria-label="`Change ${n}`" @click="emit('pick', k)">
            <span class="dk-name"><i aria-hidden="true">{{ k + 1 }}</i><b>{{ n }}</b></span>
            <svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path :d="pictures[k]" /></svg>
        </button>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { KitId } from '../../audio/drums';
import type { SampleData } from '../../audio/sample';
import { slotData, type Drums } from '../../lib/machines/drums';
import { drumPicture } from '../../lib/drumPicture';
import { paleHue } from '../../lib/padColour';

const props = defineProps<{ drums: Drums; kit: Record<KitId, SampleData> | null; names: string[]; hues: number[]; picked: number }>();
const emit = defineEmits<{ (e: 'pick', k: number): void }>();
const pictures = computed(() => props.drums.slots.map((s, k) => drumPicture(slotData(props.drums, k, props.kit), s.tune, s.decay, 40)));
</script>

<style scoped>
.dk {
    container: dk / size;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: repeat(2, minmax(0, 1fr));
    gap: var(--sp-2);
    padding: var(--sp-2);
    border-radius: var(--r-2);
    background: var(--c-well);
}

/* A key in its drum's colour: a wash of it, the one picked full of it with a dark ring */
.dk-key {
    --ink: hsl(var(--h) 85% 74%);
    --num: hsl(var(--h) 60% 14%); /* on its square */
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    align-items: center;
    gap: var(--sp-1);
    min-width: 0;
    min-height: 0;
    padding: var(--sp-2) var(--sp-3);
    border: 0;
    border-radius: var(--r-2);
    background: color-mix(in oklab, hsl(var(--h) 80% 50%) 20%, var(--c-key));
    box-shadow: var(--e-1);
    color: var(--ink);
    text-align: left;
}

.theme-sunrise .dk-key { --ink: hsl(var(--h) 80% 30%); --num: #fff; background: color-mix(in oklab, hsl(var(--h) 80% 50%) 14%, #fff); }
.dk-key:active { transform: translateY(2px); }

.dk-key.on,
.theme-sunrise .dk-key.on {
    --ink: #fff;
    --num: hsl(var(--h) 72% 30%);
    background: hsl(var(--h) 72% 38%);
    box-shadow: var(--e-1), 0 0 0 3px var(--c-text);
}

/* (yellows and greens: dark on them, as on a lit pad) */
.dk-key.on.pale,
.theme-sunrise .dk-key.on.pale {
    --ink: #160a26;
    --num: #fff;
    background: hsl(var(--h) 82% 58%);
}

.dk-name {
    display: flex;
    align-items: center;
    gap: var(--sp-2);
    min-width: 0;
    font: 700 var(--fs-4) var(--pt-font);
}

.dk-name b {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.dk-name i {
    flex: none;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: var(--r-1);
    background: var(--ink);
    color: var(--num);
    font: 700 var(--fs-2) var(--pt-font);
    font-style: normal;
}

.dk-key svg { width: 100%; height: 100%; min-height: 0; }
.dk-key path { fill: currentColor; opacity: .5; }
.dk-key:focus-visible { outline: 2px solid var(--pt-ring); outline-offset: 3px; }

/* Low (a small tablet, or upright, where the four are in a row, a height of its own): the number and the name only */
@container dk (max-height: 150px) {
    .dk-key { grid-template-rows: minmax(0, 1fr); padding: 0 var(--sp-2); }
    .dk-key svg { display: none; }
}
@media (orientation: portrait) {
    .dk { height: 72px; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-template-rows: minmax(0, 1fr); }
}
@media (orientation: portrait) and (max-width: 699.98px) {
    .dk { height: 56px; padding: var(--sp-1); }
}
</style>
