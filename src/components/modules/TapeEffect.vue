<template>
    <!-- The tape pedal, last in the chain (src/audio/tape.ts): AGE (saturation, a duller top,
         hiss), WOBBLE (wow and flutter), a TAPE | VINYL switch (what the noise is and how
         the pitch sways) and PHONE, a telephone to press (the plan's item 14: 300 Hz–3.4 kHz in mono). Two reels, or records, turn beside its name while it plays (the deck
         has a window for them). -->
    <KnobGroup v-model="localEnabled" title="Lo-fi" :color="color" :showToggle="false" :showHeader="false">
        <div class="deck-pedal tape-pedal" :class="[`is-${layout}`, `mode-${localMode}`, { turning: playing && localEnabled }]">
            <div class="panel-top">
                <span class="check-led" :class="{ on: localEnabled }" aria-hidden="true"></span>

                <div class="knob-cell age">
                    <Knob midi-id="tape.age" :value-text="`${Math.round(localAge * 100)}%`" v-model="localAge" label="AGE" :min="0" :max="1" :step="0.01" size="small" :color="color"
                        :disabled="!localEnabled" @knobStart="activeKnob = 'age'" @knobEnd="activeKnob = null" />
                    <span v-if="activeKnob === 'age'" class="custom-tooltip">{{ Math.round(localAge * 100) }}%</span>
                </div>

                <div class="knob-cell wobble">
                    <Knob midi-id="tape.wobble" :value-text="`${Math.round(localWobble * 100)}%`" v-model="localWobble" label="WOBBLE" :min="0" :max="1" :step="0.01" size="small" :color="color"
                        :disabled="!localEnabled" @knobStart="activeKnob = 'wobble'" @knobEnd="activeKnob = null" />
                    <span v-if="activeKnob === 'wobble'" class="custom-tooltip">{{ Math.round(localWobble * 100) }}%</span>
                </div>

                <!-- TAPE | VINYL: either word picks it, the lever between them flips it -->
                <div class="mode-switch" role="radiogroup" aria-label="Tape or vinyl" :class="{ disabled: !localEnabled }">
                    <button v-for="m in TAPE_MODES" :key="m" type="button" role="radio" class="ms-word" :class="`ms-${m}`"
                        :aria-checked="localMode === m ? 'true' : 'false'" :aria-label="MODE_NAMES[m]" :title="MODE_TITLES[m]"
                        :disabled="!localEnabled" @click="localMode = m">{{ m.toUpperCase() }}</button>
                    <span class="ms-slot" aria-hidden="true" @click="flipMode"><span class="ms-lever"></span></span>
                </div>

                <!-- PHONE: a small telephone printed flat on the pedal, to press (item 119; item 117's stood on it in
                     red). Its handset is off the hook, and it's lit, while it's on -->
                <button type="button" role="switch" class="tel" :class="{ disabled: !localEnabled, on: localPhone }"
                    :aria-checked="localPhone ? 'true' : 'false'" aria-label="Phone line"
                    title="Phone: only the band a telephone carries, 300 Hz–3.4 kHz, in mono"
                    :disabled="!localEnabled" @click="localPhone = !localPhone">
                    <svg viewBox="14 13 28 28.5" class="tel-pic" aria-hidden="true">
                        <path fill-rule="evenodd" d="M19.5 39c0-5 1.6-9.6 5-12h7c3.4 2.4 5 7 5 12 0 1-.8 1.6-1.8 1.6h-13.4c-1 0-1.8-.6-1.8-1.6ZM31.8 33.8a3.8 3.8 0 1 0-7.6 0a3.8 3.8 0 1 0 7.6 0Z" />
                        <path class="t-hand" d="M16.4 25c-1-3.6 1-5.3 4.2-5.7 4.9-.7 9.9-.7 14.8 0 3.2.4 5.2 2.1 4.2 5.7-.3 1.1-5 1.1-5.5 0-.3-1-.5-1.7-1.3-1.8-3.2-.5-6.4-.5-9.6 0-.8.1-1 .8-1.3 1.8-.5 1.1-5.2 1.1-5.5 0Z" />
                    </svg>
                    <span class="tel-word" aria-hidden="true"><i class="tel-led"></i>PHONE</span>
                </button>
            </div>

            <div class="panel-seam" aria-hidden="true">
                <div class="deck-window">
                    <template v-if="localMode === 'tape'">
                        <span class="reel"></span>
                        <span class="tape-run"></span>
                        <span class="reel"></span>
                    </template>
                    <template v-else>
                        <span class="record"></span>
                        <span class="arm"></span>
                    </template>
                </div>
            </div>

            <div class="panel-bottom">
                <!-- On the pedal, the reels (or two records) sit either side of its name -->
                <div class="effect-label">
                    <span class="name-spin" :class="localMode === 'tape' ? 'reel' : 'record'" aria-hidden="true"></span>
                    <span>lo-fi</span>
                    <span class="name-spin" :class="localMode === 'tape' ? 'reel' : 'record'" aria-hidden="true"></span>
                </div>
                <button class="footswitch" type="button" :aria-pressed="localEnabled" aria-label="Lo-fi pedal"
                    @click="localEnabled = !localEnabled" @keydown.space.prevent="localEnabled = !localEnabled"
                    @keydown.enter.prevent="localEnabled = !localEnabled"></button>
            </div>
        </div>
    </KnobGroup>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import Knob from '../Knob.vue';
import KnobGroup from '../KnobGroup.vue';
import { TAPE_DEFAULTS, TAPE_MODES, clampTapeMode, type TapeMode } from '../../audio/tape';

const props = withDefaults(
    defineProps<{
        enabled: boolean;
        age?: number;      // 0..1
        wobble?: number;   // 0..1
        mode?: TapeMode;
        phone?: boolean;   // PHONE (src/audio/tape.ts)
        playing?: boolean; // the reels turn while the sequencer plays
        layout?: 'pedal' | 'deck' | 'box'; // a stomp box (the phone's FX page), a low, wide deck (the Full view's Pedals) or the Simple view's box (_playView.scss)
        color?: string;
    }>(),
    { age: TAPE_DEFAULTS.age, wobble: TAPE_DEFAULTS.wobble, mode: TAPE_DEFAULTS.mode, phone: TAPE_DEFAULTS.phone, playing: false, layout: 'pedal', color: '#4DB6AC' }
);

const emit = defineEmits<{
    (e: 'update:enabled', v: boolean): void;
    (e: 'update:age', v: number): void;
    (e: 'update:wobble', v: number): void;
    (e: 'update:mode', v: TapeMode): void;
    (e: 'update:phone', v: boolean): void;
}>();

const MODE_NAMES: Record<TapeMode, string> = { tape: 'Tape', vinyl: 'Vinyl' };
const MODE_TITLES: Record<TapeMode, string> = {
    tape: 'Tape: hiss, and a slow wow with a fast flutter',
    vinyl: 'Vinyl: crackle and pops, and the slow sway of a record turning',
};

const localEnabled = ref<boolean>(props.enabled);
const localAge = ref<number>(props.age);
const localWobble = ref<number>(props.wobble);
const localMode = ref<TapeMode>(clampTapeMode(props.mode));
const localPhone = ref<boolean>(!!props.phone);
const activeKnob = ref<null | 'age' | 'wobble'>(null);

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

function flipMode() {
    if (localEnabled.value) localMode.value = localMode.value === 'tape' ? 'vinyl' : 'tape';
}

/* Emits: only what a person changed here, never an echo of a prop */
watch(localEnabled, (v) => { if (v !== props.enabled) emit('update:enabled', v); });
watch(localAge, (v) => { if (v !== props.age) emit('update:age', clamp01(v)); });
watch(localWobble, (v) => { if (v !== props.wobble) emit('update:wobble', clamp01(v)); });
watch(localMode, (v) => { if (v !== props.mode) emit('update:mode', v); });
watch(localPhone, (v) => { if (v !== props.phone) emit('update:phone', v); });

watch(() => props.enabled, (v) => { localEnabled.value = v; });
watch(() => props.age, (v) => { if (typeof v === 'number') localAge.value = v; });
watch(() => props.wobble, (v) => { if (typeof v === 'number') localWobble.value = v; });
watch(() => props.mode, (v) => { localMode.value = clampTapeMode(v); });
watch(() => props.phone, (v) => { localPhone.value = !!v; });
</script>

<style scoped src="./deckPedal.css"></style>

<style scoped>
.age {
    grid-area: age;
}

.wobble {
    grid-area: wobble;
}

/* TAPE | VINYL: a little slide switch between its two words. It fills the row the other
   pedals' TONE knob has, so the pedal is as tall as they are. */
.mode-switch {
    grid-area: mode;
    align-self: end;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    column-gap: 4px;
    width: 100%;
    min-height: 40px;
    padding: 12px 4px 0;
    font-family: var(--pt-font);
}

.ms-word {
    border: 0;
    background: none;
    padding: 3px 0;
    font-family: inherit;
    font-size: 10px;
    font-weight: bold;
    line-height: 8px;
    letter-spacing: 0;
    color: var(--pedal-ink, black);
    opacity: 0.55;
    cursor: pointer;
}

.ms-tape {
    grid-column: 1;
    grid-row: 1;
    justify-self: end;
}

.ms-vinyl {
    grid-column: 3;
    grid-row: 1;
    justify-self: start;
}

.ms-word[aria-checked='true'] {
    opacity: 1;
}

.ms-slot {
    grid-column: 2;
    grid-row: 1;
    position: relative;
    width: 22px;
    height: 11px;
    border-radius: 6px;
    background: linear-gradient(#2d2b2f, #3f3c3f);
    box-shadow:
        inset 0 1px 3px rgba(0, 0, 0, 0.7),
        0 1px 0 rgba(255, 255, 255, 0.35);
    cursor: pointer;
}

.ms-lever {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 35%, #f4f4f4, #9a9a9a);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.6);
    transition: left 0.08s ease-out;
}

.mode-vinyl .ms-lever {
    left: 13px;
}

.mode-switch.disabled .ms-word {
    color: var(--pedal-ink-off, #666);
    cursor: default;
}

.mode-switch.disabled .ms-slot {
    cursor: default;
}

.mode-switch.disabled .ms-lever {
    filter: grayscale(1);
    opacity: 0.8;
}

.ms-word:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 1px;
    border-radius: 4px;
}

/* PHONE: a telephone printed on the pedal, nothing round it. What says it can be pressed: the handset
   lifts a touch under the pointer, and the whole of it goes in as it's pressed */
.tel {
    --tel-w: 38px;
    grid-area: sw;
    align-self: center;
    justify-self: center;
    display: grid;
    justify-items: center;
    gap: 3px;
    margin: 0;
    padding: 0 2px 2px;
    border: 0;
    border-radius: 8px;
    background: none;
    color: var(--pedal-ink, black);
    cursor: pointer;
}

.tel:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 1px;
}

.tel:active:not(.disabled) .tel-pic {
    translate: 0 1px;
}

.tel.disabled {
    color: var(--pedal-ink-off, #666);
    cursor: default;
}

.tel-pic {
    width: var(--tel-w);
    aspect-ratio: 28 / 28.5;
    overflow: visible;
    fill: #f6ead4;
    stroke: rgb(40 22 8 / .72);
    stroke-width: .7;
    stroke-linejoin: round;
}

.tel.on:not(.disabled) .tel-pic {
    fill: #fffaf0;
    filter: drop-shadow(0 0 3px rgb(255 214 150 / .95)) drop-shadow(0 0 9px rgb(255 150 70 / .7));
}

/* (solid while the pedal's off too, only duller: it's printed on it) */
.tel.disabled .tel-pic {
    fill: #cfc6ae;
}

.tel-word {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font: 700 10px/10px var(--pt-font);
}

.tel-led {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #4a2320;
    box-shadow: inset 0 1px 1px rgb(0 0 0 / .6);
}

.tel.on:not(.disabled) .tel-led {
    background: #ff4b33;
    box-shadow: 0 0 7px #ff4b33;
}

.t-hand {
    transform-box: fill-box;
    transform-origin: 10% 90%;
}

.tel:hover:not(.on, .disabled) .t-hand {
    transform: translateY(-1.5px);
}

.tel.on .t-hand {
    transform: translateY(-2px) rotate(-14deg);
}

@media (prefers-reduced-motion: no-preference) {
    .t-hand { transition: transform .32s cubic-bezier(.3, 1.5, .5, 1); }
}

/* On the stomp box TAPE | VINYL shares its row with PHONE, so it stands upright: TAPE over
   the lever over VINYL */
.is-pedal .mode-switch {
    grid-template-columns: auto;
    justify-items: center;
    row-gap: 3px;
    width: auto;
    padding: 6px 0 0;
}

.is-pedal .ms-tape,
.is-pedal .ms-vinyl {
    grid-column: 1;
    justify-self: center;
}

/* (as wide as its half of the pedal, which is narrow on a small phone; the pedal's own light says it's on) */
.is-pedal .tel {
    --tel-w: 76%;
    width: 100%;
    max-width: 50px;
    padding-inline: 0;
}

.is-pedal .tel-led {
    display: none;
}

.is-pedal .ms-tape { grid-row: 1; }

.is-pedal .ms-slot { grid-column: 1; grid-row: 2; transform: rotate(90deg); margin: 4px 0; }

.is-pedal .ms-vinyl { grid-row: 3; }

.reel {
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background:
        radial-gradient(circle, #2d2b2f 0 2px, transparent 2.5px),
        conic-gradient(#d9d4c8 0 40deg, #6c655a 40deg 120deg, #d9d4c8 120deg 160deg, #6c655a 160deg 240deg, #d9d4c8 240deg 280deg, #6c655a 280deg 360deg);
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.6);
    flex: none;
}

.tape-run {
    flex: 1 1 auto;
    height: 2px;
    margin: 9px 2px 0;
    background: #6b4a34;
    border-radius: 1px;
}

.record {
    width: 15px;
    height: 15px;
    flex: none;
    border-radius: 50%;
    background:
        radial-gradient(circle, #e9c46a 0 2.2px, transparent 2.7px),
        conic-gradient(#0f0e10 0 70deg, #3a373d 90deg, #0f0e10 110deg 250deg, #3a373d 270deg, #0f0e10 290deg);
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.6);
}

.arm {
    position: absolute;
    right: 14px;
    top: 3px;
    width: 14px;
    height: 2px;
    border-radius: 1px;
    background: #bdb7ab;
    transform-origin: 100% 50%;
    transform: rotate(-24deg);
}

@keyframes tape-turn {
    to {
        transform: rotate(360deg);
    }
}

.turning .reel {
    animation: tape-turn 2.4s linear infinite;
}

/* 33⅓ turns a minute */
.turning .record {
    animation: tape-turn 1.8s linear infinite;
}

@media (prefers-reduced-motion: reduce) {

    .turning .reel,
    .turning .record {
        animation: none;
    }
}

.effect-label .name-spin {
    margin: -2px 0;
}

.effect-label .record {
    margin: -3px 0;
}

/* (the deck's window, or the box's, has them) */
.is-deck .name-spin,
.is-box .name-spin {
    display: none;
}

.is-deck .reel {
    width: 24px;
    height: 24px;
    background:
        radial-gradient(circle, #2d2b2f 0 3.5px, transparent 4px),
        conic-gradient(#d9d4c8 0 40deg, #6c655a 40deg 120deg, #d9d4c8 120deg 160deg, #6c655a 160deg 240deg, #d9d4c8 240deg 280deg, #6c655a 280deg 360deg);
}

.is-deck .tape-run {
    margin-top: 20px;
}

.is-deck .record {
    width: 30px;
    height: 30px;
    margin: 0 auto;
    background:
        radial-gradient(circle, #e9c46a 0 4.5px, transparent 5px),
        conic-gradient(#0f0e10 0 70deg, #3a373d 90deg, #0f0e10 110deg 250deg, #3a373d 270deg, #0f0e10 290deg);
}

.is-deck .arm {
    right: 16px;
    top: 8px;
    width: 26px;
}

.is-deck .mode-switch {
    align-self: center;
    min-height: 0;
    padding: 0;
}

/* (between VINYL and the deck's screws) */
.is-deck .tel {
    padding-inline: 0;
}

/* A narrow deck (a phone held upright) has no room for both: the telephone's a key, the reels a picture */
@container (max-width: 360px) {
    .is-deck .deck-window {
        display: none;
    }
}
</style>
