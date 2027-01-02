<!-- src/components/TransportKeys.vue -->
<!-- Play and REC (the plan's item 32; option E of round 2): rubber keys in the pads' material, on a
     lip, sinking while held; Play stays down while playing. In the transport's row at every width
     (from 1200 px a long key across the bottom of the machine rail until item 83, round 3's: the
     rail is the Song part since, open or not). Play's green LED blinks on every beat; REC's red LED blinks while armed and stays lit while recording, and REC reads REC,
     ARMED or the take's time. While recording, the Play key glows from inside and the sun sits
     in its middle, Stop on it, swelling on every beat (a little more on the bar's first). The
     take itself is useTakeRecorder.ts's. Between them (`song`, item 50), Roll a song: a key with the
     die, ringed in the accent (it makes something), that rolls every machine's sound and pattern, then
     a song from them (DrumSequencer's rollWholeSong). Joined to it (item 64), the ▾ of the style
     (StylePicker.vue): one rubber key in two parts, the style's name under the key's words.
     `play-only` is Play by itself, smaller: a small window's, at its foot (`no-play`: not here as well), or a
     `second` one, for a mouse, while this one is out of sight (DrumSequencer's `playAway`). -->
<template>
    <div class="tk" :class="{ playing, rec: recLit, sun: recOn, armed: rec === 'armed', beat, bar, worded: wideLabel, alone: playOnly }"
        :aria-hidden="second || undefined">
        <button v-if="!playOnly" type="button" class="tk-key tk-rec" aria-label="Record a take" :aria-pressed="rec !== 'off'" :title="recTitle"
            :disabled="recDisabled" @click="emit('rec')">
            <i class="tk-led tk-led-red"></i>
            <span class="tk-dot"></span>
            <span class="tk-rec-text">{{ recText }}</span>
        </button>
        <div v-if="song" class="tk-songs" :class="{ 'list-open': listOpen }">
            <button type="button" class="tk-key tk-song" aria-label="Roll a song" :title="songTitle" @click="rollSong">
                <DiceFace :size="30" :rolls="songRolls" :start="6" />
                <span class="tk-song-text" aria-hidden="true">Roll<br>a song<b v-if="styleShort" class="tk-song-style">{{ styleShort }}</b><b
                    class="tk-song-style tk-song-sizer">{{ LONGEST_SHORT }}</b></span>
            </button>
            <StylePicker class="tk-style" :model-value="songStyle ?? 'any'" @update:model-value="(id) => emit('style', id)"
                @list="(on) => { listOpen = on; emit('list', on); }" />
        </div>
        <!-- What Play plays (item 92, LoopSong.vue), beside it: a pair that stays on one line where the
             keys take two -->
        <div class="tk-plays">
        <slot name="plays" />
        <button v-if="!noPlay" type="button" class="tk-key tk-play" data-keeps-pad-settings data-keeps-brush :tabindex="second ? -1 : undefined"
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
                <span v-if="wideLabel" class="tk-word">{{ playing ? 'STOP' : 'PLAY' }}</span>
            </span>
        </button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import DiceFace from './DiceFace.vue';
import StylePicker from './StylePicker.vue';
import { STYLES, styleById } from '../lib/styles/styles';

import type { TakeState } from '../composables/useTakeRecorder';

const props = defineProps<{
    playing: boolean;
    step: number;           // the step playing (the LED blinks on each beat's)
    rec: TakeState;
    recText: string;        // REC, ARMED or the take's time
    recDisabled?: boolean;  // no AudioWorklet: no takes
    wideLabel?: boolean;    // PLAY / STOP printed beside the icon
    playOnly?: boolean;     // just Play
    second?: boolean;       // a second Play: a mouse's and a finger's, as the keyboard has the first
    noPlay?: boolean;       // all but Play
    song?: boolean;         // Roll a song between them
    songStyle?: string;     // its style (item 64): a style's id, or 'any'
}>();
const emit = defineEmits<{ play: []; rec: []; song: []; style: [id: string]; list: [open: boolean] }>();
const listOpen = ref(false); // the style's list

// The style's short name under the key's words (none for Any). The key is always as wide as the
// longest name makes it (an invisible copy of it), so a style picked moves nothing.
const styleShort = computed(() => styleById(props.songStyle)?.short ?? '');
const LONGEST_SHORT = STYLES.map((s) => s.short).reduce((a, b) => (b.length > a.length ? b : a), '');
const songTitle = computed(() => {
    const style = styleById(props.songStyle);
    return `Roll a song${style ? ` in ${style.name}` : ''}: a sound and a pattern for every instrument, then a song from them (Ctrl+Z goes back)`;
});

// Roll a song: its die tumbles on each press
const songRolls = ref(0);
function rollSong() {
    songRolls.value++;
    emit('song');
}

// The sun while recording and playing; REC lit red while recording or finishing the tail
const recOn = computed(() => props.rec === 'recording' && props.playing);
const recLit = computed(() => props.rec === 'recording' || props.rec === 'finishing');
const recTitle = computed(() => props.recDisabled ? 'Recording needs a newer browser'
    : props.rec === 'off' ? 'Record a take: it starts with Play, or at the next bar while playing'
        : props.rec === 'armed' ? 'Armed: recording starts with Play, or at the next bar (click: disarm)'
            : props.rec === 'recording' ? 'Recording (click: end the take now; Stop: end it once the sound has faded)'
                : 'Finishing the take as the sound fades');
const beat = computed(() => props.playing && props.step % 4 === 0);
const bar = computed(() => props.playing && props.step === 0);
</script>

<style scoped>
.tk {
    display: flex;
    align-items: stretch;
    gap: 10px;
}

.tk-plays {
    display: flex;
    align-items: stretch;
    gap: inherit;
}

/* A rubber key on a lip, as the pads: it sinks while held, Play stays down while playing */
.tk-key {
    position: relative;
    display: grid;
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: 10px;
    color: var(--key-ink, #cfc9da);
    font: inherit;
    cursor: pointer;
    background: linear-gradient(var(--key-hi, #3a3842), var(--key-mid, #2a2831) 60%, var(--key-lo, #24222a));
    box-shadow: 0 5px 0 var(--key-lip, #121016), 0 6px 10px rgb(0 0 0 / .45), inset 0 1px 0 rgb(255 255 255 / .12);
    transition: translate .06s, box-shadow .06s;
}

.tk-key:active,
.playing .tk-play {
    translate: 0 3px;
    box-shadow: 0 2px 0 var(--key-lip, #121016), 0 3px 6px rgb(0 0 0 / .45), inset 0 1px 0 rgb(255 255 255 / .08);
}

.tk-key:disabled {
    cursor: default;
    opacity: .45;
}

.tk-key:focus-visible {
    outline: 2px solid var(--pt-ring);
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
    min-width: var(--tk-play, 128px);
}

.alone .tk-play {
    min-width: 56px;
    height: 40px;
    padding: 0;
}

/* Play easy to find (item 71, way B of three mockups): a glow of its own, in the green of its own
   LED, not the theme's accent, which is for what makes something (Roll a song, Generate). Down
   while playing, lit brighter. */
.tk-play {
    color: var(--hw-led, #5effb0);
    box-shadow: 0 5px 0 var(--key-lip, #121016), 0 6px 10px rgb(0 0 0 / .45), inset 0 1px 0 rgb(255 255 255 / .12),
        inset 0 0 0 1.5px color-mix(in oklab, var(--hw-led, #5effb0) 65%, transparent),
        0 0 18px color-mix(in oklab, var(--hw-led, #5effb0) 30%, transparent);
}

.tk-play:active,
.playing .tk-play {
    box-shadow: 0 2px 0 var(--key-lip, #121016), 0 3px 6px rgb(0 0 0 / .45),
        inset 0 0 0 1.5px var(--hw-led, #5effb0), 0 0 24px color-mix(in oklab, var(--hw-led, #5effb0) 45%, transparent);
}

.tk-play .tk-icon {
    filter: drop-shadow(0 0 5px var(--hw-led, #5effb0));
}

.tk-play .tk-word {
    text-shadow: 0 0 8px color-mix(in oklab, var(--hw-led, #5effb0) 75%, transparent);
}

/* Roll a song: the rubber key, ringed in the accent, its die and words side by side, and the
   style's ▾ in the same rubber past a groove (item 64). The rubber is the pair's: either part
   pressed sinks it. */
.tk-songs {
    position: relative;
    display: flex;
    align-items: stretch;
    height: 58px;
    border-radius: 10px;
    color: var(--key-ink, #e9e3f2);
    background: linear-gradient(var(--key-hi, #3a3842), var(--key-mid, #2a2831) 60%, var(--key-lo, #24222a));
    box-shadow: 0 5px 0 var(--key-lip, #121016), 0 6px 10px rgb(0 0 0 / .45), inset 0 1px 0 rgb(255 255 255 / .12), inset 0 0 0 1.5px hsl(var(--pt-accent) 78% 58% / .55);
    transition: translate .06s, box-shadow .06s;
}

.tk-songs:has(> .tk-song:active),
.tk-songs:has(.sp-btn:active) {
    translate: 0 3px;
    box-shadow: 0 2px 0 var(--key-lip, #121016), 0 3px 6px rgb(0 0 0 / .45), inset 0 0 0 1.5px hsl(var(--pt-accent) 78% 58% / .55);
}

/* While the style's list is open the key is lifted over the cards (item 67): a key sunk or
   coming back up is a layer of its own (its translate), and the list inside it was drawn under
   Pattern Tools for the 60 ms the key took to come back up */
.tk-songs.list-open {
    z-index: 60;
}

.tk-song,
.tk-song:active {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 100%;
    padding: 0 8px 0 8px;
    color: inherit;
    background: none;
    box-shadow: none;
    translate: none;
}

/* The ▾, past a groove in the rubber */
.tk-style {
    width: 22px;
    border-radius: 0 10px 10px 0;
    box-shadow: inset 1px 0 0 rgb(0 0 0 / .5), inset 2px 0 0 rgb(255 255 255 / .06);
}

/* The style, lit under the words */
.tk-song-style {
    display: block;
    margin-top: 2px;
    color: var(--hw-led, #5effb0);
    font-size: 10px;
}

.tk-song-sizer {
    height: 0;
    margin: 0;
    overflow: hidden;
    visibility: hidden;
}

.tk-song-text {
    font: 700 10px/11px var(--pt-font);
    letter-spacing: .08em;
    text-transform: uppercase;
    text-align: left;
    white-space: nowrap;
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

.tk-word {
    font: 700 13px var(--pt-font);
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
    font: 700 10px/8.5px var(--pt-font);
    letter-spacing: .12em;
}

.armed .tk-rec-text,
.rec .tk-rec-text {
    color: #ff7a88;
}

.rec .tk-rec {
    background: radial-gradient(circle at 50% 40%, #6a2430, #3a2028 70%, #2a2229);
}

/* Under 1200 px the keys are as wide as the card, as the display over them (item 92): Roll a song and
   Play take what's left, and where they don't fit on one line, Loop | Song and Play go under the others */
@media (max-width: 1199.98px) {
    .tk:not(.alone) {
        flex: 1;
        flex-wrap: wrap;
        row-gap: 13px;
    }

    .tk:not(.alone) :is(.tk-songs, .tk-song, .tk-plays, .tk-play) {
        flex: 1 1 auto;
    }

    .tk-song {
        justify-content: center;
    }

    .tk-style {
        flex: none;
    }
}

/* A tablet's (item 112, way A of three mockups): one grid of four, two even rows, Loop | Song and Roll a
   song over REC and Play, the widest */
@media (min-width: 720px) and (max-width: 1199.98px) {
    .tk:not(.alone) {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 13px 9px;
    }

    .tk:not(.alone) .tk-plays { display: contents; }
    .tk:not(.alone) :slotted(.ls) { grid-area: 1 / 1 / 2 / 3; --ls-side: 50%; }
    .tk:not(.alone) .tk-songs { grid-area: 1 / 3 / 2 / 5; }
    .tk:not(.alone) .tk-rec { grid-area: 2 / 1 / 3 / 2; width: auto; }
    .tk:not(.alone) .tk-play { grid-area: 2 / 2 / 3 / 5; }
}

/* A small window's: Loop | Song, Roll a song and REC on one line, Play being at the window's foot (item 120;
   beside them until then, and Roll a song on a line of its own) */
@media (max-width: 719.98px) {
    .tk:not(.alone) { flex-wrap: nowrap; gap: 9px; }
    .tk:not(.alone) .tk-plays { order: -1; flex: none; }
    .tk:not(.alone) .tk-rec { order: 1; flex: none; }
    .tk:not(.alone) .tk-songs { min-width: 0; }
}

@media (max-width: 399.98px) {
    .tk:not(.alone) { gap: 8px; }
    .tk:not(.alone) .tk-song { gap: 6px; padding: 0 2px 0 6px; }
}

/* (the style's name is its list's own, by the ▾) */
@media (max-width: 384.98px) {
    .tk-song-style { display: none; }
}

@media (max-width: 359.98px) {
    .tk:not(.alone) { gap: 6px; }
    .tk:not(.alone) .tk-rec { width: 42px; }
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

.alone .tk-sun {
    width: 28px;
    height: 28px;
}

.sun.beat .tk-sun {
    scale: 1.12;
    filter: drop-shadow(0 0 5px #ffb347);
    transition: none;
}

.sun.bar .tk-sun {
    scale: 1.2;
    filter: drop-shadow(0 0 9px #ff8a3d);
}

@media (prefers-reduced-motion: reduce) {
    .tk-sun {
        transition: none;
    }

    .armed .tk-led-red,
    .armed .tk-dot,
    .armed .tk-rec-text {
        animation: none;
    }

    .sun.beat .tk-sun,
    .sun.bar .tk-sun {
        scale: 1;
    }
}
</style>
