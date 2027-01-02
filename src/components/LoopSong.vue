<!-- src/components/LoopSong.vue -->
<!-- Loop | Song (item 92; look A of two, the maintainer's note 9 after PR 214: "The SONG button …
     needs a way to stand out more in general and also to indicate when it's on or off"): what Play
     plays, a switch beside Play. LOOP: the pattern showing, over and over. SONG: the song's cells in
     turn. The side Play plays is lit; under each its pattern or its length, so the two read as a
     choice. Until then one key, "Song", lit or not, which never said what it was when it wasn't.
     In the Full view's transport (`desk`), the Simple view's foot and Song sheet (`simple`) and phone
     mode beside A–F (`phone`). SONG is greyed out while the song has no cell filled, but on a phone, where
     it opens the song to build it, as it does pressed again (item 112). -->
<template>
    <div ref="root" class="ls" :class="`ls-${look}`" role="radiogroup" aria-label="What Play plays" @keydown="onKey">
        <button type="button" role="radio" class="ls-side" :class="{ on: !song }" :aria-checked="song ? 'false' : 'true'"
            :tabindex="song ? -1 : 0" :aria-label="`Loop ${pattern}`" :title="`Loop: pattern ${pattern}, over and over`"
            data-keeps-pad-settings data-keeps-brush @click="pick(false)"><b>Loop</b><small><span class="ls-word">pattern </span>{{ pattern }}</small></button>
        <button type="button" role="radio" class="ls-side" :class="{ on: song }" :aria-checked="song ? 'true' : 'false'"
            :tabindex="song ? 0 : -1" :aria-label="songLabel" :title="songTip" :disabled="!bars && !builds"
            data-keeps-pad-settings data-keeps-brush @click="builds && (song || !bars) ? emit('build') : pick(true)"><b>Song{{ builds ? '▾' : '' }}</b><small v-if="!bars">{{ look === 'desk' ? 'none yet' : builds ? 'new' : '—' }}</small><small
                v-else-if="bar >= 0">{{ bar + 1 }}/{{ bars }}</small><small v-else>{{ bars }}<span class="ls-word"> bars</span></small></button>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { arrowTo } from '../lib/press';

const props = withDefaults(defineProps<{
    on: boolean;       // the song is what Play plays
    pattern: string;   // the pattern showing: "B"
    bars: number;      // the song's bars; 0: no cell is filled
    bar?: number;      // the song's bar playing, from 0, where no display counts it (−1: none)
    order?: string;    // its cells, in words: "A×4 B×4 C×2"
    look?: 'desk' | 'simple' | 'phone';
}>(), { bar: -1, order: '', look: 'desk' });
const emit = defineEmits<{ pick: [song: boolean]; build: [] }>();

const song = computed(() => props.on && props.bars > 0);
// On a phone (item 112) SONG pressed when it's lit, or when there's none yet, opens the song, to build it
const builds = computed(() => props.look === 'phone');
const songTip = computed(() => (props.bars ? `Song: its cells in turn, ${props.bars} bars${props.order ? ` (${props.order})` : ''}${builds.value ? '. Press again to build it' : ''}`
    : `Song: none yet. ${builds.value ? 'Press to build one, or roll one' : 'Roll a song makes one, or fill a cell'}`));
const songLabel = computed(() => (props.bars ? `Song, ${props.bars} bars${builds.value && song.value ? ': build it' : ''}` : `Song, none yet${builds.value ? ': build one' : ''}`));

function pick(to: boolean) {
    if (to !== song.value && (!to || props.bars)) emit('pick', to);
}
// A radio group: one stop for Tab, the arrows to the other side
const root = ref<HTMLElement | null>(null);
function onKey(e: KeyboardEvent) {
    const to = arrowTo(e, song.value ? 1 : 0, 0, 1);
    if (to == null || !props.bars) return;
    e.preventDefault();
    e.stopPropagation();
    pick(to === 1);
    nextTick(() => root.value?.querySelectorAll<HTMLElement>('.ls-side')[to]?.focus());
}
</script>

<style scoped>
.ls {
    flex: none;
    display: flex;
    gap: 3px;
    box-sizing: border-box;
}

.ls-side {
    display: grid;
    align-content: center;
    justify-items: center;
    gap: 3px;
    min-width: 0;
    padding: 0;
    border: 0;
    color: inherit;
    font: 700 12px/1.1 var(--pt-font);
    letter-spacing: .06em;
    white-space: nowrap;
    cursor: pointer;
    transition: translate .06s;
}

.ls-side b {
    font-weight: 700;
    text-transform: uppercase;
}

.ls-side small {
    font: 400 10px/1 var(--pt-font);
    letter-spacing: 0;
    font-variant-numeric: tabular-nums;
}

.ls-side:active:not(:disabled) {
    translate: 0 1px;
}

.ls-side:disabled {
    cursor: default;
}

.ls-side:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 2px;
}

/* The Full view's: two rubber keys in a well, as tall as Play; the one Play plays lit in the green
   of its LED, as Play is */
.ls-desk {
    height: 58px;
    padding: 3px;
    border-radius: 11px;
    background: var(--pt-inset, rgb(0 0 0 / .35));
}

.ls-desk .ls-side {
    width: var(--ls-side, 70px);
    border-radius: 8px;
    color: color-mix(in oklab, var(--key-ink, #cfc9da) 72%, transparent);
    background: linear-gradient(var(--key-hi, #3a3842), var(--key-mid, #2a2831) 60%, var(--key-lo, #24222a));
    box-shadow: 0 2px 0 var(--key-lip, #121016), inset 0 1px 0 rgb(255 255 255 / .1);
}

.ls-desk .ls-side:hover:not(:disabled, .on) {
    color: var(--key-ink, #cfc9da);
}

.ls-desk .ls-side:disabled {
    opacity: .5;
}

/* (a phone's, beside Roll a song and REC on one line: item 120) */
@media (max-width: 399.98px) {
    .ls-desk { --ls-side: 56px; }
    .ls-desk .ls-side:first-child .ls-word { display: none; }
}

@media (max-width: 359.98px) {
    .ls-desk { --ls-side: 48px; }
    .ls-desk .ls-side:not(:disabled) .ls-word { display: none; }
}

/* Lit, in the dark themes' three looks alike */
.ls .ls-side.on {
    color: var(--hw-led, #5effb0);
    background: color-mix(in oklab, var(--hw-led, #5effb0) 22%, #17151b);
    box-shadow: inset 0 0 0 1.5px var(--hw-led, #5effb0), 0 0 14px color-mix(in oklab, var(--hw-led, #5effb0) 30%, transparent);
}

/* The Simple view's, on its tokens: a finger's size */
.ls-simple {
    height: var(--row);
    padding: 4px;
    border-radius: var(--r-2);
    background: var(--c-well);
}

.ls-simple .ls-side {
    width: var(--ls-side, 54px);
    border-radius: calc(var(--r-2) - 3px);
    font-size: 13px;
    letter-spacing: .04em;
    color: var(--c-muted);
    background: var(--c-key);
    box-shadow: var(--e-1);
}

.ls-simple .ls-side small {
    font-size: 11px;
}

/* Phone mode's, beside A–F */
.ls-phone {
    gap: 2px;
    padding: 1px 2px; /* (38 px of each side to press on the lowest phone) */
    border-radius: 9px;
    background: var(--pt-inset);
}

.ls-phone .ls-side {
    width: 36px;
    border-radius: 7px;
    gap: 2px;
    font-size: 10px;
    letter-spacing: .02em;
    color: var(--pt-muted);
    background: var(--pt-panel);
    box-shadow: 0 1px 0 rgb(0 0 0 / .35);
}

.ls-simple .ls-word,
.ls-phone .ls-word {
    display: none;
}

.ls-simple .ls-side:last-child .ls-word {
    display: var(--ls-bars, inline);
}

.ls-simple .ls-side:disabled,
.ls-phone .ls-side:disabled {
    opacity: .5;
}

/* Sunrise: filled in the green of its LED, its letters white */
.theme-sunrise .ls .ls-side.on {
    color: #fff;
    background: var(--hw-led);
    box-shadow: none;
}

@media (forced-colors: active) {
    .ls .ls-side.on {
        outline: 2px solid Highlight;
        outline-offset: -2px;
    }
}
</style>
