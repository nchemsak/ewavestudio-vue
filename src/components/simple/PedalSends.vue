<!-- src/components/simple/PedalSends.vue -->
<!-- The Simple view's FX page (the plan's item 97): how much of each instrument goes into the pedals,
     a knob beside each one's card in its colour (the rail's Pedals in the Full view). On the
     instruments' Sound pages until then, and the Synth's nowhere. -->
<template>
    <div class="ps-col" role="group" aria-label="Into the pedals">
        <div v-for="m in machines" :key="m.id" class="ps-one" :class="{ muted: m.muted }" :data-machine="m.id" :title="`How much of the ${m.name} goes into the pedals`">
            <span class="ps-cap" aria-hidden="true">Into the pedals</span>
            <Knob :model-value="m.pedals" :label="`${m.name} into the pedals`" hideLabel size="small" :min="0" :max="1" :step="0.01"
                :value-text="pct(m.pedals)" @update:model-value="(v: number) => emit('pedals', m.id, v)" />
            <b aria-hidden="true">{{ pct(m.pedals) }}</b>
        </div>
    </div>
</template>

<script setup lang="ts">
import Knob from '../Knob.vue';

defineProps<{ machines: { id: string; name: string; pedals: number; muted: boolean }[] }>();
const emit = defineEmits<{ (e: 'pedals', id: string, v: number): void }>();
const pct = (v: number) => `${Math.round(v * 100)}%`;
</script>

<style scoped>
/* A tab off each instrument's card: the column as tall as the cards' (its page's edge is 12 px in),
   the same four rows and gaps. Upright, a row under the row of cards */
.ps-col {
    display: grid;
    grid-auto-rows: minmax(0, 1fr);
    gap: var(--sp-2);
    margin: calc(-1 * var(--sp-3)) 0 calc(-1 * var(--sp-3)) calc(-1 * var(--sp-3));
    min-height: 0;
}
.ps-one {
    --knob-arc-start: var(--mc);
    --knob-arc-end: var(--mc);
    display: grid;
    justify-items: center;
    align-content: center;
    gap: var(--sp-1);
    min-height: 0;
    margin: var(--sp-2) 0;
    border-radius: 0 var(--r-3) var(--r-3) 0;
    background: color-mix(in oklab, var(--mc) 16%, var(--c-panel));
    color: var(--c-text);
}
.theme-sunrise .ps-one { --knob-arc-start: var(--mc-deep); --knob-arc-end: var(--mc-deep); background: color-mix(in oklab, var(--mc) 26%, #fffcf6); }
.ps-one.muted { opacity: .55; }
.ps-cap { font-size: var(--fs-1); color: var(--c-muted); white-space: nowrap; }
.ps-one b { font: 700 var(--fs-3) var(--pt-font); }
.ps-one :deep(.knob-wrapper) { width: 68px; }
/* A narrow column (a small tablet): the words say "pedals" by their place */
@media (max-width: 1099.98px) and (orientation: landscape) {
    .ps-cap { white-space: normal; width: 60px; text-align: center; line-height: 1.1; }
    .ps-one :deep(.knob-wrapper) { width: 52px; }
}
@media (max-height: 699.98px) {
    .ps-one { gap: 0; }
    .ps-one :deep(.knob-wrapper) { width: 44px; }
}
@media (orientation: portrait) {
    .ps-col { grid-auto-rows: auto; grid-template-columns: repeat(4, minmax(0, 1fr)); margin: calc(-1 * var(--sp-3)) calc(-1 * var(--sp-3)) 0; }
    .ps-one { margin: 0 var(--sp-2); padding: var(--sp-2) 0; border-radius: 0 0 var(--r-3) var(--r-3); }
}
/* Upright and under 1160 px tall: the value beside the knob, lower, so the pedals keep their height */
@media (orientation: portrait) and (max-height: 1159.98px) {
    .ps-one { grid-template-columns: auto auto; justify-content: center; align-items: center; gap: 0 var(--sp-2); padding: 2px 0; }
    .ps-cap { grid-column: 1 / -1; }
    .ps-one :deep(.knob-wrapper) { width: 44px; }
}
</style>
