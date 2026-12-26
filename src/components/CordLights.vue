<!-- src/components/CordLights.vue -->
<!-- The lights that run along the cords as notes pass (the plan's item 83; useCords.ts moves them), in
     a layer over the cords: at a light's every frame only this is drawn again, not the cords and
     their shadows (measured: docs/cables.md, "The backs and their cables"). A light is a short bright
     dash of the cord's own path, and a wider, fainter one under it for its glow; none at rest. -->
<template>
    <svg ref="svg" class="cord-lights" :width="width" :height="height" aria-hidden="true">
        <template v-for="c in cords" :key="c.id">
            <g v-for="k in LIGHTS" :key="k" class="cord-light" :data-light="c.id" :style="{ '--k': c.light ?? c.colour }"><path pathLength="100" /><path pathLength="100" /></g>
        </template>
    </svg>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { LIGHTS } from '../composables/useCords';

defineProps<{ cords: readonly { id: string; colour: string; light?: string }[]; width: number; height: number }>();
const svg = ref<SVGSVGElement | null>(null);
defineExpose({ svg });
</script>

<style scoped>
.cord-lights {
    position: absolute;
    inset: 0;
    overflow: visible;
    pointer-events: none;
    will-change: transform; /* (a layer of its own) */
}

.cord-light { display: none; }

.cord-light path {
    fill: none;
    stroke: var(--k);
    stroke-width: 14;
    stroke-linecap: round;
    opacity: .28;
}

.cord-light path + path {
    stroke: color-mix(in oklab, var(--k), white 62%);
    stroke-width: 4.5;
    opacity: 1;
}
</style>
