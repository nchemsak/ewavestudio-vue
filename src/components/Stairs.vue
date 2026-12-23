<!-- src/components/Stairs.vue -->
<!-- The Simple view's levels (the plan's item 80, look A of three mockups, the maintainer's note
     1): ten bars rising, lit up to the level; a tap on one sets it (the third, 30 %), a drag slides
     along them, left of the first silence; under them, unseen, a slider for the keys and screen
     readers: the arrows a stair up or down, Home and End. The rack's instruments (PhoneLayout.vue)
     and the ambient sounds (AmbienceStrip.vue). `--stair-on` is a lit one's colour. -->
<template>
    <div class="pv-stairs" @pointerdown="down" @pointermove="move" @pointerup="drag = false" @pointercancel="drag = false">
        <span class="pv-stair-row" aria-hidden="true"><i v-for="k in STAIRS" :key="k" :class="{ lit: level >= (k - 0.5) / STAIRS }"
            :style="{ height: `${30 + 70 * (k - 1) / (STAIRS - 1)}%` }"></i></span>
        <input type="range" min="0" max="1" step="0.01" :value="level" :aria-label="label" :aria-valuetext="`${Math.round(level * 100)}%`"
            @keydown="onKey" @input="emit('level', +($event.target as HTMLInputElement).value)" />
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{ level: number; label: string }>();
const emit = defineEmits<{ (e: 'level', v: number): void }>();

const STAIRS = 10;
let drag = false;
function stairAt(e: PointerEvent) {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const f = (e.clientX - r.left) / Math.max(1, r.width);
    return Math.min(1, Math.max(0, Math.ceil(f * STAIRS - 1e-6) / STAIRS));
}
function down(e: PointerEvent) {
    if (e.button !== 0) return;
    e.preventDefault();
    drag = true;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    emit('level', stairAt(e));
}
function move(e: PointerEvent) {
    if (drag) emit('level', stairAt(e));
}
function onKey(e: KeyboardEvent) {
    const now = props.level;
    const up = ['ArrowRight', 'ArrowUp', 'PageUp'].includes(e.key);
    const lower = ['ArrowLeft', 'ArrowDown', 'PageDown'].includes(e.key);
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? 1
        : up ? (Math.floor(now * STAIRS + 1e-6) + 1) / STAIRS : lower ? (Math.ceil(now * STAIRS - 1e-6) - 1) / STAIRS : null;
    if (to == null) return;
    e.preventDefault();
    emit('level', Math.min(1, Math.max(0, to)));
}
</script>

<style scoped>
/* A finger's height (in Sunrise, on a card already in the instrument's colour, a deeper shade:
   _sunrise.scss's --mc-deep); a muted instrument's grey */
.pv-stairs {
    position: relative;
    height: var(--touch);
    cursor: pointer;
    touch-action: none;
    border-radius: var(--r-1);
    --stair-on: var(--mc-deep, var(--mc));
}
.pv-stair-row { position: absolute; inset: 4px 2px; display: flex; align-items: flex-end; gap: 4px; pointer-events: none; }
.pv-stair-row i { flex: 1; border-radius: 4px 4px 2px 2px; background: var(--stair-off, oklch(100% 0 0 / .14)); }
.pv-stair-row i.lit { background: var(--stair-on); box-shadow: 0 0 6px color-mix(in oklch, var(--stair-on) 55%, transparent), inset 0 -3px 0 rgb(0 0 0 / .18); }
.pv-mcard.muted .pv-stair-row { filter: grayscale(.8); opacity: .55; }
.pv-stairs input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; pointer-events: none; }
.pv-stairs:focus-within { outline: 2px solid var(--c-led); outline-offset: 2px; }
</style>
