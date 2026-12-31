<!-- src/components/CrashWindow.vue -->
<!-- The window of the song's crash (item 104, CrashKey.vue; a chunk of its own, fetched when it's first
     opened): Sizzle or Backwards, each its loudness over time drawn; Level (100 % as loud as it was
     before this) and Tune; and how many of the song's cells play it. Beside each other over the Full
     view's Chop and ambient sounds, clear of the song's cells; one under another where the rail is
     narrow (`up`). A sound picked, a knob let go and the ▶ play it, while nothing else plays. -->
<template>
    <div ref="win" class="ck-win" :class="{ up }" role="dialog" aria-label="The song's crash">
        <b class="ck-title">Crash</b>
        <span class="ck-where">{{ cells ? `In ${cells} cell${cells > 1 ? 's' : ''} of the song` : 'In no cell yet: click a cell\'s cymbal' }}</span>
        <button type="button" class="hw-cap hw-cap-sm ck-hear" :disabled="playing" :title="playing ? 'Stop the song to hear it alone' : 'Hear it'"
            aria-label="Hear the crash" @click="emit('hear')"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1 L9 5 L2 9 Z" /></svg></button>
        <div ref="sounds" class="ck-sounds" role="radiogroup" aria-label="Crash sound" @keydown="onKey">
            <button v-for="s in CRASH_SOUNDS" :key="s" type="button" role="radio" class="hw-cap hw-cap-sm ck-sound" :class="{ 'hw-down': crash.sound === s }"
                :aria-checked="crash.sound === s ? 'true' : 'false'" :tabindex="crash.sound === s ? 0 : -1" :title="TIPS[s]" @click="pick(s)">
                <svg viewBox="0 0 60 18" aria-hidden="true"><path :d="PICTURES[s]" /></svg>
                <span class="hw-led" aria-hidden="true" />{{ CRASH_NAMES[s] }}</button>
        </div>
        <div class="ck-knobs">
            <div><Knob :model-value="crash.level" label="Crash level" hide-label size="small" :value-text="crashPct(crash)" :min="CRASH_RANGES.level[0]"
                :max="CRASH_RANGES.level[1]" :step="0.01" :detents="[1]" :useThemeArc="true" @update:model-value="(v: number) => emit('set', { level: v })" @knobEnd="emit('hear')" />
                <span class="ck-word" aria-hidden="true">Level</span><span class="ck-value" aria-hidden="true">{{ crashPct(crash) }}</span></div>
            <div><Knob :model-value="crash.tune" label="Crash tune" hide-label size="small" :value-text="crashSemis(crash)" :min="CRASH_RANGES.tune[0]"
                :max="CRASH_RANGES.tune[1]" :step="1" bipolar :useThemeArc="true" @update:model-value="(v: number) => emit('set', { tune: v })" @knobEnd="emit('hear')" />
                <span class="ck-word" aria-hidden="true">Tune</span><span class="ck-value" aria-hidden="true">{{ crashSemis(crash) }}</span></div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue';
import Knob from './Knob.vue';
import { useLayer } from '../composables/useLayer';
import { arrowTo } from '../lib/press';
import { CRASH_NAMES, CRASH_RANGES, CRASH_SOUNDS, crashPct, crashSemis, type CrashSound, type SongCrash } from '../audio/crash';

const props = defineProps<{
    crash: SongCrash;
    cells: number;     // how many of the song's cells are marked for it
    playing: boolean;
    up?: boolean;
}>();
const emit = defineEmits<{ set: [v: Partial<SongCrash>]; hear: []; close: [] }>();

const TIPS: Record<CrashSound, string> = {
    sizzle: 'Sizzle: it rings from a marked cell\'s first beat',
    backwards: 'Backwards: it swells through the bar before and stops on a marked cell\'s first beat',
};
const PICTURES: Record<CrashSound, string> = {
    sizzle: 'M3 9 L5 1 C16 6 34 8 57 9 C34 10 16 12 5 17 Z',
    backwards: 'M57 9 L55 1 C44 6 26 8 3 9 C26 10 44 12 55 17 Z',
};
const win = ref<HTMLElement | null>(null), sounds = ref<HTMLElement | null>(null);
function pick(sound: CrashSound) {
    if (sound !== props.crash.sound) emit('set', { sound });
    emit('hear');
}
// A radio group: one stop for Tab, the arrows to the other
function onKey(e: KeyboardEvent) {
    const to = arrowTo(e, CRASH_SOUNDS.indexOf(props.crash.sound), 0, CRASH_SOUNDS.length - 1);
    if (to == null) return;
    e.preventDefault();
    e.stopPropagation();
    pick(CRASH_SOUNDS[to]!);
    nextTick(() => sounds.value?.querySelectorAll<HTMLElement>('.ck-sound')[to]?.focus());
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
    width: 366px;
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
    grid-template-columns: 1fr 1fr;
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
    width: 62px;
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

.ck-knobs > div {
    display: grid;
    justify-items: center;
    gap: 2px;
    width: 70px;
}

.ck-word {
    font: 700 10.5px/12px var(--pt-font);
}

.ck-value {
    font: 400 10.5px/12px var(--pt-font);
    opacity: .8;
}

/* Beside each other: the sounds, then the knobs */
.ck-win:not(.up) .ck-sounds { width: 190px; }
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
