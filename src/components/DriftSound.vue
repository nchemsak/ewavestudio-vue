<!-- src/components/DriftSound.vue -->
<!-- The Drift machine's Sound section (item 52, option C of three mockups, built from the
     Synth's cards' parts: a screen with its title and readout, mini knobs beside it, keys under
     it; one knob size). Three cards; the pedals beside them are everyone's (DrumSequencer's
     Pedals), and Drift uses only the reverb (the rail's Pedals is its send).
     - Swarm: one big screen, the swarm's (each held note of the bar the plates edit, its
       voices as lines: src/lib/driftView.ts) and its fades on it: in from the left edge, held,
       out to the right one (item 111, A of two mockups; a ruler of 9 bars until then), dragged
       by the line's two corners, Attack's and Release's; the swarm fades in and out under it. A click
       away from the grips plays the chord, as the screen did before. Six mini knobs beside it
       (Voices, Drift, Attack, Release, Wave, Particle: item 59 put Wave and Particle last),
       Wave ↔ particle's grains under the knobs, and Drops' runs under the screen only while
       Drops is picked.
     - Chord: a keyboard of the voiced notes, named (upright beside the swarm; across under
       720 px), a button that plays the chord; Octave and Voicing under it.
     - Movement: the X/Y pad (Filter across, Spread up) with its two mini knobs, Motion beside
       it, and Pulse's screen (its gate or duck over a bar, as the engines play it) with its keys.
     The phone's and the Play view's Sound page is DriftSoundPage.vue. Grid areas: swarm, chord,
     move. -->
<template>
    <div class="drift-sound">
        <!-- ── Swarm ── -->
        <div class="pt-card df-card df-swarm" style="grid-area: swarm">
            <ShapePad class="df-big" :w="SW" :h="SH"
                :handles="handles" :active="grip" :reach="GRIP_REACH" @start="onGrip" @move="onDrag" @end="grip = ''" @miss="emit('preview')">
                <template #under>
                    <span v-if="!chord" class="df-empty">Touch a plate to hold a note</span>
                    <span class="df-when"><b>{{ inText }}</b><span>Held</span><b>{{ outText }}</b></span>
                    <span class="df-what"><b>{{ guitar ? `Guitar: ${guitar.label}` : 'Swarm' }}</b><span v-for="(part, i) in swarmRead" :key="i">{{ part }}</span></span>
                </template>
                <defs>
                    <linearGradient :id="fadeId" gradientUnits="userSpaceOnUse" x1="0" :x2="SW" y1="0" y2="0">
                        <stop offset="0" stop-color="#fff" stop-opacity="0.08" />
                        <stop :offset="stops.inEnd" stop-color="#fff" stop-opacity="1" />
                        <stop :offset="stops.outStart" stop-color="#fff" stop-opacity="1" />
                        <stop offset="1" stop-color="#fff" stop-opacity="0.08" />
                    </linearGradient>
                    <mask :id="maskId"><rect x="0" y="0" :width="SW" :height="SH" :fill="`url(#${fadeId})`" /></mask>
                </defs>
                <g :mask="`url(#${maskId})`">
                    <path v-for="(l, i) in lines" :key="i" :d="l.d" :transform="`translate(0 ${WORDS})`" class="df-line" :style="{ stroke: `hsl(${l.hue} 85% 70%)`, strokeDasharray: dash }" />
                </g>
                <path :d="fadePath" class="df-envfill" />
                <line v-for="h in handles" :key="h.id" :x1="h.x" :y1="TOP" :x2="h.x" :y2="SH" class="sp-axis" />
                <path :d="fadePath" class="sp-line" />
            </ShapePad>
            <!-- The knobs written out one by one: MIDI learn's ids must each be on one knob in the source -->
            <div class="sp-minis df-minis">
                <div class="sp-mini">
                    <Knob midi-id="drift.voices" v-model="drift.voices" label="Voices" :value-text="guitar ? 'A guitar: each string is doubled' : `${drift.voices} voices`"
                        :disabled="!!guitar"
                        :min="3" :max="7" :step="1" size="mini" hideLabel :useThemeArc="true" />
                    <span>Voices</span>
                </div>
                <div class="sp-mini">
                    <Knob midi-id="drift.drift" v-model="drift.drift" label="Drift" :value-text="pct(drift.drift)"
                        :min="0" :max="1" :step="0.01" size="mini" hideLabel :useThemeArc="true" />
                    <span>Drift</span>
                </div>
                <div class="sp-mini">
                    <Knob midi-id="drift.attack" v-model="drift.attack" label="Attack" :value-text="barsText(drift.attack)"
                        :min="0.25" :max="4" :step="0.25" :detents="[1, 2]" size="mini" hideLabel :useThemeArc="true" />
                    <span>Attack</span>
                </div>
                <div class="sp-mini">
                    <Knob midi-id="drift.release" v-model="drift.release" label="Release" :value-text="barsText(drift.release)"
                        :min="0.25" :max="4" :step="0.25" :detents="[1, 2]" size="mini" hideLabel :useThemeArc="true" />
                    <span>Release</span>
                </div>
                <div class="sp-mini">
                    <Knob midi-id="drift.wave" v-model="drift.wave" label="Wave" :value-text="waveText(drift.wave)"
                        :min="0" :max="1" :step="0.01" size="mini" hideLabel :useThemeArc="true" />
                    <span>Wave</span>
                </div>
                <!-- Wave ↔ particle (the plan's item 36): each voice broken into grains towards Particle.
                     Wave and Particle last (item 59): the bottom row, over Fine | Drops -->
                <div class="sp-mini">
                    <Knob midi-id="drift.particle" v-model="drift.particle" label="Particle"
                        :value-text="drift.particle > 0 ? pct(drift.particle) : 'Off: a wave'"
                        :min="0" :max="1" :step="0.01" :detents="[0.5]" size="mini" hideLabel :useThemeArc="true" />
                    <span>Particle</span>
                </div>
            </div>
            <!-- The grains, Fine or Drops; Drops' runs (item 39) only while Drops is picked, their
                 place empty otherwise (a line of help until item 85: the grains' tips). The grains
                 under the knobs, right below Particle (item 59; at the row's start until then) -->
            <div class="df-keyrow" :class="{ 'is-off': drift.particle <= 0 }">
                <div v-if="drift.grain === 'drops'" class="df-drops" role="group" aria-label="Drift drops">
                    <div class="sp-keys df-dshape" role="radiogroup" aria-label="Drops shape">
                        <button v-for="sh in SPIN_SHAPES" :key="sh" type="button" class="sp-key" :class="{ on: drift.spinShape === sh }" role="radio"
                            :aria-checked="drift.spinShape === sh" :title="SPIN_TIPS[sh]" @click="drift.spinShape = sh">{{ SPIN_SHAPE_NAMES[sh] }}</button>
                    </div>
                    <span class="df-cap">every</span>
                    <div class="sp-keys df-dlen" role="radiogroup" aria-label="Drops run, every">
                        <button v-for="l in SPIN_LENGTHS" :key="l" type="button" class="sp-key" :class="{ on: drift.spinLength === l }" role="radio"
                            :aria-checked="drift.spinLength === l" :aria-label="l === 'chord' ? 'A run at each new chord' : `A run every ${spinLengthName(l)}`"
                            :title="l === 'chord' ? 'A run at each new chord' : `A run every ${spinLengthName(l)}`"
                            @click="drift.spinLength = l">{{ l === 'chord' ? 'Chord' : l }}</button>
                    </div>
                </div>
                <div class="df-grains" role="group" aria-label="Drift wave or particle">
                    <div class="sp-keys" role="radiogroup" aria-label="Particle grains">
                        <button v-for="g in DRIFT_GRAINS" :key="g" type="button" class="sp-key" :class="{ on: drift.grain === g }" role="radio"
                            :aria-checked="drift.grain === g" :title="drift.particle > 0 ? GRAIN_TIPS[g] : `${GRAIN_TIPS[g]}. Turn Particle up to hear it`" @click="drift.grain = g">{{ GRAIN_NAMES[g] }}</button>
                    </div>
                </div>
            </div>
        </div>

        <!-- ── Chord ── (the plan's item 21: where the chord sits, and how it's spread) -->
        <div class="pt-card df-card df-chord" style="grid-area: chord" role="group" aria-label="Drift chord">
            <!-- The voiced notes on a keyboard; a click plays them (only while stopped:
                 DrumSequencer's previewDrift) -->
            <button type="button" class="sp-pad df-keys" :aria-label="chord ? `Hear ${chord}` : 'Nothing held in this bar'"
                :title="chord ? `Click to hear bar ${bar + 1}: ${chord}` : `Bar ${bar + 1} holds nothing: touch a plate`" @click="emit('preview')">
                <!-- Upright, low at the bottom (from 720 px): the keys down the left, the names
                     beside them, a stem from each to its key -->
                <svg class="df-kup" :viewBox="`0 0 100 ${KU_H}`" preserveAspectRatio="none" aria-hidden="true">
                    <rect v-for="k in whites" :key="'w' + k.m" x="0" :y="KU_H - k.at - k.size" :width="KU_KEY" :height="k.size - 0.6" class="df-kw"
                        :style="k.hue != null ? { fill: `hsl(${k.hue} 85% 68%)` } : undefined" />
                    <rect v-for="k in blacks" :key="'b' + k.m" x="0" :y="KU_H - k.at - k.size" :width="KU_KEY * 0.6" :height="k.size" class="df-kb"
                        :style="k.hue != null ? { fill: `hsl(${k.hue} 85% 60%)` } : undefined" />
                    <polyline v-for="l in upLabels" :key="'s' + l.m" :points="`${KU_KEY * 0.7},${KU_H - l.key} ${KU_KEY + 4},${KU_H - l.key} ${KU_KEY + 9},${KU_H - l.pos} ${KU_NAME - 1},${KU_H - l.pos}`"
                        class="df-kstem" :style="{ stroke: `hsl(${l.hue} 85% 70%)` }" />
                </svg>
                <span v-for="l in upLabels" :key="'u' + l.m" class="df-kname df-kup"
                    :style="{ top: `calc(8px + (100% - 16px) * ${(KU_H - l.pos) / KU_H})`, color: `hsl(${l.hue} 85% 76%)` }">{{ l.name }}</span>
                <span class="sp-title right df-kup">Chord<small>{{ chord || 'nothing held' }}</small><small>{{ voicingRead }}</small></span>
                <!-- Across, low at the left (under 1200 px, where the column is short): the names
                     under the title, a stem from each to its key, the keys -->
                <span v-for="l in acrossLabels" :key="'a' + l.m" class="df-kname df-kacross"
                    :style="{ left: `calc(8px + (100% - 16px) * ${l.pos / KA_W})`, color: `hsl(${l.hue} 85% 76%)` }">{{ l.name }}</span>
                <svg class="df-kacross df-kstems" :viewBox="`0 0 ${KA_W} 10`" preserveAspectRatio="none" aria-hidden="true">
                    <polyline v-for="l in acrossLabels" :key="'s' + l.m" :points="`${l.pos},0 ${l.key},8 ${l.key},10`"
                        class="df-kstem" :style="{ stroke: `hsl(${l.hue} 85% 70%)` }" />
                </svg>
                <svg class="df-kacross df-kkeys" :viewBox="`0 0 ${KA_W} 100`" preserveAspectRatio="none" aria-hidden="true">
                    <rect v-for="k in whitesAcross" :key="'w' + k.m" :x="k.at" y="0" :width="k.size - 0.6" height="100" class="df-kw"
                        :style="k.hue != null ? { fill: `hsl(${k.hue} 85% 68%)` } : undefined" />
                    <rect v-for="k in blacksAcross" :key="'b' + k.m" :x="k.at" y="0" :width="k.size" height="60" class="df-kb"
                        :style="k.hue != null ? { fill: `hsl(${k.hue} 85% 60%)` } : undefined" />
                </svg>
                <span class="sp-title right df-kacross">Chord<small>{{ chord || 'nothing held' }} · {{ voicingRead }}</small></span>
            </button>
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

        <!-- ── Movement ── the X/Y pad, Motion, Pulse -->
        <div class="pt-card df-card df-move" style="grid-area: move">
            <div class="df-xycol">
                <DriftXYPad :drift="drift" :motionView="motionView" />
                <div class="df-minirow">
                    <div class="sp-mini">
                        <Knob midi-id="drift.cutoff" v-model="drift.cutoff" label="Drift filter" :value-text="hzText(drift.cutoff)"
                            :min="CUT[0]" :max="CUT[1]" :step="1" taper="log" size="mini" hideLabel :useThemeArc="true" />
                        <span>Filter</span>
                    </div>
                    <div class="sp-mini">
                        <Knob midi-id="drift.spread" v-model="drift.spread" label="Drift spread" :value-text="pct(drift.spread)"
                            :min="0" :max="1" :step="0.01" size="mini" hideLabel :useThemeArc="true" />
                        <span>Spread</span>
                    </div>
                </div>
            </div>
            <!-- Motion (the plan's item 19): the dot moving by itself. Depth 0 is off; Rate is a
                 cycle's bars (not Swell's: it opens over Attack at each new chord, item 37) -->
            <div class="df-motion" :class="{ 'is-off': drift.motionDepth <= 0 }" role="group" aria-label="Drift motion">
                <div class="df-mhead">
                    <span class="df-name">Motion</span>
                    <span class="df-depth">
                        <Knob midi-id="drift.motionDepth" v-model="drift.motionDepth" label="Motion depth"
                            :value-text="drift.motionDepth > 0 ? pct(drift.motionDepth) : 'Off'"
                            :min="0" :max="1" :step="0.01" size="mini" hideLabel :useThemeArc="true" />
                        <i class="df-dval">{{ drift.motionDepth > 0 ? `Depth ${pct(drift.motionDepth)}` : 'Depth: off' }}</i>
                    </span>
                </div>
                <div class="sp-keys df-shapes" role="radiogroup" aria-label="Motion shape">
                    <button v-for="sh in MOTION_SHAPES" :key="sh" type="button" class="sp-key" :class="{ on: drift.motionShape === sh }" role="radio"
                        :aria-checked="drift.motionShape === sh" :title="SHAPE_TIPS[sh]" @click="drift.motionShape = sh">{{ MOTION_NAMES[sh] }}</button>
                </div>
                <div class="df-mrate" :class="{ 'is-swell': drift.motionShape === 'swell' }"
                    :title="drift.motionShape === 'swell' ? 'Swell opens at each new chord, over Attack: no Rate' : undefined">
                    <div class="sp-keys" role="radiogroup" aria-label="Motion rate, in bars">
                        <button v-for="r in MOTION_RATES" :key="r" type="button" class="sp-key" :class="{ on: drift.motionRate === r && drift.motionShape !== 'swell' }" role="radio"
                            :aria-checked="drift.motionRate === r" :aria-label="`${r}-bar cycle`" :disabled="drift.motionShape === 'swell'"
                            :title="drift.motionShape === 'swell' ? undefined : `A cycle every ${r} bar${r === 1 ? '' : 's'}`"
                            @click="drift.motionRate = r">{{ r }}</button>
                    </div>
                    <span class="df-cap df-mcap">{{ drift.motionShape === 'swell' ? 'each chord' : 'bars' }}</span>
                </div>
            </div>
            <!-- Pulse (the plan's item 20): a gate on the level (1/4 to 1/32), or Duck at the Drums
                 machine's slot 1 hits, and how far the level drops. Each pattern A–F keeps its own
                 (item 40): its title names the one it edits -->
            <div class="df-pulse" :class="{ 'is-off': drift.pulseMode === 'off' }" role="group"
                :aria-label="slotName ? `Drift pulse, pattern ${slotName}` : 'Drift pulse'">
                <div class="df-pcol">
                    <div class="sp-pad df-pscr">
                        <svg :viewBox="`0 0 ${PW} ${PH}`" preserveAspectRatio="none" aria-hidden="true">
                            <line v-for="x in pulse.beats" :key="x" :x1="x" y1="0" :x2="x" :y2="PH" class="df-beat" />
                            <rect v-for="t in pulse.ticks" :key="t.x" :x="t.x + 0.6" :y="PH - 3" :width="t.w - 1.2" height="2" class="df-tick" :class="{ on: t.on }" />
                            <path :d="pulse.path" class="df-pline" />
                        </svg>
                        <span class="sp-title df-ptitle" :title="slotName ? `Pattern ${slotName}'s Pulse: each pattern A–F keeps its own` : undefined">Pulse<em
                                v-if="slotName" class="df-which"> · {{ slotName }}</em></span>
                        <span class="sp-title right df-pread">{{ pulseRead }}</span>
                    </div>
                    <div class="sp-keys" role="radiogroup" aria-label="Pulse">
                        <button v-for="m in PULSE_MODES" :key="m" type="button" class="sp-key" :class="{ on: drift.pulseMode === m }" role="radio"
                            :aria-checked="drift.pulseMode === m" :aria-label="PULSE_TIPS[m]" :title="PULSE_TIPS[m]"
                            @click="drift.pulseMode = m">{{ PULSE_NAMES[m] }}</button>
                    </div>
                </div>
                <div class="sp-mini df-pdepth">
                    <Knob midi-id="drift.pulseDepth" v-model="drift.pulseDepth" label="Pulse depth" :value-text="pct(drift.pulseDepth)"
                        :min="0" :max="1" :step="0.01" size="mini" hideLabel :useThemeArc="true" :disabled="drift.pulseMode === 'off'" />
                    <span>Depth</span>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import Knob from './Knob.vue';
import DriftXYPad from './DriftXYPad.vue';
import ShapePad, { nearestHandle, type PadPoint } from './ShapePad.vue';
import { DRIFT_GRAINS, DRIFT_RANGES, DRIFT_VOICINGS, GRAIN_NAMES, VOICING_NAMES } from '../audio/drift';
import { MOTION_NAMES, MOTION_RATES, MOTION_SHAPES } from '../audio/driftMotion';
import { duckHits, PULSE_MODES, PULSE_NAMES } from '../audio/driftPulse';
import { SPIN_LENGTHS, SPIN_SHAPE_NAMES, SPIN_SHAPES, spinLengthName } from '../audio/driftSpin';
import type { DrumRow } from '../audio/drums';
import type { DriftMotionView } from '../composables/useDriftMotion';
import type { Drift } from '../lib/machines/drift';
import { driftGuitar } from '../lib/machines/driftPresets';
import {
    chordKeys, chordLabels, envelopePath, fadeDragged, fadeStops, particleDash, pulseView, swarmLines,
} from '../lib/driftView';
import { GRAIN_TIPS, PULSE_TIPS, SHAPE_TIPS, SPIN_TIPS, VOICING_TIPS } from './driftTips';

const props = defineProps<{
    drift: Drift;
    notes: { hz: number; hue: number }[]; // the bar's held notes, voiced
    bar: number;                          // the bar the plates edit
    chord: string;                        // its chord's name ('' for nothing)
    motionView?: DriftMotionView | null;  // where Motion has the pad's dot now (only the pad reads it)
    slotName?: string;                    // the pattern showing (A–F): Pulse is its (the plan's item 40)
    kickRow?: DrumRow;                    // the Drums machine's slot 1, which Duck follows
    tempo?: number;
    swing?: number;
    steps?: number;                       // the pattern's steps (16 at most)
}>();
const emit = defineEmits<{ (e: 'preview'): void }>();

const CUT = DRIFT_RANGES.cutoff;
const id = useId();
const fadeId = `df-fade-${id}`, maskId = `df-mask-${id}`;

const pct = (x: number) => `${Math.round(x * 100)}%`;
const hzText = (hz: number) => (hz >= 1000 ? `${(hz / 1000).toFixed(1)} kHz` : `${Math.round(hz)} Hz`);
// One of the guitars (item 95, src/audio/guitar.ts) plays the chords, not the swarm
const guitar = computed(() => driftGuitar(props.drift));
const barsText = (b: number) => (b === 1 ? '1 bar' : b < 1 ? `${b * 4}/4 bar` : `${b} bars`);
const waveText = (w: number) => (w < 0.34 ? 'Soft' : w < 0.67 ? 'Warm' : 'Bright');

// ── Swarm: the screen's box, its fades from edge to edge, the grips at their corners ──
const SW = 400, SH = 150;
const TOP = 26, BOTTOM = SH - 2, WORDS = 15;
const GRIP_REACH = 26; // px: nearer a grip a press drags it; elsewhere a click plays the chord
const grip = ref('');
const stops = computed(() => fadeStops(props.drift));
const fadePath = computed(() => envelopePath(props.drift, SW, SH, TOP, BOTTOM));
const handles = computed(() => [{ id: 'attack', x: stops.value.inEnd * SW, y: TOP }, { id: 'release', x: stops.value.outStart * SW, y: TOP }]);
function onGrip(p: PadPoint) {
    grip.value = nearestHandle(handles.value, p);
}
function onDrag(p: PadPoint) {
    if (grip.value === 'attack') props.drift.attack = fadeDragged('attack', p.x, SW);
    else if (grip.value === 'release') props.drift.release = fadeDragged('release', p.x, SW);
}
// (clear of the words at its top and its foot, on a short screen too)
const lines = computed(() => swarmLines(props.drift, props.notes, SW, SH - 2 * WORDS));
const dash = computed(() => particleDash(props.drift));
// What the screen says: the fades over its two ends, and what sounds at its foot
const fadeText = (bars: number) => (guitar.value && bars <= 0.25 ? 'at once' : barsText(bars));
const inText = computed(() => `In ${fadeText(props.drift.attack)}`), outText = computed(() => `Out ${fadeText(props.drift.release)}`);
const swarmRead = computed(() => {
    const d = props.drift, wave = waveText(d.wave).toLowerCase();
    const grains = d.particle > 0 ? `${GRAIN_NAMES[d.grain].toLowerCase()} ${pct(d.particle)}` : guitar.value ? 'strummed' : 'a wave';
    return guitar.value ? [grains, `arm ${pct(d.drift)}`, wave] : [`${d.voices} voices`, `drift ${pct(d.drift)}`, wave, grains];
});

// ── Chord: the keyboard upright (a box 100 wide, KU_H tall: the keys the first KU_KEY, the
//    names from KU_NAME) and across (KA_W wide) ──
const KU_H = 300, KU_KEY = 36, KU_NAME = 48;
const KA_W = 300;
const upKeys = computed(() => chordKeys(props.notes, KU_H));
const whites = computed(() => upKeys.value.filter((k) => !k.black));
const blacks = computed(() => upKeys.value.filter((k) => k.black));
const upLabels = computed(() => chordLabels(props.notes, KU_H, 14));
const acrossKeys = computed(() => chordKeys(props.notes, KA_W));
const whitesAcross = computed(() => acrossKeys.value.filter((k) => !k.black));
const blacksAcross = computed(() => acrossKeys.value.filter((k) => k.black));
const acrossLabels = computed(() => chordLabels(props.notes, KA_W, 26));
const voicingRead = computed(() => {
    const d = props.drift;
    return `${VOICING_NAMES[d.voicing].toLowerCase()}${d.octave ? ` · ${d.octave > 0 ? '+1' : '−1'} oct` : ''}`;
});

// ── Pulse: its gate or duck over a bar, as the engines play it (Duck at slot 1's hits) ──
const PW = 320, PH = 60;
const pulse = computed(() => {
    const d = props.drift, len = props.steps || 16;
    const hits = d.pulseMode === 'duck' ? duckHits(props.kickRow, false, len, 0) : [];
    return pulseView(d.pulseMode, d.pulseDepth, hits, 60 / (props.tempo || 120) / 4, props.swing ?? 0, PW, PH, len);
});
const pulseRead = computed(() => {
    const d = props.drift;
    if (d.pulseMode === 'off') return 'off: the chords held';
    if (d.pulseMode === 'duck') return `duck at slot 1 · ${pct(d.pulseDepth)}`;
    return `${d.pulseMode} gate · ${pct(d.pulseDepth)}`;
});
</script>

<style scoped>
.drift-sound {
    display: contents;
}

.df-card {
    display: flex;
    gap: 10px;
    min-width: 0;
    min-height: 0;
    padding: 10px 12px;
    overflow: hidden;
}

.df-cap {
    flex: none;
    font: 700 10px/10px var(--pt-font);
    letter-spacing: .04em;
    text-transform: uppercase;
    color: var(--pt-text-dim, #b9a8d8);
}

.sp-key {
    height: 20px;
}

/* ── Swarm: the screen and its knobs, the keys under both ── */
.df-swarm {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-rows: minmax(0, 1fr) auto;
    gap: 8px 12px;
}

.df-big {
    grid-column: 1;
    grid-row: 1;
    min-height: 120px;
}

.df-minis {
    grid-column: 2;
    grid-row: 1;
    grid-template-columns: auto auto;
    gap: 4px 10px;
    align-self: end; /* down on Fine | Drops (item 59; in the middle until then) */
}

.df-line {
    fill: none;
    stroke-linecap: round;
    stroke-width: 1.1;
    opacity: .8;
    vector-effect: non-scaling-stroke;
}

.df-envfill {
    fill: var(--sp-line);
    opacity: .07;
}

/* The words on the screen: the fades over its ends, what sounds at its foot; a press goes through them */
.df-when,
.df-what {
    position: absolute;
    z-index: 1;
    left: 10px;
    right: 10px;
    display: flex;
    pointer-events: none;
    font: 700 10px/12px var(--pt-font);
    letter-spacing: .04em;
    text-transform: uppercase;
    white-space: nowrap;
    color: var(--sp-ink);
    text-shadow: 0 0 3px var(--sp-bg), 0 0 3px var(--sp-bg), 0 0 6px var(--sp-bg);
}

.df-when {
    top: 8px;
    justify-content: space-between;
}

.df-when span { opacity: .6; }
.df-when b { flex: 1 1 0; font-weight: inherit; }
.df-when b:last-child { text-align: right; }

.df-what {
    bottom: 6px;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0 10px;
}

.df-what b { font-weight: inherit; }
.df-what span { opacity: .75; font-weight: 600; }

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

.df-keyrow {
    grid-column: 1 / -1;
    grid-row: 2;
    display: grid;
    grid-template-columns: subgrid;
    align-items: center;
    min-width: 0;
}

/* The grains under the knobs (item 59), as wide as their column: it sizes them, not they it */
.df-grains {
    grid-column: 2;
    grid-row: 1;
    contain: inline-size;
}

.df-drops {
    grid-column: 1;
    grid-row: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 6px;
}

/* Spin, Bounce, Rise are longer words than 1 2 4 */
.df-dshape {
    flex: 1.5 1 0;
    min-width: 0;
}

.df-dlen {
    flex: 1 1 0;
    min-width: 0;
}

/* "Chord" wants more room than a number */
.df-dlen .sp-key:last-child {
    flex-grow: 1.8;
}

.df-keyrow.is-off .sp-keys {
    opacity: .75;
}

/* ── Chord: the keyboard, Octave and Voicing under it ── */
.df-chord {
    flex-direction: column;
    gap: 6px;
}

.df-keys {
    flex: 1 1 0;
    min-height: 70px;
    width: 100%;
    padding: 0;
    border: 0;
    font: inherit;
    text-align: left;
    cursor: pointer;
}

.df-keys:focus-visible {
    outline: 2px solid var(--hw-led, #5dffb0);
    outline-offset: 2px;
}

.df-keys svg {
    position: absolute;
}

.df-kw {
    fill: color-mix(in oklab, var(--sp-ink) 22%, transparent);
}

.df-kb {
    fill: var(--sp-bg);
    stroke: color-mix(in oklab, var(--sp-ink) 22%, transparent);
    stroke-width: .5;
    vector-effect: non-scaling-stroke;
}

.df-kstem {
    fill: none;
    stroke-width: 1;
    stroke-dasharray: 2 2;
    vector-effect: non-scaling-stroke;
}

.df-kname {
    position: absolute;
    font: 700 10px/10px var(--pt-font);
    white-space: nowrap;
    pointer-events: none;
}

/* Upright: the keys down the left, the names beside them; the title at the bottom right, where
   the lowest octaves seldom sound */
svg.df-kup {
    inset: 8px;
    width: calc(100% - 16px);
    height: calc(100% - 16px);
}

.df-kname.df-kup {
    left: calc(8px + (100% - 16px) * .49);
    transform: translateY(-50%);
}

.sp-title.df-kup {
    top: auto;
    bottom: 6px;
}

.sp-title.df-kup small + small {
    margin-top: 2px;
}

/* Across (under 1200 px): the title, the names under it, their stems, the keys */
.df-kacross {
    display: none;
}

.df-kname.df-kacross {
    top: 34px;
    transform: translate(-50%, -50%);
}

svg.df-kstems {
    top: 39px;
    left: 8px;
    width: calc(100% - 16px);
    height: 9px;
}

svg.df-kkeys {
    top: 48px;
    left: 8px;
    width: calc(100% - 16px);
    height: calc(100% - 56px);
}

.df-chord .sp-keys {
    flex: none;
}

/* ── Movement: the X/Y pad, Motion beside it, Pulse along the bottom ── */
.df-move {
    display: grid;
    grid-template-columns: 150px minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) auto;
    grid-template-areas: "xy motion" "pulse pulse";
    gap: 8px 12px;
}

.df-xycol {
    grid-area: xy;
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-height: 0;
}

.df-xycol :deep(.df-xy) {
    flex: 1 1 auto;
    min-height: 0;
    aspect-ratio: 1;
}

.df-minirow {
    display: flex;
    justify-content: space-around;
}

.df-motion {
    grid-area: motion;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 6px;
}

.df-mhead {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}

.df-name {
    font: 700 10px var(--pt-font);
    letter-spacing: .14em;
    text-transform: uppercase;
    color: var(--pt-text, #fff);
}

.df-depth {
    display: flex;
    align-items: center;
    gap: 6px;
}

/* A Depth's value as wide as its longest ("Depth: off", "Depth 100%"), so the knob beside it
   doesn't move as the number changes (item 37) */
.df-dval {
    display: inline-block;
    width: calc(10 * (1ch + .08em));
    font: 700 10px/10px var(--pt-font);
    font-style: normal;
    letter-spacing: .04em;
    color: var(--pt-text-dim, #b9a8d8);
    white-space: nowrap;
}

.df-shapes {
    flex-wrap: wrap;
}

.df-shapes .sp-key {
    flex: 1 1 40%;
}

.df-mrate {
    display: flex;
    align-items: center;
    gap: 6px;
}

.df-mrate .sp-keys {
    flex: 1;
}

/* Depth 0 moves nothing */
.df-motion.is-off .sp-keys {
    opacity: .75;
}

/* Rate means nothing to Swell: the keys can't be pressed */
.df-mrate.is-swell .sp-keys {
    opacity: .3;
}

.df-mrate.is-swell .sp-key {
    cursor: not-allowed;
    filter: none;
}

/* Pulse: a screen as the LFO card's, its gate or duck over a bar */
.df-pulse {
    grid-area: pulse;
    display: flex;
    gap: 10px;
    min-width: 0;
    min-height: 0;
    padding-top: 8px;
    border-top: 1px solid color-mix(in oklab, var(--pt-text-dim, #b9a8d8) 20%, transparent);
}

.df-pcol {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.df-pscr {
    cursor: default;
    min-height: 54px;
}

.df-pscr svg {
    position: absolute;
    inset: 18px 0 0;
    width: 100%;
    height: calc(100% - 18px);
}

.df-pread {
    font-weight: 400 !important;
    letter-spacing: .06em !important;
    opacity: .85;
}

.df-beat {
    stroke: color-mix(in oklab, var(--sp-ink) 16%, transparent);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
}

.df-tick {
    fill: color-mix(in oklab, var(--sp-ink) 22%, transparent);
}

.df-tick.on {
    fill: var(--hw-led, #5dffb0);
}

.df-pline {
    fill: none;
    stroke: var(--sp-ink);
    stroke-width: 1.6;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
}

.df-pulse.is-off .df-pline {
    opacity: .35;
}

/* The pattern Pulse edits (the plan's item 40), in the LEDs' colour as the headers' machine */
.df-which {
    font-style: normal;
    color: var(--hw-led, #5dffb0);
}

.df-pdepth {
    align-self: center;
}

/* ── Under 1200 px: Movement across (the X/Y pad, Motion, Pulse side by side) ── */
@media (max-width: 1199.98px) {
    .df-move {
        grid-template-columns: 170px minmax(0, .8fr) minmax(0, 1fr);
        grid-template-rows: minmax(0, 1fr);
        grid-template-areas: "xy motion pulse";
    }

    .df-pulse {
        align-self: center;
        padding-top: 0;
        padding-left: 12px;
        border-top: 0;
        border-left: 1px solid color-mix(in oklab, var(--pt-text-dim, #b9a8d8) 20%, transparent);
    }

    /* A bar's strip, not the row's height */
    .df-pscr {
        flex: none;
        height: 110px;
    }

    /* The Chord column is short: the keyboard across */
    .df-keys {
        min-height: 90px;
    }

    .df-kup {
        display: none;
    }

    .df-kacross {
        display: block;
    }
}

/* ── One column: the swarm's screen over its knobs and keys, the keyboard across ── */
@media (max-width: 719.98px) {
    .df-swarm {
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: 150px auto auto;
    }

    .df-minis {
        grid-column: 1;
        grid-row: 2;
        align-self: auto;
        grid-auto-flow: column;
        grid-template-columns: none;
        justify-content: space-around;
    }

    .df-keyrow {
        grid-row: 3;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
    }

    /* The grains first in the row, as before item 59 (the knobs are a row above) */
    .df-grains {
        order: -1;
        flex: 0 0 110px;
        contain: none;
    }

    /* Drops' keys join the row's wrap: the grains and the shapes, then every */
    .df-drops {
        display: contents;
    }

    .df-dshape {
        flex: 1 1 55%;
    }

    .df-dlen {
        flex: 1 1 70%;
    }

    .df-keys {
        flex: none;
        height: 96px;
    }

    .df-move {
        grid-template-columns: 140px minmax(0, 1fr);
        grid-template-rows: auto auto;
        grid-template-areas: "xy motion" "pulse pulse";
    }

    .df-pulse {
        align-self: stretch;
        padding-left: 0;
        padding-top: 8px;
        border-left: 0;
        border-top: 1px solid color-mix(in oklab, var(--pt-text-dim, #b9a8d8) 20%, transparent);
    }

    .df-pscr {
        height: 54px;
    }
}
</style>
