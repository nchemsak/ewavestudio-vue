<!-- src/components/AmbienceRow.vue -->
<!-- The ambient sounds (the plan's item 82; look A of two placement mockups): the rail's row over
     the pattern keys, since each sound is on or off for the pattern showing: AMBIENCE, "in pattern
     A" in its colour, a key a sound (its picture, its light in the LEDs' colour while it's on; Thunder's only in a
     song that has it, item 118) and three knobs for all of them: Level, Near-Far and Breathe (item 94). DrumSequencer applies the changes; what they play is
     src/audio/ambience.ts. The Simple view has its own strip of them (AmbienceStrip.vue). -->
<template>
    <div class="amb-box">
    <div class="amb-row" role="group" :aria-label="`Ambient sounds in pattern ${name}`">
        <span class="amb-cap" aria-hidden="true">Ambience<small>in pattern <b :style="slotColour(slotIndex)">{{ name }}</b></small></span>
        <button v-for="s in ambientKeys(lists)" :key="s" type="button" class="hw-cap hw-cap-sm amb-key" :class="{ 'hw-down': on.includes(s) }"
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
import { AMBIENT_NAMES, ambientKeys, breatheWords, distanceWords, type AmbientSound, type SlotAmbience } from '../lib/machines/ambience';
import { SLOT_NAMES, slotColour } from '../lib/patterns/slots';

const props = defineProps<{ lists: SlotAmbience; slotIndex: number }>();
const emit = defineEmits<{ (e: 'toggle', s: AmbientSound): void }>();
const level = defineModel<number>('level', { required: true });
const distance = defineModel<number>('distance', { required: true });
const breathe = defineModel<number>('breathe', { required: true });
const on = computed(() => props.lists[props.slotIndex] ?? []);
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
    coyotes: { line: 'M5.500 28.500c-1.500-7.500 2-13.500 6.500-18.500L11.500 4 16 7.500 25.500 2.500l.8 3.800-5 5c1.500 5 2.500 11 2 17.200h-3.600l-1-5.500c-1.300 1.700-1.900 3.500-1.900 5.500z', solid: 'M16.200 10.200a1.200 1.200 0 1 0 2.400 0a1.200 1.200 0 1 0-2.400 0zM2.500 7.500a2.800 2.800 0 1 0 5.600 0a2.800 2.800 0 1 0-5.600 0z' },
    stream: { line: 'M19 3c0 6-13.500 6-13.500 12.500S19 22 19 29M26.500 3c0 8.500-13.500 8.500-13.500 12.500 0 3.500 13.500 4.500 13.500 13.500' },
    birds: { line: 'M3 26.500h26M12 26.500v-3.500M16.500 26.500v-3.500M4 20.500c3-.3 4.500-2.500 5.500-5.500C10.800 10.500 14 7 18 7a5 5 0 0 1 5 4.500l4 1.300-4 1.800c0 5-4 8.400-9 8.400-3.500 0-6.500-.7-10-2.500zM11.500 16.500c2.500 1.500 5 1 7-1', solid: 'M18.300 11.200a1.200 1.200 0 1 0 2.400 0a1.200 1.200 0 1 0-2.400 0z' },
    train: { line: 'M12.500 3.500L5 28.500M19.500 3.500L27 28.500M10 8.500h12M8.300 14.500h15.400M6.300 21h19.400M4.500 27h23' },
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

/* A narrow rail: eight keys want a row of their own, under the caption and the knobs (item 118) */
@container amb-row (max-width: 480px) {
    .amb-row { flex-wrap: wrap; gap: 3px 6px; padding: 4px 6px; }
    .amb-cap { flex: 1 0 calc(100% - 165px); }
    .amb-key { order: 1; flex-basis: 9%; }
}
</style>
