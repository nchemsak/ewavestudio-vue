<!-- src/components/GuitarStrip.vue -->
<!-- The Waveforms card's guitar (the plan's item 95, src/audio/guitar.ts): one long note that hangs until
     the lane's next one and starts to feed back, in three kinds, each a wave for the pads as a tile's is.
     A strip of three caps under the wave tiles, over the Sample strip, in every view. No tick box: Random
     never picks one, since each pad's note would cut the last one's short. -->
<template>
    <div class="gs" role="radiogroup" aria-label="Guitar">
        <span class="gs-name" aria-hidden="true">Guitar</span>
        <button v-for="w in GUITAR_WAVES" :key="w" type="button" class="gs-key hw-cap" :class="{ 'is-active': lit === w }" role="radio"
            :aria-checked="lit === w ? 'true' : 'false'" :aria-label="GUITAR_LABELS[w]" :title="TIPS[w]" @click="emit('pick', w)">
            <span class="hw-led" aria-hidden="true" />{{ GUITAR_NAMES[w] }}
        </button>
    </div>
</template>

<script setup lang="ts">
import { GUITAR_LABELS, GUITAR_NAMES, GUITAR_WAVES, type GuitarWave } from '../audio/guitar';

defineProps<{ lit: string | null }>(); // the wave every pad plays
const emit = defineEmits<{ (e: 'pick', w: GuitarWave): void }>();

const TIPS: Record<GuitarWave, string> = {
    'gtr-sing': 'Sing: a smooth distorted guitar. Each note hangs until the next pad, and slowly starts to feed back',
    'gtr-howl': 'Howl: two strings bent up into the note, the most distortion. Each note hangs until the next pad',
    'gtr-clear': 'Clear: clearer at first, then a high harmonic blooms over it. Each note hangs until the next pad',
};
</script>

<style scoped>
.gs {
    display: grid;
    grid-template-columns: auto repeat(3, minmax(0, 1fr));
    align-items: stretch;
    gap: 6px;
    width: 100%;
    height: 100%;
}

.gs-name {
    align-self: center;
    padding: 0 4px 0 2px;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: .04em;
    text-transform: uppercase;
    color: var(--pt-muted);
}

.gs-key {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-width: 0;
    padding: 0 4px;
    border: 0;
    border-radius: 10px;
    font: inherit;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: .04em;
    text-transform: uppercase;
    white-space: nowrap;
    color: var(--cap-ink);
}

/* Lit as a wave tile is: a thin ring in the LEDs' colour */
.gs-key.is-active {
    outline: 1.5px solid var(--hw-led, #5dffb0);
    outline-offset: -1.5px;
}

.gs-key:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 1px;
}

.gs-key .hw-led {
    flex: none;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--hw-led-off, #2a3b33);
}

.gs-key.is-active .hw-led {
    background: var(--hw-led, #5dffb0);
    box-shadow: 0 0 6px var(--hw-led, #5dffb0);
}
</style>
