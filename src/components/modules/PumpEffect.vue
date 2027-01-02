<!-- src/components/modules/PumpEffect.vue -->
<!-- Pump, the fifth pedal (the plan's item 105, src/audio/pump.ts; place A of two mockups): everything but
     the drums dips on each kick and comes back before the next. AMOUNT is how far; the window draws a bar
     of it. In the Full view a deck under the lo-fi's, else a stomp box (deckPedal.css). `kick`: the pattern
     showing has a kick to dip on (Drums' first row); without one nothing does, and it says so. -->
<template>
    <KnobGroup v-model="on" title="Pump" color="#6f9fc4" :showToggle="false" :showHeader="false">
        <div class="deck-pedal pump-pedal" :class="[`is-${layout}`, { 'no-kick': !kick }]" title="Pump: everything but the drums dips on each kick">
            <div class="panel-top">
                <span class="check-led" :class="{ on }" aria-hidden="true"></span>
                <div class="knob-cell amount">
                    <Knob midi-id="pump.amount" :value-text="pct" v-model="level" label="AMOUNT" :min="0" :max="1" :step="0.01" size="small" color="#6f9fc4"
                        :disabled="!on" @knobStart="turning = true" @knobEnd="turning = false" />
                    <span v-if="turning" class="custom-tooltip">{{ pct }}</span>
                </div>
                <p class="pump-says">{{ kick ? 'All but the drums dip on the kick' : 'No kick here: Drums’ first row' }}</p>
            </div>
            <div class="panel-seam" aria-hidden="true">
                <div class="deck-window"><svg viewBox="0 0 120 44" preserveAspectRatio="none"><path class="under" :d="`${curve} V44 H0 Z`" /><path :d="curve" /></svg></div>
            </div>
            <div class="panel-bottom">
                <div class="effect-label"><span>pump</span></div>
                <button class="footswitch" type="button" :aria-pressed="on" aria-label="Pump pedal" @click="on = !on"
                    @keydown.space.prevent="on = !on" @keydown.enter.prevent="on = !on"></button>
            </div>
        </div>
    </KnobGroup>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import Knob from '../Knob.vue';
import KnobGroup from '../KnobGroup.vue';
import { pumpRise } from '../../audio/pump';

withDefaults(defineProps<{ layout?: 'pedal' | 'deck' | 'box'; kick?: boolean }>(), { layout: 'pedal', kick: true });
const on = defineModel<boolean>('enabled', { required: true });
const level = defineModel<number>('amount', { required: true });
const turning = ref(false);
const pct = computed(() => `${Math.round(level.value * 100)}%`);

// A bar as it plays: down on each beat by AMOUNT, and back, what's let through filled to the window's foot. Drawn
// deeper than it is at a low AMOUNT (its cube root), which left the lower half empty (item 116)
const curve = computed(() => {
    const y = (v: number) => (5 + 35 * (1 - v)).toFixed(1), deep = Math.cbrt(level.value);
    return [0, 1, 2, 3].map((k) => `${k ? 'L' : 'M'}${k * 30} ${y(1)}` + Array.from({ length: 13 }, (_, i) =>
        ` L${(k * 30 + 0.6 + (27 * i) / 12).toFixed(1)} ${y(1 - deep * (1 - pumpRise(i / 12)))}`).join('') + ` L${k * 30 + 30} ${y(1)}`).join(' ');
});
</script>

<style scoped src="./deckPedal.css"></style>

<style scoped>
.amount { grid-area: amount; }

.deck-window svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
}

.deck-window path {
    fill: none;
    stroke: #ffcf8a;
    stroke-width: 1.6;
    vector-effect: non-scaling-stroke;
}

.deck-window .under {
    fill: rgb(255 207 138 / .3);
    stroke: none;
}

/* What it does, or why it does nothing here, on the deck's empty side */
.pump-says {
    grid-area: says;
    max-width: 15em;
    margin: 0;
    color: var(--pedal-ink, black);
    font: 700 10px/1.3 var(--pt-font);
}

.is-deck .panel-top { grid-template-columns: auto minmax(0, 1fr); grid-template-areas: 'amount says'; }

.is-pedal .panel-top { grid-template-columns: 1fr; grid-template-areas: 'led' 'amount' 'says'; }
.is-pedal .pump-says { align-self: start; padding: 0 8px; text-align: center; }
</style>
