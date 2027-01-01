<!-- src/components/DrummerKitSwitch.vue -->
<!-- The drummer's kit (item 106): Recorded, a real one's takes; Made, its hits worked out in code. A small ring
     turns on the chosen one while its drums are fetched (`fetching`) -->
<template>
    <div ref="root" class="dks" role="radiogroup" aria-label="Drummer's kit" @keydown="onKey">
        <button v-for="k in DRUMMER_KITS" :key="k" type="button" role="radio" class="hw-cap hw-cap-sm hw-led-left" :class="{ 'hw-down': kit === k }"
            :aria-checked="kit === k ? 'true' : 'false'" :tabindex="kit === k ? 0 : -1" :title="TIPS[k]" @click="emit('pick', k)">{{ DRUMMER_KIT_NAMES[k] }}<i v-if="fetching && kit === k" class="dks-ring" aria-hidden="true"></i></button>
    </div>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { arrowTo } from '../lib/press';
import { DRUMMER_KITS, DRUMMER_KIT_NAMES, type DrummerKit } from '../lib/machines/drummer';

const props = defineProps<{ kit: DrummerKit; fetching?: boolean }>();
const emit = defineEmits<{ pick: [kit: DrummerKit] }>();
const TIPS: Record<DrummerKit, string> = { recorded: 'Recorded: a real drummer\'s drums', made: 'Made: drums worked out in code, softer and rounder' };
const root = ref<HTMLElement | null>(null);
function onKey(e: KeyboardEvent) {
    const to = arrowTo(e, DRUMMER_KITS.indexOf(props.kit), 0, DRUMMER_KITS.length - 1);
    if (to == null) return;
    e.preventDefault();
    e.stopPropagation();
    emit('pick', DRUMMER_KITS[to]!);
    nextTick(() => root.value?.querySelectorAll<HTMLElement>('button')[to]?.focus());
}
</script>

<style scoped>
.dks { flex: none; display: flex; gap: 4px; }

.dks button {
    padding: 5px 9px;
    font: 700 10.5px/11px var(--pt-font);
}

/* Its drums on their way (item 116; in words until then): seen only if they take a moment */
.dks-ring {
    display: inline-block;
    width: 10px;
    height: 10px;
    margin-left: 6px;
    border: 2px solid color-mix(in oklab, var(--hw-led) 28%, transparent);
    border-top-color: var(--hw-led);
    border-radius: 50%;
    vertical-align: -1px;
    opacity: 0;
    animation: dks-turn .9s linear .25s infinite, dks-in .2s .25s forwards;
}

@keyframes dks-turn { to { transform: rotate(1turn); } }
@keyframes dks-in { to { opacity: 1; } }

@media (prefers-reduced-motion: reduce) { .dks-ring { animation: dks-in .2s .25s forwards; } }
</style>
