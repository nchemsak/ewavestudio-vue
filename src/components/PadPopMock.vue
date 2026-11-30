<!-- MOCKUP ONLY (item 33): three designs for the pad settings pop-up, behind ?mock=A|B|C.
     &drum=1 shows item 34's drum step in the same design (for the look only). -->
<template>
    <teleport to="body">
        <div v-if="openLocal" ref="rootEl" class="pm" :class="[`pm-${variant}`, { 'pm-drum': drum, 'pm-bass': bass, 'pm-up': place.up }]"
            :style="{ left: `${place.x}px`, top: `${place.y}px`, '--nub-x': `${place.nub}px`, '--note': noteColour }"
            role="dialog" :aria-label="dialogTitle" @click.stop>
            <span class="pm-nub" aria-hidden="true"></span>

            <!-- ───────────── A: a screen on top ───────────── -->
            <template v-if="variant === 'A'">
                <div class="pm-head">
                    <span class="pm-title">{{ dialogTitle }}</span>
                    <button type="button" class="hw-cap hw-cap-sm pm-x" aria-label="Close" @click="close">✕</button>
                </div>
                <button type="button" class="pm-screen" :title="drum ? 'Hear the step' : 'Hear the pad'" @click="emit('audition', currentHz)">
                    <span v-if="!drum" class="pm-read">
                        <b class="pm-big">{{ noteName }}</b>
                        <span class="pm-small">{{ displayHz }} Hz<template v-if="detuneCentsLocal"> · {{ detuneCentsLocal > 0 ? '+' : '' }}{{ detuneCentsLocal }}¢</template></span>
                    </span>
                    <span v-else class="pm-read">
                        <b class="pm-big pm-big-drum">{{ drumChance }}%</b>
                        <span class="pm-small">{{ everyText }}</span>
                    </span>
                    <svg class="pm-plot" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true">
                        <line x1="0" x2="200" y1="30" y2="30" class="pm-mid" />
                        <path v-for="(h, k) in hitPaths" :key="k" :d="h" class="pm-wave" />
                        <g v-if="(drum ? false : noiseLocal) && !bass">
                            <circle v-for="(d, k) in noiseDots" :key="k" :cx="d[0]" :cy="d[1]" r="0.9" class="pm-dot" />
                        </g>
                        <g v-if="drum && drumChance < 100">
                            <circle v-for="(d, k) in chanceDots" :key="k" :cx="d[0]" :cy="d[1]" r="0.8" class="pm-dot" />
                        </g>
                    </svg>
                    <span v-if="tag" class="pm-tag">{{ tag }}</span>
                </button>

                <template v-if="!drum && !bass">
                    <div class="pm-waves" role="radiogroup" aria-label="Wave">
                        <button v-for="w in waveChoices" :key="w" type="button" class="sp-key pm-wkey" :class="{ on: waveLocal === w }" role="radio"
                            :aria-checked="waveLocal === w" :aria-label="padWaveLabel(w)" :title="padWaveLabel(w)" @click="setWave(w)">
                            <WaveIcon :wave="w" />
                        </button>
                    </div>
                    <div class="pm-line">
                        <button type="button" class="hw-cap hw-cap-sm hw-led-left pm-noise" :class="{ on: noiseLocal }" :aria-pressed="noiseLocal"
                            :title="noiseCardOff ? 'Noise (the Noise card is off: on turns it on for this pad)' : 'Noise on this pad'" @click="toggleNoise">Noise</button>
                        <div class="pm-sw" role="radiogroup" aria-label="Repeats" title="Repeats: quick hits within the step">
                            <button v-for="n in RATCHET_COUNTS" :key="n" type="button" class="sp-key" :class="{ on: ratchet === n }" role="radio"
                                :aria-checked="ratchet === n" @click="emit('update:ratchet', n)">×{{ n }}</button>
                        </div>
                        <div class="pm-sw" role="radiogroup" aria-label="Repeat notes">
                            <button v-for="m in NOTE_CHOICES" :key="m.id" type="button" class="sp-key pm-ikey" :class="{ on: repeatNotes === m.id }" role="radio"
                                :aria-checked="repeatNotes === m.id" :aria-label="m.long" :title="m.long" :disabled="(ratchet ?? 1) < 2"
                                @click="emit('update:repeatNotes', m.id)">
                                <svg viewBox="0 0 16 10" aria-hidden="true"><circle v-for="(y, k) in m.dots" :key="k" :cx="3 + k * 5" :cy="y" r="1.6" /></svg>
                            </button>
                        </div>
                    </div>
                </template>
                <template v-if="drum">
                    <div class="pm-line">
                        <div class="pm-sw" role="radiogroup" aria-label="Repeats">
                            <button v-for="n in RATCHET_COUNTS" :key="n" type="button" class="sp-key" :class="{ on: drumRepeats === n }" role="radio"
                                :aria-checked="drumRepeats === n" @click="drumRepeats = n">×{{ n }}</button>
                        </div>
                        <button type="button" class="hw-cap hw-cap-sm hw-led-left pm-noise" :class="{ on: drumGhost }" :aria-pressed="drumGhost"
                            title="Ghost: a soft hit that plays half the time" @click="drumGhost = !drumGhost">Ghost</button>
                    </div>
                    <div class="pm-line">
                        <span class="pm-cap">Chance</span>
                        <div class="pm-sw pm-grow" role="radiogroup" aria-label="Chance">
                            <button v-for="c in CHANCES" :key="c" type="button" class="sp-key" :class="{ on: drumChance === c }" role="radio"
                                :aria-checked="drumChance === c" @click="drumChance = c">{{ c }}%</button>
                        </div>
                    </div>
                    <div class="pm-line">
                        <span class="pm-cap">Every</span>
                        <div class="pm-sw pm-grow" role="radiogroup" aria-label="Every">
                            <button v-for="e in EVERY" :key="e.id" type="button" class="sp-key" :class="{ on: drumEvery === e.id }" role="radio"
                                :aria-checked="drumEvery === e.id" @click="drumEvery = e.id">{{ e.label }}</button>
                        </div>
                    </div>
                </template>
                <div v-if="!drum" class="pm-kbrow">
                    <button type="button" class="hw-cap hw-cap-sm pm-oct" aria-label="Octave down" title="Octave down" :disabled="!canOct(-1)" @click="stepOct(-1)">
                        <small>OCT</small>◂</button>
                    <div class="kb" role="group" aria-label="Note">
                        <div v-for="key in NATURALS" :key="key.n" class="kb-cell">
                            <button class="kb-white" :class="{ 'is-active': (baseMidi % 12) === key.idx }" :disabled="isNoteDisabled(key.idx, octave)"
                                @click="pickSemitone(key.idx)">{{ key.n }}</button>
                            <button v-if="key.hasSharp" class="kb-black" :class="{ 'is-active': (baseMidi % 12) === key.sharpIdx }"
                                :disabled="isNoteDisabled(key.sharpIdx, octave)" :aria-label="`${key.n}#`" @click="pickSemitone(key.sharpIdx)"></button>
                        </div>
                    </div>
                    <button type="button" class="hw-cap hw-cap-sm pm-oct" aria-label="Octave up" title="Octave up" :disabled="!canOct(1)" @click="stepOct(1)">
                        <small>OCT</small>▸</button>
                    <div class="sp-mini pm-fine">
                        <Knob aria-label="Fine tune" label="Fine" hideLabel size="mini" :value-text="`${detuneCentsLocal} cents`" v-model="detuneCentsLocal"
                            :min="-100" :max="100" :step="1" :detents="[0]" />
                        <span>Fine</span>
                    </div>
                </div>
            </template>

            <!-- ───────────── B: wide, the note | the step ───────────── -->
            <template v-else-if="variant === 'B'">
                <div class="pm-head">
                    <span class="pm-title">{{ dialogTitle }}</span>
                    <button type="button" class="hw-cap hw-cap-sm pm-x" aria-label="Close" @click="close">✕</button>
                </div>
                <div class="pm-halves">
                    <section v-if="!drum" class="pm-half pm-note-half" aria-label="Note">
                        <div class="pm-half-head">
                            <span class="pm-cap">Note</span>
                            <span class="pm-lcd"><b>{{ noteName }}</b><input class="pm-hz" type="number" :min="minHz" :max="maxHz" step="0.01" v-model.number="hzInput" aria-label="Hz" /><i>Hz</i></span>
                            <div class="sp-mini pm-fine">
                                <Knob aria-label="Fine tune" label="Fine" hideLabel size="mini" :value-text="`${detuneCentsLocal} cents`" v-model="detuneCentsLocal"
                                    :min="-100" :max="100" :step="1" :detents="[0]" />
                                <span>Fine</span>
                            </div>
                        </div>
                        <div class="kb" role="group" aria-label="Note">
                            <div v-for="key in NATURALS" :key="key.n" class="kb-cell">
                                <button class="kb-white" :class="{ 'is-active': (baseMidi % 12) === key.idx }" :disabled="isNoteDisabled(key.idx, octave)"
                                    @click="pickSemitone(key.idx)">{{ key.n }}</button>
                                <button v-if="key.hasSharp" class="kb-black" :class="{ 'is-active': (baseMidi % 12) === key.sharpIdx }"
                                    :disabled="isNoteDisabled(key.sharpIdx, octave)" :aria-label="`${key.n}#`" @click="pickSemitone(key.sharpIdx)"></button>
                            </div>
                        </div>
                        <div class="pm-sw pm-octs" role="radiogroup" aria-label="Octave">
                            <button v-for="o in availableOctaves" :key="o" type="button" class="sp-key" :class="{ on: octave === o }" role="radio"
                                :aria-checked="octave === o" :aria-label="`Octave ${o}`" @click="pickOctave(o)">{{ o }}</button>
                        </div>
                    </section>
                    <section v-if="!bass" class="pm-half pm-step-half" aria-label="Step">
                        <template v-if="!drum">
                            <div class="pm-row">
                                <span class="pm-cap">Wave</span>
                                <div class="pm-stepper">
                                    <button type="button" class="hw-cap hw-cap-sm pm-step" aria-label="Previous wave" @click="stepWave(-1)">◂</button>
                                    <button type="button" class="pm-step-name" :aria-label="`Wave: ${padWaveLabel(waveLocal)}`" aria-haspopup="listbox" :aria-expanded="list === 'wave'"
                                        @click.stop="list = list === 'wave' ? null : 'wave'">
                                        <WaveIcon :wave="waveLocal" /><span>{{ padWaveLabel(waveLocal) }}</span><span class="pm-caret">▾</span></button>
                                    <button type="button" class="hw-cap hw-cap-sm pm-step" aria-label="Next wave" @click="stepWave(1)">▸</button>
                                    <div v-if="list === 'wave'" class="pm-list" role="listbox" aria-label="Wave">
                                        <button v-for="w in waveChoices" :key="w" type="button" role="option" class="pm-list-item" :class="{ on: waveLocal === w }"
                                            :aria-selected="waveLocal === w" @click.stop="setWave(w); list = null"><WaveIcon :wave="w" />{{ padWaveLabel(w) }}</button>
                                    </div>
                                </div>
                                <button type="button" class="hw-cap hw-cap-sm hw-led-left pm-noise" :class="{ on: noiseLocal }" :aria-pressed="noiseLocal"
                                    @click="toggleNoise">Noise</button>
                            </div>
                            <div class="pm-row">
                                <span class="pm-cap">Repeats</span>
                                <div class="pt-seg pt-seg-sm pm-seg" role="radiogroup" aria-label="Repeats">
                                    <button v-for="n in RATCHET_COUNTS" :key="n" type="button" class="pt-seg-btn hw-led-top" :class="{ 'is-active': ratchet === n }" role="radio"
                                        :aria-checked="ratchet === n" @click="emit('update:ratchet', n)">×{{ n }}</button>
                                </div>
                            </div>
                            <div class="pm-row">
                                <span class="pm-cap">Notes</span>
                                <div class="pt-seg pt-seg-sm pm-seg" role="radiogroup" aria-label="Repeat notes">
                                    <button v-for="m in NOTE_CHOICES" :key="m.id" type="button" class="pt-seg-btn hw-led-top" :class="{ 'is-active': repeatNotes === m.id }" role="radio"
                                        :aria-checked="repeatNotes === m.id" :disabled="(ratchet ?? 1) < 2" @click="emit('update:repeatNotes', m.id)">{{ m.label }}</button>
                                </div>
                            </div>
                        </template>
                        <template v-else>
                            <div class="pm-row">
                                <span class="pm-cap">Repeats</span>
                                <div class="pt-seg pt-seg-sm pm-seg" role="radiogroup" aria-label="Repeats">
                                    <button v-for="n in RATCHET_COUNTS" :key="n" type="button" class="pt-seg-btn hw-led-top" :class="{ 'is-active': drumRepeats === n }" role="radio"
                                        :aria-checked="drumRepeats === n" @click="drumRepeats = n">×{{ n }}</button>
                                </div>
                            </div>
                            <div class="pm-row">
                                <span class="pm-cap">Chance</span>
                                <div class="pt-seg pt-seg-sm pm-seg" role="radiogroup" aria-label="Chance">
                                    <button v-for="c in CHANCES" :key="c" type="button" class="pt-seg-btn hw-led-top" :class="{ 'is-active': drumChance === c }" role="radio"
                                        :aria-checked="drumChance === c" @click="drumChance = c">{{ c }}%</button>
                                </div>
                            </div>
                            <div class="pm-row">
                                <span class="pm-cap">Every</span>
                                <div class="pt-seg pt-seg-sm pm-seg" role="radiogroup" aria-label="Every">
                                    <button v-for="e in EVERY" :key="e.id" type="button" class="pt-seg-btn hw-led-top" :class="{ 'is-active': drumEvery === e.id }" role="radio"
                                        :aria-checked="drumEvery === e.id" @click="drumEvery = e.id">{{ e.label }}</button>
                                </div>
                                <button type="button" class="hw-cap hw-cap-sm hw-led-left pm-noise" :class="{ on: drumGhost }" :aria-pressed="drumGhost"
                                    @click="drumGhost = !drumGhost">Ghost</button>
                            </div>
                        </template>
                    </section>
                </div>
            </template>

            <!-- ───────────── C: steppers, the rest in lists ───────────── -->
            <template v-else>
                <div class="pm-head">
                    <span class="pm-title">{{ dialogTitle }}</span>
                    <button type="button" class="hw-cap hw-cap-sm pm-x" aria-label="Close" @click="close">✕</button>
                </div>
                <template v-if="!drum">
                    <div class="pm-row">
                        <span class="pm-cap">Note</span>
                        <div class="pm-stepper">
                            <button type="button" class="hw-cap hw-cap-sm pm-step" aria-label="A semitone down" @click="stepSemi(-1)">◂</button>
                            <button type="button" class="pm-step-name pm-note-name" :aria-label="`Note: ${noteName}`" aria-haspopup="dialog" :aria-expanded="list === 'note'"
                                @click.stop="list = list === 'note' ? null : 'note'">
                                <b>{{ noteName }}</b><span class="pm-dim">{{ displayHzShort }} Hz</span><span class="pm-caret">▾</span></button>
                            <button type="button" class="hw-cap hw-cap-sm pm-step" aria-label="A semitone up" @click="stepSemi(1)">▸</button>
                        </div>
                        <div class="sp-mini pm-fine">
                            <Knob aria-label="Fine tune" label="Fine" hideLabel size="mini" :value-text="`${detuneCentsLocal} cents`" v-model="detuneCentsLocal"
                                :min="-100" :max="100" :step="1" :detents="[0]" />
                            <span>Fine</span>
                        </div>
                    </div>
                    <div v-if="list === 'note'" class="pm-drop" @click.stop>
                        <div class="kb" role="group" aria-label="Note">
                            <div v-for="key in NATURALS" :key="key.n" class="kb-cell">
                                <button class="kb-white" :class="{ 'is-active': (baseMidi % 12) === key.idx }" :disabled="isNoteDisabled(key.idx, octave)"
                                    @click="pickSemitone(key.idx)">{{ key.n }}</button>
                                <button v-if="key.hasSharp" class="kb-black" :class="{ 'is-active': (baseMidi % 12) === key.sharpIdx }"
                                    :disabled="isNoteDisabled(key.sharpIdx, octave)" :aria-label="`${key.n}#`" @click="pickSemitone(key.sharpIdx)"></button>
                            </div>
                        </div>
                        <div class="pm-drop-foot">
                            <div class="pm-sw" role="radiogroup" aria-label="Octave">
                                <button v-for="o in availableOctaves" :key="o" type="button" class="sp-key" :class="{ on: octave === o }" role="radio"
                                    :aria-checked="octave === o" :aria-label="`Octave ${o}`" @click="pickOctave(o)">{{ o }}</button>
                            </div>
                            <span class="pm-lcd pm-lcd-sm"><input class="pm-hz" type="number" :min="minHz" :max="maxHz" step="0.01" v-model.number="hzInput" aria-label="Hz" /><i>Hz</i></span>
                        </div>
                    </div>
                    <template v-if="!bass">
                        <div class="pm-row">
                            <span class="pm-cap">Wave</span>
                            <div class="pm-stepper">
                                <button type="button" class="hw-cap hw-cap-sm pm-step" aria-label="Previous wave" @click="stepWave(-1)">◂</button>
                                <button type="button" class="pm-step-name" :aria-label="`Wave: ${padWaveLabel(waveLocal)}`" aria-haspopup="listbox" :aria-expanded="list === 'wave'"
                                    @click.stop="list = list === 'wave' ? null : 'wave'">
                                    <WaveIcon :wave="waveLocal" /><span>{{ padWaveLabel(waveLocal) }}</span><span class="pm-caret">▾</span></button>
                                <button type="button" class="hw-cap hw-cap-sm pm-step" aria-label="Next wave" @click="stepWave(1)">▸</button>
                                <div v-if="list === 'wave'" class="pm-list" role="listbox" aria-label="Wave">
                                    <button v-for="w in waveChoices" :key="w" type="button" role="option" class="pm-list-item" :class="{ on: waveLocal === w }"
                                        :aria-selected="waveLocal === w" @click.stop="setWave(w); list = null"><WaveIcon :wave="w" />{{ padWaveLabel(w) }}</button>
                                </div>
                            </div>
                            <button type="button" class="hw-cap hw-cap-sm hw-led-left pm-noise" :class="{ on: noiseLocal }" :aria-pressed="noiseLocal"
                                @click="toggleNoise">Noise</button>
                        </div>
                        <div class="pm-row">
                            <span class="pm-cap">Hits</span>
                            <div class="pm-sw" role="radiogroup" aria-label="Repeats">
                                <button v-for="n in RATCHET_COUNTS" :key="n" type="button" class="sp-key" :class="{ on: ratchet === n }" role="radio"
                                    :aria-checked="ratchet === n" @click="emit('update:ratchet', n)">×{{ n }}</button>
                            </div>
                            <div class="pm-sw" role="radiogroup" aria-label="Repeat notes">
                                <button v-for="m in NOTE_CHOICES" :key="m.id" type="button" class="sp-key" :class="{ on: repeatNotes === m.id }" role="radio"
                                    :aria-checked="repeatNotes === m.id" :title="m.long" :disabled="(ratchet ?? 1) < 2" @click="emit('update:repeatNotes', m.id)">{{ m.short }}</button>
                            </div>
                        </div>
                    </template>
                </template>
                <template v-else>
                    <div class="pm-row">
                        <span class="pm-cap">Hits</span>
                        <div class="pm-sw" role="radiogroup" aria-label="Repeats">
                            <button v-for="n in RATCHET_COUNTS" :key="n" type="button" class="sp-key" :class="{ on: drumRepeats === n }" role="radio"
                                :aria-checked="drumRepeats === n" @click="drumRepeats = n">×{{ n }}</button>
                        </div>
                        <button type="button" class="hw-cap hw-cap-sm hw-led-left pm-noise" :class="{ on: drumGhost }" :aria-pressed="drumGhost"
                            @click="drumGhost = !drumGhost">Ghost</button>
                    </div>
                    <div class="pm-row">
                        <span class="pm-cap">Chance</span>
                        <div class="pm-stepper">
                            <button type="button" class="hw-cap hw-cap-sm pm-step" aria-label="Less often" @click="stepChance(1)">◂</button>
                            <span class="pm-step-name"><span>{{ drumChance }}%</span></span>
                            <button type="button" class="hw-cap hw-cap-sm pm-step" aria-label="More often" @click="stepChance(-1)">▸</button>
                        </div>
                    </div>
                    <div class="pm-row">
                        <span class="pm-cap">Every</span>
                        <div class="pm-stepper">
                            <button type="button" class="hw-cap hw-cap-sm pm-step" aria-label="Previous" @click="stepEvery(-1)">◂</button>
                            <span class="pm-step-name"><span>{{ everyText }}</span></span>
                            <button type="button" class="hw-cap hw-cap-sm pm-step" aria-label="Next" @click="stepEvery(1)">▸</button>
                        </div>
                    </div>
                </template>
            </template>
        </div>
    </teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import Knob from './Knob.vue';
import WaveIcon from './WaveIcon.vue';
import { WAVE_IDS, padWaveLabel, HARMONICS, harmonicCycle, type PadWave } from '../audio/waves';
import { SAMPLE_WAVE } from '../audio/sample';
import { RATCHET_COUNTS, type RepeatNotes } from '../audio/ratchet';
import { padHue } from '../lib/padColour';

type AnchorRect = { left: number; top: number; right: number; bottom: number; width: number; height: number };

const NOTE_CHOICES: { id: RepeatNotes; label: string; short: string; long: string; dots: number[] }[] = [
    { id: 'same', label: 'Same', short: 'Same', long: 'Same note each hit', dots: [5, 5, 5] },
    { id: 'up', label: 'Up ↑', short: 'Up', long: 'Up the key’s chord', dots: [8, 5, 2] },
    { id: 'down', label: 'Down ↓', short: 'Down', long: 'Down the key’s chord', dots: [2, 5, 8] },
];
const CHANCES = [100, 75, 50, 25];
const EVERY = [{ id: 1, label: 'Bar' }, { id: 2, label: '2nd' }, { id: 4, label: '4th' }];
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const NATURALS = [
    { n: 'C', idx: 0, hasSharp: true, sharpIdx: 1 }, { n: 'D', idx: 2, hasSharp: true, sharpIdx: 3 },
    { n: 'E', idx: 4, hasSharp: false, sharpIdx: -1 }, { n: 'F', idx: 5, hasSharp: true, sharpIdx: 6 },
    { n: 'G', idx: 7, hasSharp: true, sharpIdx: 8 }, { n: 'A', idx: 9, hasSharp: true, sharpIdx: 10 },
    { n: 'B', idx: 11, hasSharp: false, sharpIdx: -1 },
] as const;

const props = withDefaults(defineProps<{
    variant: 'A' | 'B' | 'C';
    open: boolean; hz: number; minHz: number; maxHz: number; anchorRect?: AnchorRect; title?: string;
    wave?: PadWave; hasSample?: boolean; noiseEnabled?: boolean; noiseCardOff?: boolean;
    ratchet?: number; repeatNotes?: RepeatNotes;
}>(), { title: 'Pad' });
const emit = defineEmits<{
    (e: 'update:open', v: boolean): void; (e: 'update:hz', v: number): void; (e: 'update:wave', v: PadWave): void;
    (e: 'update:noiseEnabled', v: boolean): void; (e: 'update:ratchet', v: number): void;
    (e: 'update:repeatNotes', v: RepeatNotes): void; (e: 'close'): void; (e: 'audition', hz: number): void;
}>();

const params = new URLSearchParams(location.search);
const drum = params.get('drum') === '1';
const bass = computed(() => !drum && props.wave === undefined);
const dialogTitle = computed(() => drum ? 'Snare · step 5' : props.title.replace(/^Pad /, 'Step '));

const openLocal = ref(props.open);
watch(() => props.open, v => (openLocal.value = v));
watch(openLocal, v => emit('update:open', v));
function close() { openLocal.value = false; emit('close'); }
const list = ref<null | 'wave' | 'note'>(null);

const rootEl = ref<HTMLElement | null>(null);
function onDocClick(e: MouseEvent) {
    const t = e.target as Element | null;
    if (t?.closest?.('.pad-settings-dot') || t?.closest?.('[data-keeps-pad-settings]')) return;
    if (rootEl.value && t && !rootEl.value.contains(t)) close();
    else if (list.value && t && !t.closest('.pm-list, .pm-drop, .pm-step-name')) list.value = null;
}
function onKey(e: KeyboardEvent) { if (e.key === 'Escape') { if (list.value) list.value = null; else close(); } }
onMounted(() => { document.addEventListener('mousedown', onDocClick, true); document.addEventListener('keydown', onKey, true); });
onBeforeUnmount(() => { document.removeEventListener('mousedown', onDocClick, true); document.removeEventListener('keydown', onKey, true); });

// Placement: under its pad (not over the pads beside it), a nub pointing at it; above when
// there's no room below
const size = ref({ w: 340, h: 280 });
function measure() { const r = rootEl.value?.getBoundingClientRect(); if (r) size.value = { w: r.width, h: r.height }; }
watch([openLocal, list, () => props.ratchet], () => nextTick(measure), { flush: 'post' });
onMounted(() => nextTick(measure));
function padRect(): AnchorRect | undefined {
    const a = props.anchorRect;
    if (!a) return undefined;
    const cx = a.left + a.width / 2;
    let best: DOMRect | null = null;
    for (const el of document.querySelectorAll('.padTEST')) {
        const r = el.getBoundingClientRect();
        if (!r.width || r.top < a.top - 4 || r.top > a.bottom + 80) continue;
        if (!best || Math.abs(r.left + r.width / 2 - cx) < Math.abs(best.left + best.width / 2 - cx)) best = r;
    }
    return best ?? a;
}
const tick = ref(0);
const place = computed(() => {
    void tick.value;
    const r = padRect();
    const m = 8, gap = 12;
    const vw = document.documentElement.clientWidth || innerWidth;
    const { w, h } = size.value;
    if (!r) return { x: (vw - w) / 2, y: 80, nub: w / 2, up: false };
    const cx = r.left + r.width / 2;
    let x = Math.min(vw - w - m, Math.max(m, cx - w / 2));
    let y = r.bottom + gap, up = false;
    if (y + h > innerHeight - m && r.top - gap - h > m) { y = (props.anchorRect?.top ?? r.top) - gap - h; up = true; }
    return { x, y, nub: Math.min(w - 18, Math.max(18, cx - x)), up };
});

// The note
const A4 = 440;
const midiToFreq = (m: number) => A4 * Math.pow(2, (m - 69) / 12);
const freqToMidi = (f: number) => Math.round(69 + 12 * Math.log2(f / A4));
const clampHz = (hz: number) => Math.max(props.minHz, Math.min(props.maxHz, hz));
const baseMidi = ref(0);
const detuneCentsLocal = ref(0);
let fine = false;
function syncFromHz(hz: number) { const c = clampHz(hz); const m = freqToMidi(c); baseMidi.value = m; detuneCentsLocal.value = Math.round(1200 * Math.log2(c / midiToFreq(m))); }
const currentHz = computed(() => clampHz(midiToFreq(baseMidi.value) * Math.pow(2, detuneCentsLocal.value / 1200)));
watch([baseMidi, detuneCentsLocal], () => { fine = true; emit('update:hz', currentHz.value); queueMicrotask(() => { fine = false; }); });
watch(() => props.hz, (hz) => { if (!fine && Number.isFinite(hz)) syncFromHz(hz); }, { immediate: true });
const displayHz = computed(() => currentHz.value.toFixed(2));
const displayHzShort = computed(() => currentHz.value >= 1000 ? Math.round(currentHz.value) : currentHz.value.toFixed(1).replace(/\.0$/, ''));
const octave = computed(() => Math.floor(baseMidi.value / 12) - 1);
const noteName = computed(() => `${NOTE_NAMES[baseMidi.value % 12]}${octave.value}`);
const noteColour = computed(() => `hsl(${padHue(currentHz.value, props.minHz, props.maxHz)} 90% 64%)`);
const inRange = (o: number, s: number) => { const f = midiToFreq((o + 1) * 12 + s); return f >= props.minHz && f <= props.maxHz; };
const availableOctaves = computed(() => { const out: number[] = []; for (let o = 0; o <= 8; o++) for (let s = 0; s < 12; s++) if (inRange(o, s)) { out.push(o); break; } return out; });
const isNoteDisabled = (s: number, o: number) => !inRange(o, s);
function pickSemitone(i: number) { if (isNoteDisabled(i, octave.value)) return; baseMidi.value = (octave.value + 1) * 12 + i; detuneCentsLocal.value = 0; emit('audition', currentHz.value); }
function pickOctave(o: number) { const s = baseMidi.value % 12; let m = (o + 1) * 12 + s; while (!inRange(o, m % 12) && m % 12 < 11) m++; baseMidi.value = m; detuneCentsLocal.value = 0; emit('audition', currentHz.value); }
const canOct = (d: number) => availableOctaves.value.includes(octave.value + d);
function stepOct(d: number) { if (canOct(d)) pickOctave(octave.value + d); }
function stepSemi(d: number) { const m = baseMidi.value + d; if (midiToFreq(m) < props.minHz || midiToFreq(m) > props.maxHz) return; baseMidi.value = m; detuneCentsLocal.value = 0; emit('audition', currentHz.value); }
const hzInput = computed({ get: () => +displayHz.value, set: (v: number) => { if (Number.isFinite(v)) syncFromHz(v); } });

// The wave, noise
const waveLocal = ref<PadWave>(props.wave ?? 'sine');
const waveChoices = computed<PadWave[]>(() => props.hasSample || props.wave === SAMPLE_WAVE ? [...WAVE_IDS, SAMPLE_WAVE] : [...WAVE_IDS]);
watch(() => props.wave, (v) => { if (v) waveLocal.value = v; });
function setWave(w: PadWave) { waveLocal.value = w; emit('update:wave', w); }
function stepWave(d: number) { const l = waveChoices.value; setWave(l[(l.indexOf(waveLocal.value) + d + l.length) % l.length]); }
const noiseLocal = computed(() => !!props.noiseEnabled);
function toggleNoise() { emit('update:noiseEnabled', !noiseLocal.value); }

// Item 34's drum step (for the look only)
const drumRepeats = ref(3);
const drumChance = ref(50);
const drumEvery = ref(2);
const drumGhost = ref(false);
const everyText = computed(() => drumEvery.value === 1 ? 'Every bar' : `Every ${drumEvery.value === 2 ? '2nd' : '4th'} bar`);
function stepChance(d: number) { const i = CHANCES.indexOf(drumChance.value); drumChance.value = CHANCES[Math.min(3, Math.max(0, i + d))]; }
function stepEvery(d: number) { const i = EVERY.findIndex(e => e.id === drumEvery.value); drumEvery.value = EVERY[Math.min(2, Math.max(0, i + d))].id; }

// A's screen: the step as it plays, a burst of the wave per hit
function waveAt(w: string, t: number): number {
    const p = t - Math.floor(t);
    switch (w) {
        case 'triangle': return 1 - 4 * Math.abs(p - 0.5);
        case 'sawtooth': return 1 - 2 * p;
        case 'square': return p < 0.5 ? 1 : -1;
        case 'pulse': return p < 0.25 ? 1 : -1;
        case 'organ': case 'hollow': case 'glass': {
            const c = cycles[w] ??= harmonicCycle(HARMONICS[w], 256);
            let mx = 0; for (const v of c) mx = Math.max(mx, Math.abs(v));
            return c[Math.floor(p * 256) % 256] / (mx || 1);
        }
        case 'sample': return Math.sin(2 * Math.PI * p * 3.1) * Math.cos(2 * Math.PI * p * 1.3) * (p < 0.5 ? 1 : 0.7);
        default: return Math.sin(2 * Math.PI * p);
    }
}
const cycles: Record<string, Float32Array> = {};
const hitPaths = computed(() => {
    const n = drum ? drumRepeats.value : (bass.value ? 1 : props.ratchet ?? 1);
    const notes = drum || bass.value ? 'same' : props.repeatNotes ?? 'same';
    const w = drum ? 'noise' : bass.value ? 'sawtooth' : waveLocal.value;
    const out: string[] = [];
    const W = 200 / n;
    for (let k = 0; k < n; k++) {
        const shift = n > 1 && notes !== 'same' ? (notes === 'up' ? -1 : 1) * (k - (n - 1) / 2) * 7 : 0;
        const cyc = Math.max(bass.value ? 6 : 2, Math.min(14, (currentHz.value / 110) * 2.2)) * (n > 1 ? 1.4 : 1);
        const amp = drum && drumGhost.value && k === 0 && n === 1 ? 9 : 20;
        let d = '';
        const steps = 120;
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const env = Math.exp(-t * (drum ? 5 : 2.6)) * Math.min(1, t * 30);
            const v = drum ? (Math.sin(i * 12.9898) * 43758.5453 % 1) * 1.6 : waveAt(w, t * cyc * (1 + (notes === 'up' ? k : notes === 'down' ? -k * 0.5 : 0) * 0.15));
            const x = k * W + 2 + t * (W - 4);
            const y = 30 + shift - v * amp * env;
            d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
        }
        out.push(d);
    }
    return out;
});
const seeded = (n: number) => { let s = 7; return Array.from({ length: n }, () => { s = (s * 16807) % 2147483647; return s / 2147483647; }); };
const noiseDots = computed(() => { const r = seeded(140); const out: number[][] = []; for (let i = 0; i < 70; i++) out.push([r[i * 2] * 200, 30 + (r[i * 2 + 1] - 0.5) * 34 * (1 - r[i * 2])]); return out; });
const chanceDots = computed(() => { const r = seeded(320); const out: number[][] = []; const k = Math.round(160 * (1 - drumChance.value / 100)); for (let i = 0; i < k; i++) out.push([r[i * 2] * 200, 30 + (r[i * 2 + 1] - 0.5) * 50]); return out; });
const tag = computed(() => {
    if (drum) return drumGhost.value ? `×${drumRepeats.value} · ghost` : `×${drumRepeats.value}`;
    if (bass.value) return 'Saw';
    const n = props.ratchet ?? 1;
    const arrow = n > 1 && props.repeatNotes === 'up' ? ' ↑' : n > 1 && props.repeatNotes === 'down' ? ' ↓' : '';
    return `${padWaveLabel(waveLocal.value)}${n > 1 ? ` · ×${n}${arrow}` : ''}${noiseLocal.value ? ' · noise' : ''}`;
});
</script>

<style scoped>
.pm {
    position: fixed;
    z-index: 1000;
    display: grid;
    gap: 8px;
    padding: 10px 12px 12px;
    border-radius: 10px;
    background: linear-gradient(180deg, color-mix(in oklab, var(--pt-panel), white 4%), var(--pt-panel));
    box-shadow: 0 0 0 1px rgb(255 255 255 / .09), 0 0 0 2px rgb(0 0 0 / .5), 0 18px 40px rgb(0 0 0 / .55);
    color: var(--pt-text);
    font-family: Cousine, ui-monospace, monospace;
}

.pm-A { width: 336px; }
.pm-B { width: 568px; }
.pm-B.pm-bass { width: 316px; }
.pm-B.pm-drum { width: 300px; }
.pm-C { width: 326px; }

/* The nub, pointing at its pad */
.pm-nub {
    position: absolute;
    left: calc(var(--nub-x) - 8px);
    top: -8px;
    width: 16px;
    height: 8px;
    background: color-mix(in oklab, var(--pt-panel), white 4%);
    clip-path: polygon(50% 0, 100% 100%, 0 100%);
    filter: drop-shadow(0 -1px 0 rgb(255 255 255 / .12));
}

.pm-up .pm-nub {
    top: auto;
    bottom: -8px;
    background: var(--pt-panel);
    clip-path: polygon(0 0, 100% 0, 50% 100%);
}

.pm-head {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 22px;
}

.pm-title {
    flex: 1;
    font-size: .72rem;
    font-weight: 700;
    letter-spacing: .14em;
    text-transform: uppercase;
    color: var(--pt-muted, #b9b1d0);
}

.pm-x {
    width: 24px;
    height: 22px;
    padding: 0;
    font-size: .75rem;
    line-height: 1;
}

.pm-cap {
    flex: none;
    font-size: .66rem;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--pt-muted, #b9b1d0);
}

/* ── A ── */
.pm-screen {
    --sp-bg: #0c1118;
    --sp-ink: #cfe0ff;
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 70px;
    padding: 0 10px;
    border: 0;
    border-radius: 6px;
    background: var(--sp-bg);
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .07), inset 0 2px 10px rgb(0 0 0 / .7), 0 0 0 2px rgb(0 0 0 / .45);
    color: var(--sp-ink);
    font: inherit;
    cursor: pointer;
    text-align: left;
}

.theme-analog .pm-screen { --sp-bg: #160f05; --sp-ink: #ffcf8a; }

.pm-read {
    flex: none;
    display: grid;
    gap: 2px;
    width: 92px;
}

.pm-big {
    font-size: 1.7rem;
    line-height: 1;
    color: var(--note);
    text-shadow: 0 0 12px color-mix(in oklab, var(--note), transparent 55%);
}

.pm-big-drum { color: var(--sp-ink); font-size: 1.45rem; }

.pm-small {
    font-size: .64rem;
    opacity: .8;
    white-space: nowrap;
}

.pm-plot {
    flex: 1;
    min-width: 0;
    height: 54px;
}

.pm-mid { stroke: var(--sp-ink); stroke-opacity: .14; stroke-dasharray: 2 3; vector-effect: non-scaling-stroke; }
.pm-wave { fill: none; stroke: var(--note); stroke-width: 1.4; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.pm-drum .pm-wave { stroke: var(--sp-ink); }
.pm-dot { fill: var(--sp-ink); opacity: .55; }

.pm-tag {
    position: absolute;
    right: 8px;
    top: 5px;
    font-size: .56rem;
    letter-spacing: .08em;
    text-transform: uppercase;
    opacity: .7;
}

.pm-waves {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    gap: 4px;
}

.pm-wkey {
    height: 26px !important;
    display: grid;
    place-items: center;
}

.pm-wkey :deep(svg) { width: 15px; height: 15px; }

.pm-line {
    display: flex;
    align-items: center;
    gap: 8px;
}

.pm-sw {
    display: flex;
    gap: 3px;
}

.pm-sw .sp-key {
    flex: none;
    min-width: 26px;
    height: 24px;
    padding: 0 5px;
    font-size: .66rem;
}

.pm-grow { flex: 1; }
.pm-grow .sp-key { flex: 1; }

.pm-ikey svg { width: 16px; height: 10px; fill: currentColor; }
.pm-sw .sp-key:disabled { opacity: .4; cursor: default; }

.pm-noise {
    height: 24px;
    padding-inline: 8px 9px !important;
    font-size: .66rem !important;
    letter-spacing: .06em;
    text-transform: uppercase;
}

.pm-A .pm-line > .pm-sw:last-child { margin-left: auto; }

.pm-kbrow {
    display: flex;
    align-items: stretch;
    gap: 5px;
}

.pm-oct {
    flex: none;
    width: 24px;
    padding: 0;
    display: grid;
    align-content: center;
    justify-items: center;
    gap: 2px;
    font-size: .8rem;
}

.pm-oct small { font-size: .45rem; letter-spacing: .06em; opacity: .75; }
.pm-oct:disabled { opacity: .35; }

.pm-fine {
    flex: none;
    justify-content: center;
    padding-left: 2px;
}

/* ── B ── */
.pm-halves {
    display: flex;
    gap: 14px;
}

.pm-half {
    display: grid;
    gap: 7px;
    align-content: start;
}

.pm-note-half { flex: 1 1 0; min-width: 0; }
.pm-step-half { flex: 0 0 254px; padding-left: 14px; border-left: 1px solid rgb(255 255 255 / .08); }
.pm-bass .pm-note-half, .pm-drum .pm-step-half { flex: 1; padding: 0; border: 0; }

.pm-half-head {
    display: flex;
    align-items: center;
    gap: 8px;
}

.pm-lcd {
    flex: 1;
    display: flex;
    align-items: baseline;
    gap: 6px;
    height: 26px;
    padding: 0 8px;
    border-radius: 5px;
    background: #0c1118;
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .07), inset 0 1px 5px rgb(0 0 0 / .7);
    color: #cfe0ff;
    font-size: .7rem;
    line-height: 26px;
}

.theme-analog .pm-lcd { background: #160f05; color: #ffcf8a; }
.pm-lcd b { color: var(--note); font-size: .9rem; }
.pm-lcd i { font-style: normal; opacity: .7; }

.pm-hz {
    width: 7ch;
    border: 0;
    padding: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: right;
    -moz-appearance: textfield;
}

.pm-hz::-webkit-inner-spin-button { display: none; }
.pm-octs .sp-key { flex: 1; }

.pm-row {
    position: relative;
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 30px;
}

.pm-row .pm-cap { width: 46px; }
.pm-B .pm-row .pm-cap { width: 56px; }

.pm-seg { flex: 1; display: flex; gap: 4px; }
.pm-seg .pt-seg-btn { flex: 1; padding-inline: 2px; }

.pm-stepper {
    position: relative;
    flex: 1;
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
}

.pm-step {
    flex: none;
    width: 22px;
    height: 26px;
    padding: 0;
    font-size: .78rem;
}

.pm-step-name {
    flex: 1;
    min-width: 0;
    height: 26px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 0 6px;
    border: 0;
    border-radius: 5px;
    background: #0c1118;
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .07), inset 0 1px 5px rgb(0 0 0 / .7);
    color: #cfe0ff;
    font: inherit;
    font-size: .66rem;
    letter-spacing: .06em;
    text-transform: uppercase;
    white-space: nowrap;
    cursor: pointer;
}

.theme-analog .pm-step-name { background: #160f05; color: #ffcf8a; }
span.pm-step-name { cursor: default; }
.pm-step-name :deep(svg) { width: 13px; height: 13px; flex: none; }
.pm-note-name b { color: var(--note); font-size: .85rem; letter-spacing: 0; }
.pm-dim { opacity: .65; text-transform: none; }
.pm-caret { font-size: .55rem; opacity: .7; }

.pm-list {
    position: absolute;
    left: 0;
    top: 30px;
    width: 236px;
    z-index: 5;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2px;
    padding: 5px;
    border-radius: 7px;
    background: var(--pt-panel);
    box-shadow: 0 0 0 1px rgb(255 255 255 / .1), 0 10px 24px rgb(0 0 0 / .6);
}

.pm-B .pm-list { left: auto; right: 0; }

.pm-list-item {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 5px 7px;
    border: 0;
    border-radius: 5px;
    background: none;
    color: var(--pt-text);
    font: inherit;
    font-size: .7rem;
    text-align: left;
    cursor: pointer;
}

.pm-list-item:hover { background: rgb(255 255 255 / .06); }
.pm-list-item.on { color: var(--hw-led); }
.pm-list-item :deep(svg) { width: 13px; height: 13px; }

/* ── C ── */
.pm-drop {
    display: grid;
    gap: 6px;
    padding: 8px;
    border-radius: 7px;
    background: rgb(0 0 0 / .22);
    box-shadow: inset 0 1px 4px rgb(0 0 0 / .5);
}

.pm-drop-foot {
    display: flex;
    align-items: center;
    gap: 6px;
}

.pm-drop-foot .pm-sw { flex: 1; }
.pm-drop-foot .pm-sw .sp-key { flex: 1; min-width: 0; }
.pm-lcd-sm { flex: none; width: 92px; }

/* ── the keyboard ── */
.kb {
    --gap: 2px;
    --whiteH: 64px;
    --blackH: 38px;
    flex: 1;
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: var(--gap);
    min-width: 0;
    --white1: color-mix(in oklab, white 94%, var(--pt-panel) 6%);
    --white2: color-mix(in oklab, white 82%, var(--pt-panel) 18%);
    --black1: color-mix(in oklab, #0b0f1a 90%, var(--pt-panel) 10%);
    --black2: color-mix(in oklab, #070a12 95%, var(--pt-panel) 5%);
}

.pm-B .kb { --whiteH: 70px; --blackH: 42px; }
.pm-C .kb { --whiteH: 60px; --blackH: 36px; }

.kb-cell { position: relative; height: var(--whiteH); }
.kb :where(button) { all: unset; box-sizing: border-box; cursor: pointer; line-height: 1; }

.kb-white {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding-bottom: 5px;
    border: 1px solid rgb(0 0 0 / .55);
    border-radius: 0 0 6px 6px;
    background: linear-gradient(180deg, var(--white1), var(--white2));
    box-shadow: inset 0 1px 0 rgb(255 255 255 / .06), 0 2px 0 rgb(0 0 0 / .55);
    color: #000;
    font-size: .68rem;
    font-weight: 700;
}

.kb-white:active { transform: translateY(1px); }
.kb-white.is-active {
    background: linear-gradient(180deg, color-mix(in oklab, var(--note), white 35%), var(--note));
    box-shadow: inset 0 2px 4px rgb(0 0 0 / .35), 0 1px 0 rgb(0 0 0 / .55);
    transform: translateY(1px);
}

.kb-white:disabled { opacity: .3; cursor: default; }

.kb-black {
    position: absolute;
    top: 0;
    right: calc(-30% - var(--gap) / 2);
    z-index: 2;
    width: 60%;
    height: var(--blackH);
    border: 1px solid rgb(0 0 0 / .7);
    border-radius: 0 0 4px 4px;
    background: linear-gradient(180deg, var(--black1), var(--black2));
    box-shadow: inset 0 1px 0 rgb(255 255 255 / .05), 0 2px 0 rgb(0 0 0 / .8);
}

.kb-black.is-active { background: linear-gradient(180deg, color-mix(in oklab, var(--note), black 25%), color-mix(in oklab, var(--note), black 50%)); }
.kb-black:disabled { opacity: .4; cursor: default; }

@media (max-width: 620px) {
    .pm-B:not(.pm-bass):not(.pm-drum) { width: min(100vw - 16px, 340px); }
    .pm-B .pm-halves { flex-direction: column; }
    .pm-B .pm-step-half { flex: none; padding: 10px 0 0; border-left: 0; border-top: 1px solid rgb(255 255 255 / .08); }
}
</style>
