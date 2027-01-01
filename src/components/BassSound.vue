<!-- src/components/BassSound.vue -->
<!-- The Bass machine's Sound section (the plan's item 4; option K of four rounds of mockups):
     its sounds as tiles (Saw, Square, and item 105's Churn, Growl and Wobble, which move) and the Sub
     knob under them, one big screen drawing a note of the sound (the wave, its level's envelope
     dashed, the cutoff falling back in pink; one that moves: how open it is instead, over a bar or
     two, and its Sub, in the Sub knob's blue: bassView.ts), and the knobs on a card of their own, Filter (Cutoff, Reso, Env), Note
     (Decay, Accent, Slide) and Move (BassMove.vue: Speed, Depth), each with its value under it. The effects pedals beside them are the Rhythm
     machine's (DrumSequencer's Pedals). Grid areas: osc, big, knobs. -->
<template>
    <div class="bass-sound" :class="{ compact }">
        <div class="pt-card bs-card bs-osc" style="grid-area: osc">
            <div class="bs-tiles" role="radiogroup" aria-label="Bass wave">
                <button v-for="t in BASS_TILES" :key="t.id" type="button" class="bs-tile hw-cap" role="radio"
                    :class="{ 'hw-down': tile === t.id }" :aria-checked="tile === t.id ? 'true' : 'false'" :aria-label="t.name" :title="t.tip"
                    @click="choose(t.id)">
                    <svg viewBox="0 0 60 30" aria-hidden="true"><path :d="t.icon" :class="{ fine: t.fine }" /></svg>
                    <span><i class="bs-led" :class="{ lit: tile === t.id }"></i>{{ t.name }}</span>
                </button>
                <div class="bs-tile bs-subtile">
                    <svg viewBox="0 0 60 30" aria-hidden="true"><path :d="SUB_ICON" /></svg>
                    <div class="bs-kcell">
                        <Knob midi-id="bass.sub" v-model="sound.sub.value" label="Sub" :value-text="pct(sound.sub.value)"
                            :min="0" :max="1" :step="0.01" size="small" :useThemeArc="true" />
                        <span class="bs-kval">{{ pct(sound.sub.value) }}</span>
                    </div>
                </div>
            </div>
        </div>

        <div class="pt-card bs-card bs-big" style="grid-area: big">
            <!-- A click plays the note it draws (only while stopped: DrumSequencer's auditionBass) -->
            <button type="button" class="bs-screen" :aria-label="`Hear ${noteName}`" :title="`Click to hear ${noteName}`" @click="emit('preview')">
                <svg viewBox="0 0 400 150" preserveAspectRatio="none" aria-hidden="true">
                    <path v-if="paths.sub" :d="paths.sub" class="bs-sub" />
                    <path :d="paths.env" class="bs-env" />
                    <path :d="paths.wave" class="bs-wave" />
                    <path :d="paths.cut" class="bs-cutline" />
                </svg>
                <span class="bs-read">{{ waveName }}<span v-if="sound.sub.value > 0" :class="{ 'bs-blue': moving }"> + SUB</span> · {{ noteName }}</span>
                <span v-if="moving" class="bs-read r"><b class="cut">— HOW OPEN, {{ sound.moveSpeed.value === 'mix' ? 'MIXED SPEEDS' : `SPEED ${SPEED_NAMES[sound.moveSpeed.value].toUpperCase()}` }}</b></span>
                <span v-else class="bs-read r"><b class="cut">— CUTOFF {{ hzText(sound.cutoff.value) }}, ENV +{{ sound.envAmount.value.toFixed(1) }} OCT</b> · <b>- - LEVEL, DECAY {{ Math.round(sound.decayMs.value) }} MS</b></span>
            </button>
            <BassMove v-if="moveUnder" :sound="sound" />
        </div>

        <!-- The knobs written out one by one: MIDI learn's ids must each be on one knob in the source -->
        <div class="pt-card bs-card bs-knobcard" style="grid-area: knobs">
            <div class="bs-kgroup" role="group" aria-label="Bass filter">
                <span class="bs-kcap">Filter</span>
                <div class="bs-kgrid">
                    <div class="bs-kcell">
                        <Knob midi-id="bass.cutoff" v-model="sound.cutoff.value" label="Cutoff" :value-text="`${Math.round(sound.cutoff.value)} Hz`"
                            :min="40" :max="4000" :step="1" taper="log" :size="compact ? 'small' : 'medium'" :useThemeArc="true" />
                        <span class="bs-kval">{{ Math.round(sound.cutoff.value) }} Hz</span>
                    </div>
                    <div class="bs-kcell">
                        <Knob midi-id="bass.resonance" v-model="sound.resonance.value" label="Reso" :value-text="pct(sound.resonance.value)"
                            :min="0" :max="1" :step="0.01" :size="compact ? 'small' : 'medium'" :useThemeArc="true" />
                        <span class="bs-kval">{{ pct(sound.resonance.value) }}</span>
                    </div>
                    <div class="bs-kcell">
                        <Knob midi-id="bass.envAmount" v-model="sound.envAmount.value" label="Env" :value-text="`+${sound.envAmount.value.toFixed(1)} octaves`"
                            :min="0" :max="5" :step="0.1" :size="compact ? 'small' : 'medium'" :useThemeArc="true" />
                        <span class="bs-kval">+{{ sound.envAmount.value.toFixed(1) }} oct</span>
                    </div>
                </div>
            </div>
            <div class="bs-kgroup" role="group" aria-label="Bass note">
                <span class="bs-kcap">Note</span>
                <div class="bs-kgrid">
                    <div class="bs-kcell">
                        <Knob midi-id="bass.decay" v-model="sound.decayMs.value" label="Decay" :value-text="`${Math.round(sound.decayMs.value)} ms`"
                            :min="30" :max="2000" :step="1" taper="log" :size="compact ? 'small' : 'medium'" :useThemeArc="true" />
                        <span class="bs-kval">{{ Math.round(sound.decayMs.value) }} ms</span>
                    </div>
                    <div class="bs-kcell">
                        <Knob midi-id="bass.accent" v-model="sound.accent.value" label="Accent" :value-text="pct(sound.accent.value)"
                            :min="0" :max="1" :step="0.01" :size="compact ? 'small' : 'medium'" :useThemeArc="true" />
                        <span class="bs-kval">{{ pct(sound.accent.value) }}</span>
                    </div>
                    <div class="bs-kcell">
                        <Knob midi-id="bass.slide" v-model="sound.slideMs.value" label="Slide" :value-text="`${Math.round(sound.slideMs.value)} ms`"
                            :min="10" :max="400" :step="1" taper="log" :size="compact ? 'small' : 'medium'" :useThemeArc="true" />
                        <span class="bs-kval">{{ Math.round(sound.slideMs.value) }} ms</span>
                    </div>
                </div>
            </div>
            <BassMove v-if="!moveUnder" :sound="sound" />
            <!-- Phone mode's Mix group (the rail's row, which the phone has no room for) -->
            <slot name="mix" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import Knob from './Knob.vue';
import BassMove from './BassMove.vue';
import type { BassSettings } from '../lib/machines/bass';
import { bassVoice } from '../lib/machines/bass';
import { ampAt, envOctAt, moveView, noteSamples, viewSeconds } from '../lib/bassView';
import { BASS_TILES, bassTile, SPEED_NAMES, SUB_ICON, tileSets, type BassTile } from '../lib/bassTiles';

const props = defineProps<{
    sound: BassSettings;
    compact?: boolean; // phone mode's Sound page (PR 118): smaller knobs, a shorter screen
    moveUnder?: boolean; // Move under the screen (the phone, whose knobs' column is full)
    noteHz: number;   // the note drawn (the lane's first note, or the key's root)
    noteName: string;
}>();
const emit = defineEmits<{ (e: 'preview'): void }>();

const tile = computed(() => bassTile({ wave: props.sound.wave.value, move: props.sound.move.value }));
const moving = computed(() => props.sound.move.value !== 'off');
function choose(id: BassTile) {
    const to = tileSets(id);
    props.sound.wave.value = to.wave;
    props.sound.move.value = to.move;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const hzText = (hz: number) => (hz >= 1000 ? `${(hz / 1000).toFixed(1)} KHZ` : `${Math.round(hz)} HZ`);
const waveName = computed(() => tile.value.toUpperCase());

// The picture, redrawn as the sound changes
const paths = computed(() => {
    const v = bassVoice(props.sound);
    const W = 400, H = 150, N = 600;
    // One that moves: its wave, and how open it is, from the foot (shut) to the top
    if (moving.value) {
        const m = moveView(v, 1200), line = (ys: number[]) => ys.map((y, i) => `${i ? 'L' : 'M'}${((i / (ys.length - 1)) * W).toFixed(1)} ${y.toFixed(1)}`).join(' ');
        const sub = m.sub.length ? line(m.sub.map((x) => H / 2 - x * H * 0.42)) : '';
        return { wave: line(m.wave.map((x) => H / 2 - x * H * 0.36)), env: '', cut: line(m.open.map((x) => H * 0.9 - x * H * 0.76)), sub };
    }
    const secs = viewSeconds(v);
    const S = noteSamples(v, N, props.noteHz);
    const wave = S.map((x, i) => `${i ? 'L' : 'M'}${((i / (N - 1)) * W).toFixed(1)} ${(H / 2 - x * H * 0.42).toFixed(1)}`).join(' ');
    const top: string[] = [], bot: string[] = [], cut: string[] = [];
    const maxOct = Math.max(1, v.envAmount + 2);
    for (let i = 0; i <= 80; i++) {
        const t = (i / 80) * secs, x = ((i / 80) * W).toFixed(1), a = ampAt(v, t) * H * 0.45;
        top.push(`${i ? 'L' : 'M'}${x} ${(H / 2 - a).toFixed(1)}`);
        bot.push(`${i ? 'L' : 'M'}${x} ${(H / 2 + a).toFixed(1)}`);
        // The cutoff on a log axis, 40 Hz at the foot to 40 Hz × 2^(Env + 2 + the cutoff's octaves) at the top
        const oct = Math.log2(v.cutoff / 40) + envOctAt(v, t);
        cut.push(`${i ? 'L' : 'M'}${x} ${(H * 0.92 - (oct / (Math.log2(4000 / 40) + maxOct)) * H * 0.84).toFixed(1)}`);
    }
    return { wave, env: `${top.join(' ')} ${bot.join(' ')}`, cut: cut.join(' '), sub: '' };
});
</script>

<style scoped>
.bass-sound {
    display: contents;
}

.bs-card {
    display: flex;
    min-width: 0;
    gap: 12px;
}

.bs-osc {
    flex-direction: column;
    justify-content: center;
}

/* Two across, Sub the sixth */
.bs-tiles {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-auto-rows: minmax(0, 1fr);
    gap: 9px;
    height: 100%;
}

.bs-tile {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 6px 4px;
    border-radius: 10px;
    min-width: 0;
    min-height: 0;
}

.bs-tile svg {
    width: 52px;
    height: 26px;
    flex: none;
}

.bs-tile path {
    fill: none;
    stroke: #ff9ad5;
    stroke-width: 3;
    stroke-linejoin: round;
}

.bs-tile path.fine {
    stroke-width: 2;
}

.bs-tile > span {
    font: 700 11px var(--pt-font);
    text-transform: uppercase;
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--cap-ink, #fff);
}

.bs-tile.hw-down {
    box-shadow: 0 0 0 2px var(--hw-led, #5dffb0);
}

.bs-subtile {
    flex-direction: row;
    gap: 8px;
    background: color-mix(in oklab, var(--pt-inset) 70%, transparent);
    border: 1px dashed rgba(255, 255, 255, .14);
}

.bs-tile.bs-subtile > svg {
    width: 30px;
    height: 15px;
}

.bs-subtile path {
    stroke: #79d9ff;
}

.bs-led {
    display: inline-block;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--hw-led-off, #2c3a33);
    box-shadow: inset 0 1px 1px rgba(0, 0, 0, .5);
}

.bs-led.lit {
    background: var(--hw-led, #5dffb0);
    box-shadow: 0 0 6px var(--hw-led, #5dffb0);
}

.bs-big {
    flex-direction: column;
}

.bs-screen {
    display: block;
    width: 100%;
    padding: 0;
    border: 0;
    text-align: left;
    cursor: pointer;
    --sp-bg: #0c1118;
    --sp-ink: #cfe0ff;
    --bs-cut: #ff7eb3;
    position: relative;
    flex: 1 1 auto;
    min-width: 0;
    min-height: 170px;
    border-radius: 6px;
    background: var(--sp-bg);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .07), inset 0 2px 10px rgba(0, 0, 0, .6);
    overflow: hidden;
}

.theme-analog .bs-screen {
    --sp-bg: #160f05;
    --sp-ink: #ffcf8a;
}

.theme-synthwave .bs-screen {
    --sp-bg: #2a0f52;
    --sp-ink: #e8dcff;
}

.bs-screen svg {
    position: absolute;
    inset: 22px 0 6px;
    width: 100%;
    height: calc(100% - 28px);
}

.bs-wave {
    fill: none;
    stroke: var(--sp-ink);
    stroke-width: 1.2;
    opacity: .9;
    vector-effect: non-scaling-stroke;
}

/* Sub under a sound that moves (item 115): behind it, in the colour of the picture beside its knob */
.bs-sub {
    fill: color-mix(in oklab, var(--bs-sub, #79d9ff), transparent 82%);
    stroke: var(--bs-sub, #79d9ff);
    stroke-width: 1.4;
    vector-effect: non-scaling-stroke;
}

.bs-blue {
    color: var(--bs-sub, #79d9ff);
}

.bs-env {
    fill: none;
    stroke: var(--sp-ink);
    stroke-width: 1;
    stroke-dasharray: 3 4;
    opacity: .6;
    vector-effect: non-scaling-stroke;
}

.bs-cutline {
    fill: none;
    stroke: var(--bs-cut);
    stroke-width: 2.2;
    vector-effect: non-scaling-stroke;
}

.bs-read {
    position: absolute;
    top: 5px;
    left: 8px;
    font: 700 10px/10px var(--pt-font);
    letter-spacing: .02em;
    color: var(--sp-ink);
    white-space: nowrap;
}

.bs-read.r {
    left: auto;
    right: 8px;
}

.bs-read b {
    opacity: .75;
}

.bs-read b.cut {
    color: var(--bs-cut);
    opacity: 1;
}

.bs-knobcard {
    flex-direction: column;
    justify-content: center;
    gap: 14px;
}

.bs-kgroup {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.bs-kcap {
    font: 700 10px/10px var(--pt-font);
    letter-spacing: .1em;
    text-transform: uppercase;
    color: var(--pt-text-dim, #b9a8d8);
}

.bs-kgrid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    justify-items: center;
    gap: 4px;
}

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

/* Phone mode (PR 118): one row, the tiles two across, a shorter screen with Move under it, smaller knobs */
.compact .bs-screen {
    min-height: 0;
}

.compact .bs-knobcard {
    flex-direction: column;
    gap: 4px;
}

.compact .bs-card {
    padding: 8px;
    gap: 6px;
}

/* Compact wins over the one-column rules below (a phone is under 720 px wide) */
.bass-sound.compact .bs-tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 5px;
}

.bass-sound.compact .bs-tile {
    flex-direction: column;
    gap: 3px;
    padding: 2px;
}

.bass-sound.compact .bs-tile svg {
    width: 34px;
    height: 18px;
}

.bass-sound.compact .bs-tile > span {
    font-size: 10px;
    text-transform: none;
}

/* (the ring shows which; no room for its light too) */
.bass-sound.compact .bs-tile .bs-led,
.bass-sound.compact .bs-subtile svg {
    display: none;
}

.bass-sound.compact .bs-subtile .bs-kcell {
    transform: scale(0.85);
}

/* (10 px once it's scaled) */
.bass-sound.compact .bs-subtile .bs-kcell :is(.bs-kval, :deep(.knob-label)) {
    font-size: 11.8px;
}

.bass-sound.compact .bs-subtile .bs-kval {
    line-height: 10px;
}

.bass-sound.compact .bs-osc {
    padding: 6px;
    overflow: hidden;
}

.bass-sound.compact .bs-read.r {
    display: none;
}

.bass-sound.compact .bs-knobcard {
    flex-direction: column !important;
    justify-content: center;
}

/* Move on the phone: in a row under the screen */
.bass-sound.compact .bs-big :deep(.bm) {
    flex: none;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
}

.bass-sound.compact .bs-big :deep(.bm .bm-row) {
    flex: 1;
    grid-template-columns: 1fr auto;
}

.bass-sound.compact .bs-big :deep(.bm .bm-cap) {
    display: none;
}

.bass-sound.compact .bs-big :deep(.bm) {
    --bm-arr: 30px;
    --bm-h: 34px;
}

/* From 1200 px the three groups in one card's height: their knobs a little smaller and closer */
@media (min-width: 1200px) {
    .bass-sound:not(.compact) .bs-knobcard {
        justify-content: space-between;
        gap: 4px;
    }

    .bass-sound:not(.compact) .bs-knobcard :deep(.knob-wrapper) {
        width: 46px;
    }
}

/* Under 1200 px the knob card has the row: Filter, Note and Move side by side */
@media (max-width: 1199.98px) {
    .bs-knobcard {
        flex-direction: row;
        justify-content: space-evenly;
    }

    .bs-kgroup {
        flex: 1 1 0;
    }
}

/* One column (under 720 px): the tiles three across, a shorter screen, the groups one over the other */
@media (max-width: 719.98px) {
    .bs-tiles {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        grid-auto-rows: 72px;
    }

    .bs-screen {
        min-height: 130px;
    }

    .bs-read.r {
        display: none;
    }

    .bs-knobcard {
        flex-direction: column;
    }
}
</style>
