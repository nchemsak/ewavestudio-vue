<!-- components/WaveButton.vue -->
<template>
    <button class="wave-btn hw-cap" type="button" role="radio" :class="[{ 'is-active': checked, 'is-disabled': disabled }]"
        :aria-checked="checked ? 'true' : 'false'" :aria-label="label"
        @click="!disabled && $emit('update:modelValue', value)"
        @keydown.space.prevent="!disabled && $emit('update:modelValue', value)"
        @keydown.enter.prevent="!disabled && $emit('update:modelValue', value)">
        <!-- A tick box: Random may pick this wave (item 50: a tiny dice until then, but it doesn't
             roll, it chooses, so it doesn't look like one) -->
        <span v-if="showDice" class="mix-tick" :class="{ on: randomIncluded }" role="switch"
            :aria-checked="randomIncluded ? 'true' : 'false'" :aria-label="`${label || value} in Random`" :title="diceTip" tabindex="0"
            @click.stop.prevent="toggleDice" @keydown.space.stop.prevent="onDiceKey"
            @keydown.enter.stop.prevent="onDiceKey">
            <svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="6 12.5 10.5 17 18 8" /></svg>
        </span>

        <!-- (--one: the shape's colour in the Flat theme, _flat.scss) -->
        <svg class="wave-svg" viewBox="0 0 100 100" aria-hidden="true" :style="{ '--one': colors[0] === '#fff' ? colors[1] : colors[0] }">
            <defs>
                <linearGradient :id="gid" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" :stop-color="colors[0]" />
                    <stop offset="55%" :stop-color="colors[1]" />
                    <stop offset="100%" :stop-color="colors[2]" />
                </linearGradient>
            </defs>

            <!-- The LFO visualizer (Pulse tile, LFO target Pulse): the widest the LFO takes the bar,
                 as a faint ghost; the bar itself then widens and narrows with the LFO -->
            <path v-if="pulseGhost" :d="pulseGhost" class="lfo-ghost" />
            <component :is="shapeTag" v-bind="shapeAttrs" :fill="`url(#${gid})`" />
            <component :is="shapeTag" v-bind="shapeAttrs" fill="none" stroke="white" stroke-opacity="0.15"
                stroke-width="1.2" />
        </svg>

        <span class="wave-label">{{ label }}</span>
    </button>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
    modelValue: String,
    value: { type: String, required: true }, // a wave from src/audio/waves.ts
    label: { type: String, default: '' },
    disabled: Boolean,
    palette: {
        type: Array,
        default: () => ['#ff7eb3', '#ffd06b', '#7bd0ff'],
    },
    showDice: { type: Boolean, default: true },
    randomIncluded: { type: Boolean, default: true },
    // Pulse tile: the width (%), drawn as the bar's width
    pulseWidth: { type: Number, default: 50 },
    // Pulse tile: what the LFO is doing (src/lib/lfoVisual.ts, LfoView): `pulseWidth` is the
    // width it has the pulse at now, `pulseRange` the narrowest and widest it plays
    lfoView: { type: Object, default: null },
});

const emit = defineEmits(['update:modelValue', 'toggle-random']);

const checked = computed(() => props.modelValue === props.value);
const colors = computed(() =>
    props.palette.length >= 3 ? props.palette : ['#aef', '#fda', '#fea'],
);

const uid = Math.random().toString(36).slice(2);
const gid = `grad-${uid}`;

// The Pulse tile's bar: its left and right edges for a width (%)
function barEdges(widthPct) {
    const bw = Math.max(6, Math.min(70, (76 * widthPct) / 100));
    return { a: (50 - bw / 2).toFixed(1), b: (50 + bw / 2).toFixed(1) };
}
const pulseGhost = computed(() => {
    const r = props.value === 'pulse' ? props.lfoView?.pulseRange : null;
    if (!r) return '';
    const { a, b } = barEdges(r[1]);
    return `M${a} 74 V16 H${b} V74 Z`;
});

const shapeTag = computed(() => {
    switch (props.value) {
        case 'square':
            return 'rect';
        case 'triangle':
            return 'polygon';
        case 'sawtooth':
            return 'polygon';
        case 'sine':
            return 'circle';
        case 'pulse':
        case 'organ':
        case 'hollow':
            return 'path';
        case 'glass':
            return 'polygon';
        default:
            return 'rect';
    }
});

const shapeAttrs = computed(() => {
    switch (props.value) {
        case 'square':
            return { x: 18, y: 18, width: 64, height: 64, rx: 0 };
        case 'triangle':
            return { points: '50,14 88,86 12,86' };
        case 'sawtooth':
            return { points: '16,84 84,84 16,16' };
        case 'sine':
            return { cx: 50, cy: 50, r: 32 };
        // Pulse: a bar on a baseline, as wide as the pulse's width (share of the cycle spent high)
        case 'pulse': {
            const { a, b } = barEdges(props.lfoView?.pulseWidth ?? props.pulseWidth);
            return { d: `M12 84 V74 H${a} V16 H${b} V74 H88 V84 Z` };
        }
        // Organ: three drawbars
        case 'organ':
            return { d: 'M18 84 V44 H34 V84 Z M42 84 V16 H58 V84 Z M66 84 V56 H82 V84 Z' };
        // Hollow: a ring
        case 'hollow':
            return { d: 'M50 16 A34 34 0 1 1 49.9 16 Z M50 36 A14 14 0 1 0 50.1 36 Z', 'fill-rule': 'evenodd' };
        // Glass: a diamond
        case 'glass':
            return { points: '50,12 86,50 50,88 14,50' };
        default:
            return { x: 20, y: 20, width: 60, height: 60, rx: 12 };
    }
});

const diceTip = computed(() =>
    props.randomIncluded
        ? `Exclude ${props.label || props.value} from Random`
        : `Include ${props.label || props.value} in Random`,
);

function toggleDice() {
    emit('toggle-random', props.value, !props.randomIncluded);
}

function onDiceKey(e) {
    if (e.key === ' ' || e.key === 'Enter') {
        toggleDice();
    }
}
</script>

<style scoped>
/* The LFO's widest pulse, behind the bar (amber, like the LFO's dot on the Cutoff knob) */
.lfo-ghost {
    fill: rgb(255 197 61 / 0.18);
    stroke: var(--lfo-mod, #ffc53d);
    stroke-width: 1.2;
    stroke-dasharray: 3 2;
}

.wave-btn {
    --tile-1: var(--pt-tile-1, var(--pt-surface-1));
    --tile-2: var(--pt-tile-2, var(--pt-surface-2));
    position: relative;
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    width: var(--w, 100px);
    padding: 6px 6px 6px;
    border-radius: 14px;

    /* The look is the shared cap's (_hardware.scss) */
    border: 1px solid transparent;
}

.wave-svg {
    display: block;
    width: 72px;
    height: 72px;
}

.wave-label {
    font-size: .72rem;
    letter-spacing: .08em;
    opacity: .9;
    user-select: none;
}

/* The tick box (item 50), in the tile's top-right corner: lit in the LEDs' colour (PR 93: the
   accent is for what makes something) while Random may pick the wave */
.mix-tick {
    position: absolute;
    top: 7px;
    right: 7px;
    width: 16px;
    height: 16px;
    border-radius: 4px;
    background: color-mix(in oklab, var(--pt-surface-2), transparent 10%);
    border: 1px solid color-mix(in oklab, var(--pt-btn-border), transparent 55%);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 2px 8px rgb(0 0 0 / .25);
}

/* All eight are ticked in a new project, so a tick says little: it shows over its tile, over Random
   and with the keyboard on it (item 85), faint on a touch screen. A wave taken out keeps its empty box
   in sight. */
.mix-tick.on {
    opacity: 0;
    transition: opacity 0.12s;
}

.wave-btn:hover .mix-tick.on,
.mix-tick.on:focus-visible {
    opacity: 1;
}

@media (hover: none) {
    .mix-tick.on { opacity: 0.45; }
}

.mix-tick svg {
    width: 14px;
    height: 14px;
}

.mix-tick polyline {
    fill: none;
    stroke: var(--hw-led, #5dffb0);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: 0;
}

.mix-tick.on {
    background: color-mix(in oklab, var(--hw-led), transparent 88%);
    border-color: color-mix(in oklab, var(--hw-led), transparent 50%);
}

.mix-tick.on polyline {
    opacity: 1;
}

.mix-tick:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 2px;
}
</style>
