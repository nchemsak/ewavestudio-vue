<!-- components/PhoneHint.vue -->
<!-- A phone held upright (usePhoneMode.ts): phone mode is made for a phone held sideways, so this
     covers the app and says to turn it. Since item 85 it's also where many people meet the app (a
     friend's link opens on an upright phone): its icon, its name and what it is; a Play key, so a
     link's song, or a first visit's starter beat, is heard at once, and goes on as the phone is
     turned; a small phone turning; what to do when the screen doesn't turn. Until then a line on
     the page's own colour and nothing to hear. With nothing to play there's no key. -->
<template>
    <div class="phone-hint" role="dialog" aria-modal="true" aria-label="Turn your phone">
        <div class="ph-page">
            <img class="ph-logo" :src="logo" alt="" />
            <p class="ph-name">Ephemeral Wave Studio</p>
            <p class="ph-what">Make a song in your browser</p>
            <!-- (its place is kept while the project opens, so nothing jumps) -->
            <button v-if="canPlay || !store.projectId" type="button" class="ph-play" :class="{ playing, waiting: !canPlay }" @click="emit('play')">
                <svg viewBox="0 0 16 16" aria-hidden="true"><rect v-if="playing" x="3" y="3" width="10" height="10" rx="1.6" /><path v-else d="M4 2.4 13.6 8 4 13.6z" /></svg>
                <span>{{ playing ? 'Stop' : songName ? `Play “${songName}”` : 'Play' }}</span>
            </button>
            <div class="ph-turn" aria-hidden="true">
                <div class="ph-phone"><i v-for="n in 16" :key="n" :class="{ on: LIT.includes(n) }"></i></div>
            </div>
            <h2>Turn your phone sideways</h2>
            <p class="ph-why">The pads need the room. If the screen doesn’t turn, switch off your phone’s rotation lock.</p>
            <button type="button" class="ph-link" @click="emit('full')">Use the Full view instead</button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useProjectStore } from '../stores/projectStore'
import { isName } from '../lib/storage/saveList'

defineProps<{ playing: boolean; canPlay: boolean }>()
const emit = defineEmits<{ (e: 'play'): void; (e: 'full'): void }>()
const store = useProjectStore()
const logo = `${import.meta.env.BASE_URL}icons/icon-192.png`
// A share link's song by its name
const songName = computed(() => (store.fromLink && isName(store.name) ? store.name.trim() : ''))
// The little phone's lit pads
const LIT = [1, 4, 7, 9, 11, 12, 15]
</script>

<style scoped>
/* Above everything (the pads' numbers sit at z-index 1000), and as tall as the largest viewport, so
   no gap shows at the bottom while the address bar slides away; what it says keeps to the smallest */
.phone-hint {
    position: fixed;
    inset: 0;
    min-height: 100lvh;
    z-index: 3000;
    touch-action: none;
    overscroll-behavior: none;
    background: radial-gradient(120% 70% at 50% 0%, var(--pt-surface-1), var(--pt-panel) 80%);
    color: var(--pt-text);
    font-family: var(--pt-font);
}

.ph-page {
    box-sizing: border-box;
    height: 100vh;
    height: 100svh;
    padding: max(14px, env(safe-area-inset-top, 0px)) 24px max(14px, env(safe-area-inset-bottom, 0px));
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
}

.ph-logo {
    display: block;
    width: clamp(56px, 12svh, 92px);
    height: auto;
    filter: drop-shadow(0 8px 18px rgb(0 0 0 / .5));
}

.phone-hint p {
    margin: 0;
}

.phone-hint .ph-name {
    margin-top: clamp(8px, 2svh, 16px);
    font: 700 20px/1.2 var(--pt-font);
    letter-spacing: .02em;
}

.phone-hint .ph-what {
    margin-top: 4px;
    font-size: 14px;
    line-height: 1.4;
    color: color-mix(in oklab, var(--pt-text) 80%, var(--pt-panel));
}

/* Play: the one look of every view (TransportKeys.vue, PhoneLayout.vue), 200 × 64 px */
.ph-play {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    box-sizing: border-box;
    min-width: 200px;
    max-width: 100%;
    height: clamp(52px, 10svh, 64px);
    margin-top: clamp(14px, 3.4svh, 30px);
    padding: 0 22px;
    border: 0;
    border-radius: 16px;
    color: var(--hw-led, #5effb0);
    font: 700 18px/1.2 var(--pt-font);
    background: linear-gradient(var(--key-hi, #3a3842), var(--key-mid, #2a2831) 60%, var(--key-lo, #24222a));
    box-shadow: 0 4px 0 var(--key-lip, #121016), 0 6px 12px rgb(0 0 0 / .4), inset 0 1px 0 rgb(255 255 255 / .12),
        inset 0 0 0 1.5px color-mix(in oklab, var(--hw-led, #5effb0) 65%, transparent),
        0 0 20px color-mix(in oklab, var(--hw-led, #5effb0) 30%, transparent);
    transition: translate .06s, box-shadow .06s;
}

.ph-play span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.ph-play svg {
    flex: none;
    width: 20px;
    height: 20px;
    fill: currentColor;
}

.ph-play.waiting {
    visibility: hidden;
}

.ph-play:active,
.ph-play.playing {
    translate: 0 3px;
    box-shadow: 0 1px 0 var(--key-lip, #121016), inset 0 0 0 2px var(--hw-led, #5effb0), 0 0 26px color-mix(in oklab, var(--hw-led, #5effb0) 45%, transparent);
}

.theme-sunrise .ph-play {
    background: linear-gradient(#fff, #f3eef9);
    box-shadow: 0 4px 0 #c9bfd9, 0 6px 12px rgb(60 40 90 / .16), inset 0 0 0 2px var(--hw-led);
}

.theme-sunrise .ph-play:active,
.theme-sunrise .ph-play.playing {
    box-shadow: 0 1px 0 #c9bfd9, inset 0 0 0 2px var(--hw-led), 0 0 0 3px color-mix(in oklab, var(--hw-led) 25%, transparent);
}

/* A small phone, its pads lit, turning from upright to sideways */
.ph-turn {
    --w: clamp(96px, 21svh, 150px);
    flex: none;
    height: var(--w);
    display: grid;
    place-items: center;
    margin: clamp(14px, 3.4svh, 30px) 0 clamp(6px, 2svh, 18px);
}

.ph-phone {
    box-sizing: border-box;
    width: var(--w);
    height: calc(var(--w) * .51);
    padding: calc(var(--w) * .07) calc(var(--w) * .085);
    display: grid;
    grid-template: repeat(2, 1fr) / repeat(8, 1fr);
    gap: calc(var(--w) * .025);
    border: 3px solid var(--pt-text);
    border-radius: calc(var(--w) * .095);
    background: var(--well-hi, #0b0911);
    animation: ph-turn 3s ease-in-out infinite;
}

.ph-phone i {
    border-radius: 3px;
    background: var(--pad-mid, #2c2836);
}

.ph-phone i.on {
    background: #4aa3f0;
    box-shadow: 0 0 8px rgb(74 163 240 / .7);
}

@keyframes ph-turn {
    0%, 20% { transform: rotate(-90deg); }
    45%, 100% { transform: rotate(0); }
}

@media (prefers-reduced-motion: reduce) {
    .ph-phone { animation: none; }
}

.phone-hint h2 {
    margin: 0 0 8px;
    font: 700 clamp(17px, 5.6vw, 22px)/1.25 var(--pt-font);
}

.phone-hint .ph-why {
    max-width: 34ch;
    font-size: 14px;
    line-height: 1.5;
    color: color-mix(in oklab, var(--pt-text) 80%, var(--pt-panel));
}

.ph-link {
    flex: none;
    min-height: 44px;
    margin-top: clamp(4px, 1.6svh, 16px);
    padding: 0 14px;
    border: 0;
    background: none;
    color: var(--hw-led, #5effb0);
    font: 700 14px/1.2 var(--pt-font);
    text-decoration: underline;
    text-underline-offset: 4px;
}

/* A short window (an old, small phone with the browser's bars): the words say it all */
@media (max-height: 520px) {
    .ph-turn { display: none; }
    .phone-hint h2 { margin-top: 20px; }
}
</style>
