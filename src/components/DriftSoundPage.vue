<!-- src/components/DriftSoundPage.vue -->
<!-- The Drift machine's Sound page in phone mode (part 3) and in the Play view (item 51): the
     swarm's screen (each held note of the bar the plates edit, its voices as lines, faded in over
     Attack and out over Release: src/lib/driftView.ts; a click plays the chord while stopped)
     over one row of knobs: Swarm (Voices, Drift, Wave), Tone (Filter, Spread: the X/Y pad is on
     another page), In bars (Attack, Release), the Play view's Chord, and the page's Mix (a
     slot). Until item 52 it was DriftSound.vue's `compact`; the desktop's Sound section is now
     built from the Synth's cards' parts there. Grid areas: swarm, knobs. -->
<template>
    <div class="drift-sound compact">
        <div class="pt-card df-card df-swarmcard" style="grid-area: swarm">
            <!-- A click plays the chord it draws (only while stopped: DrumSequencer's previewDrift) -->
            <button type="button" class="df-screen" :aria-label="chord ? `Hear ${chord}` : 'Nothing held in this bar'"
                :title="chord ? `Click to hear bar ${bar + 1}: ${chord}` : `Bar ${bar + 1} holds nothing: touch a plate`" @click="emit('preview')">
                <svg :viewBox="`0 0 ${VIEW_W} ${VIEW_H}`" preserveAspectRatio="none" aria-hidden="true">
                    <defs>
                        <linearGradient :id="fadeId" x1="0" x2="1" y1="0" y2="0">
                            <stop offset="0" stop-color="#fff" stop-opacity="0.05" />
                            <stop :offset="stops.inEnd" stop-color="#fff" stop-opacity="1" />
                            <stop :offset="stops.outStart" stop-color="#fff" stop-opacity="1" />
                            <stop offset="1" stop-color="#fff" stop-opacity="0.05" />
                        </linearGradient>
                        <mask :id="maskId"><rect x="0" y="0" :width="VIEW_W" :height="VIEW_H" :fill="`url(#${fadeId})`" /></mask>
                    </defs>
                    <g :mask="`url(#${maskId})`">
                        <path v-for="(l, i) in lines" :key="i" :d="l.d" class="df-line" :style="{ stroke: `hsl(${l.hue} var(--df-sat, 85%) var(--df-lit, 70%))`, strokeDasharray: dash }" />
                    </g>
                    <path :d="env" class="df-env" />
                </svg>
                <span class="df-read">{{ guitar ? `GUITAR · ${guitar.label.toUpperCase()}` : `SWARM · ${drift.voices} VOICES A NOTE` }} · BAR {{ bar + 1 }}{{ chord ? ` · ${chord}` : '' }}</span>
                <span v-if="!chord" class="df-empty">Touch a plate to hold a note</span>
                <span class="df-read r"><b>- - ATTACK {{ barsText(drift.attack).toUpperCase() }}, RELEASE {{ barsText(drift.release).toUpperCase() }}</b></span>
            </button>
        </div>

        <!-- No midi-id on these knobs: each is on the desktop's (DriftSound.vue), and phone mode
             and the Play view take no links (PhoneLayout's noMidiLearn) -->
        <div class="pt-card df-card df-knobcard" style="grid-area: knobs">
            <div class="df-kgroup" role="group" aria-label="Drift swarm">
                <span class="df-kcap">Swarm</span>
                <div class="df-kgrid">
                    <div class="df-kcell">
                        <Knob v-model="drift.voices" label="Voices" :value-text="guitar ? 'A guitar: each string is doubled' : `${drift.voices} voices`" :disabled="!!guitar"
                            :min="3" :max="7" :step="1" size="small" :useThemeArc="true" />
                        <span class="df-kval">{{ guitar ? '–' : drift.voices }}</span>
                    </div>
                    <div class="df-kcell">
                        <Knob v-model="drift.drift" label="Drift" :value-text="pct(drift.drift)"
                            :min="0" :max="1" :step="0.01" size="small" :useThemeArc="true" />
                        <span class="df-kval">{{ pct(drift.drift) }}</span>
                    </div>
                    <div class="df-kcell">
                        <Knob v-model="drift.wave" label="Wave" :value-text="waveText(drift.wave)"
                            :min="0" :max="1" :step="0.01" size="small" :useThemeArc="true" />
                        <span class="df-kval">{{ waveText(drift.wave) }}</span>
                    </div>
                </div>
            </div>
            <!-- The X/Y pad is on the Pads page (phone) or the Mod page (the Play view), so Filter and
                 Spread are knobs here; not in the Play view since item 72 (the maintainer's 6b, way B
                 of three: fewer controls on show), whose Pads page has the X/Y pad as well -->
            <div v-if="!play" class="df-kgroup" role="group" aria-label="Drift tone">
                <span class="df-kcap">Tone</span>
                <div class="df-kgrid two">
                    <div class="df-kcell">
                        <Knob v-model="drift.cutoff" label="Filter" :value-text="hzText(drift.cutoff)"
                            :min="CUT[0]" :max="CUT[1]" :step="1" taper="log" size="small" :useThemeArc="true" />
                        <span class="df-kval">{{ hzText(drift.cutoff) }}</span>
                    </div>
                    <div class="df-kcell">
                        <Knob v-model="drift.spread" label="Spread" :value-text="pct(drift.spread)"
                            :min="0" :max="1" :step="0.01" size="small" :useThemeArc="true" />
                        <span class="df-kval">{{ pct(drift.spread) }}</span>
                    </div>
                </div>
            </div>
            <div class="df-kgroup" role="group" aria-label="Drift fades, in bars">
                <span class="df-kcap">In bars</span>
                <div class="df-kgrid two">
                    <div class="df-kcell">
                        <Knob v-model="drift.attack" label="Attack" :value-text="barsText(drift.attack)"
                            :min="0.25" :max="4" :step="0.25" :detents="[1, 2]" size="small" :useThemeArc="true" />
                        <span class="df-kval">{{ barsText(drift.attack) }}</span>
                    </div>
                    <div class="df-kcell">
                        <Knob v-model="drift.release" label="Release" :value-text="barsText(drift.release)"
                            :min="0.25" :max="4" :step="0.25" :detents="[1, 2]" size="small" :useThemeArc="true" />
                        <span class="df-kval">{{ barsText(drift.release) }}</span>
                    </div>
                </div>
            </div>
            <!-- Chord (Octave and Voicing): the Play view's, not the phone's yet -->
            <div v-if="play" class="df-kgroup df-chord" role="group" aria-label="Drift chord">
                <span class="df-kcap">Chord</span>
                <div class="sp-keys" role="radiogroup" aria-label="Drift octave">
                    <button v-for="o in [-1, 0, 1]" :key="o" type="button" class="sp-key" :class="{ on: drift.octave === o }" role="radio"
                        :aria-checked="drift.octave === o" :aria-label="o === 0 ? 'Octave as the plates' : `Octave ${o > 0 ? 'up' : 'down'}`"
                        :title="o === 0 ? 'The chord where the plates are' : `The chord an octave ${o > 0 ? 'up' : 'down'}`"
                        @click="drift.octave = o">{{ o > 0 ? '+1' : o < 0 ? '−1' : '0' }}</button>
                </div>
                <div class="sp-keys" role="radiogroup" aria-label="Drift voicing">
                    <button v-for="v in DRIFT_VOICINGS" :key="v" type="button" class="sp-key" :class="{ on: drift.voicing === v }" role="radio"
                        :aria-checked="drift.voicing === v" :aria-label="VOICING_NAMES[v]" :title="VOICING_TIPS[v]"
                        @click="drift.voicing = v">{{ v === 'lowroot' ? 'Low' : VOICING_NAMES[v] }}</button>
                </div>
            </div>
            <!-- The Mix group (Level, the reverb send, the meter) -->
            <slot name="mix" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import Knob from './Knob.vue';
import { DRIFT_RANGES, DRIFT_VOICINGS, VOICING_NAMES } from '../audio/drift';
import type { Drift } from '../lib/machines/drift';
import { driftGuitar } from '../lib/machines/driftPresets';
import { envelopePath, fadeStops, particleDash, swarmLines, VIEW_H, VIEW_W } from '../lib/driftView';
import { VOICING_TIPS } from './driftTips';

const props = defineProps<{
    drift: Drift;
    notes: { hz: number; hue: number }[]; // the bar's held notes
    bar: number;                          // the bar the plates edit
    chord: string;                        // its chord's name ('' for nothing)
    play?: boolean;                       // the Play view's Sound page: with the Chord group
}>();
const emit = defineEmits<{ (e: 'preview'): void }>();

const CUT = DRIFT_RANGES.cutoff;
const id = useId();
const fadeId = `df-fade-${id}`, maskId = `df-mask-${id}`;

const pct = (x: number) => `${Math.round(x * 100)}%`;
const hzText = (hz: number) => (hz >= 1000 ? `${(hz / 1000).toFixed(1)} kHz` : `${Math.round(hz)} Hz`);
const barsText = (b: number) => (b === 1 ? '1 bar' : b < 1 ? `${b * 4}/4 bar` : `${b} bars`);
const waveText = (w: number) => (w < 0.34 ? 'Soft' : w < 0.67 ? 'Warm' : 'Bright');
// One of the guitars (item 95, src/audio/guitar.ts) plays the chords, not the swarm
const guitar = computed(() => driftGuitar(props.drift));

const lines = computed(() => swarmLines(props.drift, props.notes));
const dash = computed(() => particleDash(props.drift));
const env = computed(() => envelopePath(props.drift));
const stops = computed(() => fadeStops(props.drift));
</script>

<style scoped>
.drift-sound {
    display: contents;
}

/* Phone mode's Sound page (part 3): the swarm's screen over a row of knobs */
.drift-sound.compact {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) auto;
    grid-template-areas: "swarm" "knobs";
    gap: 6px;
    height: 100%;
    min-height: 0;
}

.compact .df-card {
    padding: 6px;
    min-height: 0;
}

.compact .df-screen {
    min-height: 0;
}

.compact .df-knobcard {
    flex-direction: row;
    justify-content: space-evenly;
    align-items: flex-start;
    gap: 8px;
}

/* The smallest phones: the knob groups closer, their values smaller */
@media (max-width: 639.98px) {
    .compact .df-knobcard {
        gap: 2px;
        padding: 4px;
    }

    .compact .df-kgrid {
        gap: 0;
    }
}

.compact .df-kgrid.two {
    grid-template-columns: repeat(2, 1fr);
}

.df-card {
    display: flex;
    flex-direction: column;
    min-width: 0;
    gap: 8px;
}

.df-chord {
    gap: 6px;
    align-self: center;
}

/* The swarm's screen */
.theme-analog .df-screen {
    --sp-bg: #160f05;
    --sp-ink: #ffcf8a;
}

.theme-synthwave .df-screen {
    --sp-bg: #2a0f52;
    --sp-ink: #e8dcff;
}

.df-screen {
    --sp-bg: #0c1118;
    --sp-ink: #cfe0ff;
    position: relative;
    display: block;
    width: 100%;
    flex: 1 1 auto;
    min-height: 170px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    text-align: left;
    cursor: pointer;
    background: var(--sp-bg);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .07), inset 0 2px 10px rgba(0, 0, 0, .6);
    overflow: hidden;
}

.df-screen svg {
    position: absolute;
    inset: 22px 0 22px;
    width: 100%;
    height: calc(100% - 44px);
}

.df-line {
    fill: none;
    stroke-linecap: round;
    stroke-width: 1.1;
    opacity: .8;
    vector-effect: non-scaling-stroke;
}

.df-env {
    fill: none;
    stroke: var(--sp-ink);
    stroke-width: 1;
    stroke-dasharray: 3 4;
    opacity: .55;
    vector-effect: non-scaling-stroke;
}

.df-read {
    position: absolute;
    top: 5px;
    left: 8px;
    font: 700 10px var(--pt-font);
    letter-spacing: .06em;
    color: var(--sp-ink);
    white-space: nowrap;
}

.df-read.r {
    top: auto;
    bottom: 5px;
    left: auto;
    right: 8px;
}

.df-read b {
    opacity: .75;
}

.df-empty {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    font: 700 11px var(--pt-font);
    color: var(--sp-ink);
    opacity: .6;
}

/* The knobs */
.df-knobcard {
    justify-content: center;
    gap: 14px;
}

.df-kgroup {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.df-kcap {
    font: 700 10px var(--pt-font);
    letter-spacing: .1em;
    text-transform: uppercase;
    color: var(--pt-text-dim, #b9a8d8);
}

.df-kgrid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    justify-items: center;
    gap: 4px;
}

.df-kgrid.two {
    grid-template-columns: repeat(3, 1fr);
}

.df-kcell {
    display: flex;
    flex-direction: column;
    align-items: center;
}

.df-kval {
    font: 700 10px var(--pt-font);
    color: var(--pt-text, #fff);
    opacity: .8;
    margin-top: 2px;
}
</style>
