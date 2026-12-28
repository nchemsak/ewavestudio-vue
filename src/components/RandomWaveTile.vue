<!-- src/components/RandomWaveTile.vue -->
<!-- The Waveforms card's Random (PR 83, option B of two mockups): a tall tile in a narrow ninth
     column beside the eight waves. It never stays down: each press rolls the pads' waves again
     (from the waves ticked, item 50; their dice badges until then), the die tumbling
     (DiceFace.vue, item 50: this tile's roll since PR 85, now every dice's). While the pads play
     a mix, it shows the mix: a small bar per pad in its wave's colour, "Mix / roll again". -->
<template>
    <button type="button" class="rw-tile hw-cap" :class="{ 'is-mixed': mixed }" :disabled="disabled"
        :title="title" :aria-label="mixed ? 'Random waves: the pads play a mix, roll again' : 'Random waves'"
        @click="roll">
        <span class="rw-top">
        <DiceFace class="rw-dice" :size="30" :rolls="rolls" />
        <span v-if="mixed" class="rw-mix" aria-hidden="true">
            <i v-for="(c, i) in bars" :key="i" :style="{ background: c }" />
        </span>
        </span>
        <span class="rw-label">
            <template v-if="mixed">Mix<span class="rw-again">roll again</span></template>
            <template v-else>Random</template>
        </span>
    </button>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import DiceFace from './DiceFace.vue';

const props = defineProps<{
    waves: string[]; // each pad's wave
    palettes: Record<string, string[]>;
    mixed: boolean;
    disabled?: boolean;
    title?: string;
}>();
const emit = defineEmits<{ (e: 'roll'): void }>();

const bars = computed(() => props.waves.map((w) => props.palettes[w]?.[1] ?? '#888'));

// A roll: the die hops and tumbles a quarter turn at a time, showing a new face every turn, and
// lands on a face other than the one it showed (DiceFace.vue). Until PR 85 it spun a whole turn
// round a point off its centre, its face never changing.
const rolls = ref(0);
function roll() {
    emit('roll');
    rolls.value++;
}
</script>

<style scoped>
.rw-tile {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    height: 100%;
    padding: 4px;
    border: 0;
    border-radius: 12px;
    font: inherit;
    color: var(--cap-ink);
    overflow: hidden;
}

.rw-tile:disabled {
    opacity: 0.45;
    cursor: default;
}

.rw-top {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
}

/* The mix: a bar per pad, in its wave's colour, two columns of eight */
.rw-mix {
    display: grid;
    grid-template-columns: repeat(2, 7px);
    gap: 2px 3px;
}

.rw-mix i {
    display: block;
    height: 4px;
    border-radius: 1px;
}

.rw-label {
    font-size: 10.5px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    line-height: 10.9px;
    text-align: center;
}

.rw-again {
    display: block;
    font-size: 10px;
    opacity: 0.75;
}

/* A short tile (the Play view's, a container named rw; item 59): the die and the mix side by
   side, so a roll never pushes the die out of the top (the mix stacked 46 px of bars under it);
   under 72 px tall, the die and the bars smaller; under 52 px, no word under them */
@container rw (max-height: 130px) {
    .rw-tile { gap: 4px; }
    .rw-top { flex-direction: row; gap: 6px; }
    .rw-again { display: none; }
}
@container rw (max-height: 72px) {
    .rw-tile { gap: 3px; }
    .rw-top { gap: 4px; }
    .rw-top :deep(.dice) { --d: 28px !important; }
    .rw-mix { gap: 1px 2px; grid-template-columns: repeat(2, 6px); }
    .rw-mix i { height: 3px; }
}
@container rw (max-width: 50px) {
    .rw-mix { display: none; }
}
@container rw (max-height: 52px) {
    .rw-label { display: none; }
}
</style>
