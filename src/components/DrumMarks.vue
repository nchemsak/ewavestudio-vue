<!-- src/components/DrumMarks.vue -->
<!-- What a Drums step's variations look like on its cell (the plan's item 34; option A of two
     mockups, "marks in the rubber"): its Repeats as a ×3 badge in the corner, a Chance (or a
     Ghost, which plays half the time) as a speckled cloud in the cell's colour in place of its
     glow (fewer specks for a lower chance), its Every as two or four small squares along the
     bottom with the bar it plays on lit, and a Ghost as a dashed outline. The cell dims its own
     glow for a chance or a ghost (its `chancy` / `ghost` classes). The desktop's cells
     (DrumPads.vue) and the phone's (PhoneLayout.vue) both use it. -->
<template>
    <svg v-if="speckled" class="dm-specks" viewBox="0 0 40 52" preserveAspectRatio="none" aria-hidden="true">
        <circle v-for="(d, m) in specks" :key="m" :cx="d[0]" :cy="d[1]" r="1.5" />
    </svg>
    <span v-if="ghost" class="dm-ghost" aria-hidden="true"></span>
    <span v-if="repeats > 1" class="dm-x" aria-hidden="true">×{{ repeats }}</span>
    <span v-if="dots" class="dm-bars" aria-hidden="true"><i v-for="(lit, m) in dots" :key="m" :class="{ lit }"></i></span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { GHOST_CHANCE, GHOST_VEL, type DrumEvery } from '../audio/drums';

const props = defineProps<{
    repeats: number;
    chance: number;
    every: DrumEvery;
    ghost: boolean;
    vel: number;  // the step's velocity (a ghost's is GHOST_VEL)
    seed: number; // where the specks fall: the same for a step every time
}>();

const speckled = computed(() => props.ghost || props.chance < 100);
// Fewer specks for a lower chance, scattered up to the step's velocity (as its glow would be)
const specks = computed(() => {
    const chance = props.ghost ? GHOST_CHANCE : props.chance;
    const vel = props.ghost ? GHOST_VEL : props.vel;
    let s = 11 + props.seed * 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: Math.round(chance * 0.45) }, () => [3 + r() * 34, 52 - r() ** 1.4 * (52 * vel + 6)]);
});
// Every: the bars of its group (2 or 4), the one it plays on lit
const dots = computed(() => {
    if (props.every === 'all') return null;
    const [k, of] = props.every.split('/').map(Number);
    return Array.from({ length: of }, (_, m) => m === k - 1);
});
</script>

<style scoped>
.dm-specks {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
}

.dm-specks circle {
    fill: hsl(var(--h) 95% 74%);
    filter: drop-shadow(0 0 2px hsl(var(--h) 95% 60%));
}

.dm-ghost {
    position: absolute;
    inset: 4px;
    border: 1.5px dashed hsl(var(--h) 85% 70% / .8);
    border-radius: 5px;
    pointer-events: none;
}

.dm-x {
    position: absolute;
    left: 3px;
    top: 3px;
    z-index: 2;
    padding: 0 3px;
    border-radius: 3px;
    background: rgba(10, 8, 16, .72);
    color: #fff;
    font: 700 8.5px/13px Cousine, ui-monospace, monospace;
    pointer-events: none;
}

.dm-bars {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 5px;
    display: flex;
    justify-content: center;
    gap: 2px;
    pointer-events: none;
}

.dm-bars i {
    width: 5px;
    height: 5px;
    border-radius: 1px;
    background: rgba(0, 0, 0, .45);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .35);
}

.dm-bars i.lit {
    background: #fff;
    box-shadow: 0 0 4px #fff;
}
</style>
