<!-- src/components/CordShape.vue -->
<!-- One patch cord with its plugs and its lights, inside an <svg> (the plan's item 83; useCords.ts
     moves it): the LFO card's cord (docs/synth.md, "LFO visualizer") made thicker and shaded, so it
     reads as rubber. A `side` plug is a jack plug seen from the side, for a socket on a piece's
     edge; a `front` one is seen from the front, in a socket on a panel. -->
<template>
    <g class="cord" :style="{ '--k': colour, '--w': width }">
        <path class="cord-shadow" :d="d" />
        <path class="cord-edge" :d="d" />
        <path class="cord-body" :d="d" />
        <path class="cord-shine" :d="d" />
        <!-- A side plug's rubber sleeve: on the cord's first few pixels, so it bends with it -->
        <template v-for="(p, i) in plugs" :key="`s${i}`">
            <path v-if="p.kind === 'side'" class="cord-sleeve" :d="i ? r : d" />
            <path v-if="p.kind === 'side'" class="cord-sleeve thick" :d="i ? r : d" />
        </template>
        <g v-for="(p, i) in plugs" :key="i" :transform="`translate(${p.x} ${p.y}) rotate(${p.turn ?? 0}) scale(${p.size ?? 1})`">
            <template v-if="p.kind === 'side'">
                <ellipse class="cord-cast" cx="16" cy="9" rx="16" ry="5" />
                <rect class="cord-metal" x="-1" y="-8.5" width="5" height="17" rx="1.4" />
                <rect class="cord-metal" x="4" y="-4.6" width="6" height="9.2" />
                <rect class="cord-barrel" x="9" y="-8" width="21" height="16" rx="3" />
                <rect class="cord-hi" x="10.5" y="-6.3" width="18" height="3.4" rx="1.6" />
                <rect class="cord-lo" x="9.6" y="3.4" width="19.8" height="4" rx="2" />
                <path class="cord-grip" d="M22.5 -7.4 V7.4 M25.2 -7.4 V7.4 M27.9 -7.2 V7.2" />
            </template>
            <template v-else>
                <circle class="cord-nut" r="11" />
                <circle class="cord-face" r="8.2" />
                <circle class="cord-dome" cx="-2" cy="-2.4" r="3.4" />
            </template>
        </g>
        <path v-for="k in LIGHTS" :key="`l${k}`" class="cord-light" :data-light="id" pathLength="100" />
    </g>
</template>

<script lang="ts">
export type CordPlug = { x: number; y: number; kind: 'side' | 'front'; turn?: number; size?: number };
</script>

<script setup lang="ts">
import { LIGHTS } from '../composables/useCords';

withDefaults(defineProps<{
    id: string;
    d: string;
    /** The same path from its other end */
    r: string;
    colour: string;
    width?: number;
    plugs?: CordPlug[];
}>(), { width: 9, plugs: () => [] });
</script>

<style scoped>
.cord path { fill: none; stroke-linecap: round; }
.cord .cord-shadow { stroke: rgb(12 4 26 / .42); stroke-width: calc(var(--w) * 1px + 1px); transform: translate(7px, 12px); filter: blur(4px); }
.cord .cord-edge { stroke: color-mix(in oklab, var(--k), #0b0616 62%); stroke-width: calc(var(--w) * 1px); }
.cord .cord-body { stroke: color-mix(in oklab, var(--k), #150b26 14%); stroke-width: calc(var(--w) * 1px - 2.8px); }
.cord .cord-shine { stroke: rgb(255 255 255 / .55); stroke-width: calc(var(--w) * .17px); transform: translate(calc(var(--w) * -.11px), calc(var(--w) * -.17px)); }

.cord .cord-sleeve { stroke: color-mix(in oklab, var(--k), #0b0616 56%); stroke-width: calc(var(--w) * 1px + 1px); stroke-linecap: butt; stroke-dasharray: calc(var(--w) * 1.5px) 9999px; }
.cord .cord-sleeve.thick { stroke: color-mix(in oklab, var(--k), #0b0616 46%); stroke-width: calc(var(--w) * 1px + 3px); stroke-dasharray: calc(var(--w) * .85px) 9999px; }

.cord-cast { fill: rgb(12 4 26 / .35); filter: blur(3px); }
.cord-metal { fill: #c3c8d4; stroke: #30333f; stroke-width: .8; }
.cord-barrel { fill: color-mix(in oklab, var(--k), #120a20 26%); stroke: color-mix(in oklab, var(--k), #07030e 72%); stroke-width: 1; }
.cord-hi { fill: rgb(255 255 255 / .42); }
.cord-lo { fill: rgb(0 0 0 / .26); }
.cord .cord-grip { stroke: rgb(0 0 0 / .34); stroke-width: 1; }

.cord-nut { fill: #d9dce4; stroke: #2a2d38; stroke-width: 2; }
.cord-face { fill: color-mix(in oklab, var(--k), #120a20 12%); stroke: color-mix(in oklab, var(--k), #07030e 60%); stroke-width: 1.2; }
.cord-dome { fill: rgb(255 255 255 / .38); }

/* A note going through: hidden at rest (useCords shows it, and moves the dash) */
.cord .cord-light {
    display: none;
    stroke: color-mix(in oklab, var(--k), white 62%);
    stroke-width: 4.5;
    filter: drop-shadow(0 0 5px var(--k));
}
</style>
