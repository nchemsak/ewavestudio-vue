<!-- src/components/SongSoundWindow.vue -->
<!-- The window of a sound the whole song has one of (items 104 and 106, SongKeys.vue): its kinds, each its
     loudness over time drawn, its knobs (the slot), and how many of the song's cells play it. The crash's
     (CrashWindow.vue) and the sweep's (SweepWindow.vue), each a chunk of its own, fetched when it's first
     opened. Beside each other over the Full view's Chop and ambient sounds, clear of the song's cells; one
     under another where the rail is narrow (`up`). A kind picked, a knob let go and the ▶ play it, while
     nothing else plays. -->
<template>
    <div ref="win" class="ck-win" :class="{ up }" :style="{ '--kinds': sounds.length }" role="dialog" :aria-label="`The song's ${name.toLowerCase()}`">
        <b class="ck-title">{{ name }}</b>
        <span class="ck-where">{{ where }}</span>
        <button type="button" class="hw-cap hw-cap-sm ck-hear" :disabled="playing" :title="playing ? 'Stop the song to hear it alone' : 'Hear it'"
            :aria-label="`Hear the ${name.toLowerCase()}`" @click="emit('hear')"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1 L9 5 L2 9 Z" /></svg></button>
        <div ref="kinds" class="ck-sounds" role="radiogroup" :aria-label="`${name} sound`" @keydown="onKey">
            <button v-for="s in sounds" :key="s.id" type="button" role="radio" class="hw-cap hw-cap-sm ck-sound" :class="{ 'hw-down': value === s.id }"
                :aria-checked="value === s.id ? 'true' : 'false'" :tabindex="value === s.id ? 0 : -1" :title="s.tip" @click="pick(s.id)">
                <svg viewBox="0 0 60 18" aria-hidden="true"><path :d="s.picture" /></svg>
                <span class="hw-led" aria-hidden="true" />{{ s.name }}</button>
        </div>
        <div class="ck-knobs"><slot /></div>
    </div>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { useLayer } from '../composables/useLayer';
import { arrowTo } from '../lib/press';

const props = defineProps<{
    name: string;      // "Crash"
    where: string;     // how many of the song's cells are marked for it, in words
    sounds: readonly { id: string; name: string; tip: string; picture: string }[];
    value: string;
    playing: boolean;
    up?: boolean;
}>();
const emit = defineEmits<{ pick: [id: string]; hear: []; close: [] }>();

const win = ref<HTMLElement | null>(null), kinds = ref<HTMLElement | null>(null);
function pick(id: string) {
    if (id !== props.value) emit('pick', id);
    emit('hear');
}
// A radio group: one stop for Tab, the arrows to the others
function onKey(e: KeyboardEvent) {
    const to = arrowTo(e, props.sounds.findIndex((s) => s.id === props.value), 0, props.sounds.length - 1);
    if (to == null) return;
    e.preventDefault();
    e.stopPropagation();
    pick(props.sounds[to]!.id);
    nextTick(() => kinds.value?.querySelectorAll<HTMLElement>('.ck-sound')[to]?.focus());
}
useLayer(() => true, () => win.value, () => emit('close'));
</script>

<style scoped>
.ck-win {
    position: absolute;
    left: 0;
    top: calc(100% + 8px);
    z-index: 40;
    display: grid;
    grid-template: "title where hear" 22px "sounds sounds sounds" auto / auto 1fr auto;
    align-items: center;
    gap: 9px 12px;
    width: calc(176px + 95px * var(--kinds));
    padding: 9px 12px;
    border-radius: 10px;
    background: linear-gradient(180deg, color-mix(in oklab, var(--pt-panel), white 13%), color-mix(in oklab, var(--pt-panel), white 7%));
    box-shadow: 0 0 0 1px hsl(var(--pt-accent) 80% 65% / 0.6), 0 14px 34px rgb(0 0 0 / 0.65);
    color: var(--pt-text);
}

/* Flat's caps are flat too: on the plate's lighter grey they'd be lost */
.theme-flat .ck-win { background: var(--pt-panel); }

.ck-title {
    grid-area: title;
    font: 700 11px/1 var(--pt-font);
    letter-spacing: .12em;
    text-transform: uppercase;
}

.ck-where {
    grid-area: where;
    font: 400 10.5px/13px var(--pt-font);
    opacity: .8;
}

.ck-hear {
    grid-area: hear;
    width: 28px;
    height: 22px;
    padding: 0;
    display: grid;
    place-items: center;
}

.ck-hear svg {
    width: 9px;
    height: 9px;
    fill: currentColor;
}

.ck-hear:disabled {
    opacity: .4;
}

.ck-sounds {
    grid-area: sounds;
    display: grid;
    grid-template-columns: repeat(var(--kinds), minmax(0, 1fr));
    gap: 6px;
}

.ck-sound {
    position: relative;
    height: 48px;
    padding: 6px 4px 5px;
    display: grid;
    align-content: space-between;
    justify-items: center;
    font: 700 10.5px/1 var(--pt-font);
    letter-spacing: .02em;
}

.ck-sound svg {
    width: min(62px, 100%);
    height: 18px;
    fill: currentColor;
    opacity: .7;
}

.ck-sound .hw-led {
    position: absolute;
    top: 5px;
    left: 5px;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--hw-led-off, #2a3b33);
}

.ck-sound.hw-down svg {
    fill: var(--hw-led);
    opacity: 1;
}

.ck-sound.hw-down .hw-led {
    background: var(--hw-led);
    box-shadow: 0 0 6px var(--hw-led);
}

.ck-knobs {
    display: flex;
    justify-content: space-evenly;
}

/* (a knob over its word and its value) */
.ck-knobs :slotted(.ck-knob) {
    display: grid;
    justify-items: center;
    gap: 2px;
    width: 70px;
}

:slotted(.ck-word) {
    font: 700 10.5px/12px var(--pt-font);
}

:slotted(.ck-value) {
    font: 400 10.5px/12px var(--pt-font);
    opacity: .8;
}

/* Beside each other: the sounds, then the knobs */
.ck-win:not(.up) .ck-sounds { width: calc(95px * var(--kinds)); }
.ck-win:not(.up) .ck-knobs { grid-area: sounds; justify-self: end; }

/* The narrow rail's: over its key, one thing under another */
.ck-win.up {
    grid-template: "title hear" 22px "sounds sounds" auto "knobs knobs" auto "where where" auto / 1fr auto;
    width: 224px;
    top: auto;
    bottom: calc(100% + 8px);
}

.up .ck-knobs { grid-area: knobs; }
.up .ck-where { text-align: center; }
</style>
