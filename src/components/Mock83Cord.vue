<!-- src/components/Mock83Cord.vue
     Item 83's second round (no PR): one cord and its two plugs, inside an <svg>. In the LFO card's
     look (a round socket, a cord that hangs), thicker and shaded. `side`: a jack plug seen from the
     side, for a socket on a piece's edge; `front`: seen from the front, in a socket on a panel. -->
<template>
    <g class="m83k" :style="{ '--k': colour, '--w': width }">
        <path class="m83k-shadow" :class="{ low: close }" :d="d" />
        <path class="m83k-edge" :d="d" />
        <path class="m83k-body" :d="d" />
        <path class="m83k-shine" :d="d" />
        <!-- A side plug's rubber sleeve: on the cord's first few pixels, so it bends with it -->
        <template v-for="(p, i) in plugs" :key="`s${i}`">
            <path v-if="p.kind === 'side'" class="m83k-sleeve" :d="i ? r : d" />
            <path v-if="p.kind === 'side'" class="m83k-sleeve thick" :d="i ? r : d" />
        </template>
        <g v-for="(p, i) in plugs" :key="i" :transform="`translate(${p.x} ${p.y}) rotate(${p.turn ?? 0}) scale(${p.size ?? 1} ${(p.size ?? 1) * (p.turn === 180 ? -1 : 1)})`">
            <template v-if="p.kind === 'side'">
                <ellipse class="m83k-cast" cx="16" cy="9" rx="16" ry="5" />
                <rect class="m83k-metal" x="-1" y="-8.5" width="5" height="17" rx="1.4" />
                <rect class="m83k-metal" x="4" y="-4.6" width="6" height="9.2" />
                <rect class="m83k-barrel" x="9" y="-8" width="21" height="16" rx="3" />
                <rect class="m83k-hi" x="10.5" y="-6.3" width="18" height="3.4" rx="1.6" />
                <rect class="m83k-lo" x="9.6" y="3.4" width="19.8" height="4" rx="2" />
                <path class="m83k-grip" d="M22.5 -7.4 V7.4 M25.2 -7.4 V7.4 M27.9 -7.2 V7.2" />
            </template>
            <template v-else>
                <circle class="m83k-nut" r="11" />
                <circle class="m83k-face" r="8.2" />
                <circle class="m83k-dome" cx="-2" cy="-2.4" r="3.4" />
            </template>
        </g>
    </g>
</template>

<script setup lang="ts">
export type CordPlug = { x: number; y: number; kind: 'side' | 'front'; turn?: number; size?: number };
withDefaults(defineProps<{
    d: string;
    /** The same path from its other end */
    r: string;
    colour: string;
    width?: number;
    plugs?: CordPlug[];
    /** Near what's behind it: a tight shadow instead of a wide one */
    close?: boolean;
}>(), { width: 9, plugs: () => [] });
</script>

<style scoped>
.m83k path { fill: none; stroke-linecap: round; }
.m83k .m83k-shadow { stroke: rgb(12 4 26 / .42); stroke-width: calc(var(--w) * 1px + 1px); transform: translate(7px, 12px); filter: blur(4px); }
.m83k .m83k-shadow.low { transform: translate(2px, 5px); filter: blur(2px); stroke: rgb(0 0 0 / .5); }
.m83k .m83k-edge { stroke: color-mix(in oklab, var(--k), #0b0616 62%); stroke-width: calc(var(--w) * 1px); }
.m83k .m83k-body { stroke: color-mix(in oklab, var(--k), #150b26 14%); stroke-width: calc(var(--w) * 1px - 2.8px); }
.m83k .m83k-shine { stroke: rgb(255 255 255 / .55); stroke-width: calc(var(--w) * .17px); transform: translate(calc(var(--w) * -.11px), calc(var(--w) * -.17px)); }

.m83k .m83k-sleeve { stroke: color-mix(in oklab, var(--k), #0b0616 56%); stroke-width: calc(var(--w) * 1px + 1px); stroke-linecap: butt; stroke-dasharray: calc(var(--w) * 1.5px) 9999px; }
.m83k .m83k-sleeve.thick { stroke: color-mix(in oklab, var(--k), #0b0616 46%); stroke-width: calc(var(--w) * 1px + 3px); stroke-dasharray: calc(var(--w) * .85px) 9999px; }

.m83k .m83k-cast { fill: rgb(12 4 26 / .35); filter: blur(3px); }
.m83k .m83k-metal { fill: #c3c8d4; stroke: #30333f; stroke-width: .8; }
.m83k .m83k-barrel { fill: color-mix(in oklab, var(--k), #120a20 26%); stroke: color-mix(in oklab, var(--k), #07030e 72%); stroke-width: 1; }
.m83k .m83k-hi { fill: rgb(255 255 255 / .42); }
.m83k .m83k-lo { fill: rgb(0 0 0 / .26); }
.m83k .m83k-grip { stroke: rgb(0 0 0 / .34); stroke-width: 1; }

.m83k .m83k-nut { fill: #d9dce4; stroke: #2a2d38; stroke-width: 2; }
.m83k .m83k-face { fill: color-mix(in oklab, var(--k), #120a20 12%); stroke: color-mix(in oklab, var(--k), #07030e 60%); stroke-width: 1.2; }
.m83k .m83k-dome { fill: rgb(255 255 255 / .38); }
</style>
