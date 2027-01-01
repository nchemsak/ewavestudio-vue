<!-- src/components/SongKeys.vue -->
<!-- Two small keys beside SONG, for the sounds the whole song has one of. The crash's (item 104, note 12
     after PR 224: "an option to change the crash sound in the SONG pattern builder... a volume knob and
     maybe a pitch knob"; docs/patterns.md, "The song's crash"): a cymbal on it. The sweep's (item 106, look A
     of two mockups; "The song's sweep"): a wedge. Each opens its window (CrashWindow.vue, SweepWindow.vue),
     one at a time. Where they play is marked on the song's cells (MachineRail.vue), so a window opens away
     from them (`up`: the rail beside the transport, whose cells are right under the keys), and a click on
     them leaves it open. DrumSequencer applies the changes (`set`, `set-sweep`) and plays them (`hear`,
     `hear-sweep`). -->
<template>
    <div ref="root" class="ck" :class="{ up }">
        <button type="button" class="hw-cap hw-cap-sm ck-key" :class="{ 'hw-down': open === 'crash' }" aria-haspopup="dialog" :aria-expanded="open === 'crash' ? 'true' : 'false'"
            aria-label="The song's crash" :title="`The song's crash: ${CRASH_NAMES[crash.sound]}, ${crashPct(crash)}, ${crashSemis(crash)}`" @click="toggle('crash')">
            <svg viewBox="0 0 20 15" aria-hidden="true"><g transform="rotate(-14 10 6)"><ellipse class="disc" cx="10" cy="6" rx="8.6" ry="1.9" /><path class="disc" d="M7.600 4.900 C7.800 2.600 12.200 2.600 12.400 4.900 Z" /></g><path d="M10.200 7.500 V14.200 M10.200 11.200 L7 14.200 M10.200 11.200 L13.400 14.200" /></svg>
        </button>
        <button type="button" class="hw-cap hw-cap-sm ck-key" :class="{ 'hw-down': open === 'sweep' }" aria-haspopup="dialog" :aria-expanded="open === 'sweep' ? 'true' : 'false'"
            aria-label="The song's sweep" :title="`The song's sweep: ${sweep.sound === 'both' ? 'Wind and boom' : SWEEP_NAMES[sweep.sound]}, ${sweepPct(sweep)}`" @click="toggle('sweep')">
            <svg viewBox="0 0 20 15" aria-hidden="true"><path class="disc" d="M1.500 13 L18.500 13 L18.500 2 Z" /></svg>
        </button>
        <CrashWindow v-if="open === 'crash'" :crash="crash" :cells="cells" :playing="playing" :up="up" @set="(v) => emit('set', v)" @hear="emit('hear')" @close="open = null" />
        <SweepWindow v-if="open === 'sweep'" :sweep="sweep" :cells="sweepCells" :playing="playing" :up="up" @set="(v) => emit('set-sweep', v)" @hear="emit('hear-sweep')" @close="open = null" />
    </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, onBeforeUnmount, ref, watch } from 'vue';
import { CRASH_NAMES, crashPct, crashSemis, type SongCrash } from '../audio/crash';
import { SWEEP_NAMES, sweepPct, type SongSweep } from '../lib/machines/sweep';

defineProps<{
    crash: SongCrash;
    cells: number;      // how many of the song's cells are marked for the crash
    sweep: SongSweep;
    sweepCells: number; // ...and for the sweep
    playing: boolean;
    up?: boolean;
}>();
const emit = defineEmits<{ set: [v: Partial<SongCrash>]; hear: []; 'set-sweep': [v: Partial<SongSweep>]; 'hear-sweep': [] }>();
const CrashWindow = defineAsyncComponent(() => import('./CrashWindow.vue'));
const SweepWindow = defineAsyncComponent(() => import('./SweepWindow.vue'));

const open = ref<'crash' | 'sweep' | null>(null);
const toggle = (which: 'crash' | 'sweep') => { open.value = open.value === which ? null : which; };
const root = ref<HTMLElement | null>(null);
// A click elsewhere closes it, but not on the song's cells, which say where it plays
function onDown(e: PointerEvent) {
    const at = e.target as Element;
    if (!root.value?.contains(at) && !at.closest?.('.mr-chain')) open.value = null;
}
watch(() => !!open.value, (on) => (on ? document.addEventListener('pointerdown', onDown) : document.removeEventListener('pointerdown', onDown)));
onBeforeUnmount(() => document.removeEventListener('pointerdown', onDown));
</script>

<style scoped>
.ck {
    position: relative;
    flex: none;
    display: flex;
    gap: 5px;
}

.ck-key {
    width: 30px;
    height: 24px;
    padding: 0;
    display: grid;
    place-items: center;
}

.ck-key svg {
    width: 20px;
    height: 15px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.3;
    stroke-linecap: round;
    stroke-linejoin: round;
}

.ck-key .disc { fill: currentColor; stroke: none; }
</style>
