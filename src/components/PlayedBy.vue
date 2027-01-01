<!-- src/components/PlayedBy.vue -->
<!-- Who plays Drums' pattern (item 106, look A of two mockups; docs/drums.md, "The drummer"): the machine,
     each slot its sound, or a drummer. In the Sound part's header, and on the Simple view's and the phone's
     Sound page (`small`). -->
<template>
    <div ref="root" class="pb" :class="{ small }" role="radiogroup" aria-label="Played by" @keydown="onKey">
        <span v-if="!small" class="pb-cap" aria-hidden="true">Played by</span>
        <button v-for="(s, i) in SIDES" :key="s.name" type="button" role="radio" class="hw-cap hw-cap-sm hw-led-left pb-side" :class="{ 'hw-down': on === !!i }"
            :aria-checked="on === !!i ? 'true' : 'false'" :tabindex="on === !!i ? 0 : -1" :title="s.tip" @click="emit('set', !!i)">{{ s.name }}</button>
    </div>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { arrowTo } from '../lib/press';

const props = defineProps<{ on: boolean; small?: boolean }>();
const emit = defineEmits<{ set: [drummer: boolean] }>();
const SIDES = [
    { name: 'Machine', tip: 'The machine: each pad plays its slot\'s sound, the same each time' },
    { name: 'Drummer', tip: 'A drummer: plays your kick, snare and hats by hand, and adds to them' },
];
const root = ref<HTMLElement | null>(null);
// A radio group: one stop for Tab, the arrows to the other side
function onKey(e: KeyboardEvent) {
    const to = arrowTo(e, props.on ? 1 : 0, 0, 1);
    if (to == null) return;
    e.preventDefault();
    e.stopPropagation();
    emit('set', to === 1);
    nextTick(() => root.value?.querySelectorAll<HTMLElement>('.pb-side')[to]?.focus());
}
</script>

<style scoped>
.pb {
    flex: none;
    display: flex;
    align-items: center;
    gap: 5px;
}

.pb-cap {
    margin-right: 3px;
    font: 400 10.5px/1 var(--pt-font);
    letter-spacing: .09em;
    text-transform: uppercase;
    color: var(--pt-muted);
}

.pb-side {
    padding: 6px 10px;
    font: 700 11px/12px var(--pt-font);
    white-space: nowrap;
}
</style>
