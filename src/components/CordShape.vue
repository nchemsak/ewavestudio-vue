<!-- src/components/CordShape.vue -->
<!-- One patch cord with its plugs, inside an <svg> (the plan's items 83 and 89; useCords.ts moves it): a
     matte rubber one with moulded plugs (A of item 89's three looks; the shiny ones before it looked made
     by a machine, the maintainer's note). Drawn in two goes, as every shadow lies under every cord: once
     with `shadow`, once without. A `side` plug is one in a socket on a piece's edge, seen from the side; a
     `front` one is in a socket on a panel; a `loose` one has its tip out. Its light as
     notes pass is on a layer of its own (cordLight.ts). No CSS filters: a blur here is drawn again at every frame a cord moves, and
     Safari has none inside an <svg>, so a shadow's soft edge is a few strokes, each wider. -->
<template>
    <g v-if="shadow" class="cast" :style="{ '--w': width }">
        <path v-for="k in 6" :key="k" :style="{ '--soft': k - 1 }" :d="d" />
        <template v-for="(p, i) in plugs" :key="i">
            <template v-if="p.kind === 'front'"><circle v-for="k in 4" :key="k" :cx="p.x + 2.4" :cy="p.y + 3.6" :r="(p.size ?? 1) * 10.1 + (k - 1) * 1.6" /></template>
            <path v-else-if="p.kind === 'loose'" class="cast-plug" :transform="`translate(${p.x + 6} ${p.y + 9}) rotate(${p.turn ?? 0}) scale(${p.size ?? 1})`" d="M0 0 V24 M0 24 V36" />
            <g v-else :transform="`translate(${p.x} ${p.y}) rotate(${p.turn ?? 0}) scale(${p.size ?? 1})`"><ellipse v-for="k in 3" :key="k" cx="18" cy="9" :rx="14 + k * 2.4" :ry="2 + k * 2.2" /></g>
        </template>
    </g>
    <g v-else class="cord" :style="{ '--k': colour, '--w': width }">
        <defs>
            <radialGradient v-if="plugs.some((p) => p.kind === 'front')" :id="`${id}-f`" cx=".36" cy=".3" r=".82"><stop class="at-hi" offset="0" /><stop class="at-k" offset=".45" /><stop class="at-lo" offset="1" /></radialGradient>
            <linearGradient v-if="plugs.some((p) => p.kind === 'side')" :id="`${id}-s`" x1="0" y1="0" x2="0" y2="1"><stop class="at-dim" offset="0" /><stop class="at-hi" offset=".3" /><stop class="at-k" offset=".6" /><stop class="at-lo" offset="1" /></linearGradient>
            <linearGradient v-if="plugs.some((p) => p.kind === 'side')" :id="`${id}-m`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d828e" /><stop offset=".32" stop-color="#eef0f4" /><stop offset=".62" stop-color="#a9aebb" /><stop offset="1" stop-color="#4c505b" /></linearGradient>
        </defs>
        <!-- A plug seen from the front, under its cord: a moulded button with a ring in it -->
        <g v-for="(p, i) in fronts" :key="`f${i}`" :transform="`translate(${p.x} ${p.y}) scale(${p.size ?? 1})`">
            <circle class="cord-face" r="11.6" :fill="`url(#${id}-f)`" />
            <circle class="cord-ring" r="8.1" />
        </g>
        <path class="cord-edge" :d="d" />
        <path class="cord-body" :d="d" />
        <path class="cord-soft" :d="d" />
        <path class="cord-shine" :d="d" />
        <!-- (where the cord goes into it) -->
        <g v-for="(p, i) in fronts" :key="`h${i}`"><circle class="cord-hub" :cx="p.x" :cy="p.y" :r="width * .5" /><circle class="cord-spot" :cx="p.x - width * .13" :cy="p.y - width * .15" :r="width * .19" /></g>
        <template v-for="(p, i) in plugs" :key="i">
            <g v-if="p.kind === 'side'" :transform="`translate(${p.x} ${p.y}) rotate(${p.turn ?? 0}) scale(${p.size ?? 1})`">
                <rect class="cord-metal" x="-1" y="-6" width="6" height="12" rx="1.2" :fill="`url(#${id}-m)`" />
                <path class="cord-mould" :fill="`url(#${id}-s)`" d="M5 -8.6 H22 C27 -8.4 31 -7.4 36 -6.6 V6.6 C31 7.4 27 8.4 22 8.6 H5 C4 8.6 3.6 8 3.6 7 V-7 C3.6 -8 4 -8.6 5 -8.6 Z" />
                <path class="cord-grip" d="M24 -8 V8 M28 -7.6 V7.6 M32 -7 V7" />
                <path class="cord-gleam" d="M8 -4.8 H20" />
            </g>
            <g v-else-if="p.kind === 'loose'" :transform="`translate(${p.x} ${p.y}) rotate(${p.turn ?? 0}) scale(${p.size ?? 1})`">
                <rect class="cord-tip" x="-2.7" y="26" width="5.4" height="13" rx="2" />
                <rect class="cord-tip" x="-4.4" y="22" width="8.8" height="4" rx="1" />
                <rect class="cord-mould flat" x="-6.6" y="-2" width="13.2" height="24" rx="4" />
                <rect class="cord-gleam" x="-4.6" y="0" width="3" height="19" rx="1.5" />
                <path class="cord-grip" d="M-6 13 H6 M-6 16 H6 M-6 19 H6" />
            </g>
        </template>
    </g>
</template>

<script lang="ts">
export type CordPlug = { x: number; y: number; kind: 'side' | 'front' | 'loose'; turn?: number; size?: number };
</script>

<script setup lang="ts">
import { computed, useId } from 'vue';

const props = withDefaults(defineProps<{
    /** The cord's path, or its shadow's */
    d: string;
    colour?: string;
    width?: number;
    plugs?: CordPlug[];
    shadow?: boolean;
}>(), { colour: '#34313c', width: 8.6, plugs: () => [] });
const id = `cord-${useId()}`; // (its own gradients)
const fronts = computed(() => props.plugs.filter((p) => p.kind === 'front'));
</script>

<style scoped>
.cast path,
.cord > path { fill: none; stroke-linecap: round; }

.cast path { stroke: rgb(6 3 10 / .085); stroke-width: calc(var(--w) * 1px - 3px + var(--soft) * 3.1px); }
.cast circle, .cast ellipse { fill: rgb(6 3 10 / .13); }
.cast .cast-plug { stroke: rgb(6 3 10 / .3); stroke-width: 11px; }

.cord-edge { stroke: color-mix(in oklab, var(--k), black 56%); stroke-width: calc(var(--w) * 1px); }
.cord-body { stroke: color-mix(in oklab, var(--k), black 12%); stroke-width: calc(var(--w) * 1px - 1.7px); }
.cord-soft { stroke: color-mix(in oklab, var(--k), white 13%); stroke-width: calc(var(--w) * .46px); opacity: .75; transform: translate(calc(var(--w) * -.1px), calc(var(--w) * -.13px)); }
.cord-shine { stroke: rgb(255 255 255 / .2); stroke-width: calc(var(--w) * .15px); transform: translate(calc(var(--w) * -.15px), calc(var(--w) * -.2px)); }

.at-hi { stop-color: color-mix(in oklab, var(--k), white 16%); }
.at-k { stop-color: var(--k); }
.at-dim { stop-color: color-mix(in oklab, var(--k), black 30%); }
.at-lo { stop-color: color-mix(in oklab, var(--k), black 55%); }

.cord-face { stroke: color-mix(in oklab, var(--k), black 68%); }
.cord-ring { fill: none; stroke: rgb(0 0 0 / .26); stroke-width: 1.3; }
.cord-hub { fill: color-mix(in oklab, var(--k), white 7%); }
.cord-spot { fill: rgb(255 255 255 / .2); }

.cord-metal { stroke: #2b2d36; stroke-width: .8; }
.cord-mould { stroke: color-mix(in oklab, var(--k), black 66%); }
.cord-mould.flat { fill: var(--k); }
.cord-tip { fill: #cfd3dc; stroke: color-mix(in oklab, var(--k), black 66%); }
.cord-grip { fill: none; stroke: rgb(0 0 0 / .32); stroke-width: 1.4; }
.cord-gleam { fill: rgb(255 255 255 / .2); stroke: rgb(255 255 255 / .22); stroke-width: 1.6; stroke-linecap: round; }
rect.cord-gleam { stroke: none; }
</style>
