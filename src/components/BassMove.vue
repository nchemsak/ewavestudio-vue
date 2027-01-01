<!-- src/components/BassMove.vue -->
<!-- Bass's Move (the plan's item 105): how fast what moves in Churn, Growl and Wobble swings open and
     shut (Speed, a stepper whose window opens the list), and how far (Depth). In the knobs' card, or
     under the screen where that has no room (the phone's Sound page): BassSound.vue. Dim, but there,
     while Saw or Square plays, which don't move. -->
<template>
    <div class="bs-kgroup bm" :class="{ still: sound.move.value === 'off' }" role="group" aria-label="Bass move"
        :title="sound.move.value === 'off' ? 'Move: for Churn, Growl and Wobble' : undefined">
        <span class="bs-kcap">Move</span>
        <div class="bm-row">
            <div ref="root" class="bm-speed" role="group" aria-label="Move speed">
                <span class="bm-cap" aria-hidden="true">Speed</span>
                <span class="bm-step">
                    <button type="button" class="hw-cap hw-cap-sm bm-arr" aria-label="Slower" @click="step(-1)">◂</button>
                    <button type="button" class="bm-win" :aria-label="`Move speed: ${SPEED_NAMES[speed]}`" aria-haspopup="listbox"
                        :aria-expanded="open ? 'true' : 'false'" :title="SPEED_TIPS[speed]" @click="open = !open">{{ SPEED_NAMES[speed] }}</button>
                    <button type="button" class="hw-cap hw-cap-sm bm-arr" aria-label="Faster" @click="step(1)">▸</button>
                </span>
                <div v-if="open" ref="list" class="bm-list" role="listbox" aria-label="Move speed">
                    <button v-for="s in MOVE_SPEEDS" :key="s" type="button" role="option" class="bm-item" :class="{ on: s === speed }"
                        :aria-selected="s === speed ? 'true' : 'false'" :title="SPEED_TIPS[s]" @click="choose(s)">{{ SPEED_NAMES[s] }}</button>
                </div>
            </div>
            <div class="bs-kcell">
                <Knob midi-id="bass.moveDepth" v-model="sound.moveDepth.value" label="Depth" aria-label="Move depth" :value-text="pct"
                    :min="0" :max="1" :step="0.01" size="small" :useThemeArc="true" />
                <span class="bs-kval">{{ pct }}</span>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import Knob from './Knob.vue';
import { useLayer } from '../composables/useLayer';
import { MOVE_SPEEDS, type MoveSpeed } from '../audio/bassMove';
import type { BassSettings } from '../lib/machines/bass';
import { SPEED_NAMES, SPEED_TIPS } from '../lib/bassTiles';

const props = defineProps<{ sound: BassSettings }>();
const speed = computed(() => props.sound.moveSpeed.value);
const pct = computed(() => `${Math.round(props.sound.moveDepth.value * 100)}%`);

// The list: a click elsewhere or Esc closes it; ↑ ↓ move through it
const open = ref(false);
const root = ref<HTMLElement | null>(null);
const list = ref<HTMLElement | null>(null);
function close() { open.value = false; }
function choose(s: MoveSpeed) {
    close();
    props.sound.moveSpeed.value = s;
}
function step(d: number) { choose(MOVE_SPEEDS[(MOVE_SPEEDS.indexOf(speed.value) + d + MOVE_SPEEDS.length) % MOVE_SPEEDS.length]!); }
function onDown(e: PointerEvent) {
    if (root.value && !root.value.contains(e.target as Node)) close();
}
watch(open, (on) => (on ? document.addEventListener('pointerdown', onDown) : document.removeEventListener('pointerdown', onDown)));
onBeforeUnmount(() => document.removeEventListener('pointerdown', onDown));
useLayer(open, () => list.value, close, { list: true });
</script>

<style scoped>
.bm {
    --lcd-bg: #0c1118;
    --lcd-ink: #cfe0ff;
}

.theme-analog .bm {
    --lcd-bg: #160f05;
    --lcd-ink: #ffcf8a;
}

.bm.still .bm-row {
    opacity: .5;
}

.bs-kcap {
    font: 700 10px/10px var(--pt-font);
    letter-spacing: .1em;
    text-transform: uppercase;
    color: var(--pt-text-dim, #b9a8d8);
}

.bm-row {
    display: grid;
    grid-template-columns: 2fr 1fr;
    align-items: center;
    justify-items: center;
}

.bm-speed {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
}

.bm-cap {
    font: 500 11px/11px var(--pt-font);
    color: var(--pt-text, #fff);
}

.bm-step {
    display: flex;
    gap: 3px;
}

.bm-arr {
    width: var(--bm-arr, 22px);
    height: var(--bm-h, 24px);
    padding: 0;
    font-size: 10px;
    line-height: 1;
}

.bm-win {
    width: var(--bm-win, 66px);
    height: var(--bm-h, 24px);
    padding: 0;
    border: 0;
    border-radius: 5px;
    background: var(--lcd-bg);
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .07), inset 0 1px 5px rgb(0 0 0 / .7);
    color: var(--lcd-ink);
    font: 700 11px var(--pt-font);
    white-space: nowrap;
    cursor: pointer;
}

.bm-win:hover,
.bm-win[aria-expanded="true"] {
    box-shadow: inset 0 0 0 1px hsl(var(--pt-accent) 80% 65% / .55), inset 0 1px 5px rgb(0 0 0 / .7);
}

.bm-win:focus-visible,
.bm-item:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 1px;
}

/* Two across, over the window: the card ends just under it */
.bm-list {
    position: absolute;
    bottom: calc(100% + 2px);
    left: 50%;
    z-index: 40;
    display: grid;
    grid-template-columns: 1fr 1fr;
    transform: translateX(-50%);
    padding: 4px;
    border-radius: 8px;
    background: var(--lcd-bg);
    box-shadow: 0 0 0 1px hsl(var(--pt-accent) 80% 65% / .6), 0 10px 24px rgb(0 0 0 / .6);
}

.bm-item {
    min-height: var(--bm-h, 24px);
    padding: 4px 9px;
    border: 0;
    border-radius: 5px;
    background: none;
    color: var(--lcd-ink);
    font: 700 11px var(--pt-font);
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
}

.bm-item:hover { background: rgb(255 255 255 / .08); }
.bm-item.on { color: var(--hw-led, #5dffb0); }

.bs-kcell {
    display: flex;
    flex-direction: column;
    align-items: center;
}

.bs-kval {
    font: 700 10px/10px var(--pt-font);
    color: var(--pt-text, #fff);
    opacity: .8;
    margin-top: 2px;
}
</style>
