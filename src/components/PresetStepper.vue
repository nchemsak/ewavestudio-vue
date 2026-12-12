<!-- src/components/PresetStepper.vue -->
<!-- A machine's Sound or Pattern presets (item 50), in the header of the section they change: the
     Sound section's and the Step Sequencer's. The app's stepper (◂ name ▸, the name opening the
     list, as the Melody Maker's Scale and the phone's), the die beside it, "Presets" before it
     (from 1280 px). The name is the preset the sound or pattern matches (the lit button of the
     boxes it replaced), "Rolled" after a dice made it (`rolled`, DrumSequencer's: the stepper's
     die or Roll a song), else "—". The arrows step from the preset showing, or from the last
     one picked here. DrumSequencer applies the choice; this only shows them. -->
<template>
    <div ref="root" class="ps" role="group" :aria-label="`${kindWord} presets · ${machine}`">
        <span class="ps-cap" aria-hidden="true">Presets</span>
        <div class="ps-stepper">
            <button type="button" class="hw-cap hw-cap-sm ps-arr" :aria-label="`Previous ${kind}`" @click="step(-1)">◂</button>
            <button ref="nameBtn" type="button" class="ps-name" :aria-label="`${kindWord}: ${spoken}`" aria-haspopup="listbox"
                :aria-expanded="open ? 'true' : 'false'" :title="`${kindWord} presets · ${machine}`" @click="toggle">
                <span class="ps-val">{{ name }}</span>
            </button>
            <button type="button" class="hw-cap hw-cap-sm ps-arr" :aria-label="`Next ${kind}`" @click="step(1)">▸</button>
            <div v-if="open" ref="list" class="ps-list" role="listbox" :aria-label="`${kindWord} presets · ${machine}`" @keydown="onListKey">
                <button v-for="p in presets" :key="p.id" type="button" role="option" class="ps-item" :class="{ on: p.id === active }"
                    :aria-selected="p.id === active ? 'true' : 'false'" :title="p.description" @click="choose(p.id)">{{ p.label }}</button>
            </div>
        </div>
        <button type="button" class="ps-dice" :aria-label="`Random ${machine} ${kind}`" :title="`Roll a ${kind} (Ctrl+Z goes back)`"
            @click="roll"><DiceFace :size="24" :rolls="rolls" :start="kind === 'sound' ? 5 : 3" song /></button>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import DiceFace from './DiceFace.vue';

const props = defineProps<{
    kind: 'sound' | 'pattern';
    machine: string; // as the headers name it: Synth, Bass, Drums, Drift
    presets: ReadonlyArray<{ id: string; label: string; description: string }>;
    active: string | null; // the preset the sound or pattern matches
    rolled?: boolean;      // a dice made what's there
}>();

const emit = defineEmits<{ (e: 'choose', id: string): void; (e: 'random'): void }>();

const kindWord = computed(() => (props.kind === 'sound' ? 'Sound' : 'Pattern'));
const current = computed(() => props.presets.find((p) => p.id === props.active) ?? null);
const name = computed(() => current.value?.label ?? (props.rolled ? 'Rolled' : '—'));
const spoken = computed(() => current.value?.label ?? (props.rolled ? 'rolled' : 'not a preset'));

// The last one picked here: the arrows go on from it once the sound or pattern has changed
const last = ref<string | null>(null);
function choose(id: string) {
    close(open.value);
    last.value = id;
    emit('choose', id);
}
function step(d: number) {
    const ids = props.presets.map((p) => p.id);
    const at = ids.indexOf(props.active ?? last.value ?? '');
    const i = at < 0 ? (d > 0 ? 0 : ids.length - 1) : (at + d + ids.length) % ids.length;
    choose(ids[i]);
}

const rolls = ref(0);
function roll() {
    close();
    rolls.value++;
    emit('random');
}

// The list: a click elsewhere or Esc closes it; ↑ ↓ move through it
const open = ref(false);
const root = ref<HTMLElement | null>(null);
const nameBtn = ref<HTMLButtonElement | null>(null);
const list = ref<HTMLElement | null>(null);
function toggle() {
    if (open.value) { close(); return; }
    open.value = true;
    nextTick(() => {
        const items = [...(list.value?.querySelectorAll<HTMLElement>('.ps-item') ?? [])];
        (items.find((b) => b.classList.contains('on')) ?? items[0])?.focus({ preventScroll: true });
    });
}
function close(refocus = false) {
    if (!open.value) return;
    open.value = false;
    if (refocus) nameBtn.value?.focus({ preventScroll: true });
}
function onListKey(e: KeyboardEvent) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = [...(list.value?.querySelectorAll<HTMLElement>('.ps-item') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
}
function onDown(e: PointerEvent) {
    if (root.value && !root.value.contains(e.target as Node)) close();
}
function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') { e.stopPropagation(); close(true); }
}
watch(open, (on) => {
    if (on) {
        document.addEventListener('pointerdown', onDown);
        window.addEventListener('keydown', onKey, true);
    } else {
        document.removeEventListener('pointerdown', onDown);
        window.removeEventListener('keydown', onKey, true);
    }
});
onBeforeUnmount(() => {
    document.removeEventListener('pointerdown', onDown);
    window.removeEventListener('keydown', onKey, true);
});
</script>

<style scoped>
/* The name's window is the Melody Maker's (an LCD; amber in Analog) */
.ps {
    --lcd-bg: #0c1118;
    --lcd-ink: #cfe0ff;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
}

:global(.theme-analog) .ps {
    --lcd-bg: #160f05;
    --lcd-ink: #ffcf8a;
}

.ps-cap {
    font: 700 9px Cousine, ui-monospace, monospace;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--pt-text-dim, #b9a8d8);
}

.ps-stepper {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 3px;
}

.ps-arr {
    width: 20px;
    height: 22px;
    padding: 0;
    font-size: 10px;
    line-height: 1;
}

/* As wide as the longest name (8 letters) */
.ps-name {
    width: 84px;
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

.ps-name:hover,
.ps-name[aria-expanded="true"] {
    box-shadow: inset 0 0 0 1px hsl(var(--pt-accent) 80% 65% / .55), inset 0 1px 5px rgb(0 0 0 / 0.7);
}

.ps-name:focus-visible,
.ps-item:focus-visible {
    outline: 2px solid hsl(var(--pt-accent) 80% 62%);
    outline-offset: 1px;
}

.ps-list {
    position: absolute;
    left: 23px;
    top: calc(100% + 4px);
    z-index: 40;
    min-width: calc(100% - 46px);
    display: flex;
    flex-direction: column;
    padding: 4px;
    border-radius: 8px;
    background: var(--lcd-bg);
    box-shadow: 0 0 0 1px hsl(var(--pt-accent) 80% 65% / 0.6), 0 10px 24px rgb(0 0 0 / 0.6);
}

.ps-item {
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

.ps-item:hover { background: rgb(255 255 255 / .08); }
.ps-item.on { color: var(--hw-led, #5dffb0); }

/* The die is the button: it sinks a pixel when pressed */
.ps-dice {
    display: inline-flex;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
    border-radius: 7px;
}

.ps-dice:active { transform: translateY(1px); }
.ps-dice:focus-visible { outline: 2px solid hsl(var(--pt-accent) 80% 62%); outline-offset: 2px; }

/* A narrower header (under 1280 px): no caption */
@media (max-width: 1279.98px) {
    .ps-cap { display: none; }
}

/* A tablet held upright: the window just wide enough for the longest name */
@media (max-width: 899.98px) {
    .ps-name { width: 72px; padding: 0 4px; }
}

/* The narrowest tablets (640–800 px): the name alone, which opens the list */
@media (min-width: 640.02px) and (max-width: 799.98px) {
    .ps-arr { display: none; }
    .ps-list { left: 0; min-width: 100%; }
}
</style>
