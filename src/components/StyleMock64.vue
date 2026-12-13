<!-- src/components/StyleMock64.vue -->
<!-- MOCK64: item 64's mockups of the Style (?mock64=A|B|C), temporary. A: a stepper (◂ name ▸,
     the name opening the list, "Style" over it) between Roll a song and Play. B: a tab joined to
     the Roll a song key, opening the list (the key names the style). C: in the transport's
     display, beside the key. -->
<template>
    <div ref="root" class="sm" :class="[`sm-${variant}`, { up, big }]" role="group" aria-label="Style">
        <span v-if="variant === 'A'" class="sm-cap" aria-hidden="true">Style</span>
        <span v-if="variant === 'C'" class="sm-k" aria-hidden="true">Style</span>
        <div class="sm-stepper">
            <button v-if="variant !== 'B'" type="button" class="sm-arr" :class="{ 'hw-cap hw-cap-sm': variant === 'A' }" aria-label="Previous style" @click="step(-1)">◂</button>
            <button ref="nameBtn" type="button" class="sm-name" :class="{ 'hw-cap': variant === 'B' }" :aria-label="`Style: ${current.name}`" aria-haspopup="listbox"
                :aria-expanded="open ? 'true' : 'false'" :title="variant === 'B' ? 'The style Roll a song rolls in' : `Style: ${current.name}`" @click="toggle">
                <span v-if="variant === 'B'" class="sm-tab" aria-hidden="true">▾</span>
                <span v-else class="sm-val">{{ current.short }}</span>
            </button>
            <button v-if="variant !== 'B'" type="button" class="sm-arr" :class="{ 'hw-cap hw-cap-sm': variant === 'A' }" aria-label="Next style" @click="step(1)">▸</button>
            <div v-if="open" ref="list" class="sm-list" role="listbox" aria-label="Style">
                <button v-for="s in all" :key="s.id" type="button" role="option" class="sm-item" :class="{ on: s.id === modelValue }"
                    :aria-selected="s.id === modelValue ? 'true' : 'false'" @click="choose(s.id)">{{ s.name }}</button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { STYLES } from '../lib/styles/styles';

const props = defineProps<{ variant: 'A' | 'B' | 'C'; modelValue: string; up?: boolean; big?: boolean }>();
const emit = defineEmits<{ 'update:modelValue': [id: string] }>();
const all = [{ id: 'any', name: 'Any', short: 'Any' }, ...STYLES.map((s) => ({ id: s.id, name: s.name, short: s.short }))];
const current = computed(() => all.find((s) => s.id === props.modelValue) ?? all[0]);
function choose(id: string) { open.value = false; emit('update:modelValue', id); }
function step(d: number) {
    const i = all.findIndex((s) => s.id === props.modelValue);
    choose(all[(i + d + all.length) % all.length].id);
}
const open = ref(false);
const root = ref<HTMLElement | null>(null);
const list = ref<HTMLElement | null>(null);
function toggle() {
    open.value = !open.value;
    if (open.value) nextTick(() => list.value?.querySelector<HTMLElement>('.sm-item.on')?.focus({ preventScroll: true }));
}
const onDown = (e: PointerEvent) => { if (root.value && !root.value.contains(e.target as Node)) open.value = false; };
watch(open, (on) => (on ? document.addEventListener('pointerdown', onDown) : document.removeEventListener('pointerdown', onDown)));
onBeforeUnmount(() => document.removeEventListener('pointerdown', onDown));
</script>

<style scoped>
.sm {
    --lcd-bg: #0c1118;
    --lcd-ink: #cfe0ff;
    position: relative;
    display: inline-flex;
    align-items: center;
    flex: none;
}
.theme-analog .sm { --lcd-bg: #160f05; --lcd-ink: #ffcf8a; }
.theme-sunrise .sm { --lcd-bg: var(--pt-panel, #fffaf0); --lcd-ink: var(--pt-text, #3b2a55); }
.theme-sunrise .sm .sm-name { box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--pt-btn-border, #c9b8e8), transparent 30%); }
@media (max-width: 599.98px) { .sm-A:not(.big) .sm-name { width: 66px; } }

.sm-stepper { position: relative; display: inline-flex; align-items: center; gap: 3px; }
.sm-name {
    height: 22px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0 6px;
    border: 0;
    border-radius: 5px;
    background: var(--lcd-bg);
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.07), inset 0 1px 5px rgb(0 0 0 / 0.7);
    color: var(--lcd-ink);
    font: 700 10.5px Cousine, ui-monospace, monospace;
    letter-spacing: .06em;
    text-transform: uppercase;
    white-space: nowrap;
    cursor: pointer;
}
.sm-arr { width: 20px; height: 22px; padding: 0; font-size: 10px; line-height: 1; }

/* A: a column the keys' height: "Style" over the stepper */
.sm-A { flex-direction: column; justify-content: center; gap: 5px; padding: 0 2px; }
.sm-A .sm-name { width: 80px; }
.sm-A .sm-arr { width: 18px; }
.sm-cap { font: 700 9px Cousine, ui-monospace, monospace; letter-spacing: .1em; text-transform: uppercase; color: var(--pt-text-dim, #b9a8d8); }
.sm-A.big .sm-name { height: 26px; width: 96px; font-size: 12px; }
.sm-A.big .sm-arr { height: 26px; width: 24px; }

/* B: a tab joined to the key's right edge */
.sm-B { align-self: stretch; }
.sm-B .sm-stepper, .sm-B .sm-name { height: 100%; }
.sm-B .sm-name {
    width: 26px; padding: 0; margin-left: -4px; border-radius: 10px; font-size: 13px; color: #e9e3f2;
    background: linear-gradient(#3a3842, #2a2831 60%, #24222a);
    box-shadow: 0 5px 0 #121016, 0 6px 10px rgb(0 0 0 / .45), inset 0 1px 0 rgb(255 255 255 / .12), inset 0 0 0 1.5px hsl(var(--pt-accent) 78% 58% / .55);
}
.sm-B .sm-name:active { translate: 0 3px; box-shadow: 0 2px 0 #121016, inset 0 0 0 1.5px hsl(var(--pt-accent) 78% 58% / .55); }
.sm-B.big .sm-name { width: 34px; border-radius: 14px; background: var(--pv-key-bg, #fff); color: inherit; box-shadow: inset 0 0 0 2px hsl(var(--pt-accent, 330) 70% 60% / .7), 0 3px 0 rgb(0 0 0 / .15); }
.sm-tab { pointer-events: none; }

/* C: in the display, as its other words */
.sm-C { gap: 6px; margin-left: auto; margin-right: 22px; }
.sm-k { font: 700 9px Cousine, ui-monospace, monospace; letter-spacing: .1em; text-transform: uppercase; color: var(--sd-dim, #7f8aa6); }
.sm-C .sm-arr { border: 0; background: none; color: var(--sd-dim, #7f8aa6); cursor: pointer; width: 14px; }
.sm-C .sm-arr:hover { color: var(--lcd-ink); }
.sm-C .sm-name { background: none; box-shadow: none; padding: 0 2px; height: 18px; font-size: 11px; color: var(--sd-ink, #cfe0ff); }

.sm-list {
    position: absolute;
    left: 0;
    top: calc(100% + 4px);
    z-index: 60;
    min-width: 200px;
    display: flex;
    flex-direction: column;
    padding: 4px;
    border-radius: 8px;
    background: var(--lcd-bg);
    box-shadow: 0 0 0 1px hsl(var(--pt-accent, 300) 80% 65% / 0.6), 0 10px 24px rgb(0 0 0 / 0.6);
}
.up .sm-list { top: auto; bottom: calc(100% + 4px); }
.sm-B .sm-list { left: auto; right: 0; }
.sm-item {
    padding: 5px 8px;
    border: 0;
    border-radius: 5px;
    background: none;
    color: var(--lcd-ink);
    font: 700 10.5px Cousine, ui-monospace, monospace;
    letter-spacing: .06em;
    text-transform: uppercase;
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
}
.sm-item:hover { background: rgb(255 255 255 / .08); }
.sm-item.on { color: var(--hw-led, #5dffb0); }
</style>
