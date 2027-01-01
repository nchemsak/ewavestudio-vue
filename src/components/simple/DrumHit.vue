<!-- src/components/simple/DrumHit.vue -->
<!-- Beside Tune and Decay on the Simple view's Pads page (the plan's item 97): the picked drum's hit,
     ◂ name ▸ through the ones it's offered, as its Sound page has them, and Snap. A new hit is heard
     while nothing plays. -->
<template>
    <div class="dh">
        <!-- (the drummer's drum: its name alone: item 106) -->
        <div v-if="hand != null" class="dh-step dh-hand"><span class="dh-name">{{ PART_NAMES[hand] }}</span></div>
        <div v-else class="dh-step" role="group" :aria-label="`Drum ${picked + 1}'s hit`">
            <button type="button" class="dh-arr" aria-label="Previous hit" @click="step(-1)">◂</button>
            <span class="dh-name">{{ name }}</span>
            <button type="button" class="dh-arr" aria-label="Next hit" @click="step(1)">▸</button>
        </div>
        <button v-if="hand == null" type="button" class="dh-snap hw-cap hw-led-left" :class="{ 'hw-down': slot.snap }" role="switch" :aria-checked="slot.snap ? 'true' : 'false'"
            :aria-label="`${name} snap`" title="Snap: a sharper start to each hit" @click="snap">Snap</button>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { count } from '../../lib/analytics';
import { say } from '../../lib/say';
import { projectSounds, slotSound, soundName, stepSound, type Drums } from '../../lib/machines/drums';
import { drummerPart, PART_NAMES } from '../../lib/machines/drummer';

const props = defineProps<{ drums: Drums; picked: number }>();
const emit = defineEmits<{ (e: 'hear'): void }>();
const hand = computed(() => (props.drums.drummer.on ? drummerPart(props.picked) : null));
const slot = computed(() => props.drums.slots[props.picked]);
const sound = computed(() => slotSound(props.drums, props.picked));
const name = computed(() => soundName(sound.value, projectSounds(props.drums)));
function step(by: 1 | -1) {
    const d = props.drums, to = stepSound(sound.value, projectSounds(d), by);
    d.slots = d.slots.map((s, j) => (j === props.picked ? { ...s, sound: to } : s));
    say(soundName(to, projectSounds(d)));
    emit('hear');
}
function snap() {
    slot.value.snap = !slot.value.snap;
    if (slot.value.snap) count('tool/snap');
    emit('hear');
}
</script>

<style scoped>
.dh { display: grid; gap: var(--sp-2); width: 100%; min-width: 0; }
.dh-step { display: grid; grid-template-columns: 36px minmax(0, 1fr) 36px; align-items: stretch; height: var(--touch); border-radius: var(--r-2); background: var(--c-key); box-shadow: var(--e-1); }
.dh-hand { grid-template-columns: minmax(0, 1fr); text-align: center; }
.dh-arr { border: 0; padding: 0; background: none; color: hsl(var(--h) 85% 72%); font-size: var(--fs-4); }
.dh-arr:active { transform: translateY(2px); }
.dh-name { align-self: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: center; font: 700 var(--fs-3) var(--pt-font); color: hsl(var(--h) 85% 72%); }
.theme-sunrise .dh-arr, .theme-sunrise .dh-name { color: hsl(var(--h) 80% 30%); }
.dh-snap { --hw-led-size: 7px; height: var(--touch); border: 0; border-radius: var(--r-2); font: 700 var(--fs-3) var(--pt-font); }
.dh :focus-visible { outline: 2px solid var(--pt-ring); outline-offset: 1px; }
</style>
