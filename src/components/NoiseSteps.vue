<!-- src/components/NoiseSteps.vue -->
<!-- The Noise row's name as a key (item 117; the maintainer's "On the Noise row"): it opens a small list of
     the six ways to lay noise over the steps (src/lib/noise/masks.ts), which filled half of the Noise card
     until then. It sits over the very row it fills, and stays open, so they can be tried one after the
     other; a press elsewhere or Escape closes it. As the card's keys, one turns the card on, and says so when
     its steps are all off: noise is part of a step's note. -->
<template>
    <span ref="root" class="nst">
        <button type="button" class="nst-key hw-cap" :class="{ on: open }" aria-label="Noise: choose its steps" title="Which steps get noise: six ways to lay it"
            :aria-expanded="open ? 'true' : 'false'" @click="open = !open">Noise<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg></button>
        <span v-if="open" ref="list" class="nst-list" role="group" aria-label="Noise steps">
            <button v-for="k in NOISE_LAYOUTS" :key="k.id" type="button" class="nst-way hw-cap" :title="k.tip" @click="lay(k.make)">{{ k.label }}</button>
            <span v-if="note" class="nst-note" role="status">{{ note }}</span>
        </span>
    </span>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';
import { NOISE_LAYOUTS, gapWords } from '../lib/noise/masks';
import { say } from '../lib/say';
import { useLayer } from '../composables/useLayer';

const props = defineProps<{ mask: boolean[]; steps: boolean[]; velocities: number[] }>();
const emit = defineEmits<{ lay: [mask: boolean[]] }>();

const open = ref(false), note = ref('');
const root = ref<HTMLElement | null>(null), list = ref<HTMLElement | null>(null);

let timer: ReturnType<typeof setTimeout> | undefined;
function lay(make: (typeof NOISE_LAYOUTS)[number]['make']) {
    const now = props.steps.map((_, i) => props.mask[i] ?? true);
    const mask = make(now, props.steps, props.velocities);
    emit('lay', mask);
    note.value = gapWords(mask, props.steps);
    clearTimeout(timer);
    if (note.value) timer = setTimeout(() => { note.value = ''; }, 3500);
    else say(`Noise on ${mask.filter(Boolean).length} steps`);
}

const close = () => { open.value = false; note.value = ''; };
const away = (e: PointerEvent) => { if (!root.value?.contains(e.target as Node)) close(); };
watch(open, (on) => (on ? document.addEventListener('pointerdown', away) : document.removeEventListener('pointerdown', away)));
onBeforeUnmount(() => { document.removeEventListener('pointerdown', away); clearTimeout(timer); });
useLayer(open, () => list.value, close, { list: true });
</script>

<style scoped>
.nst {
    position: relative;
    display: inline-block;
}

/* As tall as the other rows' names, its cap's edges in the gaps round it */
.nst-key {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    margin: -3px 0 0 -4px;
    padding: 2px 7px;
    border: 0;
    border-radius: 5px;
    font: inherit;
    letter-spacing: inherit;
    text-transform: inherit;
    color: var(--cap-ink);
    cursor: pointer;
}

/* (a finger's reach round it) */
.nst-key::after {
    content: '';
    position: absolute;
    inset: -12px -10px -2px;
}

@media (hover: hover) {
    .nst-key::after { display: none; }
}

.nst-key svg {
    width: 9px;
    height: 9px;
    fill: none;
    stroke: currentColor;
    stroke-width: 3.4;
    stroke-linecap: round;
    stroke-linejoin: round;
}

/* Over the row it fills */
.nst-list {
    position: absolute;
    z-index: 40;
    left: -4px;
    bottom: calc(100% + 5px);
    display: grid;
    grid-template-columns: repeat(3, 92px);
    gap: 6px;
    padding: 9px;
    border: 1px solid color-mix(in oklab, var(--pt-text) 28%, transparent);
    border-radius: 10px;
    background: var(--pt-panel);
    box-shadow: 0 10px 30px rgb(0 0 0 / .6);
}

.nst-way {
    height: 28px;
    padding: 0;
    border: 0;
    border-radius: 7px;
    font: 700 12px/1 var(--pt-font);
    letter-spacing: 0;
    color: var(--cap-ink);
    cursor: pointer;
}

/* (over the keys, so the list keeps its size) */
.nst-note {
    position: absolute;
    left: 50%;
    bottom: calc(100% + 4px);
    transform: translateX(-50%);
    padding: 3px 9px;
    border-radius: 4px;
    background: rgb(0 0 0 / .85);
    color: #fff;
    font: 400 12px/1.3 var(--pt-font);
    letter-spacing: 0;
    text-transform: none;
    white-space: nowrap;
    pointer-events: none;
}

@media (pointer: coarse) {
    .nst-way { height: 36px; }
}
</style>
