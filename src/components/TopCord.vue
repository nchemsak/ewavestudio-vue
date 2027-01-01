<!-- src/components/TopCord.vue -->
<!-- The Full view's cord from the top bar to the pads' piece, from 1200 px (item 117; E of the five ways the
     maintainer was shown after PR 234: "a connector cord between the top section and the middle"): the middle's
     own cord (PartBoxes.vue), in the theme's colour, out of a socket on the top bar's face and into the pads'
     top edge. It gets slightly lighter on every beat and sways as Play starts, as the middle's does. A picture:
     nothing to press, and nothing turns with the backs (docs/cables.md, "The Full view in pieces"). -->
<template>
    <div ref="root" class="tc" aria-hidden="true">
        <i class="tc-socket" :style="{ left: `${from.x}px`, top: `${from.y}px` }"></i>
        <i class="tc-jack" :style="{ left: `${to.x}px` }"></i>
        <svg class="tc-cord" :width="size.w" :height="size.h">
            <CordShape v-for="(c, i) in cords" :key="`s-${c.id}`" shadow :d="shades[i] ?? ''" :width="c.width" :plugs="plugs[i]" />
            <CordShape v-for="(c, i) in cords" :key="c.id" :d="paths[i] ?? ''" :colour="c.colour" :width="c.width" :plugs="plugs[i]" />
        </svg>
        <canvas ref="canvas" class="tc-cord tc-light"></canvas>
    </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';
import CordShape from './CordShape.vue';
import { useCords } from '../composables/useCords';
import { LIGHT } from '../lib/cord';

const props = defineProps<{
    /** Refs, so a step draws nothing again but the light */
    clock: { step: Ref<number>; playing: Ref<boolean> };
}>();

const root = ref<HTMLElement | null>(null);
const size = ref({ w: 0, h: 0 }), from = ref({ x: 0, y: 0 }), to = ref({ x: 0, y: 0 });
const { cords, paths, shades, plugs, canvas, set, run, push } = useCords();
// The box is the gap between the two (28 px; 14 in a low window, where the cord is thinner and hangs less, as
// the middle's is), and the cord's socket is above it, on the top bar's face, in its middle. A long song's name
// comes first: the cord starts after it, and gets shorter where the keys at the bar's right end are near
const MIDDLE = 672, LEAST = 88;
const TALL = { up: 24, wide: 178, plug: .82, width: 10, sag: 126, reach: 108 }, LOW = { up: 25, wide: 150, plug: .62, width: 8.6, sag: 88, reach: 76 };
function lay() {
    const o = root.value?.getBoundingClientRect();
    if (!o?.width) return set([]);
    size.value = { w: Math.round(o.width), h: Math.round(o.height) };
    const k = o.height < 20 ? LOW : TALL;
    const x = Math.round(Math.max(MIDDLE, (name ? name.getBoundingClientRect().right - o.left : 0) + 26));
    const wide = Math.max(LEAST, Math.min(k.wide, (keys ? keys.getBoundingClientRect().left - o.left : Infinity) - x - 12));
    const part = wide / k.wide;
    from.value = { x, y: -k.up };
    to.value = { x: x + wide, y: Math.round(o.height) };
    const plug = 30 * k.plug;
    set([{
        id: 'top', colour: 'var(--cord-front)', light: LIGHT, width: k.width, off: k.width,
        a: { ...from.value, dx: 0, dy: 0 }, b: { x: to.value.x, y: to.value.y - plug, dx: 0, dy: -1 },
        hang: { reach: k.reach * part, sagA: k.sag, sagB: 0, leanA: .16 },
        plugs: [{ kind: 'front', ...from.value, size: k.plug }, { kind: 'side', ...to.value, turn: 270, size: k.plug }],
    }]);
}
watch(() => (props.clock.playing.value ? props.clock.step.value : -1), (s, was) => {
    if (s < 0) return;
    if (was === -1) push('top', -50, 50);
    if (s % 4 === 0) run('top');
});

let ro: ResizeObserver | null = null, name: Element | null = null, keys: Element | null = null;
onMounted(() => {
    name = document.querySelector('.ds-topbar .pc-song');
    keys = document.querySelector('.ds-topbar .pc-right');
    lay();
    if (!root.value) return;
    ro = new ResizeObserver(() => lay());
    for (const e of [root.value, name, keys]) if (e) ro.observe(e);
});
onBeforeUnmount(() => ro?.disconnect());
</script>

<style scoped>
.tc {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 100%;
    height: var(--top-gap);
    z-index: 5;
    pointer-events: none;
}

.tc-cord {
    position: absolute;
    top: 0;
    left: 0;
    overflow: visible;
}

.tc-light { will-change: transform; } /* (a layer of its own) */

/* The socket's nut on the top bar, its hole under the plug */
.tc-socket {
    position: absolute;
    width: 27px;
    height: 27px;
    margin: -13.5px 0 0 -13.5px;
    border-radius: 50%;
    background: conic-gradient(#8f94a1, #f0f2f6 12%, #a3a8b5 28%, #5d6270 46%, #d9dce4 62%, #8f94a1 80%, #6d7280 92%, #8f94a1);
    box-shadow: inset 0 0 0 1px rgb(0 0 0 / .5), 0 1px 2px rgb(0 0 0 / .5);
}

/* The other end's nut, seen from the side on the piece's edge, as the boxes' are (PartBoxes.vue) */
.tc-jack {
    position: absolute;
    bottom: -1px;
    width: 26px;
    height: 7px;
    margin-left: -13px;
    border-radius: 3px 3px 0 0;
    background: linear-gradient(90deg, #5d6270, #e6e9f0 40%, #9aa0ae 60%, #4b4f5c);
    box-shadow: 0 -1px 0 rgb(0 0 0 / .4);
}

@media (max-height: 719.98px) {
    .tc-socket {
        width: 21px;
        height: 21px;
        margin: -10.5px 0 0 -10.5px;
    }
}
</style>
