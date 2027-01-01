<!-- src/components/SweepWindow.vue -->
<!-- The song's sweep (item 106), in its window (SongSoundWindow.vue): Boom, Wind, or Both; Level (100 % as
     it's meant) and how many bars the Wind blows for. -->
<template>
    <SongSoundWindow name="Sweep" :where="where" :sounds="SOUNDS" :value="sweep.sound" :playing="playing" :up="up"
        @pick="(s) => emit('set', { sound: s as SweepSound })" @hear="emit('hear')" @close="emit('close')">
        <div class="ck-knob"><Knob :model-value="sweep.level" label="Sweep level" hide-label size="small" :value-text="sweepPct(sweep)" :min="SWEEP_LEVEL[0]"
            :max="SWEEP_LEVEL[1]" :step="0.01" :detents="[1]" :useThemeArc="true" @update:model-value="(v: number) => emit('set', { level: v })" @knobEnd="emit('hear')" />
            <span class="ck-word" aria-hidden="true">Level</span><span class="ck-value" aria-hidden="true">{{ sweepPct(sweep) }}</span></div>
        <div class="ck-knob" :class="{ 'ck-rests': sweep.sound === 'boom' }" :title="sweep.sound === 'boom' ? 'Length: how long the Wind blows (a Boom has none)' : 'Length: how long the Wind blows'">
            <Knob :model-value="SWEEP_BARS.indexOf(sweep.bars as 4)" label="Sweep length" hide-label size="small" :value-text="sweepLength(sweep)" :min="0"
                :max="SWEEP_BARS.length - 1" :step="1" :useThemeArc="true" @update:model-value="(v: number) => emit('set', { bars: SWEEP_BARS[Math.round(v)] ?? 4 })" @knobEnd="emit('hear')" />
            <span class="ck-word" aria-hidden="true">Length</span><span class="ck-value" aria-hidden="true">{{ sweepLength(sweep) }}</span></div>
    </SongSoundWindow>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import Knob from './Knob.vue';
import SongSoundWindow from './SongSoundWindow.vue';
import { SWEEP_BARS, SWEEP_LEVEL, SWEEP_NAMES, SWEEP_SOUNDS, sweepLength, sweepPct, type SongSweep, type SweepSound } from '../lib/machines/sweep';

const props = defineProps<{
    sweep: SongSweep;
    cells: number;     // how many of the song's cells are marked for it
    playing: boolean;
    up?: boolean;
}>();
const emit = defineEmits<{ set: [v: Partial<SongSweep>]; hear: []; close: [] }>();

const where = computed(() => (props.cells ? `Into ${props.cells} cell${props.cells > 1 ? 's' : ''} of the song` : 'Into no cell yet: click a cell\'s wedge'));
const TIPS: Record<SweepSound, string> = {
    boom: 'Boom: a low note that falls away from a marked cell\'s first beat',
    wind: 'Wind: a rush of air that rises over the bars before a marked cell',
    both: 'Both: the wind rises into a marked cell, and the boom lands on it',
};
const PICTURES: Record<SweepSound, string> = {
    boom: 'M3 17 L3 1 C12 9 30 15 57 17 Z',
    wind: 'M3 17 L57 17 L57 1 C44 11 24 15 3 17 Z',
    both: 'M3 17 L30 17 L30 3 C24 11 14 15 3 17 Z M33 17 L33 1 C38 9 46 15 57 17 Z',
};
const SOUNDS = SWEEP_SOUNDS.map((id) => ({ id, name: SWEEP_NAMES[id], tip: TIPS[id], picture: PICTURES[id] }));
</script>

<style scoped>
.ck-rests { opacity: .45; }
</style>
