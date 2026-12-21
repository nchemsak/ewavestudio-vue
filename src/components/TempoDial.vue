<!-- The tempo's dial (item 72, note 17, way B of three mockups): the Simple view's and phone mode's
     tempo number tapped opens it. Common tempos round a dial, each named for its style (note 17's
     list: src/lib/tempoKeys.ts); a tap on one sets it, a finger on the dial turns it, and the
     needle shows the tempo. Tap is the Full view's TAP (four taps on the beat). PhoneLayout puts a
     scrim under it, as under its other sheets. -->
<template>
    <div class="tempo-dial" role="dialog" aria-label="Tempo">
        <div class="td-head">
            <span class="td-cap">Tempo</span>
            <b class="td-now">{{ tempo }} BPM</b>
            <button type="button" class="td-tap" :class="{ counting: tapCount > 0 && tapCount < 4 }"
                :aria-label="tapLabel" :title="tapLabel"
                @pointerdown.prevent="emit('tap')" @keydown.enter.prevent="emit('tap')" @keydown.space.prevent="emit('tap')">Tap</button>
            <button ref="closeKey" type="button" class="td-x" aria-label="Close" @click="emit('close')">✕</button>
        </div>
        <div ref="face" class="td-face" @pointerdown="turnStart" @pointermove="turn" @pointerup="turnEnd" @pointercancel="turnEnd">
            <svg viewBox="-130 -130 260 260" aria-hidden="true">
                <line v-for="b in ticks" :key="b" :x1="dialPoint(b, 84).x" :y1="dialPoint(b, 84).y"
                    :x2="dialPoint(b, 90).x" :y2="dialPoint(b, 90).y" class="td-tick" />
                <line v-for="t in COMMON_TEMPOS" :key="t.bpm" :x1="dialPoint(t.bpm, 82).x" :y1="dialPoint(t.bpm, 82).y"
                    :x2="dialPoint(t.bpm, 95).x" :y2="dialPoint(t.bpm, 95).y" class="td-mark-line" :class="{ on: t.bpm === tempo }" />
                <circle r="76" class="td-cap-face" />
                <line :x1="dialPoint(tempo, 10).x" :y1="dialPoint(tempo, 10).y" :x2="dialPoint(tempo, 64).x" :y2="dialPoint(tempo, 64).y" class="td-needle" />
                <circle r="8" class="td-hub" />
            </svg>
            <button v-for="t in COMMON_TEMPOS" :key="t.bpm" type="button" class="td-mark" :class="{ on: t.bpm === tempo }"
                :style="markAt(t.bpm)" :aria-label="`${t.bpm} BPM, ${t.name}`" :aria-pressed="t.bpm === tempo"
                :title="t.name" @click="emit('update:tempo', t.bpm)">{{ t.bpm }}</button>
            <span class="td-read" aria-hidden="true"><b>{{ tempo }}</b><small>{{ tempoName(tempo) ?? 'BPM' }}</small></span>
        </div>
        <p class="td-hint">Tap a tempo or turn the dial. Hold − or + to run, or drag the number up or down.</p>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { COMMON_TEMPOS, tempoName, dialPoint, dialTempo, DIAL_LO, DIAL_HI } from '../lib/tempoKeys';

const props = defineProps<{ tempo: number; tapLabel: string; tapCount: number }>();
const emit = defineEmits<{ (e: 'update:tempo', v: number): void; (e: 'tap'): void; (e: 'close'): void }>();

// A small tick every 10 BPM between the named ones
const ticks = Array.from({ length: (DIAL_HI - DIAL_LO) / 10 + 1 }, (_, i) => DIAL_LO + i * 10);

// The marks' numbers round the face: the face is 260 units across, the numbers at 112
const markAt = (bpm: number) => {
    const p = dialPoint(bpm, 112);
    return { left: `${50 + (p.x / 260) * 100}%`, top: `${50 + (p.y / 260) * 100}%` };
};

// Turning: where the finger is round the face's centre sets the tempo; within a BPM of a named
// tempo it lands on it
const face = ref<HTMLElement | null>(null);
let turning: number | null = null;
function tempoAt(e: PointerEvent): number | null {
    const r = face.value?.getBoundingClientRect();
    if (!r) return null;
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < r.width * 0.06) return null; // the hub: no direction
    const bpm = dialTempo((Math.atan2(dy, dx) * 180) / Math.PI);
    if (bpm == null) return null;
    const near = COMMON_TEMPOS.find((t) => Math.abs(t.bpm - bpm) <= 1);
    return near ? near.bpm : bpm;
}
function turnStart(e: PointerEvent) {
    if (e.button !== 0 || (e.target as Element).closest('.td-mark')) return;
    face.value?.setPointerCapture?.(e.pointerId);
    turning = e.pointerId;
    turn(e);
}
function turn(e: PointerEvent) {
    if (turning !== e.pointerId) return;
    const bpm = tempoAt(e);
    if (bpm != null && bpm !== props.tempo) emit('update:tempo', bpm);
}
function turnEnd() {
    turning = null;
}

// The keyboard lands in the sheet; Esc closes it wherever the focus is (a finger on the dial
// leaves it on the page)
const closeKey = ref<HTMLButtonElement | null>(null);
const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    emit('close');
};
onMounted(() => {
    closeKey.value?.focus({ preventScroll: true });
    window.addEventListener('keydown', onKey);
});
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<style scoped>
.tempo-dial {
    --td-size: 300px;
    /* The Simple view's tokens; phone mode has none, so its own colours */
    --td-led: var(--c-led, var(--hw-led, #5dffb0));
    --td-accent: var(--c-accent, hsl(var(--pt-accent) 78% 58%));
    --td-key: var(--c-key, color-mix(in oklch, var(--pt-panel) 80%, oklch(100% 0 0)));
    position: fixed;
    z-index: 61;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    width: min(560px, calc(100vw - 32px));
    max-height: calc(100vh - 24px);
    display: grid;
    grid-template-rows: auto auto auto;
    justify-items: center;
    gap: 8px;
    padding: 14px 16px 12px;
    border-radius: var(--r-3, 16px);
    background: var(--c-panel, var(--pt-panel));
    color: var(--c-text, var(--pt-text));
    border: 1px solid color-mix(in oklab, var(--c-line, var(--pt-btn-border)), transparent 30%);
    box-shadow: 0 10px 30px rgba(0, 0, 0, .45);
}
/* The Simple view's: over its transport, near the tempo's keys */
.pv .tempo-dial {
    top: auto;
    bottom: 96px;
    transform: translateX(-50%);
    max-height: calc(100vh - 120px);
}
.td-head {
    justify-self: stretch;
    display: flex;
    align-items: center;
    gap: 10px;
}
.td-cap {
    font-size: 10px;
    letter-spacing: .14em;
    text-transform: uppercase;
    color: var(--c-muted, var(--pt-muted));
}
.td-now {
    flex: 1;
    font-size: var(--fs-4, 20px);
    font-variant-numeric: tabular-nums;
}
.td-head button {
    min-width: 44px;
    height: 44px;
    padding: 0 18px;
    border: 0;
    border-radius: var(--r-2, 12px);
    background: var(--td-key);
    color: inherit;
    font: inherit;
    font-weight: 700;
    box-shadow: var(--e-1, 0 2px 0 rgba(0, 0, 0, .3));
    touch-action: manipulation;
}
.td-head button:active { transform: translateY(2px); box-shadow: none; }
.td-head .td-x { padding: 0; }
.td-tap.counting { box-shadow: inset 0 0 0 2px var(--td-led), var(--e-1, 0 2px 0 rgba(0, 0, 0, .3)); }
.td-face {
    position: relative;
    width: var(--td-size);
    height: var(--td-size);
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
}
.td-face svg { width: 100%; height: 100%; display: block; }
.td-tick { stroke: color-mix(in oklch, currentColor 30%, transparent); stroke-width: 2; stroke-linecap: round; }
.td-mark-line { stroke: currentColor; stroke-width: 4; stroke-linecap: round; }
.td-mark-line.on { stroke: var(--td-led); }
.td-cap-face {
    fill: var(--td-key);
    stroke: color-mix(in oklch, currentColor 18%, transparent);
    stroke-width: 1.5;
    filter: drop-shadow(0 3px 4px rgb(0 0 0 / .25));
}
.td-needle { stroke: var(--td-accent); stroke-width: 6; stroke-linecap: round; }
.td-hub { fill: var(--td-accent); }
.td-mark {
    position: absolute;
    transform: translate(-50%, -50%);
    min-width: 44px;
    height: 32px;
    padding: 0 4px;
    border: 0;
    border-radius: 8px;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 15px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    touch-action: manipulation;
}
.td-mark.on { color: var(--td-led); }
.td-mark:active { background: color-mix(in oklch, currentColor 12%, transparent); }
.td-read {
    position: absolute;
    left: 50%;
    top: 63%;
    transform: translate(-50%, -50%);
    display: grid;
    justify-items: center;
    line-height: 1.05;
    pointer-events: none;
}
.td-read b { font-size: 34px; font-variant-numeric: tabular-nums; }
.td-read small {
    font-size: 11px;
    letter-spacing: .1em;
    text-transform: uppercase;
    color: var(--c-muted, var(--pt-muted));
    white-space: nowrap;
}
.td-hint {
    margin: 0;
    font-size: var(--fs-1, 11px);
    color: var(--c-muted, var(--pt-muted));
    text-align: center;
}
/* The Sunrise theme's lit colour, a deeper mint to read on paper */
.theme-sunrise .tempo-dial { --td-led: #0b8a57; }
/* A phone held sideways (or any short screen): the dial at the left, the head and the hint beside it */
@media (max-height: 520px) {
    .tempo-dial {
        --td-size: min(300px, calc(100vh - 48px));
        grid-template-columns: auto minmax(0, 1fr);
        grid-template-rows: auto minmax(0, 1fr);
        align-items: start;
        column-gap: 16px;
        width: min(620px, calc(100vw - 24px));
        padding: 10px 14px;
    }
    .td-face { grid-row: 1 / 3; grid-column: 1; }
    .td-head { grid-column: 2; flex-wrap: wrap; }
    .td-hint { grid-column: 2; text-align: left; align-self: end; }
}
</style>
