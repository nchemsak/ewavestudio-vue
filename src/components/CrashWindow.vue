<!-- src/components/CrashWindow.vue -->
<!-- The song's crash (item 104), in its window (SongSoundWindow.vue): Sizzle or Backwards; Level (100 % as
     loud as it was before this) and Tune. -->
<template>
    <SongSoundWindow name="Crash" :where="where" :sounds="SOUNDS" :value="crash.sound" :playing="playing" :up="up"
        @pick="(s) => emit('set', { sound: s as CrashSound })" @hear="emit('hear')" @close="emit('close')">
        <div class="ck-knob"><Knob :model-value="crash.level" label="Crash level" hide-label size="small" :value-text="crashPct(crash)" :min="CRASH_RANGES.level[0]"
            :max="CRASH_RANGES.level[1]" :step="0.01" :detents="[1]" :useThemeArc="true" @update:model-value="(v: number) => emit('set', { level: v })" @knobEnd="emit('hear')" />
            <span class="ck-word" aria-hidden="true">Level</span><span class="ck-value" aria-hidden="true">{{ crashPct(crash) }}</span></div>
        <div class="ck-knob"><Knob :model-value="crash.tune" label="Crash tune" hide-label size="small" :value-text="crashSemis(crash)" :min="CRASH_RANGES.tune[0]"
            :max="CRASH_RANGES.tune[1]" :step="1" bipolar :useThemeArc="true" @update:model-value="(v: number) => emit('set', { tune: v })" @knobEnd="emit('hear')" />
            <span class="ck-word" aria-hidden="true">Tune</span><span class="ck-value" aria-hidden="true">{{ crashSemis(crash) }}</span></div>
    </SongSoundWindow>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import Knob from './Knob.vue';
import SongSoundWindow from './SongSoundWindow.vue';
import { CRASH_NAMES, CRASH_RANGES, CRASH_SOUNDS, crashPct, crashSemis, type CrashSound, type SongCrash } from '../audio/crash';

const props = defineProps<{
    crash: SongCrash;
    cells: number;     // how many of the song's cells are marked for it
    playing: boolean;
    up?: boolean;
}>();
const emit = defineEmits<{ set: [v: Partial<SongCrash>]; hear: []; close: [] }>();

const where = computed(() => (props.cells ? `In ${props.cells} cell${props.cells > 1 ? 's' : ''} of the song` : 'In no cell yet: click a cell\'s cymbal'));
const TIPS: Record<CrashSound, string> = {
    sizzle: 'Sizzle: it rings from a marked cell\'s first beat',
    backwards: 'Backwards: it swells through the bar before and stops on a marked cell\'s first beat',
};
const PICTURES: Record<CrashSound, string> = {
    sizzle: 'M3 9 L5 1 C16 6 34 8 57 9 C34 10 16 12 5 17 Z',
    backwards: 'M57 9 L55 1 C44 6 26 8 3 9 C26 10 44 12 55 17 Z',
};
const SOUNDS = CRASH_SOUNDS.map((id) => ({ id, name: CRASH_NAMES[id], tip: TIPS[id], picture: PICTURES[id] }));
</script>
