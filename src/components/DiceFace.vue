<!-- src/components/DiceFace.vue -->
<!-- The die (item 50): one look for every dice in the app, and nothing that isn't a dice looks
     like one. An ivory die with pips, ringed in the theme's accent (PR 93: the accent is for what
     makes something), tumbling when rolled: it hops and turns a quarter at a time, showing a new
     face each turn, and lands on a face other than the one it showed (the Random wave tile's
     roll, PR 85). Only the picture: the button round it is the caller's, and `rolls` going up
     starts a roll (or call roll()). No tumble under reduced motion. With `song`, it also rolls
     with Roll a song (item 59: diceRolls.ts), the dice whose settings Roll a song rolls. -->
<template>
    <span class="dice" :class="{ tumble }" :style="{ '--d': `${size}px` }" aria-hidden="true" @animationend="tumble = false">
        <svg viewBox="0 0 24 24">
            <defs>
                <linearGradient :id="gid" x1="0" y1="0" x2="0.35" y2="1">
                    <stop offset="0" stop-color="#fffaf0" /><stop offset="0.65" stop-color="#f2e9d5" /><stop offset="1" stop-color="#d9c9a8" />
                </linearGradient>
            </defs>
            <rect x="0" y="0" width="24" height="24" rx="5.5" :fill="`url(#${gid})`" />
            <circle v-for="([cx, cy], i) in PIPS[face - 1]" :key="i" :cx="cx" :cy="cy" :r="pip" />
        </svg>
    </span>
</template>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, ref, useId, watch } from 'vue';
import { SONG_ROLLS } from './diceRolls';

const gid = `dice-g-${useId()}`;

const props = withDefaults(defineProps<{
    size?: number;   // the die's width in px, ring included
    rolls?: number;  // a change starts a roll
    start?: number;  // the face it shows before its first roll
    song?: boolean;  // rolls with Roll a song too
}>(), { size: 22, rolls: 0, start: 5, song: false });

const L = 6.5, M = 12, R = 17.5;
const PIPS: [number, number][][] = [
    [[M, M]],
    [[L, L], [R, R]],
    [[L, L], [M, M], [R, R]],
    [[L, L], [R, L], [L, R], [R, R]],
    [[L, L], [R, L], [M, M], [L, R], [R, R]],
    [[L, L], [R, L], [L, M], [R, M], [L, R], [R, R]],
];
// Pips a little bigger on a small die, so they read at 18 px
const pip = computed(() => (props.size < 26 ? 2.5 : 2.2));

const face = ref(props.start);
const tumble = ref(false);
let timer: ReturnType<typeof setInterval> | null = null;
const TURNS = 4, TURN_MS = 120;

function otherFace(...not: number[]) {
    const faces = [1, 2, 3, 4, 5, 6].filter((f) => !not.includes(f));
    return faces[Math.floor(Math.random() * faces.length)];
}

function roll() {
    if (timer) clearInterval(timer);
    tumble.value = false;
    requestAnimationFrame(() => { tumble.value = true; });
    const from = face.value;
    let turns = 1;
    face.value = otherFace(from);
    timer = setInterval(() => {
        turns++;
        face.value = turns === TURNS ? otherFace(face.value, from) : otherFace(face.value);
        if (turns === TURNS) { clearInterval(timer!); timer = null; }
    }, TURN_MS);
}

watch(() => props.rolls, (n, o) => { if (n !== o) roll(); });
const songRolls = inject(SONG_ROLLS, null);
if (songRolls) watch(songRolls, (n, o) => { if (props.song && n !== o) roll(); });
onBeforeUnmount(() => { if (timer) clearInterval(timer); });
defineExpose({ roll });
</script>

<style scoped>
/* The ring is the accent (one hue, as Generate's cap); the face ivory, lit from the top left,
   its lower edge a little darker; the pips the panel's deep plum */
.dice {
    --ring: hsl(var(--pt-accent) 78% 58%);
    --ring-lo: hsl(var(--pt-accent) 70% 34%);
    display: inline-block;
    flex: none;
    width: var(--d);
    height: var(--d);
    padding: max(2px, calc(var(--d) * 0.085));
    border-radius: 28%;
    background: var(--ring);
    box-shadow: 0 max(1px, calc(var(--d) * 0.06)) 0 var(--ring-lo), 0 2px 6px rgb(0 0 0 / 0.45);
    transform-origin: 50% 50%;
    box-sizing: border-box;
}

.dice svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
}

.dice circle {
    fill: #2b1733;
}

.tumble {
    animation: dice-tumble 0.5s linear;
}

@keyframes dice-tumble {
    0% { transform: translateY(0) rotate(0deg); }
    25% { transform: translateY(-28%) rotate(90deg); }
    50% { transform: translateY(-32%) rotate(180deg); }
    75% { transform: translateY(-16%) rotate(270deg); }
    90% { transform: translateY(0) rotate(352deg) scale(1.06, 0.92); }
    100% { transform: translateY(0) rotate(360deg) scale(1); }
}

@media (prefers-reduced-motion: reduce) {
    .tumble { animation: none; }
}
</style>
