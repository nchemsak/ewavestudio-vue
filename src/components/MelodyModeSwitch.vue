<!-- src/components/MelodyModeSwitch.vue -->
<!-- The Melody Maker's header (both of them: the desktop's and the phone's Key page): what its Generate
     makes, Melody | Arpeggio (PR 82; Generate itself is the card's last line), and before it, where the
     screen is over the piano (`views`), how the screen shows the notes: across, or falling onto the
     keys (item 99, useMelodyView.ts). -->
<template>
    <div class="mm-head">
        <div v-if="views" class="pt-seg pt-seg-sm mm-head-view" role="group" aria-label="The screen shows">
            <button type="button" class="pt-seg-btn hw-led-top" :class="{ 'is-active': !fallingNotes }" :aria-pressed="!fallingNotes"
                aria-label="Notes across" title="The notes from left to right" @click="setFallingNotes(false)">
                <svg viewBox="0 0 20 14" aria-hidden="true"><path d="M1 11h5M7 7h5M13 3h6" /></svg></button>
            <button type="button" class="pt-seg-btn hw-led-top" :class="{ 'is-active': fallingNotes }" :aria-pressed="fallingNotes"
                aria-label="Falling notes" title="Falling notes: each one lands on the key that plays it" @click="setFallingNotes(true)">
                <svg viewBox="0 0 20 14" aria-hidden="true"><path d="M4 6v4M10 1v5M16 4v6" /><path class="keys" d="M1 13h18" /></svg></button>
        </div>
        <div class="pt-seg pt-seg-sm mm-head-mode" role="group" aria-label="Generate makes">
            <button type="button" class="pt-seg-btn hw-led-top" :class="{ 'is-active': modelValue !== 'arp' }"
                :aria-pressed="modelValue !== 'arp'" title="Generate makes a melody: random notes from the scale"
                @click="emit('update:modelValue', 'random')">Melody</button>
            <button type="button" class="pt-seg-btn hw-led-top" :class="{ 'is-active': modelValue === 'arp' }"
                :aria-pressed="modelValue === 'arp'" title="Generate makes an arpeggio: the chord or scale in a pattern"
                @click="emit('update:modelValue', 'arp')">Arpeggio</button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { fallingNotes, setFallingNotes } from '../composables/useMelodyView';

defineProps<{ modelValue: 'random' | 'arp'; views?: boolean }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: 'random' | 'arp'): void }>();
</script>

<style scoped>
.mm-head {
    display: flex;
    gap: 12px;
}

.mm-head-mode {
    display: flex;
    width: 190px;
}

.mm-head-mode .pt-seg-btn {
    flex: 1 1 0;
    font-size: 0.72rem;
}

.mm-head-view {
    display: flex;
    flex: none;
    flex-wrap: nowrap;
}

.mm-head-view .pt-seg-btn {
    width: 38px;
    padding-inline: 0;
    display: grid;
    justify-items: center;
}

.mm-head-view svg {
    width: 20px;
    height: 14px;
}

/* A phone's width: the two switches and the title on one line (`.mm-head` before the keys' rules, or a
   small switch's own padding wins, and Arpeggio sticks out of the card) */
@media (max-width: 479px) {
    .mm-head { gap: 6px; }
    .mm-head-mode { width: 110px; flex-wrap: nowrap; gap: 4px; }
    .mm-head .mm-head-mode .pt-seg-btn { padding-inline: 2px; font-size: 10px; }
    .mm-head-view { gap: 4px; }
    .mm-head .mm-head-view .pt-seg-btn { width: 28px; padding-inline: 0; }
}

.mm-head-view path {
    fill: none;
    stroke: currentColor;
    stroke-width: 2.6;
    stroke-linecap: round;
}

.mm-head-view .keys {
    stroke-width: 1.4;
    opacity: .6;
}
</style>
