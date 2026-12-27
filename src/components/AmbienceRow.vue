<!-- src/components/AmbienceRow.vue -->
<!-- The ambient sounds (the plan's item 82; look A of two placement mockups): the rail's row over
     the pattern keys, since each sound is on or off for the pattern showing: AMBIENCE, "in pattern
     A" in its colour, a key a sound (its picture, its light in the LEDs' colour while it's on) and
     three knobs for all of them: Level, Near-Far and Breathe (item 94). DrumSequencer applies the changes; what they play is
     src/audio/ambience.ts. The Simple view has its own strip of them (AmbienceStrip.vue). -->
<template>
    <div class="amb-box">
    <div class="amb-row" role="group" :aria-label="`Ambient sounds in pattern ${name}`">
        <span class="amb-cap" aria-hidden="true">Ambience<small>in pattern <b :style="slotColour(slotIndex)">{{ name }}</b></small></span>
        <button v-for="s in AMBIENT_SOUNDS" :key="s" type="button" class="hw-cap hw-cap-sm amb-key" :class="{ 'hw-down': on.includes(s) }"
            :aria-pressed="on.includes(s) ? 'true' : 'false'" :aria-label="`${AMBIENT_NAMES[s]} in pattern ${name}`"
            :title="`${AMBIENT_NAMES[s]} in pattern ${name}: ${on.includes(s) ? 'on' : 'off'}`" @click="emit('toggle', s)">
            <svg viewBox="0 0 32 32" aria-hidden="true"><path :d="ICONS[s].line" /><path v-if="ICONS[s].solid" :d="ICONS[s].solid" class="solid" /></svg>
        </button>
        <div class="amb-knob" title="How far away the ambient sounds are: left, all around you; right, behind a closed window">
            <span class="amb-word" aria-hidden="true">Near–Far</span>
            <span v-if="turning === 'distance'" class="amb-pop">{{ distanceWords(distance) }}</span>
            <Knob midi-id="ambience.distance" v-model="distance" label="Ambience near to far" hideLabel size="mini" :value-text="distanceWords(distance)"
                :min="-1" :max="1" :step="0.01" bipolar :useThemeArc="true" @knobStart="turning = 'distance'" @knobEnd="turning = ''" />
        </div>
        <div class="amb-knob" title="The ambient sounds move with the song: left, they swell once a bar; right, they dip on every beat">
            <span class="amb-word" aria-hidden="true">Breathe</span>
            <span v-if="turning === 'breathe'" class="amb-pop">{{ breatheWords(breathe) }}</span>
            <Knob midi-id="ambience.breathe" v-model="breathe" label="Ambience breathe" hideLabel size="mini" :value-text="breatheWords(breathe)"
                :min="-1" :max="1" :step="0.01" bipolar :useThemeArc="true" @knobStart="turning = 'breathe'" @knobEnd="turning = ''" />
        </div>
        <div class="amb-knob" title="How loud the ambient sounds are">
            <span class="amb-word" aria-hidden="true">Level</span>
            <span v-if="turning === 'level'" class="amb-pop">{{ pct }}</span>
            <Knob midi-id="ambience.level" v-model="level" label="Ambience level" hideLabel size="mini" :value-text="pct"
                :min="0" :max="1" :step="0.01" :useThemeArc="true" @knobStart="turning = 'level'" @knobEnd="turning = ''" />
        </div>
    </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import Knob from './Knob.vue';
import { AMBIENT_NAMES, AMBIENT_SOUNDS, breatheWords, distanceWords, type AmbientSound } from '../lib/machines/ambience';
import { SLOT_NAMES, slotColour } from '../lib/patterns/slots';

const props = defineProps<{ on: readonly AmbientSound[]; slotIndex: number }>();
const emit = defineEmits<{ (e: 'toggle', s: AmbientSound): void }>();
const level = defineModel<number>('level', { required: true });
const distance = defineModel<number>('distance', { required: true });
const breathe = defineModel<number>('breathe', { required: true });
const name = computed(() => SLOT_NAMES[props.slotIndex]);
const pct = computed(() => `${Math.round(level.value * 100)}%`);
const turning = ref(''); // the knob being turned: its value over it

// The pictures, drawn in one line each (and what's filled)
const CLOUD = 'M9 18.5h14a4.8 4.8 0 0 0 .5-9.6A7 7 0 0 0 10 8a5.3 5.3 0 0 0-1 10.5z';
const ICONS: Record<AmbientSound, { line: string; solid?: string }> = {
    rain: { line: `${CLOUD}M11 22l-1.6 4.5M16.4 22l-1.6 4.5M21.8 22l-1.6 4.5` },
    waves: { line: 'M2.5 12c2.6-4 5.4-4 8 0s5.4 4 8 0 5.4-4 8 0M2.5 18.5c2.6-4 5.4-4 8 0s5.4 4 8 0 5.4-4 8 0M2.5 25c2.6-4 5.4-4 8 0s5.4 4 8 0 5.4-4 8 0' },
    crickets: {
        line: 'M13.5 18.5L8 8.5 2.5 25.5M24.5 15c.6-4 2.6-6.5 5.5-7.5M12.5 21.5L11 26M18 21.500l1.800 4.500',
        solid: 'M4.500 19.500C9 15.500 17 14.500 21.500 17c1.600.9 1.700 3.300 0 4.200-4.500 1.600-12 1.300-17-1.700zM21.500 17.600a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0z',
    },
    wind: { line: 'M3 12h15.500a3.700 3.700 0 1 0-3.700-3.700M3 17h22a3.700 3.700 0 1 1-3.700 3.700M3 22h10.500a3 3 0 1 1-3 3' },
    thunder: { line: CLOUD, solid: 'M17.500 14l-5 7.500h4l-2 7 7-9h-4.200l2.200-5.500z' },
};
</script>

<style scoped>
/* A row of the rail as Chop's is; in a container, so a narrow rail tightens it */
.amb-box {
    container: amb-row / inline-size;
    min-width: 0;
}

.amb-row {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    padding: 4px 8px;
    border-radius: 6px;
    background: var(--pt-inset, rgba(0, 0, 0, 0.3));
    font: 700 10px var(--pt-font);
    color: var(--pt-text, #e8e2ff);
}

.amb-cap {
    flex: none;
    width: 80px;
    white-space: nowrap;
    font: 700 10px/12px var(--pt-font);
    letter-spacing: 0.08em;
    text-transform: uppercase;
}

.amb-cap small {
    display: block;
    font: 400 10px/11px var(--pt-font);
    letter-spacing: 0.02em;
    text-transform: none;
    color: var(--pt-text-dim, #b9a8d8);
}

.amb-cap b { color: var(--slot); }

.amb-key {
    flex: 1 1 0;
    min-width: 0;
    height: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
}

.amb-key { color: var(--pt-text-dim, #b9a8d8); }
.amb-key.hw-down { color: var(--hw-led, #5dffb0); }

.amb-key svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.9;
    stroke-linecap: round;
    stroke-linejoin: round;
}

.amb-key .solid { fill: currentColor; stroke-width: 1; }

.amb-knob {
    position: relative;
    flex: none;
    min-width: 34px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1px;
}

.amb-knob :deep(.knob) { margin: 0; }

.amb-word {
    font: 700 10px/8px var(--pt-font);
    letter-spacing: 0;
    text-transform: uppercase;
    white-space: nowrap;
    color: var(--pt-text-dim, #b9a8d8);
}

/* The value while one turns, as the rail's others */
.amb-pop {
    position: absolute;
    left: 50%;
    bottom: calc(100% - 6px);
    transform: translateX(-50%);
    padding: 2px 6px;
    font-size: 12px;
    line-height: 1.2;
    background: rgba(0, 0, 0, 0.85);
    color: #fff;
    border-radius: 4px;
    white-space: nowrap;
    pointer-events: none;
    user-select: none;
    z-index: 5;
}

/* A narrow rail: the caption over the keys */
@container amb-row (max-width: 340px) {
    .amb-row { flex-wrap: wrap; gap: 3px 4px; padding: 4px 6px; }
    .amb-cap { width: 100%; }
    .amb-cap small { display: inline; margin-left: 6px; }
}
</style>
