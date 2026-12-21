<!-- What the LFO moves, shown moving: the Play view's LFO page (item 72, note 6e, look A of three
     mockups). A box in the LFO's amber: "Moves" over the target's name, a knob drawn for the
     control it moves, with the swing as an arc round it and a dot riding it, and the value now
     under it. The knob is a picture (the real one is on the Synth's Sound page). Reads `lfoView`
     (30 times a second while something plays), like the Full view's indicators. -->
<template>
    <div class="lfo-moves" :class="{ idle: !range }" role="img" :aria-label="ariaLabel">
        <span class="lm-cap">Moves</span>
        <b class="lm-name">{{ info.name }}</b>
        <svg class="lm-knob" viewBox="0 0 100 100" aria-hidden="true">
            <path :d="arc(0, 1)" class="trk" />
            <path v-if="range" :d="arc(range[0], range[1])" class="swing" />
            <circle cx="50" cy="50" r="27" class="cap" />
            <line :x1="pt(setting, 24).x" :y1="pt(setting, 24).y" :x2="pt(setting, 12).x" :y2="pt(setting, 12).y" class="ptr" />
            <circle v-if="range" :cx="pt(now, 40).x" :cy="pt(now, 40).y" r="6" class="dot" />
        </svg>
        <span class="lm-val">{{ info.knob }} {{ range ? info.text(nowRaw) : idleText }}</span>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { LfoView } from '../lib/lfoVisual';
import { lfoMovesInfo } from '../lib/lfoMoves';

const props = defineProps<{
    target: string;
    lfoView: LfoView;
    enabled: boolean;   // the LFO's switch
    depth: number;      // 0: it moves nothing
    cutoff: number;     // the Synth's Cutoff (Hz)
    volume: number;     // 0..1
    pulseWidth: number; // %
    fmAmount: number;   // the FM card's Amount
}>();

const info = computed(() => lfoMovesInfo(props.target));

// The setting the user left, where the LFO has it now, and the whole swing
const settingRaw = computed(() => ({ filter: props.cutoff, pitch: 0, pwm: props.pulseWidth, amp: props.volume, fm: props.fmAmount }[props.target] ?? props.cutoff));
const v = props.lfoView;
const nowRaw = computed(() => ({ filter: v.cutoff, pitch: v.bend, pwm: v.pulseWidth, amp: v.level, fm: v.fmAmount }[props.target] ?? null) ?? settingRaw.value);
const rangeRaw = computed<[number, number] | null>(() => {
    if (props.target === 'pitch') return v.bendRange ? [-v.bendRange, v.bendRange] : null;
    return ({ filter: v.cutoffRange, pwm: v.pulseRange, amp: v.levelRange, fm: v.fmAmountRange }[props.target] ?? null) as [number, number] | null;
});
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const setting = computed(() => clamp01(info.value.norm(settingRaw.value)));
const now = computed(() => clamp01(info.value.norm(nowRaw.value)));
const range = computed(() => (rangeRaw.value ? [clamp01(info.value.norm(rangeRaw.value[0])), clamp01(info.value.norm(rangeRaw.value[1]))].sort((a, b) => a - b) : null));

// Why nothing swings: the LFO off, at no depth, or its target silent (the lfoView's ranges are
// null then: the filter off, no pulse notes, FM off)
const idleText = computed(() => {
    if (!props.enabled) return 'LFO off';
    if (!(props.depth > 0)) return 'Depth 0';
    return info.value.idle;
});
const ariaLabel = computed(() => `The LFO moves ${info.value.name}`);

// A knob's turn: 270°, from the bottom left round to the bottom right
const ang = (t: number) => ((135 + t * 270) * Math.PI) / 180;
const pt = (t: number, r: number) => ({ x: 50 + Math.cos(ang(t)) * r, y: 50 + Math.sin(ang(t)) * r });
function arc(a: number, b: number) {
    const p = pt(a, 40), q = pt(Math.max(b, a + 0.004), 40);
    return `M${p.x} ${p.y} A40 40 0 ${(b - a) * 270 > 180 ? 1 : 0} 1 ${q.x} ${q.y}`;
}
</script>

<style scoped>
.lfo-moves {
    --amb: #e08a00;
    display: grid; justify-items: center; gap: 2px;
    padding: 10px 14px; border-radius: 12px;
    color: var(--c-text, var(--pt-text));
    background: color-mix(in oklch, var(--amb) 12%, var(--c-key, #fff));
    box-shadow: inset 0 0 0 1.5px color-mix(in oklch, var(--amb) 55%, transparent);
    font-family: Cousine, ui-monospace, monospace;
}
.lm-cap { font-size: 10px; letter-spacing: .12em; text-transform: uppercase; color: var(--c-muted, var(--pt-muted)); }
.lm-name { font-size: 20px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--amb); }
.lm-val { font-size: 12px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.lm-knob { width: 96px; height: 96px; }
.lm-knob .trk { fill: none; stroke: color-mix(in oklch, currentColor 18%, transparent); stroke-width: 6; stroke-linecap: round; }
.lm-knob .swing { fill: none; stroke: var(--amb); stroke-width: 6; stroke-linecap: round; opacity: .55; }
.lm-knob .cap { fill: var(--c-key, #fff); stroke: color-mix(in oklch, currentColor 22%, transparent); stroke-width: 1.5; }
.lm-knob .ptr { stroke: currentColor; stroke-width: 3; stroke-linecap: round; }
.lm-knob .dot { fill: var(--amb); stroke: #fff; stroke-width: 2; }
.idle .lm-name { opacity: .6; }
.idle .lm-val { color: var(--c-muted, var(--pt-muted)); }
/* The Sunrise theme's amber is deeper, to read on paper */
.theme-sunrise .lfo-moves { --amb: #b86a00; }
</style>
