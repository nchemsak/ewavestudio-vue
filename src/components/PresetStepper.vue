<!-- src/components/PresetStepper.vue -->
<!-- MOCKUP (item 50, ?mock50): a machine's Sound or Pattern presets as the app's stepper
     (◂ name ▸, the name opening the list, as the Melody Maker's Scale and the phone's), its dice
     beside it, in the header of the section it changes. `inner`: the caption inside the name's
     screen (as the phone's), else before the stepper. -->
<template>
    <div ref="root" class="ps" :class="{ inner, compact }" role="group" :aria-label="`${kindWord} presets · ${machine}`">
        <span v-if="caption && !inner" class="ps-cap" aria-hidden="true">{{ caption }}</span>
        <div class="ps-stepper">
            <button type="button" class="hw-cap hw-cap-sm ps-arr" :aria-label="`Previous ${kind}`" @click="step(-1)">◂</button>
            <button type="button" class="ps-name" :aria-label="`${kindWord}: ${name}`" aria-haspopup="listbox"
                :aria-expanded="open ? 'true' : 'false'" @click="open = !open">
                <span v-if="inner" class="ps-in" aria-hidden="true">{{ kindWord }}</span>
                <span class="ps-val">{{ name }}</span>
            </button>
            <button type="button" class="hw-cap hw-cap-sm ps-arr" :aria-label="`Next ${kind}`" @click="step(1)">▸</button>
            <div v-if="open" class="ps-list" role="listbox" :aria-label="`${kindWord} presets`">
                <button v-for="p in presets" :key="p.id" type="button" role="option" class="ps-item" :class="{ on: p.id === active }"
                    :aria-selected="p.id === active" :title="p.description" @click.stop="choose(p.id)">{{ p.label }}</button>
            </div>
        </div>
        <button type="button" class="ps-dice" :aria-label="`Random ${machine} ${kind}`" :title="`Roll a ${kind} (Ctrl+Z goes back)`"
            @click="roll"><DiceFace :size="diceSize" :rolls="rolls" /></button>
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import DiceFace from './DiceFace.vue';

const props = withDefaults(defineProps<{
    kind: 'sound' | 'pattern';
    machine: string;
    presets: ReadonlyArray<{ id: string; label: string; description: string }>;
    active: string | null;
    caption?: string;
    inner?: boolean;
    compact?: boolean;
    diceSize?: number;
}>(), { caption: '', inner: false, compact: false, diceSize: 24 });

const emit = defineEmits<{ (e: 'choose', id: string): void; (e: 'random'): void }>();

const kindWord = computed(() => (props.kind === 'sound' ? 'Sound' : 'Pattern'));
const rolled = ref(false);
const last = ref<string | null>(null);
const name = computed(() => {
    const p = props.presets.find((x) => x.id === props.active);
    if (p) return p.label;
    return rolled.value ? 'Rolled' : '—';
});

const open = ref(false);
const rolls = ref(0);
function choose(id: string) {
    open.value = false;
    rolled.value = false;
    last.value = id;
    emit('choose', id);
}
function step(d: number) {
    const ids = props.presets.map((p) => p.id);
    const at = ids.indexOf(props.active ?? last.value ?? '');
    const i = at < 0 ? (d > 0 ? 0 : ids.length - 1) : (at + d + ids.length) % ids.length;
    choose(ids[i]);
}
function roll() {
    open.value = false;
    rolled.value = true;
    rolls.value++;
    emit('random');
}

const root = ref<HTMLElement | null>(null);
function onDown(e: PointerEvent) {
    if (open.value && root.value && !root.value.contains(e.target as Node)) open.value = false;
}
onMounted(() => document.addEventListener('pointerdown', onDown));
onBeforeUnmount(() => document.removeEventListener('pointerdown', onDown));
</script>

<style scoped>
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

.ps-name {
    width: 84px;
    height: 22px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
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

.inner .ps-name {
    width: 132px;
    justify-content: space-between;
}

.ps-in {
    font-size: 8.5px;
    opacity: .6;
}

.compact .ps-name { width: 92px; }
.compact.inner .ps-name { width: 132px; }

/* A narrower header (under 1280 px): no caption, the name alone */
@media (max-width: 1279.98px) {
    .ps-cap,
    .ps-in { display: none; }
    .inner .ps-name { width: 84px; justify-content: center; }
}

/* The narrowest tablets (640–800 px): the name alone, which opens the list */
@media (min-width: 640.02px) and (max-width: 799.98px) {
    .ps-arr { display: none; }
    .ps-list { left: 0; min-width: 100%; }
}

/* A tablet held upright: the screen just wide enough for the longest name (8 letters) */
@media (max-width: 899.98px) {
    .ps-name,
    .inner .ps-name { width: 72px; padding: 0 4px; justify-content: center; }
    .ps-in { display: none; }
}

.ps-name:hover,
.ps-name[aria-expanded="true"] {
    box-shadow: inset 0 0 0 1px hsl(var(--pt-accent) 80% 65% / .55), inset 0 1px 5px rgb(0 0 0 / 0.7);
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
    background: #0c1118;
    box-shadow: 0 0 0 1px hsl(var(--pt-accent) 80% 65% / 0.6), 0 10px 24px rgb(0 0 0 / 0.6);
}

.ps-item {
    padding: 5px 8px;
    border: 0;
    border-radius: 5px;
    background: none;
    color: #cfe0ff;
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
</style>
