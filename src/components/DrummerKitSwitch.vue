<!-- src/components/DrummerKitSwitch.vue -->
<!-- The drummer's kit (item 106): Recorded, a real one's takes; Made, its hits worked out in code -->
<template>
    <div ref="root" class="dks" role="radiogroup" aria-label="Drummer's kit" @keydown="onKey">
        <button v-for="k in DRUMMER_KITS" :key="k" type="button" role="radio" class="hw-cap hw-cap-sm hw-led-left" :class="{ 'hw-down': kit === k }"
            :aria-checked="kit === k ? 'true' : 'false'" :tabindex="kit === k ? 0 : -1" :title="TIPS[k]" @click="emit('pick', k)">{{ DRUMMER_KIT_NAMES[k] }}</button>
    </div>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { arrowTo } from '../lib/press';
import { DRUMMER_KITS, DRUMMER_KIT_NAMES, type DrummerKit } from '../lib/machines/drummer';

const props = defineProps<{ kit: DrummerKit }>();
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
</style>
