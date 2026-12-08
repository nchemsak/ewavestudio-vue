<!-- src/components/DriftSoundMock.vue -->
<!-- Item 52's mockups (behind ?mock52=a|b|c; kept on the branch, not for main): Drift's Sound
     section rebuilt from the Synth's cards' parts, a screen per card with its mini knobs and
     its keys under it. Chord (Octave and Voicing, a screen of the voiced notes), Swarm (its
     screen; Voices, Drift, Wave and Wave ↔ particle), Fades (an envelope in bars to drag) and
     Movement (the X/Y pad with Motion; Pulse with a screen of its gate or duck over a bar, as
     the LFO card draws its wave). Drops' keys only while Drops is picked. One knob size.
       A: as the Synth's: Swarm and, beside it, Chord over Fades (as FM over Unison); Movement
          beside the pedals (as Noise and the LFO).
       B: today's places: the X/Y pad with Motion, then Swarm; Fades, Chord and Pulse beside the
          pedals (as Envelope, Pitch and Filter).
       C: one big screen: the swarm's, its fades dragged on it; Chord beside it; Movement beside
          the pedals.
     No midi-id on these knobs: the real section stays mounted (hidden) for MIDI learn. -->
<template>
    <div class="m52" :class="`m52-${variant}`">
        <!-- ── Swarm ── -->
        <section class="pt-card m52-card m52-swarm" style="grid-area: swarm" aria-label="Swarm">
                <!-- C: the fades on the swarm's own screen, dragged by their two grips -->
                <ShapePad v-if="variant === 'c'" class="m52-big" :w="SW" :h="SH" title="Swarm" titleRight
                    :readout="`${swarmRead} · in ${barsText(drift.attack)}, out ${barsText(drift.release)}`"
                    :handles="fadeHandles(SW, SH, cRuler)" :active="grip" @start="fadeStart($event, SW, SH, cDragRuler)" @move="fadeMove($event, SW, cDragRuler)" @end="cEnd">
                    <line v-for="(x, b) in cBarXs" :key="b" :x1="x" y1="0" :x2="x" :y2="SH" class="sp-axis" />
                    <defs>
                        <linearGradient :id="`${uid}-cfade`" gradientUnits="userSpaceOnUse" x1="0" :x2="fadeEndX(SW, cRuler)" y1="0" y2="0">
                            <stop offset="0" stop-color="#fff" stop-opacity="0.08" />
                            <stop :offset="cStops.inEnd" stop-color="#fff" stop-opacity="1" />
                            <stop :offset="cStops.outStart" stop-color="#fff" stop-opacity="1" />
                            <stop offset="1" stop-color="#fff" stop-opacity="0.08" />
                        </linearGradient>
                        <mask :id="`${uid}-cmask`"><rect x="0" y="0" :width="SW" :height="SH" :fill="`url(#${uid}-cfade)`" /></mask>
                    </defs>
                    <g :mask="`url(#${uid}-cmask)`">
                        <path v-for="(l, i) in bigLines" :key="i" :d="l.d" class="m52-voice" :style="{ stroke: `hsl(${l.hue} 85% 70%)`, strokeDasharray: dash }" />
                    </g>
                    <path :d="fadePath(SW, SH, false, cRuler)" class="sp-line m52-envline" />
                </ShapePad>
                <div v-else class="sp-pad m52-scr" role="button" :aria-label="chord ? `Hear ${chord}` : 'Nothing held in this bar'" @click="emit('preview')">
                    <svg :viewBox="`0 0 ${VIEW_W} ${VIEW_H}`" preserveAspectRatio="none" aria-hidden="true">
                        <defs>
                            <linearGradient :id="`${uid}-fade`" x1="0" x2="1" y1="0" y2="0">
                                <stop offset="0" stop-color="#fff" stop-opacity="0.05" />
                                <stop :offset="stops.inEnd" stop-color="#fff" stop-opacity="1" />
                                <stop :offset="stops.outStart" stop-color="#fff" stop-opacity="1" />
                                <stop offset="1" stop-color="#fff" stop-opacity="0.05" />
                            </linearGradient>
                            <mask :id="`${uid}-mask`"><rect x="0" y="0" :width="VIEW_W" :height="VIEW_H" :fill="`url(#${uid}-fade)`" /></mask>
                        </defs>
                        <g :mask="`url(#${uid}-mask)`">
                            <path v-for="(l, i) in lines" :key="i" :d="l.d" class="m52-voice" :style="{ stroke: `hsl(${l.hue} 85% 70%)`, strokeDasharray: dash }" />
                        </g>
                    </svg>
                    <span class="sp-title">Swarm<small>{{ swarmRead }}</small><small>bar {{ bar + 1 }}{{ chord ? ` · ${chord}` : ' · nothing held' }}</small></span>
                    <span v-if="!chord" class="m52-empty">Touch a plate to hold a note</span>
                </div>
                <!-- Wave ↔ particle's grains; Drops' runs only while Drops is picked -->
                <div class="m52-keyrow" :class="{ 'is-off': drift.particle <= 0 }">
                    <div class="sp-keys m52-grain" role="radiogroup" aria-label="Particle grains">
                        <button v-for="g in DRIFT_GRAINS" :key="g" type="button" class="sp-key" :class="{ on: drift.grain === g }" role="radio"
                            :aria-checked="drift.grain === g" @click="drift.grain = g">{{ GRAIN_NAMES[g] }}</button>
                    </div>
                    <template v-if="drift.grain === 'drops'">
                        <div class="sp-keys m52-dshape" role="radiogroup" aria-label="Drops shape">
                            <button v-for="sh in SPIN_SHAPES" :key="sh" type="button" class="sp-key" :class="{ on: drift.spinShape === sh }" role="radio"
                                :aria-checked="drift.spinShape === sh" @click="drift.spinShape = sh">{{ SPIN_SHAPE_NAMES[sh] }}</button>
                        </div>
                        <span class="m52-cap">every</span>
                        <div class="sp-keys m52-dlen" role="radiogroup" aria-label="Drops run, every">
                            <button v-for="l in SPIN_LENGTHS" :key="l" type="button" class="sp-key" :class="{ on: drift.spinLength === l }" role="radio"
                                :aria-checked="drift.spinLength === l" @click="drift.spinLength = l">{{ l === 'chord' ? 'Chord' : l }}</button>
                        </div>
                    </template>
                    <span v-else class="m52-cap m52-hint">{{ drift.particle > 0 ? 'Fine: soft grains' : 'Turn Particle up to break the chord into grains' }}</span>
                </div>
            <div class="sp-minis" :class="variant === 'c' ? 'six' : 'four'">
                <div class="sp-mini">
                    <Knob v-model="drift.voices" label="Voices" :value-text="`${drift.voices} voices`" :min="3" :max="7" :step="1" size="mini" hideLabel :useThemeArc="true" />
                    <span>Voices</span>
                </div>
                <div class="sp-mini">
                    <Knob v-model="drift.drift" label="Drift" :value-text="pct(drift.drift)" :min="0" :max="1" :step="0.01" size="mini" hideLabel :useThemeArc="true" />
                    <span>Drift</span>
                </div>
                <div class="sp-mini">
                    <Knob v-model="drift.wave" label="Wave" :value-text="waveText(drift.wave)" :min="0" :max="1" :step="0.01" size="mini" hideLabel :useThemeArc="true" />
                    <span>Wave</span>
                </div>
                <div class="sp-mini">
                    <Knob v-model="drift.particle" label="Particle" :value-text="drift.particle > 0 ? pct(drift.particle) : 'Off: a wave'" :min="0" :max="1" :step="0.01"
                        :detents="[0.5]" size="mini" hideLabel :useThemeArc="true" />
                    <span>Particle</span>
                </div>
                <template v-if="variant === 'c'">
                    <div class="sp-mini">
                        <Knob v-model="drift.attack" label="Attack" :value-text="barsText(drift.attack)" :min="0.25" :max="4" :step="0.25" :detents="[1, 2]" size="mini" hideLabel :useThemeArc="true" />
                        <span>Attack</span>
                    </div>
                    <div class="sp-mini">
                        <Knob v-model="drift.release" label="Release" :value-text="barsText(drift.release)" :min="0.25" :max="4" :step="0.25" :detents="[1, 2]" size="mini" hideLabel :useThemeArc="true" />
                        <span>Release</span>
                    </div>
                </template>
            </div>
        </section>

        <!-- ── Chord ── the voiced notes on a keyboard, Octave and Voicing under it -->
        <section class="pt-card m52-card m52-chord" style="grid-area: chord" aria-label="Chord">
            <div class="m52-col">
                <!-- C: the keyboard upright, high at the top, in the narrow column -->
                <div v-if="variant === 'c'" class="sp-pad m52-scr m52-kbscr m52-kbv" role="button" :aria-label="chord ? `Hear ${chord}` : 'Nothing held in this bar'" @click="emit('preview')">
                    <svg :viewBox="`0 0 ${KV_W} ${KV_H}`" preserveAspectRatio="none" aria-hidden="true">
                        <rect v-for="k in kvWhite" :key="'w' + k.m" x="0" :y="k.y" :width="KV_KEY" :height="k.h - 0.6" rx="1"
                            class="m52-kw" :style="k.hue != null ? { fill: `hsl(${k.hue} 85% 68%)` } : undefined" />
                        <rect v-for="k in kvBlack" :key="'b' + k.m" x="0" :y="k.y" :width="KV_KEY * 0.6" :height="k.h" rx="1"
                            class="m52-kb" :style="k.hue != null ? { fill: `hsl(${k.hue} 85% 60%)` } : undefined" />
                    </svg>
                    <span v-for="k in kvLit" :key="'n' + k.m" class="m52-kname m52-kvname" :style="{ top: `${(k.cy / KV_H) * 100}%`, color: `hsl(${k.hue} 85% 76%)` }">← {{ k.name }}</span>
                    <span class="sp-title right">Chord<small>{{ chord || 'nothing held' }}</small><small>{{ VOICING_NAMES[drift.voicing].toLowerCase() }}{{ drift.octave ? ` · ${drift.octave > 0 ? '+1' : '−1'} oct` : '' }}</small></span>
                </div>
                <div class="sp-pad m52-scr m52-kbscr m52-kbh" role="button" :aria-label="chord ? `Hear ${chord}` : 'Nothing held in this bar'" @click="emit('preview')">
                    <svg :viewBox="`0 0 ${KB_W} ${KB_H}`" preserveAspectRatio="none" aria-hidden="true">
                        <rect v-for="k in kbWhite" :key="'w' + k.m" :x="k.x" :y="KB_TOP" :width="k.w - 0.6" :height="KB_H - KB_TOP" rx="1"
                            class="m52-kw" :style="k.hue != null ? { fill: `hsl(${k.hue} 85% 68%)` } : undefined" />
                        <rect v-for="k in kbBlack" :key="'b' + k.m" :x="k.x" :y="KB_TOP" :width="k.w" :height="(KB_H - KB_TOP) * 0.6" rx="1"
                            class="m52-kb" :style="k.hue != null ? { fill: `hsl(${k.hue} 85% 60%)` } : undefined" />
                        <line v-for="k in kbLit" :key="'l' + k.m" :x1="k.cx" :y1="KB_TOP - 2" :x2="k.cx" :y2="k.ty + 3" class="m52-kstem"
                            :style="{ stroke: `hsl(${k.hue} 85% 70%)` }" />
                    </svg>
                    <span v-for="k in kbLit" :key="'n' + k.m" class="m52-kname" :style="{ left: `${(k.cx / KB_W) * 100}%`, top: `${(k.ty / KB_H) * 100}%`, color: `hsl(${k.hue} 85% 76%)` }">{{ k.name }}</span>
                    <span class="sp-title right">Chord<small>{{ chord || 'nothing held' }} · {{ VOICING_NAMES[drift.voicing].toLowerCase() }}{{ drift.octave ? ` · ${drift.octave > 0 ? '+1' : '−1'} oct` : '' }}</small></span>
                </div>
                <div class="m52-keyrow">
                    <span class="m52-cap">Octave</span>
                    <div class="sp-keys m52-oct" role="radiogroup" aria-label="Drift octave">
                        <button v-for="o in [-1, 0, 1]" :key="o" type="button" class="sp-key" :class="{ on: drift.octave === o }" role="radio"
                            :aria-checked="drift.octave === o" @click="drift.octave = o">{{ o > 0 ? '+1' : o < 0 ? '−1' : '0' }}</button>
                    </div>
                    <div class="sp-keys m52-voi" role="radiogroup" aria-label="Drift voicing">
                        <button v-for="v in DRIFT_VOICINGS" :key="v" type="button" class="sp-key" :class="{ on: drift.voicing === v }" role="radio"
                            :aria-checked="drift.voicing === v" :aria-label="VOICING_NAMES[v]" @click="drift.voicing = v">{{ v === 'lowroot' ? (variant === 'c' ? 'Low' : 'Low root') : VOICING_NAMES[v] }}</button>
                    </div>
                </div>
            </div>
        </section>

        <!-- ── Fades ── an envelope in bars to drag (A and B; C's are on the swarm's screen) -->
        <section v-if="variant !== 'c'" class="pt-card m52-card m52-fades" style="grid-area: fades" aria-label="Fades">
            <ShapePad :w="FW" :h="FH" title="Fades" titleRight :readout="`in ${barsText(drift.attack)} · out ${barsText(drift.release)}`"
                :handles="fadeHandles(FW, FH)" :active="grip" @start="fadeStart($event, FW, FH)" @move="fadeMove($event, FW)" @end="grip = ''">
                <line v-for="b in 10" :key="b" :x1="((b - 1) / FADE_BARS) * FW" y1="0" :x2="((b - 1) / FADE_BARS) * FW" :y2="FH" class="sp-axis" />
                <path :d="fadePath(FW, FH, true)" class="sp-line sp-fill" />
            </ShapePad>
            <div class="sp-minis">
                <div class="sp-mini">
                    <Knob v-model="drift.attack" label="Attack" :value-text="barsText(drift.attack)" :min="0.25" :max="4" :step="0.25" :detents="[1, 2]" size="mini" hideLabel :useThemeArc="true" />
                    <span>Attack</span>
                </div>
                <div class="sp-mini">
                    <Knob v-model="drift.release" label="Release" :value-text="barsText(drift.release)" :min="0.25" :max="4" :step="0.25" :detents="[1, 2]" size="mini" hideLabel :useThemeArc="true" />
                    <span>Release</span>
                </div>
            </div>
        </section>

        <!-- ── Movement ── the X/Y pad and Motion (and, in A and C, Pulse) -->
        <section class="pt-card m52-card m52-move" style="grid-area: move" aria-label="Movement">
            <div class="m52-xycol">
                <DriftXYPad :drift="drift" :motionView="motionView" />
                <div class="m52-minirow">
                    <div class="sp-mini">
                        <Knob v-model="drift.cutoff" label="Drift filter" :value-text="hzText(drift.cutoff)" :min="CUT[0]" :max="CUT[1]" :step="1" taper="log" size="mini" hideLabel :useThemeArc="true" />
                        <span>Filter</span>
                    </div>
                    <div class="sp-mini">
                        <Knob v-model="drift.spread" label="Drift spread" :value-text="pct(drift.spread)" :min="0" :max="1" :step="0.01" size="mini" hideLabel :useThemeArc="true" />
                        <span>Spread</span>
                    </div>
                </div>
            </div>
            <div class="m52-motion" :class="{ 'is-off': drift.motionDepth <= 0 }" role="group" aria-label="Drift motion">
                <div class="m52-head">
                    <span class="m52-name">Motion</span>
                    <div class="sp-mini m52-depth">
                        <Knob v-model="drift.motionDepth" label="Motion depth" :value-text="drift.motionDepth > 0 ? pct(drift.motionDepth) : 'Off'" :min="0" :max="1" :step="0.01" size="mini" hideLabel :useThemeArc="true" />
                        <span>{{ drift.motionDepth > 0 ? `Depth ${pct(drift.motionDepth)}` : 'Depth: off' }}</span>
                    </div>
                </div>
                <div class="sp-keys m52-shapes" role="radiogroup" aria-label="Motion shape">
                    <button v-for="sh in MOTION_SHAPES" :key="sh" type="button" class="sp-key" :class="{ on: drift.motionShape === sh }" role="radio"
                        :aria-checked="drift.motionShape === sh" @click="drift.motionShape = sh">{{ MOTION_NAMES[sh] }}</button>
                </div>
                <div class="m52-keyrow" :class="{ 'is-swell': drift.motionShape === 'swell' }">
                    <div class="sp-keys m52-rates" role="radiogroup" aria-label="Motion rate, in bars">
                        <button v-for="r in MOTION_RATES" :key="r" type="button" class="sp-key" :class="{ on: drift.motionRate === r && drift.motionShape !== 'swell' }" role="radio"
                            :aria-checked="drift.motionRate === r" :disabled="drift.motionShape === 'swell'" @click="drift.motionRate = r">{{ r }}</button>
                    </div>
                    <span class="m52-cap">{{ drift.motionShape === 'swell' ? 'each chord' : 'bars' }}</span>
                </div>
            </div>
            <div v-if="variant !== 'b'" class="m52-pulse" :class="{ 'is-off': drift.pulseMode === 'off' }" role="group" :aria-label="`Drift pulse, pattern ${slotName}`">
                <template v-if="true">
                    <div class="m52-col">
                        <div class="sp-pad m52-scr m52-pulsescr">
                            <svg :viewBox="`0 0 ${PW} ${PH}`" preserveAspectRatio="none" aria-hidden="true">
                                <line v-for="x in pulse.beats" :key="'b' + x" :x1="x" y1="0" :x2="x" :y2="PH" class="m52-beat" />
                                <rect v-for="t in pulse.ticks" :key="'t' + t.x" :x="t.x + 0.6" :y="PH - 3" :width="t.w - 1.2" height="2" class="m52-tick" :class="{ on: t.on }" />
                                <path :d="pulse.path" class="m52-pline" />
                            </svg>
                            <span class="sp-title">Pulse<em class="m52-which"> · {{ slotName }}</em></span><span class="sp-title right m52-pread">{{ pulseRead }}</span>
                        </div>
                        <div class="sp-keys m52-pmodes" role="radiogroup" aria-label="Pulse">
                            <button v-for="m in PULSE_MODES" :key="m" type="button" class="sp-key" :class="{ on: drift.pulseMode === m }" role="radio"
                                :aria-checked="drift.pulseMode === m" @click="drift.pulseMode = m">{{ PULSE_NAMES[m] }}</button>
                        </div>
                    </div>
                    <div class="sp-minis">
                        <div class="sp-mini">
                            <Knob v-model="drift.pulseDepth" label="Pulse depth" :value-text="pct(drift.pulseDepth)" :min="0" :max="1" :step="0.01" size="mini" hideLabel
                                :useThemeArc="true" :disabled="drift.pulseMode === 'off'" />
                            <span>Depth</span>
                        </div>
                    </div>
                </template>
            </div>
        </section>

        <!-- ── B: Pulse its own card, beside Fades and Chord (as the Synth's Filter) ── -->
        <section v-if="variant === 'b'" class="pt-card m52-card m52-pulse m52-pulsecard" :class="{ 'is-off': drift.pulseMode === 'off' }" style="grid-area: pulse"
            role="group" :aria-label="`Drift pulse, pattern ${slotName}`">
            <div class="m52-col">
                <div class="sp-pad m52-scr m52-pulsescr">
                    <svg :viewBox="`0 0 ${PW} ${PH}`" preserveAspectRatio="none" aria-hidden="true">
                        <line v-for="x in pulse.beats" :key="'b' + x" :x1="x" y1="0" :x2="x" :y2="PH" class="m52-beat" />
                        <rect v-for="t in pulse.ticks" :key="'t' + t.x" :x="t.x + 0.6" :y="PH - 3" :width="t.w - 1.2" height="2" class="m52-tick" :class="{ on: t.on }" />
                        <path :d="pulse.path" class="m52-pline" />
                    </svg>
                    <span class="sp-title">Pulse<em class="m52-which"> · {{ slotName }}</em></span><span class="sp-title right m52-pread">{{ pulseRead }}</span>
                </div>
                <div class="sp-keys m52-pmodes" role="radiogroup" aria-label="Pulse">
                    <button v-for="m in PULSE_MODES" :key="m" type="button" class="sp-key" :class="{ on: drift.pulseMode === m }" role="radio"
                        :aria-checked="drift.pulseMode === m" @click="drift.pulseMode = m">{{ PULSE_NAMES[m] }}</button>
                </div>
            </div>
            <div class="sp-minis">
                <div class="sp-mini">
                    <Knob v-model="drift.pulseDepth" label="Pulse depth" :value-text="pct(drift.pulseDepth)" :min="0" :max="1" :step="0.01" size="mini" hideLabel
                        :useThemeArc="true" :disabled="drift.pulseMode === 'off'" />
                    <span>Depth</span>
                </div>
            </div>
        </section>
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue';
import Knob from './Knob.vue';
import DriftXYPad from './DriftXYPad.vue';
import ShapePad, { nearestHandle, type PadPoint } from './ShapePad.vue';
import { DRIFT_GRAINS, DRIFT_RANGES, DRIFT_VOICINGS, GRAIN_NAMES, VOICING_NAMES } from '../audio/drift';
import { MOTION_NAMES, MOTION_RATES, MOTION_SHAPES } from '../audio/driftMotion';
import { PULSE_MODES, PULSE_NAMES, pulseStepEvents, duckHits } from '../audio/driftPulse';
import { SPIN_LENGTHS, SPIN_SHAPE_NAMES, SPIN_SHAPES } from '../audio/driftSpin';
import type { DriftMotionView } from '../composables/useDriftMotion';
import type { Drift } from '../lib/machines/drift';
import type { DrumRow } from '../audio/drums';
import { fadeStops, particleDash, swarmLines, VIEW_H, VIEW_W } from '../lib/driftView';

const props = defineProps<{
    variant: string;                       // 'a' | 'b' | 'c'
    drift: Drift;
    notes: { hz: number; hue: number }[];  // the picked bar's notes, voiced
    bar: number;
    chord: string;
    motionView?: DriftMotionView | null;
    slotName?: string;
    kickRow?: DrumRow;                     // the Drums machine's slot 1 (Duck follows it)
    tempo?: number;
}>();
const emit = defineEmits<{ (e: 'preview'): void }>();

const uid = `m52-${useId()}`;
const CUT = DRIFT_RANGES.cutoff;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const hzText = (hz: number) => (hz >= 1000 ? `${(hz / 1000).toFixed(1)} kHz` : `${Math.round(hz)} Hz`);
const barsText = (b: number) => (b === 1 ? '1 bar' : b < 1 ? `${b * 4}/4 bar` : `${b} bars`);
const waveText = (w: number) => (w < 0.34 ? 'Soft' : w < 0.67 ? 'Warm' : 'Bright');

// ── Swarm: today's screen (A, B) ──
const lines = computed(() => swarmLines(props.drift, props.notes));
const dash = computed(() => particleDash(props.drift));
const stops = computed(() => fadeStops(props.drift));

const swarmRead = computed(() => {
    const d = props.drift;
    return `${d.voices} voices · drift ${pct(d.drift)} · ${waveText(d.wave).toLowerCase()} · ${d.particle > 0 ? `${GRAIN_NAMES[d.grain].toLowerCase()} ${pct(d.particle)}` : 'a wave'}`;
});

// ── Fades: a ruler of 9 bars (Attack up to 4, a bar held, Release up to 4), so a grip stays
//    under the pointer as it's dragged ──
const FADE_BARS = 9;
const FW = 200, FH = 60;     // the Fades card's screen
const SW = 400, SH = 150;    // C's big screen
const grip = ref('');
// A ruler: bars to x, and back
type Ruler = { x: (bars: number, w: number) => number; bars: (x: number, w: number) => number };
const linear = (n: number): Ruler => ({ x: (b, w) => (b / n) * w, bars: (x, w) => (x / w) * n });
// The Synth's Envelope card's way (shapeViews.ts, timeX): fixed, with the square root of the time,
// so a short sound takes more of the screen
const ROOT: Ruler = {
    x: (b, w) => Math.sqrt(Math.max(0, Math.min(b, FADE_BARS)) / FADE_BARS) * w,
    bars: (x, w) => Math.max(0, x / w) ** 2 * FADE_BARS,
};
const NINE = linear(FADE_BARS);
const total = () => props.drift.attack + 1 + props.drift.release;
const fadeEndX = (w: number, r = NINE) => r.x(total(), w);
function fadeHandles(w: number, h: number, r = NINE) {
    return [{ id: 'a', x: Math.min(w, r.x(props.drift.attack, w)), y: 8 }, { id: 'r', x: Math.min(w, fadeEndX(w, r)), y: h - 4 }];
}
function fadePath(w: number, h: number, closed = false, r = NINE) {
    const top = 8, bottom = h - 4;
    const a = r.x(props.drift.attack, w), hold = r.x(props.drift.attack + 1, w), end = fadeEndX(w, r);
    const d = `M0 ${bottom} L${a.toFixed(1)} ${top} L${hold.toFixed(1)} ${top} L${end.toFixed(1)} ${bottom}`;
    return closed ? `${d} Z` : d;
}
const quarter = (x: number) => Math.round(x * 4) / 4;
function fadeStart(p: PadPoint, w: number, h: number, r = NINE) {
    grip.value = nearestHandle(fadeHandles(w, h, r), p);
}
function fadeMove(p: PadPoint, w: number, r = NINE) {
    const bars = r.bars(p.x, w);
    if (grip.value === 'a') props.drift.attack = Math.max(0.25, Math.min(4, quarter(bars)));
    else if (grip.value === 'r') props.drift.release = Math.max(0.25, Math.min(4, quarter(bars - props.drift.attack - 1)));
}
// C's ruler, three ways to compare (?ruler=):
// - fixed (the default): 9 bars, evenly.
// - fit: stretched to the sound: 4, 6 or 9 bars, the smallest that leaves half a bar after it. A
//   drag keeps the ruler it started on (the grip stays under the pointer; past the edge the
//   readout still counts), and the ruler fits when you let go. Attack's and Release's knobs fit
//   it at once. Each change slides over a quarter of a second.
// - root: 9 bars, fixed, spaced as the Synth's Envelope card spaces time.
const RULER = (() => { const r = new URLSearchParams(location.search).get('ruler'); return r === 'fit' || r === 'root' ? r : 'fixed'; })();
const fitFor = (t: number) => (RULER !== 'fit' ? FADE_BARS : t <= 3.5 ? 4 : t <= 5.5 ? 6 : 9);
const cTarget = ref(fitFor(total()));
const cScale = ref(cTarget.value);
let slide = 0;
function slideTo(n: number) {
    if (n === cTarget.value) return;
    cTarget.value = n;
    const from = cScale.value, t0 = performance.now();
    cancelAnimationFrame(slide);
    const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 250);
        cScale.value = from + (n - from) * (1 - (1 - k) ** 3);
        if (k < 1) slide = requestAnimationFrame(step);
    };
    slide = requestAnimationFrame(step);
}
watch(total, (t) => { if (!grip.value) slideTo(fitFor(t)); });
function cEnd() {
    grip.value = '';
    slideTo(fitFor(total()));
}
onBeforeUnmount(() => cancelAnimationFrame(slide));
const cRuler = computed<Ruler>(() => (RULER === 'root' ? ROOT : linear(cScale.value)));       // as drawn
const cDragRuler = computed<Ruler>(() => (RULER === 'root' ? ROOT : linear(cTarget.value))); // as dragged
const cBarXs = computed(() => Array.from({ length: Math.ceil(RULER === 'root' ? FADE_BARS : cScale.value) + 1 }, (_, b) => cRuler.value.x(b, SW)));
// The swarm fades in and out under the line, where the line is
const cStops = computed(() => {
    const r = cRuler.value, end = r.x(total(), SW);
    return { inEnd: r.x(props.drift.attack, SW) / end, outStart: r.x(props.drift.attack + 1, SW) / end };
});
// C: the swarm's lines over the notes' time (Attack, a bar, Release) on the ruler
const bigLines = computed(() => swarmLines(props.drift, props.notes, Math.max(24, fadeEndX(SW, cRuler.value)), SH));

// ── Chord: the voiced notes on a keyboard, C2 to B5 ──
const KB_W = 280, KB_H = 70, KB_TOP = 34, LO = 36, HI = 83;
const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const BLACK = [1, 3, 6, 8, 10];
const whiteCount = (() => { let n = 0; for (let m = LO; m <= HI; m++) if (!BLACK.includes(m % 12)) n++; return n; })();
const WK = KB_W / whiteCount;
const lit = computed(() => {
    const map = new Map<number, number>();
    for (const n of props.notes) map.set(Math.max(LO, Math.min(HI, Math.round(69 + 12 * Math.log2(n.hz / 440)))), n.hue);
    return map;
});
const keys = computed(() => {
    const out: { m: number; x: number; w: number; black: boolean; hue: number | null }[] = [];
    let wi = 0;
    for (let m = LO; m <= HI; m++) {
        const black = BLACK.includes(m % 12);
        if (black) out.push({ m, x: wi * WK - WK * 0.32, w: WK * 0.64, black, hue: lit.value.get(m) ?? null });
        else { out.push({ m, x: wi * WK, w: WK, black, hue: lit.value.get(m) ?? null }); wi++; }
    }
    return out;
});
const kbWhite = computed(() => keys.value.filter((k) => !k.black));
const kbBlack = computed(() => keys.value.filter((k) => k.black));
const kbLit = computed(() => keys.value.filter((k) => k.hue != null).map((k, i) => ({
    ...k, cx: k.x + k.w / 2, ty: 9 + (i % 2) * 11, name: `${NAMES[k.m % 12]}${Math.floor(k.m / 12) - 1}`,
})));

// C: the same keys upright, low at the bottom
const KV_W = 120, KV_H = 280, KV_KEY = 46;
const KVK = KV_H / whiteCount;
const kv = computed(() => {
    const out: { m: number; y: number; h: number; black: boolean; hue: number | null }[] = [];
    let wi = 0;
    for (let m = LO; m <= HI; m++) {
        const black = BLACK.includes(m % 12);
        if (black) out.push({ m, y: KV_H - wi * KVK - KVK * 0.32, h: KVK * 0.64, black, hue: lit.value.get(m) ?? null });
        else { wi++; out.push({ m, y: KV_H - wi * KVK, h: KVK, black, hue: lit.value.get(m) ?? null }); }
    }
    return out;
});
const kvWhite = computed(() => kv.value.filter((k) => !k.black));
const kvBlack = computed(() => kv.value.filter((k) => k.black));
const kvLit = computed(() => kv.value.filter((k) => k.hue != null).map((k) => ({ ...k, cy: k.y + k.h / 2, name: `${NAMES[k.m % 12]}${Math.floor(k.m / 12) - 1}` })));

// ── Pulse: its gate or duck over a bar, as the LFO card draws its wave ──
const PW = 320, PH = 60;
const pulse = computed(() => {
    const d = props.drift, len = 16, stepS = 60 / (props.tempo || 120) / 4;
    const hits = duckHits(props.kickRow, false, len, 0);
    const xs = (t: number) => (t / (len * stepS)) * PW;
    const top = 10, bottom = PH - 7;
    const y = (v: number) => bottom - v * (bottom - top);
    let path = `M0 ${y(1).toFixed(1)}`, v = 1;
    if (d.pulseMode !== 'off') {
        for (let i = 0; i < len; i++) {
            for (const e of pulseStepEvents(d.pulseMode, d.pulseDepth, i, len, stepS, 0, hits)) {
                const x = xs(i * stepS + e.at);
                if (e.set) path += ` L${x.toFixed(1)} ${y(v).toFixed(1)} L${x.toFixed(1)} ${y(e.v).toFixed(1)}`;
                else path += ` L${x.toFixed(1)} ${y(e.v).toFixed(1)}`;
                v = e.v;
            }
        }
    }
    path += ` L${PW} ${y(v).toFixed(1)}`;
    const beats = [1, 2, 3].map((b) => (b * PW) / 4);
    const ticks = Array.from({ length: len }, (_, i) => ({ x: (i * PW) / len, w: PW / len, on: d.pulseMode === 'duck' && hits[i] }));
    return { path, beats, ticks };
});
const pulseRead = computed(() => {
    const d = props.drift;
    if (d.pulseMode === 'off') return 'off: the chords held';
    if (d.pulseMode === 'duck') return `duck at slot 1 · ${pct(d.pulseDepth)}`;
    return `${d.pulseMode} gate · ${pct(d.pulseDepth)}`;
});
</script>

<style>
/* ── Item 52's mockups: the section's grid per layout (an id, to win over DrumSequencer's) ── */
.m52 {
    display: contents;
}

.m52-card {
    display: flex;
    align-items: stretch;
    gap: 10px;
    min-width: 0;
    min-height: 0;
    padding: 10px 12px !important;
    overflow: hidden;
}

.m52-col {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.m52-card .sp-minis {
    align-content: center;
}

.m52-card .sp-minis.four {
    grid-template-columns: auto auto;
    gap: 6px 10px;
}

.m52-card .sp-minis.six {
    grid-template-columns: auto auto;
    gap: 4px 10px;
}

.m52-val {
    font: 700 8.5px Cousine, ui-monospace, monospace;
    color: var(--pt-text, #fff);
    opacity: .7;
}

/* Swarm's screen */
.m52-scr {
    cursor: pointer;
}

.m52-scr svg {
    position: absolute;
    inset: 34px 0 6px;
    width: 100%;
    height: calc(100% - 40px);
}

.m52-scr .sp-title small + small {
    margin-top: 2px;
}

.m52-voice {
    fill: none;
    stroke-linecap: round;
    stroke-width: 1.1;
    opacity: .8;
    vector-effect: non-scaling-stroke;
}

.m52-envline {
    stroke-dasharray: 3 4;
    opacity: .7;
}

.m52-empty {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    font: 700 11px Cousine, ui-monospace, monospace;
    color: var(--sp-ink);
    opacity: .6;
}

.m52-keyrow {
    flex: none;
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
}

.m52-keyrow .sp-keys {
    flex: 1 1 0;
    min-width: 0;
}

.m52-keyrow .sp-key {
    height: 20px;
}

.m52-grain {
    flex: 0 0 110px !important;
}

/* Spin, Bounce, Rise are longer words than 1 2 4 */
.m52-dshape {
    flex-grow: 1.5 !important;
}

.m52-dlen .sp-key:last-child {
    flex-grow: 1.8;
}

.m52-keyrow.is-off .sp-keys {
    opacity: .5;
}

.m52-cap {
    flex: none;
    font: 700 8px Cousine, ui-monospace, monospace;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--pt-text-dim, #b9a8d8);
}

.m52-hint {
    flex: 1 1 auto;
    text-transform: none;
    letter-spacing: .02em;
    opacity: .8;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

/* Chord's keyboard */
.m52-kbscr svg {
    inset: 4px 6px 6px;
    width: calc(100% - 12px);
    height: calc(100% - 10px);
}

.m52-kw {
    fill: color-mix(in oklab, var(--sp-ink) 22%, transparent);
}

.m52-kb {
    fill: var(--sp-bg);
    stroke: color-mix(in oklab, var(--sp-ink) 22%, transparent);
    stroke-width: .5;
}

.m52-kstem {
    stroke-width: 1;
    stroke-dasharray: 2 2;
    vector-effect: non-scaling-stroke;
}

.m52-kname {
    position: absolute;
    transform: translate(-50%, -50%);
    margin-left: 6px;
    font: 700 9px Cousine, ui-monospace, monospace;
    white-space: nowrap;
    pointer-events: none;
}

.m52-chord .sp-title.right {
    top: 5px;
}

.m52-kbv svg {
    inset: 6px auto 6px 8px;
    width: 46%;
    height: calc(100% - 12px);
}

.m52-kvname {
    left: calc(8px + 46% * 0.4);
    transform: translateY(-50%);
    margin-left: 0;
}

.m52-kbv .sp-title.right {
    top: auto;
    bottom: 6px;
}

.m52-kbv .sp-title small + small {
    margin-top: 2px;
}

.m52-oct {
    flex: 0 0 96px !important;
}

/* Fades */
.m52-fades .sp-pad {
    flex: 1 1 0;
}

/* Movement */
.m52-move {
    gap: 12px;
}

.m52-xycol {
    flex: none;
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-height: 0;
}

.m52-xycol .df-xy {
    flex: 1 1 auto;
    min-height: 0;
    aspect-ratio: 1;
}

.m52-minirow {
    display: flex;
    justify-content: space-around;
}

.m52-motion {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.m52-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}

.m52-name {
    font: 700 10px Cousine, ui-monospace, monospace;
    letter-spacing: .14em;
    text-transform: uppercase;
    color: var(--pt-text, #fff);
}

.m52-depth {
    flex-direction: row !important;
    gap: 6px !important;
}

.m52-depth > span {
    display: inline-block;
    min-width: 10ch;
}

.m52-shapes {
    flex-wrap: wrap;
}

.m52-shapes .sp-key {
    flex: 1 1 40%;
    height: 20px;
}

.m52-motion.is-off .sp-keys {
    opacity: .5;
}

.m52-keyrow.is-swell .sp-keys {
    opacity: .3;
}

/* Pulse: a screen as the LFO card's, its gate or duck over a bar */
.m52-pulse {
    display: flex;
    gap: 10px;
    min-width: 0;
    min-height: 0;
}

.m52-pulsescr {
    cursor: default;
    min-height: 54px;
}

.m52-pulsescr svg {
    inset: 18px 0 0;
    height: calc(100% - 18px);
}

.m52-beat {
    stroke: color-mix(in oklab, var(--sp-ink) 16%, transparent);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
}

.m52-tick {
    fill: color-mix(in oklab, var(--sp-ink) 22%, transparent);
}

.m52-tick.on {
    fill: var(--hw-led, #5dffb0);
}

.m52-pline {
    fill: none;
    stroke: var(--sp-ink);
    stroke-width: 1.6;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
}

.m52-pulse.is-off .m52-pline {
    opacity: .35;
}

.m52-pulse .sp-title em,
.m52-which {
    font-style: normal;
    color: var(--hw-led, #5dffb0);
}

.m52-pmodes .sp-key {
    height: 20px;
}

/* ── A: as the Synth's ── */
@media (min-width: 1200px) {
    #sound-panel[data-mock52="a"] {
        grid-template-columns: minmax(0, 1fr) calc(50% - 7px);
        grid-template-rows: auto minmax(0, 1fr) minmax(0, 1fr) auto;
        grid-template-areas: "title title" "swarm chord" "swarm fades" "move fx";
    }

    #sound-panel[data-mock52="b"] {
        grid-template-columns: 220px minmax(0, 1fr) calc(50% - 7px);
        grid-template-rows: auto minmax(0, 1fr) auto auto auto;
        grid-template-areas: "title title title" "move swarm swarm" "fades fades fx" "chord chord fx" "pulse pulse fx";
    }

    #sound-panel[data-mock52="c"] {
        grid-template-columns: minmax(0, 1fr) calc(50% - 229px) 210px;
        grid-template-rows: auto minmax(0, 1fr) auto;
        grid-template-areas: "title title title" "swarm swarm chord" "move fx fx";
    }
}

@media (max-width: 1199.98px) {
    .ds-grid:not([data-tab="fx"]) #sound-panel[data-mock52="a"] {
        grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
        grid-template-rows: auto minmax(0, 1fr) minmax(0, 1fr) auto;
        grid-template-areas: "title title" "swarm chord" "swarm fades" "move move";
    }

    .ds-grid:not([data-tab="fx"]) #sound-panel[data-mock52="b"] {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr);
        grid-template-rows: auto minmax(0, 1fr) auto;
        grid-template-areas: "title title title" "move swarm swarm" "fades chord pulse";
    }

    .ds-grid:not([data-tab="fx"]) #sound-panel[data-mock52="c"] {
        grid-template-columns: minmax(0, 1fr) 210px;
        grid-template-rows: auto minmax(0, 1fr) auto;
        grid-template-areas: "title title" "swarm chord" "move move";
    }

    .ds-grid[data-tab="fx"] .ds-sound > .m52 {
        display: none;
    }
}

@media (max-width: 719.98px) {
    .ds-grid:not([data-tab="fx"]) #sound-panel[data-mock52] {
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: auto;
        grid-template-areas: "title" "swarm" "chord" "fades" "move";
    }

    .ds-grid:not([data-tab="fx"]) #sound-panel[data-mock52="b"] {
        grid-template-areas: "title" "move" "swarm" "fades" "chord" "pulse";
    }

    .ds-grid:not([data-tab="fx"]) #sound-panel[data-mock52="c"] {
        grid-template-areas: "title" "swarm" "chord" "move";
    }

    /* B: the X/Y pad beside Motion, as A's */
    .m52-b .m52-move {
        display: grid;
        grid-template-columns: 140px minmax(0, 1fr);
        grid-template-areas: "xy motion";
        gap: 8px 12px;
    }

    .m52-b .m52-xycol {
        grid-area: xy;
    }

    .m52-b .m52-xycol .df-xy {
        aspect-ratio: 1 !important;
        min-height: 0 !important;
    }

    .m52-b .m52-motion {
        grid-area: motion;
        padding-top: 0 !important;
        border-top: 0 !important;
        justify-content: center;
    }

    /* The Swarm's keys in two rows: the grains and the shapes, then every */
    .m52-swarm .m52-keyrow {
        flex-wrap: wrap;
    }

    .m52-swarm .m52-dshape {
        flex: 1 1 55% !important;
    }

    .m52-swarm .m52-dlen {
        flex: 1 1 70% !important;
    }

    .m52-c .m52-chord .m52-keyrow .m52-cap {
        display: inline;
    }

    .m52-c .m52-chord .m52-keyrow {
        flex-wrap: nowrap;
    }

    .m52-c .m52-chord .m52-oct {
        flex: 0 0 96px !important;
    }

    .m52-c .m52-chord .m52-voi {
        flex: 1 1 0 !important;
    }
}

/* The cards' insides per layout */
.m52-swarm {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-rows: minmax(0, 1fr) auto;
    gap: 8px 12px;
}

.m52-swarm .m52-scr,
.m52-swarm .m52-big {
    grid-column: 1;
    grid-row: 1;
    min-height: 120px;
}

.m52-swarm > .sp-minis {
    grid-column: 2;
    grid-row: 1;
}

.m52-swarm > .m52-keyrow {
    grid-column: 1 / -1;
    grid-row: 2;
}

.m52-pread {
    font-weight: 400 !important;
    letter-spacing: .06em !important;
    opacity: .85;
}

.m52-chord .m52-kbscr {
    flex: 1 1 0;
    min-height: 70px;
}

/* A and C: Movement is the X/Y pad, Motion beside it, Pulse along the bottom */
.m52-a .m52-move,
.m52-c .m52-move {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) auto;
    grid-template-areas: "xy motion" "pulse pulse";
    gap: 8px 12px;
}

.m52-a .m52-xycol,
.m52-c .m52-xycol {
    grid-area: xy;
    width: 150px;
}

.m52-a .m52-motion,
.m52-c .m52-motion {
    grid-area: motion;
    justify-content: center;
}

.m52-a .m52-move > .m52-pulse,
.m52-c .m52-move > .m52-pulse {
    grid-area: pulse;
    padding-top: 8px;
    border-top: 1px solid color-mix(in oklab, var(--pt-text-dim, #b9a8d8) 20%, transparent);
}

@media (max-width: 1199.98px) {
    /* Movement across: the X/Y pad, Motion, Pulse side by side */
    .m52-a .m52-move,
    .m52-c .m52-move {
        grid-template-columns: auto minmax(0, .8fr) minmax(0, 1fr);
        grid-template-rows: minmax(0, 1fr);
        grid-template-areas: "xy motion pulse";
    }

    .m52-a .m52-move > .m52-pulse,
    .m52-c .m52-move > .m52-pulse {
        padding-top: 0;
        padding-left: 12px;
        border-top: 0;
        border-left: 1px solid color-mix(in oklab, var(--pt-text-dim, #b9a8d8) 20%, transparent);
    }

    .m52-a .m52-xycol,
    .m52-c .m52-xycol {
        width: 170px;
    }

    /* Pulse's screen a bar's strip, not the row's height */
    .m52-a .m52-move > .m52-pulse,
    .m52-c .m52-move > .m52-pulse {
        align-self: center;
    }

    .m52-a .m52-move > .m52-pulse .m52-pulsescr,
    .m52-c .m52-move > .m52-pulse .m52-pulsescr {
        flex: none;
        height: 110px;
    }
}

@media (max-width: 719.98px) {
    .m52-a .m52-move,
    .m52-c .m52-move {
        grid-template-columns: auto minmax(0, 1fr);
        grid-template-rows: auto auto;
        grid-template-areas: "xy motion" "pulse pulse";
    }

    .m52-a .m52-move > .m52-pulse,
    .m52-c .m52-move > .m52-pulse {
        padding-left: 0;
        padding-top: 8px;
        border-left: 0;
        border-top: 1px solid color-mix(in oklab, var(--pt-text-dim, #b9a8d8) 20%, transparent);
    }

    .m52-a .m52-xycol,
    .m52-c .m52-xycol {
        width: 140px;
    }

    .m52-a .m52-move > .m52-pulse .m52-pulsescr,
    .m52-c .m52-move > .m52-pulse .m52-pulsescr {
        height: 54px;
    }

    .m52-swarm {
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: 150px auto auto;
    }

    .m52-swarm > .sp-minis {
        grid-column: 1;
        grid-row: 2;
    }

    .m52-swarm > .m52-keyrow {
        grid-row: 3;
        flex-wrap: wrap;
    }

    .m52-swarm .sp-minis.four,
    .m52-swarm .sp-minis.six {
        grid-auto-flow: column;
        grid-template-columns: none;
        justify-content: space-around;
    }
}

/* B: Movement is today's X/Y card (the pad, its minis, Motion under) */
.m52-b .m52-move {
    flex-direction: column;
    gap: 8px;
}

.m52-b .m52-xycol {
    flex: 1 1 auto;
}

.m52-b .m52-motion {
    flex: none;
    padding-top: 6px;
    border-top: 1px solid color-mix(in oklab, var(--pt-text-dim, #b9a8d8) 20%, transparent);
}

.m52-b .m52-xycol .df-xy {
    aspect-ratio: auto;
}

/* B: Fades, Chord and Pulse as strips beside the pedals (three across under 1200 px) */
.m52-b .m52-fades .sp-pad {
    min-height: 66px;
}

.m52-b .m52-chord .m52-kbscr {
    min-height: 58px;
}

.m52-b .m52-pulsecard .m52-pulsescr {
    min-height: 48px;
}

@media (max-width: 1199.98px) {
    .m52-b .m52-xycol .df-xy {
        aspect-ratio: auto;
        min-height: 150px;
    }

    .m52-b .m52-chord .m52-keyrow {
        flex-wrap: wrap;
    }

    .m52-b .m52-chord .m52-keyrow .m52-cap {
        display: none;
    }

    .m52-b .m52-chord .m52-oct,
    .m52-b .m52-chord .m52-voi {
        flex: 1 1 100% !important;
    }
}

/* C: the Chord column, its keys in two rows (Octave, Voicing); the keyboard upright from 720 px */
.m52-c .m52-chord .m52-keyrow {
    flex-wrap: wrap;
}

.m52-c .m52-chord .m52-keyrow .m52-cap {
    display: none;
}

.m52-c .m52-chord .m52-oct,
.m52-c .m52-chord .m52-voi {
    flex: 1 1 100% !important;
}

.m52-kbv {
    display: none;
}

.m52-c .m52-kbv {
    display: block;
}

.m52-c .m52-kbh {
    display: none;
}

@media (max-width: 719.98px) {
    .m52-c .m52-kbv {
        display: none;
    }

    .m52-c .m52-kbh {
        display: block;
    }
}
</style>
