<!-- src/components/DriftModPage.vue -->
<!-- Phone mode's Mod page for Drift (the plan's item 24): what moves the held chords, Motion (the
     X/Y pad's dot moving by itself: the plan's item 19) and Pulse (a gate or Duck on the level:
     item 20), the desktop's controls (DriftSound.vue) with keys big enough for a finger. The X/Y
     pad beside them draws Motion's path and, while playing, where the dot is; it can be dragged as
     on the Pads page. No midi-id: phone mode takes no MIDI links. The Simple view's (`play`) has a
     picture on each of Motion's shapes and Pulse's kinds, and fills its page (item 97). -->
<template>
    <div class="dm-page">
        <div class="dm-xy"><DriftXYPad :drift="drift" :motionView="motionView" /></div>
        <div class="dm-side">
            <section class="dm-card" :class="{ 'is-off': drift.motionDepth <= 0 }" role="group" aria-label="Drift motion">
                <div class="dm-head">
                    <span class="dm-cap">Motion</span>
                    <span class="dm-depth">
                        <Knob v-model="drift.motionDepth" label="Motion depth" :value-text="drift.motionDepth > 0 ? pct(drift.motionDepth) : 'Off'"
                            :min="0" :max="1" :step="0.01" size="small" hideLabel :useThemeArc="true" />
                        <i class="dm-dval">{{ drift.motionDepth > 0 ? `Depth ${pct(drift.motionDepth)}` : 'Depth: off' }}</i>
                    </span>
                </div>
                <div class="dm-keys" :class="{ 'dm-pics': play }" role="radiogroup" aria-label="Motion shape">
                    <button v-for="sh in MOTION_SHAPES" :key="sh" type="button" class="dm-key" :class="{ on: drift.motionShape === sh }" role="radio"
                        :aria-checked="drift.motionShape === sh" @click="drift.motionShape = sh"><svg v-if="play" class="dm-pic" viewBox="0 0 48 48" aria-hidden="true"><path :d="PICTURES[sh]" /></svg>{{ MOTION_NAMES[sh] }}</button>
                </div>
                <!-- Swell has no Rate (it opens at each new chord): the keys can't be pressed then (item 37) -->
                <div class="dm-keys dm-rate" :class="{ 'is-swell': drift.motionShape === 'swell' }" role="radiogroup" aria-label="Motion rate, in bars">
                    <button v-for="r in MOTION_RATES" :key="r" type="button" class="dm-key" :class="{ on: drift.motionRate === r && drift.motionShape !== 'swell' }" role="radio"
                        :aria-checked="drift.motionRate === r" :aria-label="`${r}-bar cycle`" :disabled="drift.motionShape === 'swell'"
                        @click="drift.motionRate = r">{{ r }}</button>
                    <span class="dm-unit" aria-hidden="true">{{ drift.motionShape === 'swell' ? 'each chord' : 'bars' }}</span>
                </div>
            </section>
            <section class="dm-card" :class="{ 'is-off': drift.pulseMode === 'off' }" role="group" aria-label="Drift pulse">
                <div class="dm-head">
                    <span class="dm-cap">Pulse</span>
                    <span class="dm-depth">
                        <Knob v-model="drift.pulseDepth" label="Pulse depth" :value-text="pct(drift.pulseDepth)"
                            :min="0" :max="1" :step="0.01" size="small" hideLabel :useThemeArc="true" :disabled="drift.pulseMode === 'off'" />
                        <i class="dm-dval">Depth {{ pct(drift.pulseDepth) }}</i>
                    </span>
                </div>
                <div class="dm-keys" :class="{ 'dm-pics': play }" role="radiogroup" aria-label="Pulse">
                    <button v-for="m in pulseModes" :key="m" type="button" class="dm-key" :class="{ on: drift.pulseMode === m }" role="radio"
                        :aria-checked="drift.pulseMode === m" @click="drift.pulseMode = m"><svg v-if="play" class="dm-pic" viewBox="0 0 48 48" aria-hidden="true"><path :d="PICTURES[m]" /></svg>{{ PULSE_NAMES[m] }}</button>
                </div>
            </section>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import Knob from './Knob.vue';
import DriftXYPad from './DriftXYPad.vue';
import { MOTION_NAMES, MOTION_RATES, MOTION_SHAPES } from '../audio/driftMotion';
import { PULSE_MODES, PULSE_NAMES } from '../audio/driftPulse';
import type { DriftMotionView } from '../composables/useDriftMotion';
import type { Drift } from '../lib/machines/drift';

const props = defineProps<{
    drift: Drift;
    motionView?: DriftMotionView | null;
    play?: boolean; // the Play view's: no 1/32 (it's the Full view's, item 51)
}>();
// Pulse's keys: the Play view leaves out 1/32 (a project with it still plays it, and shows no key lit)
const pulseModes = computed(() => (props.play ? PULSE_MODES.filter((m) => m !== '1/32') : PULSE_MODES));
// The Simple view's pictures: the path the dot takes, and the level over a beat
const PICTURES: Record<string, string> = {
    circle: 'M39 24 A15 15 0 1 1 9 24 A15 15 0 1 1 39 24',
    sweep: 'M6 24 H42 M12 17 L6 24 L12 31 M36 17 L42 24 L36 31',
    wander: 'M6 34 C10 8 20 12 20 24 S30 40 32 22 S38 8 43 14',
    swell: 'M4 34 C18 34 18 12 24 12 S30 34 44 34',
    off: 'M8 24 H40',
    '1/4': 'M8 38 V12 L40 38',
    '1/8': 'M5 38 V12 L23 38 V12 L43 38',
    '1/16': 'M4 38 V12 L13 38 V12 L23 38 V12 L33 38 V12 L43 38',
    duck: 'M5 14 V38 C14 38 14 14 23 14 V38 C33 38 32 14 43 14',
};
const pct = (v: number) => `${Math.round(v * 100)}%`;
</script>

<style scoped>
/* The X/Y pad on the left, as tall as the page; Motion over Pulse on the right */
.dm-page {
    height: 100%;
    display: grid;
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
    gap: 10px;
    min-height: 0;
}

.dm-xy {
    min-height: 0;
    display: flex;
}

.dm-xy :deep(.df-xy) {
    flex: 1;
    height: 100%;
    max-height: none;
}

.dm-side {
    display: grid;
    grid-template-rows: auto auto;
    align-content: space-between;
    gap: 8px;
    min-height: 0;
}

.dm-card {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 6px 8px 8px;
    border-radius: 12px;
    background: var(--pt-inset);
    box-shadow: inset 0 0 0 1px var(--pt-hairline);
}

.dm-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 30px;
}

.dm-cap {
    font: 700 11px var(--pt-font);
    letter-spacing: .12em;
    text-transform: uppercase;
    color: var(--pt-text);
}

.dm-depth {
    display: flex;
    align-items: center;
    gap: 6px;
}

.dm-depth :deep(.knob-wrapper),
.dm-depth :deep(.knob-container) {
    transform: scale(.8);
    margin: -6px -4px;
}

.dm-depth i {
    font: 700 10px var(--pt-font);
    font-style: normal;
    color: var(--pt-text-dim, #b9a8d8);
    white-space: nowrap;
}

/* Keys a finger can hit: 40 px tall (36 on a phone 320 px tall), sharing the card's width */
.dm-keys {
    display: flex;
    align-items: center;
    gap: 4px;
}

.dm-key {
    flex: 1 1 0;
    min-width: 0;
    height: 40px;
    padding: 0 2px;
    border: 0;
    border-radius: 8px;
    background: var(--cap-lo, #1b1530);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .06), 0 2px 0 rgba(0, 0, 0, .45);
    color: var(--pt-text-dim, #b9a8d8);
    font: 700 11px var(--pt-font);
    letter-spacing: .02em;
    white-space: nowrap;
}

@media (max-height: 325px) {
    .dm-key { height: 36px; }
}

.dm-key.on {
    color: var(--hw-led, #5dffb0);
    background: color-mix(in oklab, var(--cap-lo, #1b1530), #000 30%);
    box-shadow: inset 0 2px 3px rgba(0, 0, 0, .5);
    transform: translateY(1px);
}

.dm-unit {
    flex: none;
    font: 700 10px var(--pt-font);
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--pt-text-dim, #b9a8d8);
}

/* Depth 0 moves nothing, Off pulses nothing */
.dm-card.is-off .dm-keys {
    opacity: .5;
}

/* Rate means nothing to Swell: the keys can't be pressed (item 37; until then only dimmed) */
.dm-rate.is-swell .dm-key {
    opacity: .3;
}

/* A key with its picture over its name (the Simple view's) */
.dm-pics .dm-key { display: grid; align-content: center; justify-items: center; gap: 6px; }
.dm-pic { width: min(54px, 90%); min-height: 0; }
.dm-pic path { fill: none; stroke: currentColor; stroke-width: 3.2; stroke-linecap: round; stroke-linejoin: round; }

/* A Depth's value as wide as its longest ("Depth: off", "Depth 100%"), so the knob beside it
   doesn't move as the number changes (item 37) */
.dm-depth i.dm-dval {
    display: inline-block;
    width: 10ch;
    text-align: left;
}
</style>
