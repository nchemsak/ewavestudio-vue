<!-- src/components/GuitarStrip.vue -->
<!-- The Waveforms card's guitar (the plan's item 95, src/audio/guitar.ts): one long note that hangs until
     the lane's next one and starts to feed back, a wave for the pads as a tile's is. Sing alone since
     item 104; Howl and Clear have a key only in a song that plays them (`waves`, guitarsFor()). A strip
     under the wave tiles, over the Sample strip, in every view. No tick box: Random never picks one,
     since each pad's note would cut the last one's short. `tiles` (the Simple view's, item 97): keys as
     big as a wave's, each a guitar in a colour of its own. -->
<template>
    <div class="gs" :class="{ tiles }" role="radiogroup" aria-label="Guitar" :style="{ '--n': waves.length }">
        <span v-if="!tiles" class="gs-name" aria-hidden="true">Guitar</span>
        <button v-for="w in waves" :key="w" type="button" class="gs-key hw-cap" :class="{ 'is-active': lit === w }" role="radio"
            :aria-checked="lit === w ? 'true' : 'false'" :aria-label="GUITAR_LABELS[w]" :title="TIPS[w]" @click="emit('pick', w)">
            <svg v-if="tiles" class="gs-pic" :data-wave="w" viewBox="0 0 100 100" aria-hidden="true">
                <g transform="rotate(38 50 50)">
                    <path class="neck" d="M46 50 V14 L43 3 H55 L54 14 V50 Z" /><path class="body" d="M50 47 C58 41 71 44 71 55 C71 62 66 65 67 72 C69 84 63 95 50 95 C37 95 31 84 33 72 C34 65 27 63 28 54 C29 44 42 42 50 47 Z" />
                    <path class="cut" d="M42 60 H58 M42 69 H58 M43 80 H57" />
                </g>
            </svg>
            <span class="hw-led" aria-hidden="true" />{{ GUITAR_NAMES[w] }}
        </button>
    </div>
</template>

<script setup lang="ts">
import { GUITAR_LABELS, GUITAR_NAMES, type GuitarWave } from '../audio/guitar';

defineProps<{ lit: string | null; waves: readonly GuitarWave[]; tiles?: boolean }>(); // the wave every pad plays, the keys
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
    grid-template-columns: auto repeat(var(--n), minmax(0, 1fr));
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

/* The Simple view's: a picture over the name, as a wave's tile */
.gs.tiles { grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: inherit; }
.gs.tiles .gs-key { flex-direction: column; position: relative; }
.gs.tiles .hw-led { position: absolute; top: 7px; left: 7px; }
.gs-pic { flex: 1 1 0; min-height: 0; width: auto; aspect-ratio: 1; }
.gs-pic .body { fill: #ff9d5c; stroke: rgb(255 255 255 / .3); stroke-width: 1.5; }
.gs-pic[data-wave="gtr-howl"] .body { fill: #f25a78; }
.gs-pic[data-wave="gtr-clear"] .body { fill: #55c3e6; }
.gs-pic .neck { fill: #8a6a52; }
.gs-pic .cut { fill: none; stroke: #2b2541; stroke-width: 4; stroke-linecap: round; opacity: .75; }
</style>
