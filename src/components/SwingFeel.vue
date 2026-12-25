<!-- Swing and Feel (item 87): the Simple view's and phone mode's swing number tapped opens them, as the
     tempo's opens its dial: two sliders and their ends in words. The Full view has a knob for each
     (DrumSequencer.vue). What Feel does: src/audio/feel.ts. -->
<template>
    <div ref="sheet" class="swing-feel" role="dialog" aria-modal="true" aria-label="Swing and feel">
        <div class="sf-head">
            <span class="sf-cap">Swing and feel</span>
            <button type="button" class="sf-x" aria-label="Close" @click="emit('close')">✕</button>
        </div>
        <div class="sf-row">
            <span class="sf-name">Swing</span><b>{{ Math.round(swing * 100) }}%</b>
            <input type="range" min="0" max="0.5" step="0.01" :value="swing" aria-label="Swing" :aria-valuetext="swingWords"
                :style="{ '--at': swing / 0.5 }" @input="setSwing" />
            <span class="sf-ends" aria-hidden="true"><i>Straight</i><i class="mid">Triplet</i><i>Hard</i></span>
        </div>
        <div class="sf-row">
            <span class="sf-name">Feel</span><b>{{ feelText(feel) }}</b>
            <input type="range" min="0" max="1" step="0.01" :value="feel" aria-label="Feel" :aria-valuetext="feelText(feel)"
                :style="{ '--at': feel }" @input="setFeel" />
            <span class="sf-ends" aria-hidden="true"><i>Tight</i><i>Loose</i></span>
        </div>
        <p class="sf-hint">Tight plays like a machine. Loose plays like a person: the snare a touch late, the hats softer between the beats, no two hits alike.</p>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { TRIPLET_SWING } from '../lib/knobDetents';
import { feelText } from '../lib/tempoKeys';
import { useLayer } from '../composables/useLayer';

const props = defineProps<{ swing: number; feel: number }>();
const emit = defineEmits<{ (e: 'update:swing', v: number): void; (e: 'update:feel', v: number): void; (e: 'close'): void }>();

const swingWords = computed(() => `${Math.round(props.swing * 100)}%${props.swing === TRIPLET_SWING ? ', triplet' : ''}`);
const valueOf = (e: Event) => +(e.target as HTMLInputElement).value;
// Near the triplet swing it lands on it, as the Swing knob's notch holds it
function setSwing(e: Event) {
    const v = valueOf(e);
    emit('update:swing', Math.abs(v - TRIPLET_SWING) < 0.02 && Math.abs(v - props.swing) > 0.011 ? TRIPLET_SWING : v);
}
function setFeel(e: Event) { emit('update:feel', valueOf(e)); }

// It takes the keyboard, Esc closes it, and the focus goes back to the swing (useLayer.ts)
const sheet = ref<HTMLElement | null>(null);
useLayer(() => true, () => sheet.value, () => emit('close'));
</script>

<style scoped>
.swing-feel {
    /* The Simple view's tokens; phone mode has none, so its own colours (as TempoDial.vue's) */
    --sf-led: var(--c-led, var(--hw-led, #5dffb0));
    --sf-key: var(--c-key, color-mix(in oklch, var(--pt-panel) 80%, oklch(100% 0 0)));
    position: fixed;
    z-index: 61;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    width: min(460px, calc(100vw - 32px));
    max-height: calc(100vh - 24px);
    display: grid;
    gap: 14px;
    padding: 14px 18px 14px;
    border-radius: var(--r-3, 16px);
    background: var(--c-panel, var(--pt-panel));
    color: var(--c-text, var(--pt-text));
    border: 1px solid color-mix(in oklab, var(--c-line, var(--pt-btn-border)), transparent 30%);
    box-shadow: 0 10px 30px rgba(0, 0, 0, .45);
}
/* The Simple view's: over its transport, near the swing's keys */
.pv .swing-feel { top: auto; bottom: 96px; transform: translateX(-50%); }
.sf-head { display: flex; align-items: center; justify-content: space-between; }
.sf-cap {
    font-size: 10px;
    letter-spacing: .14em;
    text-transform: uppercase;
    color: var(--c-muted, var(--pt-muted));
}
.sf-x {
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: var(--r-2, 12px);
    background: var(--sf-key);
    color: inherit;
    font: inherit;
    font-weight: 700;
    box-shadow: var(--e-1, 0 2px 0 rgba(0, 0, 0, .3));
    touch-action: manipulation;
}
.sf-x:active { transform: translateY(2px); box-shadow: none; }
.sf-row { display: grid; grid-template-columns: 1fr auto; align-items: baseline; }
.sf-name { font-size: var(--fs-3, 14px); font-weight: 700; }
.sf-row b { font-size: var(--fs-4, 18px); font-variant-numeric: tabular-nums; }
.sf-row input {
    grid-column: 1 / -1;
    width: 100%;
    height: 44px;
    margin: 0;
    background: none;
    -webkit-appearance: none;
    appearance: none;
    cursor: pointer;
    --track: linear-gradient(90deg, var(--sf-led) calc(var(--at) * 100%), color-mix(in oklch, currentColor 22%, transparent) 0);
}
.sf-row input::-webkit-slider-runnable-track { height: 10px; border-radius: 5px; background: var(--track); }
.sf-row input::-moz-range-track { height: 10px; border-radius: 5px; background: var(--track); }
.sf-row input::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 30px;
    height: 30px;
    margin-top: -10px; /* (10 − 30) / 2: centred on the track */
    border: 0;
    border-radius: 50%;
    background: radial-gradient(circle at 40% 35%, #f4f4f6, #b9b9c2 70%, #8d8d96);
    box-shadow: 0 1px 4px rgba(0, 0, 0, .55), inset 0 0 0 1px rgba(0, 0, 0, .25);
}
.sf-row input::-moz-range-thumb {
    width: 30px;
    height: 30px;
    border: 0;
    border-radius: 50%;
    background: radial-gradient(circle at 40% 35%, #f4f4f6, #b9b9c2 70%, #8d8d96);
    box-shadow: 0 1px 4px rgba(0, 0, 0, .55), inset 0 0 0 1px rgba(0, 0, 0, .25);
}
.sf-row input:focus-visible { outline: 2px solid var(--pt-ring); outline-offset: 2px; border-radius: 8px; }
.sf-ends {
    grid-column: 1 / -1;
    position: relative;
    display: flex;
    justify-content: space-between;
    font-size: var(--fs-1, 11px);
    color: var(--c-muted, var(--pt-muted));
}
.sf-ends i { font-style: normal; }
/* (33 of the slider's 50 %, less half its thumb at each end) */
.sf-ends .mid { position: absolute; left: calc(15px + (100% - 30px) * .66); transform: translateX(-50%); }
.sf-hint { margin: 0; font-size: var(--fs-1, 11px); line-height: 1.4; color: var(--c-muted, var(--pt-muted)); }
/* The Sunrise theme's lit colour, a deeper mint to read on paper */
.theme-sunrise .swing-feel { --sf-led: #0b8a57; }
/* A phone held sideways (or any short screen) */
@media (max-height: 520px) {
    .swing-feel { width: min(560px, calc(100vw - 24px)); gap: 6px; padding: 8px 16px 10px; }
}
</style>
