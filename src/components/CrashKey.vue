<!-- src/components/CrashKey.vue -->
<!-- The song's crash (item 104, note 12 after PR 224: "an option to change the crash sound in the SONG
     pattern builder... a volume knob and maybe a pitch knob"; docs/patterns.md, "The song's crash"): a
     small key beside SONG, a cymbal on it, that opens its window (CrashWindow.vue): Sizzle or Backwards,
     a Level and a Tune, one crash for the whole song. Where it plays is marked on the song's cells, as before
     (MachineRail.vue), so the window opens away from them (`up`: the rail beside the transport, whose
     cells are right under the key), and a click on them leaves it open. DrumSequencer applies the changes
     (`set`) and plays it (`hear`). -->
<template>
    <div ref="root" class="ck" :class="{ up }">
        <button type="button" class="hw-cap hw-cap-sm ck-key" :class="{ 'hw-down': open }" aria-haspopup="dialog" :aria-expanded="open ? 'true' : 'false'"
            aria-label="The song's crash" :title="`The song's crash: ${CRASH_NAMES[crash.sound]}, ${crashPct(crash)}, ${crashSemis(crash)}`" @click="open = !open">
            <svg viewBox="0 0 20 15" aria-hidden="true"><g transform="rotate(-14 10 6)"><ellipse class="disc" cx="10" cy="6" rx="8.6" ry="1.9" /><path class="disc" d="M7.600 4.900 C7.800 2.600 12.200 2.600 12.400 4.900 Z" /></g><path d="M10.200 7.500 V14.200 M10.200 11.200 L7 14.200 M10.200 11.200 L13.400 14.200" /></svg>
        </button>
        <CrashWindow v-if="open" :crash="crash" :cells="cells" :playing="playing" :up="up" @set="(v) => emit('set', v)" @hear="emit('hear')" @close="open = false" />
    </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, onBeforeUnmount, ref, watch } from 'vue';
import { CRASH_NAMES, crashPct, crashSemis, type SongCrash } from '../audio/crash';

defineProps<{
    crash: SongCrash;
    cells: number;     // how many of the song's cells are marked for it
    playing: boolean;
    up?: boolean;
}>();
const emit = defineEmits<{ set: [v: Partial<SongCrash>]; hear: [] }>();
const CrashWindow = defineAsyncComponent(() => import('./CrashWindow.vue'));

const open = ref(false);
const root = ref<HTMLElement | null>(null);
// A click elsewhere closes it, but not on the song's cells, which say where it plays
function onDown(e: PointerEvent) {
    const at = e.target as Element;
    if (!root.value?.contains(at) && !at.closest?.('.mr-chain')) open.value = false;
}
watch(open, (on) => (on ? document.addEventListener('pointerdown', onDown) : document.removeEventListener('pointerdown', onDown)));
onBeforeUnmount(() => document.removeEventListener('pointerdown', onDown));
</script>

<style scoped>
.ck {
    position: relative;
    flex: none;
    display: flex;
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
