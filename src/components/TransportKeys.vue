<!-- src/components/TransportKeys.vue -->
<!-- MOCKUP (the plan's item 32, round 3: option E as a long key). Play and REC as rubber keys, the
     pads' material: from 1200 px a long Play key across the bottom of the machine rail with REC
     beside it (`long`); narrower, the two keys in the transport card. Play's LED blinks on every
     beat; while recording the sun pulses in the middle of the key. -->
<template>
    <div class="tk" :class="{ long, playing, rec: recOn, armed: recArmed, beat, bar, worded: long || wideLabel }">
        <button type="button" class="tk-key tk-rec" aria-label="Record a take" @click="emit('rec')">
            <i class="tk-led tk-led-red"></i>
            <span class="tk-dot"></span>
            <span class="tk-rec-text">{{ recText }}</span>
        </button>
        <button type="button" class="tk-key tk-play" data-keeps-pad-settings data-keeps-brush
            :aria-label="playing ? 'Stop' : 'Play'" :aria-pressed="playing" @click="emit('play')">
            <i class="tk-led"></i>
            <span v-if="recOn" class="tk-glow" aria-hidden="true"></span>
            <svg v-if="recOn" class="tk-sun" viewBox="0 0 40 40" aria-hidden="true">
                <defs>
                    <linearGradient id="tkSunG" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stop-color="#ffe680" /><stop offset="0.5" stop-color="#ff9a3d" /><stop offset="1" stop-color="#ff3f9a" />
                    </linearGradient>
                    <mask id="tkSunM"><rect width="40" height="40" fill="#fff" />
                        <rect x="0" y="24" width="40" height="1.5" fill="#000" /><rect x="0" y="28.2" width="40" height="2.1" fill="#000" />
                        <rect x="0" y="32.8" width="40" height="2.8" fill="#000" /></mask>
                </defs>
                <circle cx="20" cy="20" r="18" fill="url(#tkSunG)" mask="url(#tkSunM)" />
                <rect x="15" y="15" width="10" height="10" rx="1.6" fill="#2a0b4a" />
            </svg>
            <span v-else class="tk-label">
                <svg class="tk-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path v-if="!playing" d="M8.5 5.5v13l10.5-6.5z" />
                    <rect v-else x="6.5" y="6.5" width="11" height="11" rx="2" />
                </svg>
                <span v-if="long || wideLabel" class="tk-word">{{ playing ? 'STOP' : 'PLAY' }}</span>
            </span>
        </button>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
    playing: boolean;
    step: number;
    rec: 'off' | 'armed' | 'on';
    recText: string;
    long?: boolean;
    wideLabel?: boolean;
}>();
const emit = defineEmits<{ play: []; rec: [] }>();

const recOn = computed(() => props.rec === 'on' && props.playing);
const recArmed = computed(() => props.rec === 'armed' || (props.rec === 'on' && !props.playing));
const beat = computed(() => props.playing && props.step % 4 === 0);
const bar = computed(() => props.playing && props.step === 0);
</script>

<style scoped>
.tk {
    display: flex;
    align-items: stretch;
    gap: 10px;
}

/* A rubber key on a lip, as the pads: it sinks while held, Play stays down while playing */
.tk-key {
    position: relative;
    display: grid;
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: 10px;
    color: #cfc9da;
    font: inherit;
    cursor: pointer;
    background: linear-gradient(#3a3842, #2a2831 60%, #24222a);
    box-shadow: 0 5px 0 #121016, 0 6px 10px rgb(0 0 0 / .45), inset 0 1px 0 rgb(255 255 255 / .12);
    transition: translate .06s, box-shadow .06s;
}

.tk-key:active,
.playing .tk-play {
    translate: 0 3px;
    box-shadow: 0 2px 0 #121016, 0 3px 6px rgb(0 0 0 / .45), inset 0 1px 0 rgb(255 255 255 / .08);
}

.tk-key:focus-visible {
    outline: 2px solid var(--pt-accent-color, #ff4fd8);
    outline-offset: 3px;
}

.tk-play {
    min-width: 74px;
    height: 58px;
    padding: 0 18px;
}

.tk-rec {
    width: 50px;
    height: 58px;
    grid-template-rows: auto auto;
    align-content: center;
    gap: 6px;
}

.worded .tk-play {
    min-width: 128px;
}

.long .tk-play {
    flex: 1;
    height: 46px;
}

.long .tk-rec {
    height: 46px;
    width: 56px;
    gap: 4px;
}

/* Printed on the rubber */
.tk-label {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    position: relative;
    z-index: 2;
}

.tk-icon {
    width: 24px;
    height: 24px;
    fill: currentColor;
    filter: drop-shadow(0 1px 0 rgb(0 0 0 / .6));
}

.long .tk-icon {
    width: 22px;
    height: 22px;
}

.tk-word {
    font: 700 13px Cousine, ui-monospace, monospace;
    letter-spacing: .22em;
    text-shadow: 0 1px 0 rgb(0 0 0 / .6);
}

/* The LEDs in the keys' top-left corners: Play's green blinks on every beat, REC's red */
.tk-led {
    position: absolute;
    left: 8px;
    top: 7px;
    z-index: 3;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #1d3a2c;
    box-shadow: inset 0 1px 1px rgb(0 0 0 / .6);
}

.playing .tk-play .tk-led {
    background: #2f7a54;
}

.playing.beat .tk-play .tk-led {
    background: var(--hw-led, #5effb0);
    box-shadow: 0 0 6px 1px var(--hw-led, #5effb0);
}

.tk-led-red {
    background: #4a1820;
}

.armed .tk-led-red {
    background: #ff3b4e;
    animation: tk-blink .8s steps(1) infinite;
}

.rec .tk-led-red {
    background: #ff3b4e;
    box-shadow: 0 0 6px 1px #ff3b4e;
}

.tk-dot {
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: #8a2a38;
    box-shadow: inset 0 1px 1px rgb(0 0 0 / .6), 0 1px 0 rgb(255 255 255 / .08);
}

.armed .tk-dot,
.rec .tk-dot {
    background: #ff3b4e;
}

.armed .tk-dot {
    animation: tk-blink .8s steps(1) infinite;
}

.tk-rec-text {
    font: 700 8.5px Cousine, ui-monospace, monospace;
    letter-spacing: .12em;
    line-height: 1;
}

.armed .tk-rec-text,
.rec .tk-rec-text {
    color: #ff7a88;
}

.rec .tk-rec {
    background: radial-gradient(circle at 50% 40%, #6a2430, #3a2028 70%, #2a2229);
}

@keyframes tk-blink {
    50% {
        opacity: .25;
    }
}

/* Recording: the key lit from inside, the sun in its middle, swelling on every beat */
.tk-glow {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: radial-gradient(ellipse at 50% 50%, rgb(255 150 70 / .34), rgb(255 60 150 / .12) 45%, transparent 72%);
}

.tk-sun {
    position: relative;
    z-index: 2;
    width: 40px;
    height: 40px;
    transition: scale .3s ease-out, filter .3s ease-out;
}

.long .tk-sun {
    width: 36px;
    height: 36px;
}

.rec.beat .tk-sun {
    scale: 1.12;
    filter: drop-shadow(0 0 5px #ffb347);
    transition: none;
}

.rec.bar .tk-sun {
    scale: 1.2;
    filter: drop-shadow(0 0 9px #ff8a3d);
}

@media (prefers-reduced-motion: reduce) {
    .tk-sun {
        transition: none;
    }

    .rec.beat .tk-sun,
    .rec.bar .tk-sun {
        scale: 1;
    }
}
</style>
