<!-- src/components/PadSettingsPopover.vue -->
<!-- A pad's settings, opened by its ⋮ (the plan's item 33; option A of three mockups, "a screen
     on top"). It opens under its pad, a nub pointing at it, so the pattern stays in view (above
     the pad when there's no room below). A small screen draws what the pad plays: its note in
     its pad's colour, the Hz, and a burst of its wave per hit (rising or falling for Up or
     Down, specks for noise); a click on it plays the pad. Under it the waves as icon keys,
     Repeats ×1–×4 and what they play (dot keys: level, rising, falling), Every (item 75: the
     drum step's five keys, which bars the pad plays in, named on the screen too), and one octave
     of keys with ◂ OCT ▸ at its ends. A Bass pad gets the screen, Every and the keys. Its Noise switch
     went with the plan's item 42: the Noise strip under the Synth's pads sets which steps get
     noise (and the pop-up gets no Accent or Slide either: they're strips too).
     The note is picked from the keys: no Fine knob and no Hz box since item 33 (nothing used
     them), so a pad sits on a note; a pad an older project tuned between notes keeps its
     pitch until a key is clicked.
     A Drums step's (the plan's item 34, `drumStep`): the screen draws the slot's hit once per
     repeat, as loud as the step (a ghost's 30 %), with specks for a chance or a ghost, beside
     its velocity, chance and bars; under it ×1–×4 and Ghost, Chance (greyed out for a ghost)
     and Every as keys showing which bar of 2 or 4 it plays on. No keys for a note. -->
<template>
    <teleport to="body">
        <div v-if="openLocal" ref="rootEl" class="pad-popover" :data-machine="drumStep ? 'drums' : bass ? 'bass' : 'rhythm'" :class="{ 'is-above': place.above, 'is-bass': bass, 'has-every': !!padEvery }"
            :style="{ left: `${place.x}px`, top: `${place.y}px`, '--nub-x': `${place.nub}px`, '--note': noteColour }"
            role="dialog" :aria-label="title" @click.stop>
            <span class="pp-nub" aria-hidden="true"></span>
            <div class="pp-head">
                <span class="pp-title">{{ title }}</span>
                <button type="button" class="hw-cap hw-cap-sm pp-x" aria-label="Close" title="Close (Esc)" @click="close">✕</button>
            </div>

            <!-- The screen: what the pad plays; a click plays it (while stopped) -->
            <button type="button" class="pp-screen" :aria-label="drum ? 'Hear the step' : `Hear ${noteName}`" :title="drum ? 'Hear the step (while stopped)' : 'Hear the pad (while stopped)'"
                @click="emit('audition', props.hz)">
                <span v-if="drum" class="pp-read">
                    <b class="pp-note">{{ drumStep!.ghost ? 'Ghost' : `${Math.round(drumStep!.velocity * 100)}%` }}<small v-if="!drumStep!.ghost" class="pp-unit">vel</small></b>
                    <span class="pp-hz">{{ drumChanceText }}</span>
                    <span class="pp-hz">{{ everyText }}</span>
                </span>
                <span v-else class="pp-read">
                    <b class="pp-note">{{ noteName }}</b>
                    <span class="pp-hz">{{ props.hz.toFixed(2) }} Hz<template v-if="offCents"> · {{ offCents > 0 ? '+' : '' }}{{ offCents }}¢</template></span>
                    <span v-if="padEvery" class="pp-every-read">{{ EVERY_SHORT[padEvery] }}</span>
                </span>
                <svg class="pp-plot" :viewBox="`0 0 ${PLOT_W} ${PLOT_H}`" preserveAspectRatio="none" aria-hidden="true">
                    <line x1="0" :x2="PLOT_W" :y1="PLOT_H / 2" :y2="PLOT_H / 2" class="pp-mid" />
                    <template v-if="drum">
                        <path v-for="(d, k) in drumPaths" :key="k" :d="d" class="pp-hit" />
                    </template>
                    <path v-else v-for="(d, k) in hitPaths" :key="k" :d="d" class="pp-wave" />
                    <g v-if="noiseHeard">
                        <circle v-for="(p, k) in NOISE_SPECKS" :key="k" :cx="p[0]" :cy="p[1]" r="0.9" class="pp-speck" />
                    </g>
                </svg>
                <span class="pp-tag">{{ tag }}</span>
            </button>

            <template v-if="drum">
                <div class="pp-line">
                    <div class="pp-sw" role="group" aria-label="Repeats" title="Repeats: quick hits within the step (a roll)">
                        <button v-for="n in RATCHET_COUNTS" :key="n" type="button" class="sp-key" :class="{ on: drumStep!.repeats === n }"
                            :aria-pressed="drumStep!.repeats === n" @click="setDrum({ repeats: n })">×{{ n }}</button>
                    </div>
                    <button type="button" class="hw-cap hw-cap-sm hw-led-left pp-noise pp-ghost" :class="{ on: drumStep!.ghost }" :aria-pressed="drumStep!.ghost"
                        title="Ghost: a soft hit (30 %) that plays half the time" @click="setDrum({ ghost: !drumStep!.ghost })">Ghost</button>
                </div>
                <div class="pp-line">
                    <span class="pp-cap">Chance</span>
                    <div class="pp-sw pp-grow" role="group" aria-label="Chance">
                        <button v-for="c in CHANCES" :key="c" type="button" class="sp-key" :class="{ on: drumStep!.chance === c }" :disabled="drumStep!.ghost"
                            :aria-pressed="drumStep!.chance === c" @click="setDrum({ chance: c })">{{ c }}%</button>
                    </div>
                </div>
                <div class="pp-line">
                    <span class="pp-cap">Every</span>
                    <div class="pp-sw pp-grow" role="group" aria-label="Every">
                        <button v-for="e in EVERY" :key="e.id" type="button" class="sp-key pp-bars" :class="{ on: drumStep!.every === e.id }"
                            :aria-pressed="drumStep!.every === e.id" :aria-label="e.long" :title="e.long" @click="setDrum({ every: e.id })">
                            <i v-for="(lit, m) in e.dots" :key="m" :class="{ lit }"></i></button>
                    </div>
                </div>
            </template>

            <template v-else-if="!bass">
                <div class="pp-waves" role="group" aria-label="Wave">
                    <button v-for="w in waveChoices" :key="w" type="button" class="sp-key pp-wkey" :class="{ on: waveLocal === w }"
                        :aria-pressed="waveLocal === w" :aria-label="padWaveLabel(w)" :title="padWaveLabel(w)" @click="setWave(w)">
                        <WaveIcon :wave="w" />
                    </button>
                </div>
                <div class="pp-line">
                    <!-- Ratchet: the step plays 1–4 quick hits within its time (src/audio/ratchet.ts) -->
                    <div v-if="showRepeats" class="pp-sw pp-grow" role="group" aria-label="Repeats"
                        title="Repeats: quick hits within the step (a roll or stutter)">
                        <button v-for="n in RATCHET_COUNTS" :key="n" type="button" class="sp-key" :class="{ on: ratchet === n }"
                            :aria-pressed="ratchet === n" @click="emit('update:ratchet', n)">×{{ n }}</button>
                    </div>
                    <!-- What the repeats play: the pad's note each hit, or up or down the key's chord
                         (ratchetPitches). Only with 2 or more hits. -->
                    <div v-if="showRepeats && repeatNotes" class="pp-sw pp-notes" role="group" aria-label="Repeat notes">
                        <button v-for="m in NOTE_CHOICES" :key="m.id" type="button" class="sp-key pp-dots" :class="{ on: repeatNotes === m.id }"
                            :aria-pressed="repeatNotes === m.id" :aria-label="m.label"
                            :title="(ratchet ?? 1) > 1 ? m.long : 'Pick ×2–×4 first: then the repeats can step up or down the key\'s chord'"
                            :disabled="(ratchet ?? 1) < 2" @click="emit('update:repeatNotes', m.id)">
                            <svg viewBox="0 0 16 10" aria-hidden="true"><circle v-for="(y, k) in m.dots" :key="k" :cx="3 + k * 5" :cy="y" r="1.6" /></svg>
                        </button>
                    </div>
                </div>
            </template>

            <!-- Every on a Synth or Bass pad (item 75), as a drum step's: which bars it plays in -->
            <div v-if="padEvery" class="pp-line">
                <span class="pp-cap">Every</span>
                <div class="pp-sw pp-grow" role="group" aria-label="Every">
                    <button v-for="e in EVERY" :key="e.id" type="button" class="sp-key pp-bars" :class="{ on: padEvery === e.id }"
                        :aria-pressed="padEvery === e.id" :aria-label="e.long" :title="e.long" @click="emit('update:every', e.id)">
                        <i v-for="(lit, m) in e.dots" :key="m" :class="{ lit }"></i></button>
                </div>
            </div>

            <div v-if="!drum" class="pp-keys">
                <button type="button" class="hw-cap hw-cap-sm pp-oct" aria-label="Octave down" title="Octave down"
                    :disabled="!canOctave(-1)" @click="stepOctave(-1)"><small>OCT</small>◂</button>
                <div class="pp-kb" role="group" aria-label="Note">
                    <div v-for="key in NATURALS" :key="key.n" class="pp-kb-cell">
                        <button type="button" class="pp-white" :class="{ on: semitone === key.idx }" :aria-pressed="semitone === key.idx"
                            :disabled="!inRange(octave, key.idx)" @click="pickNote(octave, key.idx)">{{ key.n }}</button>
                        <button v-if="key.sharp >= 0" type="button" class="pp-black" :class="{ on: semitone === key.sharp }"
                            :aria-pressed="semitone === key.sharp" :aria-label="`${key.n}#`" :disabled="!inRange(octave, key.sharp)"
                            @click="pickNote(octave, key.sharp)"></button>
                    </div>
                </div>
                <button type="button" class="hw-cap hw-cap-sm pp-oct" aria-label="Octave up" title="Octave up"
                    :disabled="!canOctave(1)" @click="stepOctave(1)"><small>OCT</small>▸</button>
            </div>
        </div>
    </teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import { useLayer } from '../composables/useLayer';
import WaveIcon from './WaveIcon.vue';
import { WAVE_IDS, padWaveLabel, HARMONICS, harmonicCycle, type PadWave } from '../audio/waves';
import { guitarsFor, stringSeries } from '../audio/guitar';
import { SAMPLE_WAVE } from '../audio/sample';
import { RATCHET_COUNTS, type RepeatNotes } from '../audio/ratchet';
import { padHue } from '../lib/padColour';
import { DRUM_CHANCES, type DrumEvery } from '../audio/drums';
import { EVERY, EVERY_SHORT } from './everyChoices';

type AnchorRect = { left: number; top: number; right: number; bottom: number; width: number; height: number };

const NOTE_CHOICES: { id: RepeatNotes; label: string; long: string; dots: number[] }[] = [
    { id: 'same', label: 'Same', long: 'Same: the pad\'s note each hit', dots: [5, 5, 5] },
    { id: 'up', label: 'Up ↑', long: 'Up: each hit a step up the key\'s chord', dots: [8, 5, 2] },
    { id: 'down', label: 'Down ↓', long: 'Down: each hit a step down the key\'s chord', dots: [2, 5, 8] },
];
const NATURALS = [
    { n: 'C', idx: 0, sharp: 1 }, { n: 'D', idx: 2, sharp: 3 }, { n: 'E', idx: 4, sharp: -1 }, { n: 'F', idx: 5, sharp: 6 },
    { n: 'G', idx: 7, sharp: 8 }, { n: 'A', idx: 9, sharp: 10 }, { n: 'B', idx: 11, sharp: -1 },
] as const;

const props = withDefaults(defineProps<{
    open: boolean;
    hz: number;
    minHz: number;
    maxHz: number;
    anchorRect?: AnchorRect; // the pad and its ⋮
    title?: string;
    nearestNote?: (hz: number) => string; // the key's spelling of a pitch (DrumSequencer's)
    wave?: PadWave; // no wave keys when not given (a Bass pad)
    screenWave?: string; // what the screen draws without a pad wave: the Bass machine's
    hasSample?: boolean; // a recording exists: Sample is one of the waves (sample.ts)
    noise?: boolean; // the pad's noise is heard (the screen's specks; set from the Noise strip)
    ratchet?: number; // hits per step, 1–4; no Repeats when not given
    repeatNotes?: RepeatNotes; // what the repeats play; none when not given
    every?: DrumEvery; // a Synth or Bass pad's Every (item 75); no Every row when not given
    // A Drums step (item 34): its variations, the hit's picture (peaks 0–1) and its row's colour
    drumStep?: { repeats: number; chance: number; every: DrumEvery; ghost: boolean; velocity: number };
    picture?: number[];
    colour?: string;
}>(), { title: 'Step' });

const emit = defineEmits<{
    (e: 'update:open', v: boolean): void;
    (e: 'update:hz', v: number): void;
    (e: 'update:wave', v: PadWave): void;
    (e: 'update:ratchet', v: number): void;
    (e: 'update:repeatNotes', v: RepeatNotes): void;
    (e: 'update:every', v: DrumEvery): void;
    (e: 'close'): void;
    (e: 'audition', hz: number): void; // a key or the screen was clicked: play the pad's note
    (e: 'update:drumStep', v: { repeats: number; chance: number; every: DrumEvery; ghost: boolean; velocity: number }): void;
}>();

// A Drums step (item 34; src/audio/drums.ts plays it): Repeats and Ghost, Chance, and Every as
// keys showing which bar of 2 or 4 it plays on
const CHANCES = DRUM_CHANCES;
const drum = computed(() => !!props.drumStep);
function setDrum(p: Partial<{ repeats: number; chance: number; every: DrumEvery; ghost: boolean }>) {
    emit('update:drumStep', { ...props.drumStep!, ...p });
}
const drumChanceText = computed(() => {
    const d = props.drumStep!;
    return d.ghost ? 'Half the time' : d.chance < 100 ? `${d.chance}% of the time` : 'Every time';
});
const everyText = computed(() => EVERY_SHORT[props.drumStep?.every ?? 'all'] ?? 'Every bar');
// A Synth or Bass pad's Every (item 75): the row and the screen's line, never on a drum step
const padEvery = computed<DrumEvery | null>(() => (!props.drumStep && props.every ? (EVERY_SHORT[props.every] ? props.every : 'all') : null));

// Open / close
const openLocal = ref(props.open);
watch(() => props.open, v => (openLocal.value = v));
watch(openLocal, v => emit('update:open', v));
function close(): void { openLocal.value = false; emit('close'); }

const rootEl = ref<HTMLElement | null>(null);
function onDocClick(e: MouseEvent): void {
    const t = e.target as Element | null;
    // A pad's ⋮ decides for itself (DrumSequencer's openPadSettings): its own pad's closes the
    // popover, another pad's moves it there. Closing here too would reopen it on the click.
    if (t?.closest?.('.pad-settings-dot')) return;
    // Play / Stop (data-keeps-pad-settings) works without closing it: hear the pad in the pattern
    if (t?.closest?.('[data-keeps-pad-settings]')) return;
    if (rootEl.value && t && !rootEl.value.contains(t)) close();
}
onMounted(() => document.addEventListener('mousedown', onDocClick, true));
onBeforeUnmount(() => document.removeEventListener('mousedown', onDocClick, true));
// The keyboard goes in; Escape closes it, back to the pad's ⋮ (useLayer.ts, item 86)
useLayer(openLocal, () => rootEl.value, close);

// Where it opens: under the pad (anchorRect: its ⋮ to its bottom), the nub at the pad's middle;
// above the ⋮ when there isn't room below; always inside the window. Its size is measured once
// shown (a first guess until then).
const size = ref({ w: 336, h: 262 });
function measure(): void {
    const el = rootEl.value;
    if (el) size.value = { w: el.offsetWidth, h: el.offsetHeight };
}
watch(openLocal, (on) => { if (on) nextTick(measure); }, { immediate: true });
watch(() => [props.ratchet, props.wave, props.hasSample, !!props.every], () => nextTick(measure));
const GAP = 12, M = 8;
const place = computed(() => {
    const r = props.anchorRect;
    const { w, h } = size.value;
    // document.documentElement.clientWidth: the window less its scrollbar
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const vh = window.innerHeight;
    if (!r) return { x: Math.max(M, (vw - w) / 2), y: Math.max(M, (vh - h) / 2), nub: w / 2, above: false };
    const cx = r.left + r.width / 2;
    const x = Math.min(vw - w - M, Math.max(M, cx - w / 2));
    let y = r.bottom + GAP, above = false;
    if (y + h > vh - M && r.top - GAP - h >= M) { y = r.top - GAP - h; above = true; }
    y = Math.max(M, Math.min(y, vh - h - M));
    return { x, y, nub: Math.min(w - 16, Math.max(16, cx - x)), above };
});

// The note: picked from the keys (no Fine, no Hz box), so a pad sits on a note
const A4 = 440;
const midiToFreq = (m: number) => A4 * Math.pow(2, (m - 69) / 12);
const freqToMidi = (f: number) => Math.round(69 + 12 * Math.log2(f / A4));
const midi = computed(() => freqToMidi(Math.max(1, props.hz)));
const octave = ref(Math.floor(midi.value / 12) - 1);
watch(midi, (m) => { octave.value = Math.floor(m / 12) - 1; });
const semitone = computed(() => (Math.floor(midi.value / 12) - 1 === octave.value ? midi.value % 12 : -1));
// Cents off the note: only an older project's pad tuned between notes
const offCents = computed(() => Math.round(1200 * Math.log2(props.hz / midiToFreq(midi.value))));
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const noteName = computed(() => props.nearestNote?.(props.hz) ?? `${NAMES[midi.value % 12]}${Math.floor(midi.value / 12) - 1}`);
// The pad's colour, as the pads have it (padColour.ts; a Bass pad's range scales the same way)
const noteColour = computed(() => props.colour ?? `hsl(${padHue(props.hz, props.minHz, props.maxHz)} 90% 64%)`);

const inRange = (o: number, s: number) => { const f = midiToFreq((o + 1) * 12 + s); return f >= props.minHz - 1e-6 && f <= props.maxHz + 1e-6; };
const octaveHasNotes = (o: number) => NAMES.some((_, s) => inRange(o, s));
const canOctave = (d: number) => octaveHasNotes(octave.value + d);
function pickNote(o: number, s: number): void {
    if (!inRange(o, s)) return;
    const hz = midiToFreq((o + 1) * 12 + s);
    emit('update:hz', hz);
    emit('audition', hz);
}
// ◂ OCT ▸: the same note an octave away, or the nearest one there that the pads can play
function stepOctave(d: number): void {
    const o = octave.value + d;
    if (!octaveHasNotes(o)) return;
    const from = semitone.value >= 0 ? semitone.value : midi.value % 12;
    const s = [...NAMES.keys()].filter((k) => inRange(o, k)).sort((a, b) => Math.abs(a - from) - Math.abs(b - from))[0];
    octave.value = o;
    pickNote(o, s);
}

// The wave and noise
const bass = computed(() => props.wave === undefined && !props.drumStep);
const waveLocal = ref<PadWave>(props.wave ?? 'sine');
watch(() => props.wave, (v) => { if (v) waveLocal.value = v; });
// The eight waves, the guitar (item 95; Howl or Clear only on a pad that has it, item 104), and the recording when there is one (or this pad still plays it)
const waveChoices = computed<PadWave[]>(() =>
    [...WAVE_IDS, ...guitarsFor([props.wave]), ...(props.hasSample || props.wave === SAMPLE_WAVE ? [SAMPLE_WAVE] as const : [])]);
function setWave(w: PadWave): void { waveLocal.value = w; emit('update:wave', w); }
const showRepeats = computed(() => typeof props.ratchet === 'number');
const noiseHeard = computed(() => (drum.value ? props.drumStep!.chance < 100 || props.drumStep!.ghost : !bass.value && !!props.noise));
// A Drums step's hits: its picture once per repeat, as loud as the step (a ghost 30 %)
const drumPaths = computed(() => {
    const d = props.drumStep;
    const pic = props.picture?.length ? props.picture : Array.from({ length: 60 }, (_, c) => Math.exp(-c / 9));
    if (!d) return [];
    const n = Math.max(1, d.repeats), W = PLOT_W / n, mid = PLOT_H / 2;
    const amp = (d.ghost ? 0.3 : d.velocity) * 26;
    const out: string[] = [];
    for (let k = 0; k < n; k++) {
        const x0 = k * W + 2, w = W - 4;
        let top = `M${x0} ${mid}`, bottom = '';
        pic.forEach((v, c) => { top += ` L${(x0 + (c / (pic.length - 1)) * w).toFixed(1)} ${(mid - v * amp).toFixed(1)}`; });
        for (let c = pic.length - 1; c >= 0; c--) bottom += ` L${(x0 + (c / (pic.length - 1)) * w).toFixed(1)} ${(mid + pic[c] * amp).toFixed(1)}`;
        out.push(`${top}${bottom} Z`);
    }
    return out;
});

// The screen: a burst of the wave per hit, as many hits as Repeats, stepping up or down for Up
// and Down; the tag names the wave, the hits and the noise
const PLOT_W = 200, PLOT_H = 60;
const cycles: Record<string, Float32Array> = {};
function waveAt(w: string, t: number): number {
    const p = t - Math.floor(t);
    switch (w) {
        case 'triangle': return 1 - 4 * Math.abs(p - 0.5);
        case 'sawtooth': return 1 - 2 * p;
        case 'square': return p < 0.5 ? 1 : -1;
        case 'pulse': return p < 0.25 ? 1 : -1;
        case 'organ': case 'hollow': case 'glass': {
            const c = (cycles[w] ??= normalised(harmonicCycle(HARMONICS[w], 256)));
            return c[Math.floor(p * 256) % 256];
        }
        // The guitar: a plucked string, distorted
        case 'gtr-sing': case 'gtr-howl': case 'gtr-clear': {
            const c = (cycles[w] ??= normalised(harmonicCycle(Object.fromEntries([...stringSeries(0.16)].map((v, k) => [k, v]).slice(1)), 256).map((v) => Math.tanh(v * 3))));
            return c[Math.floor(p * 256) % 256];
        }
        // The recording: a jagged burst
        case SAMPLE_WAVE: return Math.sin(2 * Math.PI * p * 3.1) * Math.cos(2 * Math.PI * p * 1.3);
        default: return Math.sin(2 * Math.PI * p);
    }
}
function normalised(c: Float32Array): Float32Array {
    let mx = 0;
    for (const v of c) mx = Math.max(mx, Math.abs(v));
    return c.map((v) => v / (mx || 1));
}
const shownWave = computed(() => (bass.value ? props.screenWave ?? 'sawtooth' : waveLocal.value));
const hitPaths = computed(() => {
    const n = bass.value ? 1 : Math.max(1, props.ratchet ?? 1);
    const way = n > 1 && !bass.value ? props.repeatNotes ?? 'same' : 'same';
    const W = PLOT_W / n, mid = PLOT_H / 2;
    // More cycles drawn for a higher note (an octave up, twice as many), within reason
    const cyc = Math.max(bass.value ? 6 : 2, Math.min(14, (props.hz / props.minHz) * 1.6)) * (n > 1 ? 1.4 : 1);
    const out: string[] = [];
    for (let k = 0; k < n; k++) {
        const lift = way === 'same' ? 0 : (way === 'up' ? -1 : 1) * (k - (n - 1) / 2) * 7;
        const rate = 1 + (way === 'up' ? k : way === 'down' ? -k * 0.5 : 0) * 0.15;
        let d = '';
        for (let i = 0; i <= 120; i++) {
            const t = i / 120;
            const env = Math.exp(-t * 2.6) * Math.min(1, t * 30);
            const x = k * W + 2 + t * (W - 4);
            const y = mid + lift - waveAt(shownWave.value, t * cyc * rate) * 20 * env;
            d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
        }
        out.push(d);
    }
    return out;
});
// The noise's specks: fixed, thinning out as the hit fades
const NOISE_SPECKS = (() => {
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: 70 }, () => { const x = r(); return [x * PLOT_W, PLOT_H / 2 + (r() - 0.5) * 34 * (1 - x)]; });
})();
const tag = computed(() => {
    if (drum.value) return `×${props.drumStep!.repeats}`;
    if (bass.value) return padWaveLabel(shownWave.value);
    const n = props.ratchet ?? 1;
    const arrow = n > 1 && props.repeatNotes === 'up' ? ' ↑' : n > 1 && props.repeatNotes === 'down' ? ' ↓' : '';
    return `${padWaveLabel(waveLocal.value)}${n > 1 ? ` · ×${n}${arrow}` : ''}${noiseHeard.value ? ' · noise' : ''}`;
});
</script>

<style scoped>
.pad-popover {
    position: fixed;
    z-index: 1000;
    width: 336px;
    max-width: calc(100vw - 16px);
    display: grid;
    gap: 8px;
    padding: 10px 12px 12px;
    border-radius: 10px;
    /* Off the page (item 99, look C of three; the maintainer: "it blends in with the background"): a
       lighter plate with an edge in its instrument's colour (--mc, _themes.scss), and everything behind it
       goes dark. That dark is a shadow of its own, so a click still lands on what's under it, and closes it */
    background: linear-gradient(180deg, color-mix(in oklab, var(--pt-panel), white 13%), color-mix(in oklab, var(--pt-panel), white 7%));
    box-shadow: 0 0 0 1.5px var(--mc), 0 26px 60px 8px rgb(0 0 0 / .8), 0 0 0 200vmax rgb(5 4 6 / .62);
    color: var(--pt-text);
    font-family: var(--pt-font);
    animation: pp-in .14s ease-out;
}

@keyframes pp-in {
    from { opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
    .pad-popover { animation: none; }
}

/* A window too short for it (a laptop's browser zoomed in): it scrolls, without its nub */
@media (max-height: 300px) {
    .pad-popover {
        max-height: calc(100vh - 16px);
        overflow-y: auto;
    }
}

/* The nub, pointing at the pad (from the top edge; from the bottom when it opens above) */
.pp-nub {
    position: absolute;
    left: calc(var(--nub-x) - 8px);
    top: -8px;
    width: 16px;
    height: 8px;
    background: var(--mc);
    clip-path: polygon(50% 0, 100% 100%, 0 100%);
}

.is-above .pp-nub {
    top: auto;
    bottom: -8px;
    clip-path: polygon(0 0, 100% 0, 50% 100%);
}

.pp-head {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 22px;
}

.pp-title {
    flex: 1;
    font-size: .72rem;
    font-weight: 700;
    letter-spacing: .14em;
    text-transform: uppercase;
}

.pp-x {
    width: 24px;
    height: 22px;
    padding: 0;
    font-size: .75rem;
    line-height: 1;
}

/* The screen, in each theme's screen colours (as the shape cards') */
.pp-screen {
    --sc-bg: #0c1118;
    --sc-ink: #cfe0ff;
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 70px;
    padding: 0 10px;
    border: 0;
    border-radius: 6px;
    background: var(--sc-bg);
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .07), inset 0 2px 10px rgb(0 0 0 / .7), 0 0 0 2px rgb(0 0 0 / .45);
    color: var(--sc-ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
}

.theme-analog .pp-screen {
    --sc-bg: #160f05;
    --sc-ink: #ffcf8a;
}

.pp-screen:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 2px;
}

.pp-read {
    flex: none;
    display: grid;
    gap: 2px;
    width: 92px;
}

.pp-note {
    font-size: 1.7rem;
    line-height: 1;
    color: var(--note);
    text-shadow: 0 0 12px color-mix(in oklab, var(--note), transparent 55%);
}

.pp-unit {
    margin-left: 3px;
    font-size: 10px;
    font-weight: 400;
    letter-spacing: .08em;
    text-transform: uppercase;
    opacity: .75;
    text-shadow: none;
}

.pp-hz,
.pp-every-read {
    font-size: .64rem;
    opacity: .8;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
}

.pp-plot {
    flex: 1;
    min-width: 0;
    height: 54px;
}

.pp-mid {
    stroke: var(--sc-ink);
    stroke-opacity: .14;
    stroke-dasharray: 2 3;
    vector-effect: non-scaling-stroke;
}

.pp-wave {
    fill: none;
    stroke: var(--note);
    stroke-width: 1.4;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
}

.pp-hit {
    fill: color-mix(in oklab, var(--note), transparent 30%);
    stroke: var(--note);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
}

.pp-cap {
    flex: none;
    width: 50px;
    font-size: 10px;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--pt-muted);
}

.pp-grow {
    flex: 1;
}

.pp-grow .sp-key {
    flex: 1;
}

/* Repeats: their keys take the row (the Noise switch's room before item 42) up to the dots */
.pp-grow + .pp-notes {
    margin-left: 6px;
}

.pp-ghost {
    margin-left: auto;
}

.pp-bars {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2px;
}

.pp-bars i {
    width: 5px;
    height: 5px;
    border-radius: 1px;
    box-shadow: inset 0 0 0 1px currentColor;
    opacity: .7;
}

.pp-bars i.lit {
    background: currentColor;
    opacity: 1;
}

.pp-speck {
    fill: var(--sc-ink);
    opacity: .55;
}

.pp-tag {
    position: absolute;
    right: 8px;
    top: 5px;
    font-size: 10px;
    letter-spacing: .04em;
    text-transform: uppercase;
    opacity: .7;
}

/* The waves: icon keys in one row (sp-key: the shape cards' keys, ShapePad.vue) */
.pp-waves {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    gap: 4px;
}

.pp-wkey {
    height: 26px;
    display: grid;
    place-items: center;
}

.pp-wkey :deep(svg) {
    width: 15px;
    height: 15px;
}

.pp-line {
    display: flex;
    align-items: center;
    gap: 8px;
}

.pp-sw {
    display: flex;
    gap: 3px;
}

.pp-sw .sp-key {
    flex: none;
    min-width: 26px;
    height: 24px;
    padding: 0 5px;
    font-size: .66rem;
}

.pp-sw .sp-key:disabled {
    opacity: .4;
    cursor: default;
}

.pp-notes {
    margin-left: auto;
}

.pp-dots svg {
    width: 16px;
    height: 10px;
    fill: currentColor;
}

.pp-noise {
    height: 24px;
    padding-inline: 8px 9px;
    font-size: .66rem;
    letter-spacing: .06em;
    text-transform: uppercase;
}

/* One octave of keys, ◂ OCT ▸ at its ends */
.pp-keys {
    display: flex;
    align-items: stretch;
    gap: 5px;
}

.pp-oct {
    flex: none;
    width: 26px;
    padding: 0;
    display: grid;
    align-content: center;
    justify-items: center;
    gap: 2px;
    font-size: .8rem;
}

.pp-oct small {
    font-size: 10px;
    letter-spacing: 0;
    opacity: .75;
}

.pp-oct:disabled {
    opacity: .35;
}

.pp-kb {
    --gap: 2px;
    flex: 1;
    min-width: 0;
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: var(--gap);
    --white1: color-mix(in oklab, white 94%, var(--pt-panel) 6%);
    --white2: color-mix(in oklab, white 82%, var(--pt-panel) 18%);
    --black1: color-mix(in oklab, #0b0f1a 90%, var(--pt-panel) 10%);
    --black2: color-mix(in oklab, #070a12 95%, var(--pt-panel) 5%);
}

.pp-kb-cell {
    position: relative;
    height: 64px;
}

.pp-kb :where(button) {
    all: unset;
    box-sizing: border-box;
    cursor: pointer;
    line-height: 1;
}

.pp-white {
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

/* The chosen key: in the note's pad colour, pressed down */
.pp-white.on {
    background: linear-gradient(180deg, color-mix(in oklab, var(--note), white 35%), var(--note));
    box-shadow: inset 0 2px 4px rgb(0 0 0 / .35), 0 1px 0 rgb(0 0 0 / .55);
    transform: translateY(1px);
}

.pp-white:active {
    transform: translateY(1px);
}

.pp-black {
    position: absolute;
    top: 0;
    right: calc(-30% - var(--gap) / 2);
    z-index: 2;
    width: 60%;
    height: 38px;
    border: 1px solid rgb(0 0 0 / .7);
    border-radius: 0 0 4px 4px;
    background: linear-gradient(180deg, var(--black1), var(--black2));
    box-shadow: inset 0 1px 0 rgb(255 255 255 / .05), 0 2px 0 rgb(0 0 0 / .8);
}

.pp-black.on {
    background: linear-gradient(180deg, color-mix(in oklab, var(--note), black 25%), color-mix(in oklab, var(--note), black 50%));
}

.pp-white:disabled,
.pp-black:disabled {
    opacity: .3;
    cursor: default;
}

.pp-white:focus-visible,
.pp-black:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 1px;
}

/* With Every's row (item 75, a Synth or Bass pad) the pop-up keeps its size (336 × 260, a Bass
   pad's 194), so it still fits above its pad in a short window (1366 × 768): its gaps 6 px (8),
   its screen 64 px (70) and its keys 48 px (64). Not on a touch screen, whose keys a finger needs */
@media not all and (pointer: coarse) {
    .pad-popover.has-every {
        gap: 6px;
    }

    .has-every .pp-screen {
        height: 64px;
    }

    .has-every .pp-kb-cell {
        height: 48px;
    }

    .has-every .pp-black {
        height: 28px;
    }
}

/* A touch screen (the Full view on a phone or tablet): keys a finger can hit, as the caps
   are on the panel there (PR 107) */
@media (pointer: coarse) {
    .pp-wkey,
    .pp-sw .sp-key,
    .pp-noise,
    .pp-x {
        height: 32px;
    }

    .pp-x {
        width: 32px;
    }

    .pp-kb-cell {
        height: 76px;
    }

    .pp-black {
        height: 46px;
    }
}
</style>
