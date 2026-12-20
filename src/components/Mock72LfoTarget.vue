<!-- Item 72's mockups (no PR): what the LFO moves, shown moving (6e). a, a box with the target's
     name and its knob, a dot riding the knob's swing; b, a fader at the LFO screen's right edge, its
     thumb where the target is now; c, the target's own small screen (the filter's curve, a note
     bending, the level's bar, the pulse's width, FM's ripples). Reads `lfoView` (30 times a
     second while something plays), like the Full view's indicators. -->
<template>
    <div class="m72-lt" :class="`m72-lt-${look}`" aria-hidden="true">
        <template v-if="look === 'a'">
            <span class="m72-lt-cap">Moves</span>
            <b class="m72-lt-name">{{ info.name }}</b>
            <svg class="m72-lt-knob" viewBox="0 0 100 100">
                <path :d="arc(0, 1)" class="trk" />
                <path v-if="range" :d="arc(range[0], range[1])" class="swing" />
                <line :x1="pt(setting, 30).x" :y1="pt(setting, 30).y" :x2="pt(setting, 14).x" :y2="pt(setting, 14).y" class="tick" />
                <circle cx="50" cy="50" r="27" class="cap" />
                <line :x1="pt(setting, 24).x" :y1="pt(setting, 24).y" :x2="pt(setting, 12).x" :y2="pt(setting, 12).y" class="ptr" />
                <circle :cx="pt(now, 40).x" :cy="pt(now, 40).y" r="6" class="dot" />
            </svg>
            <span class="m72-lt-val">{{ info.knob }} {{ info.text(nowRaw) }}</span>
        </template>
        <template v-else-if="look === 'b'">
            <span class="m72-lt-name">{{ info.name }}</span>
            <span class="m72-lt-track">
                <i v-if="range" class="swing" :style="{ bottom: `${range[0] * 100}%`, top: `${(1 - range[1]) * 100}%` }"></i>
                <i class="set" :style="{ bottom: `${setting * 100}%` }"></i>
                <i class="thumb" :style="{ bottom: `${now * 100}%` }"></i>
            </span>
            <span class="m72-lt-val">{{ info.text(nowRaw) }}</span>
        </template>
        <template v-else>
            <span class="m72-lt-cap">{{ info.name }}, moved by the LFO</span>
            <svg class="m72-lt-scr" viewBox="0 0 160 80" preserveAspectRatio="none">
                <template v-if="target === 'filter'">
                    <path :d="`M0 30 L${8 + now * 136} 30 Q${18 + now * 136} 30 ${30 + now * 136} 76 L160 76 L160 80 L0 80 Z`" class="fill" />
                    <path :d="`M0 30 L${8 + now * 136} 30 Q${18 + now * 136} 30 ${30 + now * 136} 76`" class="line" />
                </template>
                <template v-else-if="target === 'pitch'">
                    <line x1="0" x2="160" y1="40" y2="40" class="mid" />
                    <path :d="`M8 40 C 50 40, 70 ${40 - (now - 0.5) * 64}, 152 ${40 - (now - 0.5) * 64}`" class="line" />
                </template>
                <template v-else-if="target === 'amp'">
                    <rect x="60" :y="76 - now * 68" width="40" :height="now * 68" class="fill" />
                    <rect x="60" y="8" width="40" height="68" class="frame" />
                </template>
                <template v-else-if="target === 'pwm'">
                    <path :d="pulsePath" class="line" />
                </template>
                <template v-else>
                    <path :d="fmPath" class="line" />
                </template>
            </svg>
            <span class="m72-lt-val">{{ info.knob }} {{ info.text(nowRaw) }}</span>
        </template>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { LfoView } from '../lib/lfoVisual';

const props = defineProps<{
    look: 'a' | 'b' | 'c';
    target: string;
    lfoView: LfoView;
    cutoff: number;     // the Synth's Cutoff (Hz)
    volume: number;     // 0..1
    pulseWidth: number; // %
    fmAmount: number;
}>();

const hz = (x: number) => (x >= 1000 ? `${(x / 1000).toFixed(1)} kHz` : `${Math.round(x)} Hz`);
const L = Math.log(100);
const fromHz = (x: number) => Math.min(1, Math.max(0, Math.log(Math.max(100, x) / 100) / L));

type Info = { name: string; knob: string; text: (v: number) => string; norm: (v: number) => number };
const INFO: Record<string, Info> = {
    filter: { name: 'Filter', knob: 'Cutoff', text: hz, norm: fromHz },
    pitch: { name: 'Pitch', knob: 'Bend', text: (v) => `${v >= 0 ? '+' : ''}${Math.round(v * 12)} st`, norm: (v) => (v + 1) / 2 },
    pwm: { name: 'Pulse', knob: 'Width', text: (v) => `${Math.round(v)}%`, norm: (v) => v / 50 },
    amp: { name: 'Level', knob: 'Volume', text: (v) => `${Math.round(v * 100)}%`, norm: (v) => v },
    fm: { name: 'FM', knob: 'Amount', text: (v) => v.toFixed(1), norm: (v) => Math.min(1, v / 10) },
};
const info = computed(() => INFO[props.target] ?? INFO.filter);

// The setting the user left, the value the LFO has it at now, the whole swing
const settingRaw = computed(() => ({ filter: props.cutoff, pitch: 0, pwm: props.pulseWidth, amp: props.volume, fm: props.fmAmount }[props.target] ?? props.cutoff));
const v = props.lfoView;
const nowRaw = computed(() => ({ filter: v.cutoff, pitch: v.bend, pwm: v.pulseWidth, amp: v.level, fm: v.fmAmount }[props.target] ?? null) ?? settingRaw.value);
const rangeRaw = computed<[number, number] | null>(() => {
    if (props.target === 'pitch') return v.bendRange ? [-v.bendRange, v.bendRange] : null;
    return ({ filter: v.cutoffRange, pwm: v.pulseRange, amp: v.levelRange, fm: v.fmAmountRange }[props.target] ?? null) as [number, number] | null;
});
const setting = computed(() => info.value.norm(settingRaw.value));
const now = computed(() => Math.min(1, Math.max(0, info.value.norm(nowRaw.value))));
const range = computed(() => (rangeRaw.value ? [info.value.norm(rangeRaw.value[0]), info.value.norm(rangeRaw.value[1])].sort((a, b) => a - b) : null));

// A knob's turn: 270°, from the bottom left round to the bottom right
const ang = (t: number) => ((135 + t * 270) * Math.PI) / 180;
const pt = (t: number, r: number) => ({ x: 50 + Math.cos(ang(t)) * r, y: 50 + Math.sin(ang(t)) * r });
function arc(a: number, b: number) {
    const p = pt(a, 40), q = pt(b, 40);
    return `M${p.x} ${p.y} A40 40 0 ${(b - a) * 270 > 180 ? 1 : 0} 1 ${q.x} ${q.y}`;
}
const pulsePath = computed(() => {
    const w = 8 + now.value * 30; let d = 'M0 70';
    for (let x = 0; x < 160; x += 40) d += ` L${x} 10 L${x + w} 10 L${x + w} 70 L${x + 40} 70`;
    return d;
});
const fmPath = computed(() => {
    let d = '';
    for (let x = 0; x <= 160; x += 2) {
        const y = 40 + Math.sin(x / 10) * 22 + Math.sin(x / 2.2) * now.value * 12;
        d += `${x ? ' L' : 'M'}${x} ${y.toFixed(1)}`;
    }
    return d;
});
</script>

<style scoped>
.m72-lt { --amb: #e08a00; color: var(--c-text, var(--pt-text)); font-family: Cousine, ui-monospace, monospace; }
.m72-lt-cap { font-size: 10px; letter-spacing: .12em; text-transform: uppercase; color: var(--c-muted, var(--pt-muted)); }
.m72-lt-name { font-size: 20px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--amb); }
.m72-lt-val { font-size: 12px; font-variant-numeric: tabular-nums; }
/* a: a box under Rate and Depth */
.m72-lt-a { display: grid; justify-items: center; gap: 2px; padding: 10px 12px; border-radius: 12px; background: color-mix(in oklch, var(--amb) 12%, var(--c-key, #fff)); box-shadow: inset 0 0 0 1.5px color-mix(in oklch, var(--amb) 55%, transparent); }
.m72-lt-knob { width: 96px; height: 96px; }
.m72-lt-knob .trk { fill: none; stroke: color-mix(in oklch, currentColor 18%, transparent); stroke-width: 6; stroke-linecap: round; }
.m72-lt-knob .swing { fill: none; stroke: var(--amb); stroke-width: 6; stroke-linecap: round; opacity: .55; }
.m72-lt-knob .cap { fill: var(--c-key, #fff); stroke: color-mix(in oklch, currentColor 22%, transparent); stroke-width: 1.5; }
.m72-lt-knob .ptr, .m72-lt-knob .tick { stroke: currentColor; stroke-width: 3; stroke-linecap: round; }
.m72-lt-knob .tick { stroke-width: 2; opacity: .5; }
.m72-lt-knob .dot { fill: var(--amb); stroke: #fff; stroke-width: 2; }
/* b: a fader along the screen's right edge */
.m72-lt-b { position: absolute; top: 22px; right: 8px; bottom: 14px; width: 64px; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; justify-items: center; gap: 4px; z-index: 2; }
.m72-lt-b .m72-lt-name { font-size: 12px; }
.m72-lt-track { position: relative; width: 14px; border-radius: 7px; background: color-mix(in oklch, currentColor 12%, transparent); box-shadow: inset 0 0 0 1px color-mix(in oklch, currentColor 25%, transparent); }
.m72-lt-track i { position: absolute; left: -1px; right: -1px; }
.m72-lt-track .swing { border-radius: 7px; background: color-mix(in oklch, var(--amb) 45%, transparent); }
.m72-lt-track .set { height: 2px; left: -6px; right: -6px; background: currentColor; transform: translateY(1px); }
.m72-lt-track .thumb { height: 20px; left: -9px; right: -9px; transform: translateY(10px); border-radius: 6px; background: var(--amb); box-shadow: 0 2px 0 rgb(0 0 0 / .25), inset 0 1px 0 rgb(255 255 255 / .5); }
/* c: the target's own small screen */
.m72-lt-c { display: grid; gap: 4px; justify-items: center; }
.m72-lt-scr { width: 200px; height: 96px; border-radius: 10px; background: var(--scr-bg, #120a24); box-shadow: inset 0 0 0 1.5px color-mix(in oklch, currentColor 20%, transparent); }
.m72-lt-scr .line { fill: none; stroke: var(--amb); stroke-width: 3; vector-effect: non-scaling-stroke; }
.m72-lt-scr .fill { fill: color-mix(in oklch, var(--amb) 35%, transparent); }
.m72-lt-scr .mid { stroke: color-mix(in oklch, currentColor 25%, transparent); stroke-dasharray: 3 3; vector-effect: non-scaling-stroke; }
.m72-lt-scr .frame { fill: none; stroke: color-mix(in oklch, currentColor 30%, transparent); vector-effect: non-scaling-stroke; }
</style>
