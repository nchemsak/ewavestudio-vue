<!-- src/components/simple/NoiseScreen.vue -->
<!-- Noise's own screen on the Simple view's Mod page (the plan's item 103, look A of three): the
     sixteen pads along its foot, the ones with noise lit, and over each of those that's on the grain
     it plays, as long as Burst and as tall as Amount and the pad's loudness. Only to look at: the keys
     under it choose the pads. -->
<template>
    <div class="nz" :class="{ off: !enabled }" aria-hidden="true">
        <svg viewBox="0 0 480 100" preserveAspectRatio="none">
            <path v-for="x in [120, 240, 360]" :key="x" :d="`M${x} 0V100`" class="beat" />
            <path :d="grain" class="grain" />
        </svg>
        <div class="nz-pads"><i v-for="(m, i) in mask" :key="i" :class="{ on: m, silent: m && !steps[i] }"></i></div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ enabled: boolean; mask: boolean[]; steps: boolean[]; velocities: number[]; burstMs: number; amount: number }>();

// The grain's lines: random heights, the same each time, so nothing flickers as a knob turns
const N = 90;
const dust = (() => { let r = 7; const next = () => (r = (r * 16807) % 2147483647) / 2147483647; return Array.from({ length: N }, () => [next(), next()]); })();
const grain = computed(() => {
    if (!props.enabled) return '';
    const long = 9 + 40 * Math.sqrt(Math.min(1, props.burstMs / 250)), tall = 46 * Math.min(1, 0.28 + props.amount * 0.9);
    let d = '';
    props.mask.forEach((m, i) => {
        if (!m || !props.steps[i]) return;
        for (const [k, [up, down]] of dust.entries()) {
            const t = k / N, a = tall * (0.5 + 0.5 * (props.velocities[i] ?? 1)) * Math.exp(-t * 2.6) * (1 - t * 0.5);
            d += `M${(i * 30 + 3 + t * long).toFixed(1)} ${(48 - a * up).toFixed(1)}V${(48.5 + a * down).toFixed(1)}`;
        }
    });
    return d;
});
</script>

<style scoped>
.nz {
    --nz-ink: #cfe0ff;
    position: relative;
    z-index: 1; /* over the card's static */
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
    gap: 4px;
    min-height: 0;
    padding: 6px 6px 7px;
    border-radius: var(--r-1);
    background: #0c1118;
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .07), inset 0 2px 10px rgb(0 0 0 / .6);
}
.theme-analog .nz { --nz-ink: #ffcf8a; background: #160f05; }
.theme-sunrise .nz { --nz-ink: #5b4a7d; background: var(--scr-bg); box-shadow: inset 0 0 0 1.5px rgb(43 37 65 / .3); }

svg { width: 100%; height: 100%; min-height: 0; overflow: hidden; }
.beat { stroke: var(--nz-ink); stroke-opacity: .16; vector-effect: non-scaling-stroke; }
.grain { fill: none; stroke: var(--nz-ink); stroke-width: 1.2; vector-effect: non-scaling-stroke; opacity: .9; }
.nz-pads { display: grid; grid-template-columns: repeat(16, minmax(0, 1fr)); }
.nz-pads i { height: 9px; margin: 0 1.5px; border-radius: 2px; background: color-mix(in oklab, var(--nz-ink) 20%, transparent); }
.nz-pads i.on { background: var(--nz-ink); }
.nz-pads i.silent { background: none; box-shadow: inset 0 0 0 1.5px var(--nz-ink); }
.nz.off { opacity: .55; }
</style>
