<!-- src/components/MelodyMaker.vue -->
<!-- The Melody Maker card (PR 76, option E2 of the mockups; no dropdowns). A screen draws the pattern
     across the bar, or falling onto the piano (item 99), and what Generate would do: the band a melody
     stays in, or the arpeggio as outlines. The piano under it picks the key, its scale's notes lit, and
     shows the note playing. Then Scale, a stepper (arrows step; a click on the name opens the whole
     list), Range (Narrow | Wide) and Generate. Melody | Arpeggio and the screen's switch are in the
     card's header (MelodyModeSwitch.vue). Phone mode's card (`compact` without `tall`) has the piano,
     one octave of it, beside the screen. -->
<template>
    <div ref="mmRoot" class="melody-maker mm-skin" :class="[props.currentTheme, { 'is-compact': props.compact, 'is-stacked': stacked, 'is-wide': wide, 'has-sets': hasSets, 'is-away': away }]">
        <section class="pt-section mm-card">
            <!-- The settings of what Generate makes, under the header's Melody | Arpeggio (item 99): an
                 arpeggio's, or why a melody without a scale is one note. In phone mode's card, whose
                 parts are side by side, always there, as tall in both modes. -->
            <div v-show="hasSets" class="mm-mode-body">
                <!-- Melody: what it does (it fills the pads that are on; PR 98 removed its Active Pads
                     Only toggle). It's Generate's tip (item 85), and the line is there only while no
                     scale is chosen; phone mode's card, where a finger has no tips, always says it -->
                <div class="mm-mode-panel" :class="{ 'is-hidden': mode !== 'random' }">
                    <p v-if="!stacked || keyScale === 'none'" class="mm-mode-note">{{ randomNote }}</p>
                </div>
                <!-- Arpeggio: words on steppers (Pattern, Tones), numbers on switches (Rate,
                     Octaves), and Skip -->
                <div class="mm-mode-panel" :class="{ 'is-hidden': mode !== 'arp' }">
                    <div class="mm-row">
                        <div class="mm-stepper" role="group" aria-label="Arp pattern" :title="'Arp pattern'">
                            <button type="button" class="hw-cap hw-cap-sm mm-step" aria-label="Previous" @click="stepPattern(-1)">◂</button>
                            <button type="button" class="mm-step-name" :aria-label="`Arp pattern: ${patternLabel}`" aria-haspopup="listbox"
                                :aria-expanded="openList === 'pattern'" @click.stop="openList = openList === 'pattern' ? null : 'pattern'">
                                <span>{{ patternLabel }}</span><span class="mm-caret" aria-hidden="true">▾</span></button>
                            <button type="button" class="hw-cap hw-cap-sm mm-step" aria-label="Next" @click="stepPattern(1)">▸</button>
                            <div v-if="openList === 'pattern'" ref="listEl" class="mm-list mm-list--up" role="listbox" aria-label="Arp pattern">
                                <button v-for="o in arpPatternOptions" :key="String(o.value)" type="button" role="option" class="mm-list-item" :class="{ on: o.value === arpPattern }"
                                    :aria-selected="o.value === arpPattern" @click.stop="setPattern(o.value); openList = null">{{ o.long ?? o.label }}</button>
                            </div>
                        </div>
                        <div class="mm-stepper" role="group" aria-label="Arp tones" :title="'Arp tones'">
                            <button type="button" class="hw-cap hw-cap-sm mm-step" aria-label="Previous" @click="stepTones(-1)">◂</button>
                            <button type="button" class="mm-step-name" :aria-label="`Arp tones: ${tonesLabel}`" aria-haspopup="listbox"
                                :aria-expanded="openList === 'tones'" @click.stop="openList = openList === 'tones' ? null : 'tones'">
                                <span>{{ tonesLabel }}</span><span class="mm-caret" aria-hidden="true">▾</span></button>
                            <button type="button" class="hw-cap hw-cap-sm mm-step" aria-label="Next" @click="stepTones(1)">▸</button>
                            <div v-if="openList === 'tones'" ref="listEl" class="mm-list mm-list--up" role="listbox" aria-label="Arp tones">
                                <button v-for="o in arpToneOptions" :key="String(o.value)" type="button" role="option" class="mm-list-item" :class="{ on: o.value === arpTones }"
                                    :aria-selected="o.value === arpTones" @click.stop="setTones(o.value); openList = null">{{ o.long ?? o.label }}</button>
                            </div>
                        </div>
                    </div>
                    <div class="mm-row">
                        <div class="pt-seg pt-seg-sm mm-seg" role="radiogroup" aria-label="Arp rate" title="Arp rate">
                            <button v-for="o in arpRateOptions" :key="String(o.value)" type="button" class="pt-seg-btn hw-led-top" :class="{ 'is-active': arpRate === o.value }"
                            role="radio" :aria-checked="arpRate === o.value ? 'true' : 'false'" @click="arpRate = o.value">{{ o.label }}</button>
                        </div>
                        <button type="button" class="mm-toggle hw-cap hw-cap-sm hw-led-left" :class="{ on: arpSkip }"
                            :aria-pressed="arpSkip ? 'true' : 'false'"
                            title="Skip every other tone: 1-5-3-7 instead of 1-3-5-7, wider leaps"
                            @click="arpSkip = !arpSkip">Skip</button>
                    </div>
                </div>
            </div>

            <!-- The screen: the pattern across the bar (each step that's on, at its pitch, in its
                 pad's colour), a line for every octave of the key, and what Generate would do;
                 its range fitted to them (item 61). Or the same as falling notes, over the piano (item
                 99, the header's switch: useMelodyView.ts) -->
            <div class="mm-screen" role="img" :aria-label="screenLabel">
                <FallingNotes v-if="falling" :segs="shown.now" :next="shown.next" :ghost="roll.ghostNotes" :low="low" :octaves="wide ? 2 : 1" :scale="scaleNotes"
                    :root="rootSemitone" :swing="swing" :playing="playingHit" :view="playView" />
                <svg v-else class="mm-roll" :viewBox="`0 0 ${ROLL_W} ${ROLL_H}`" preserveAspectRatio="none" aria-hidden="true">
                    <rect v-if="roll.band" x="0" :y="roll.band.y" :width="ROLL_W" :height="roll.band.h" class="mm-band" />
                    <line v-for="y in roll.rows" :key="'r' + y" x1="0" :x2="ROLL_W" :y1="y" :y2="y" class="mm-rowline" />
                    <line v-for="b in [4, 8, 12]" :key="'b' + b" :x1="b * ROLL_W / 16" :x2="b * ROLL_W / 16" y1="0" :y2="ROLL_H" class="mm-beat" />
                    <rect v-for="n in roll.ghost" :key="'g' + n.i" :x="n.x + 1.5" :y="n.y - 2.5" :width="ROLL_W / 16 - 3" height="5" rx="1" class="mm-ghost" />
                    <!-- Each hit as long as it sounds, fading as its envelope does; the one the
                         playhead is in glows. A note ringing past the bar's end carries on from
                         its start (mm-tail). -->
                    <defs>
                        <linearGradient v-for="n in roll.notes" :key="'f' + n.key" :id="`${uid}-${n.key}`" gradientUnits="userSpaceOnUse"
                            :x1="n.fx1" :x2="n.fx2" y1="0" y2="0">
                            <stop offset="0" :stop-color="n.colour" />
                            <stop offset="1" :stop-color="n.colour" stop-opacity="0.22" />
                        </linearGradient>
                    </defs>
                    <rect v-for="n in roll.notes" :key="'n' + n.key" :x="n.x" :y="n.y - 2.5" :width="n.w" height="5" rx="1"
                        :class="[n.wrapped ? 'mm-tail' : 'mm-note', { 'is-playing': n.hit === playingHit }]"
                        :fill="`url(#${uid}-${n.key})`" :style="{ color: n.colour }" :data-step="n.i" />
                    <RollPlayhead :view="playView" :width="ROLL_W" :height="ROLL_H" />
                </svg>
                <!-- The key's octaves named at the left edge, over their lines (item 61): HTML, as
                     the svg stretches; the top one clear of the words over it -->
                <span v-for="l in falling ? [] : roll.labels" :key="'o' + l.name" class="mm-oct" :class="{ below: l.below }" :style="{ top: l.below ? `max(15px, ${l.top}%)` : `${l.top}%` }" aria-hidden="true">{{ l.name }}</span>
                <span class="mm-read mm-read--l" aria-hidden="true">{{ keyRoot }} {{ scaleShort }}</span>
                <span class="mm-read mm-read--r" aria-hidden="true">{{ screenNote }}</span>
                <!-- The note playing, as written (or Drift's chord), to play along with (PR 125;
                     a tuner that listened until then) -->
                <NoteBadge :note="badgeNote" />
                <!-- Until Generate is first pressed (in this browser), the screen says to press it -->
                <div v-if="showHint" class="mm-hint-lcd" aria-hidden="true">
                    <span class="mm-hint-box">
                        <span class="mm-hint-main">Press <b>Generate</b></span>
                        <span class="mm-hint-sub">{{ hintWhat }}</span>
                    </span>
                    <span class="mm-hint-arrow">↓</span>
                </div>
            </div>

            <!-- The piano (item 99, look B of three): it picks the key, the scale's notes lit, and the note
                 playing lights in its colour. Two octaves of keys on a wide card, right under the screen, so
                 falling notes land on them; each key is a place of its own (item 102): F4 is an octave over
                 F3. One Tab stop, the arrow keys along it -->
            <div class="mm-kb-wrap">
                <div class="mm-field">
                    <div class="mm-label" id="mm-key-label"><span class="mm-key-word">Key</span><span v-if="queuedKey" class="mm-queued-note"
                            role="status"> · {{ queuedKey }}{{ wide && queuedAt != null ? octaveOf(queuedAt) : '' }} at the next bar<span class="mm-shift-hint"> (Shift+click: now)</span></span></div>

                    <div ref="kbEl" class="mm-kb" role="radiogroup" :aria-labelledby="'mm-key-label'" :style="lit ? { '--hit': lit.colour } : undefined" @keydown="alongKeys">
                        <div v-for="k in pianoKeys" :key="k.at" class="kb-cell" :class="{ 'has-sharp': k.hasSharp }">
                            <!-- White key -->
                            <button type="button" class="kb-white" :class="keyLook(k.n, k.at)" v-bind="keyRole(k.n, k.at)"
                                @click="chooseKey(k.n, $event, k.at)">
                                <span class="wlabel">{{ k.n }}<small v-if="wide && k.n === 'C'" aria-hidden="true">{{ low / 12 - 1 + k.octave }}</small></span>
                            </button>

                            <!-- Black key -->
                            <button v-if="k.hasSharp && k.sharp" type="button" class="kb-black" :class="keyLook(k.sharp, k.at + 1)" v-bind="keyRole(k.sharp, k.at + 1)"
                                @click="chooseKey(k.sharp, $event, k.at + 1)">
                                <span class="blabel">{{ k.sharp }}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Scale (a stepper) and Range (Narrow | Wide: a melody's), or for an arpeggio its Octaves -->
            <div class="mm-row mm-scale-row">
                <span class="mm-cap">Scale</span>
                <div class="mm-stepper" role="group" aria-label="Scale" :title="'Scale'">
                    <button type="button" class="hw-cap hw-cap-sm mm-step" aria-label="Previous" @click="stepScale(-1)">◂</button>
                    <button type="button" class="mm-step-name" :aria-label="`Scale: ${scaleShort}`" aria-haspopup="listbox"
                        :aria-expanded="openList === 'scale'" @click.stop="openList = openList === 'scale' ? null : 'scale'">
                        <span>{{ scaleShort }}</span><span class="mm-caret" aria-hidden="true">▾</span></button>
                    <button type="button" class="hw-cap hw-cap-sm mm-step" aria-label="Next" @click="stepScale(1)">▸</button>
                    <div v-if="openList === 'scale'" ref="listEl" class="mm-list" role="listbox" aria-label="Scale">
                        <button v-for="o in SCALE_CHOICES" :key="String(o.value)" type="button" role="option" class="mm-list-item" :class="{ on: o.value === keyScale }"
                            :aria-selected="o.value === keyScale" @click.stop="chooseScale(o.value); openList = null">{{ o.long ?? o.label }}</button>
                    </div>
                </div>
                <!-- Range or Octaves share one box (.mm-span) as wide in both modes, so the Scale
                     stepper keeps its width when the mode changes (the brainstorm after PR 99) -->
                <div class="mm-span">
                <div v-if="mode !== 'arp'" class="pt-seg pt-seg-sm mm-seg mm-range" role="radiogroup" aria-label="Range" title="Range">
                    <button type="button" class="pt-seg-btn hw-led-top" :class="{ 'is-active': rangePreset !== 'wide' }" role="radio"
                        :aria-checked="rangePreset !== 'wide' ? 'true' : 'false'" title="Narrow: notes stay within two octaves" @click="rangePreset = 'mid'">Narrow</button>
                    <button type="button" class="pt-seg-btn hw-led-top" :class="{ 'is-active': rangePreset === 'wide' }" role="radio"
                        :aria-checked="rangePreset === 'wide' ? 'true' : 'false'" title="Wide: notes from the pads' whole range" @click="rangePreset = 'wide'">Wide</button>
                </div>
                <!-- An arpeggio's span is its Octaves (PR 97: Range is the melody's; Narrow held a
                     3-octave arpeggio to two), so Octaves takes Range's place -->
                <template v-else>
                    <span class="mm-cap">Octaves</span>
                    <div class="pt-seg pt-seg-sm mm-seg mm-range" role="radiogroup" aria-label="Arp octaves" title="Arp octaves">
                        <button v-for="o in arpOctaveOptions" :key="String(o.value)" type="button" class="pt-seg-btn hw-led-top" :class="{ 'is-active': arpOctaves === o.value }"
                            role="radio" :aria-checked="arpOctaves === o.value ? 'true' : 'false'" @click="arpOctaves = o.value">{{ o.label }}</button>
                    </div>
                </template>
                </div>
            </div>

            <!-- Generate, the card's last line (PR 82), beside Scale on a wide card -->
            <button type="button" class="mm-gen-bar hw-cap" :class="{ 'is-fresh': showHint }"
                :title="mode === 'arp' ? 'Write an arpeggio on the pads (Ctrl+Z takes it back)' : `${randomNote} (Ctrl+Z takes it back)`"
                @click="genRolls++; generate()">
                <!-- Item 50: a melody is rolled, so the die; an arpeggio isn't (it's written from the
                     chord), so notes going up -->
                <DiceFace v-if="mode !== 'arp'" :size="20" :rolls="genRolls" />
                <svg v-else class="mm-gen-arp" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 18 L12 12 L19 6" />
                    <circle cx="5" cy="18" r="2.6" /><circle cx="12" cy="12" r="2.6" /><circle cx="19" cy="6" r="2.6" /></svg>
                <span>{{ genWord }}</span>
            </button>
        </section>
    </div>
</template>

<script setup lang="ts">
import DiceFace from './DiceFace.vue';
import NoteBadge from './NoteBadge.vue';
import { ref, computed, watch, defineExpose, onMounted, onBeforeUnmount, useId, defineAsyncComponent } from 'vue';
import { padHue } from '../lib/padColour';
import { rollY, rootOctavesHz, rollNotes, ghostNotes, rollSegments, soundingKey, rollWindow, midiOf, foldTo, type RollNote } from '../lib/melody/roll';
import { pianoAt, reaches } from '../lib/melody/keyPlace';
import { arrowTo } from '../lib/press';
import RollPlayhead from './RollPlayhead.vue';
import { fallingNotes } from '../composables/useMelodyView';
import { useBarShown } from '../composables/useBarShown';
import { watchOnScreen, type OnScreen } from '../lib/viewClock';
import { generatedOnce, noteGenerated } from '../composables/useFirstGenerate';
import { tour } from '../composables/useTour';
import { useLayer } from '../composables/useLayer';
import { count } from '../lib/analytics';
import type { PlayView } from '../composables/usePlayhead';
import { ROOTS, SCALES, NOTE_TO_SEMITONE, hzNoteName, keyPrefersFlats, midiNoteName } from '../lib/melody/theory';
import { arpSlots, arpSequence, arpRateFrom, type ArpRate } from '../lib/melody/arp';

// (a chunk of its own, for whoever turns the switch)
const FallingNotes = defineAsyncComponent(() => import('./FallingNotes.vue'));

// The arpeggio's tones: Chord (1-3-5), 7th chord (1-3-5-7; PR 68, in place of the ⋯ menu's
// "7th on downbeats", which put the 7th on every beat and sounded repetitive) or the whole scale
type ArpTones = 'chord' | 'seventh' | 'scale';

type Lane = { frequencies: readonly number[]; steps: readonly boolean[]; ratchets?: readonly number[]; repeatNotes?: readonly string[] };
const props = defineProps<{
    frequencies?: number[];
    steps?: boolean[];
    minFreq?: number;
    maxFreq?: number;
    octaveShift?: number; // Range's octaves moved by this many (Bass's pads: −2)
    currentTheme?: string;

    initialKeyRoot?: 'C' | 'C#' | 'D' | 'Eb' | 'E' | 'F' | 'F#' | 'G' | 'Ab' | 'A' | 'Bb' | 'B';
    initialKeyScale?:
    | 'none'
    | 'major'
    | 'naturalMinor'
    | 'pentMajor'
    | 'pentMinor'
    | 'dorian'
    | 'lydian'
    | 'mixolydian'
    | 'harmonicMinor'
    | 'phrygian';

    initialRangePreset?: 'low' | 'mid' | 'high' | 'wide';

    initialArpPattern?: 'up' | 'down' | 'updown' | 'random';
    initialArpRate?: string;
    initialArpOctaves?: 1 | 2 | 3;
    initialArpTones?: ArpTones;
    initialArpSkip?: boolean;
    initialMode?: 'random' | 'arp';
    // A key clicked while playing waits for the next bar (DrumSequencer's BAR QUEUE) and blinks
    queuedKey?: string | null;
    queuedAt?: number | null; // which of the piano's keys, as a MIDI note
    // The key's place (item 102, keyPlace.ts): the notes of every pattern, where their key is (a MIDI
    // note), and whether it was picked on the piano, which then stays where it is
    songHz?: readonly number[];
    keyAt?: number;
    keyKept?: boolean;
    // What the screen needs to draw each note as long as it sounds (PR 80): the steps' repeats
    // and their notes, the key's chord, swing (0–0.5), and a note's length in steps
    ratchets?: number[];
    repeatNotes?: string[];
    repeatChord?: readonly number[];
    swing?: number;
    noteSteps?: number;
    // Where the bar is while playing (usePlayhead.ts). Only RollPlayhead and `playingHit`
    // read it, so the card doesn't redraw every frame.
    playView?: PlayView | null;
    // Falling notes (item 116): which bar of the song this is (a loop's: which pattern), and the pattern that plays
    // after it, where it's another
    barAt?: number | string;
    nextLane?: Lane | null;
    // Phone mode's Key page (PR 106): the keyboard, Scale and the maker's settings in a column
    // beside the screen and Generate, so the card fits 568 × 320 without scrolling
    compact?: boolean;
    // The Simple view's Key page: compact's sizes, stacked as in the Full view (item 99)
    tall?: boolean;
    // Drift shown (PR 125): the chord playing for the badge in the screen's corner (null while
    // nothing sounds), instead of the pattern's note
    chord?: string | null;
}>();

/*  Defaults  */

const emit = defineEmits<{
    (e: 'update:frequencies', v: number[]): void;
    (e: 'update:steps', v: boolean[]): void; // an arpeggio sets which steps play (its Rate)
    (e: 'octave-shift', delta: number): void;
    (e: 'key-root-change', root: typeof ROOTS[number]): void;
    (e: 'key-scale-change', scale: KeyScale): void;
    (e: 'range-preset-change', preset: PresetKey): void;
    (e: 'arp-pattern-change', v: 'up' | 'down' | 'updown' | 'random'): void;
    (e: 'arp-rate-change', v: ArpRate): void;
    (e: 'arp-octaves-change', v: 1 | 2 | 3): void;
    (e: 'arp-tones-change', v: ArpTones): void;
    (e: 'arp-skip-change', v: boolean): void;
    (e: 'mode-change', v: 'random' | 'arp'): void;
    // Someone picked a key or a scale (not a project loading): the pads follow it
    (e: 'key-chosen', root: RootNote, now: boolean, at?: number): void; // now: Shift+click, don't wait for the bar; at: which one, of two octaves
    (e: 'scale-chosen', change: { from: KeyScale; to: KeyScale }): void;
}>();

/*  Theory (src/lib/melody/theory.ts)  */
type RootNote = typeof ROOTS[number];
const SCALE_STEPS: Record<string, readonly number[]> = SCALES;

const SCALE_LABELS: Record<string, string> = {
    major: 'Major',
    naturalMinor: 'Minor',
    pentMajor: 'Pentatonic Major',
    pentMinor: 'Pentatonic Minor',
    lydian: 'Major / Lydian',
    dorian: 'Minor / Dorian',
    mixolydian: 'Major / Mixolydian',
    harmonicMinor: 'Minor / Harmonic',
    phrygian: 'Minor / Phrygian'
};

const keyRoot = ref<RootNote>(props.initialKeyRoot ?? 'A');
type KeyScale = 'none' | keyof typeof SCALES;
const keyScale = ref<KeyScale>(props.initialKeyScale ?? 'naturalMinor');

const NATURALS: Array<{
    n: Extract<RootNote, 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B'>;
    hasSharp: boolean;
    sharp?: RootNote;
}> = [
        { n: 'C', hasSharp: true, sharp: 'C#' },
        { n: 'D', hasSharp: true, sharp: 'Eb' },
        { n: 'E', hasSharp: false },
        { n: 'F', hasSharp: true, sharp: 'F#' },
        { n: 'G', hasSharp: true, sharp: 'Ab' },
        { n: 'A', hasSharp: true, sharp: 'Bb' },
        { n: 'B', hasSharp: false }
    ];

// Names in the key's spelling (theory.ts; the flat names here lacked E until PR 125, so a flat
// key's E read F, F read Gb... and B had none)
const preferFlat = computed(() => keyPrefersFlats(keyRoot.value));
const midiToName = (m: number) => midiNoteName(m, preferFlat.value);

type PresetKey = 'low' | 'mid' | 'high' | 'wide';
const PRESETS: Record<PresetKey, { minOct: number; maxOct: number; label: string }> = {
    low: { minOct: 2, maxOct: 3, label: 'Low' },
    mid: { minOct: 3, maxOct: 4, label: 'Mid' },
    high: { minOct: 4, maxOct: 5, label: 'High' },
    wide: { minOct: 2, maxOct: 6, label: 'Wide' }
};

const rangePreset = ref<PresetKey>(props.initialRangePreset ?? 'mid');
const minOctave = ref(3);
const maxOctave = ref(6);
// The octaves a melody may use: Range's, moved by `octaveShift` (Bass: two octaves down, PR 117)
const poolLo = computed(() => minOctave.value + (props.octaveShift ?? 0));
const poolHi = computed(() => maxOctave.value + (props.octaveShift ?? 0));

watch(
    rangePreset,
    (k) => {
        const p = PRESETS[k];
        minOctave.value = p.minOct;
        maxOctave.value = p.maxOct;
    },
    { immediate: true }
);

const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const freqToMidi = (f: number) =>
    Math.round(69 + 12 * Math.log2(f / 440));

function buildCandidateMidiPool(
    root: string,
    scaleName: string,
    minOct: number,
    maxOct: number,
    fMin: number,
    fMax: number
) {
    const steps = SCALE_STEPS[scaleName] ?? SCALES.major;
    const rootSemi = NOTE_TO_SEMITONE[root] ?? 0;
    const pool: number[] = [];
    const lo = Math.min(minOct, maxOct);
    const hi = Math.max(minOct, maxOct);

    for (let oct = lo; oct <= hi; oct++) {
        const base = 12 * (oct + 1);
        for (const step of steps) {
            const semi = (rootSemi + step) % 12;
            const midi = base + semi;
            const f = midiToFreq(midi);
            if (f >= fMin && f <= fMax) pool.push(midi);
        }
    }
    if (!pool.length) {
        const mid = Math.round((freqToMidi(fMin) + freqToMidi(fMax)) / 2);
        return [mid];
    }
    return pool;
}

// THE CARD (PR 76) START
type Choice<T> = { value: T; label: string; long?: string };

// The scales, as the stepper's window names them (short) and as its list does (long)
const SCALE_CHOICES: Choice<KeyScale>[] = [
    { value: 'none', label: 'None' },
    { value: 'major', label: 'Major' },
    { value: 'naturalMinor', label: 'Minor' },
    { value: 'pentMajor', label: 'Pent Maj', long: 'Pentatonic Major' },
    { value: 'pentMinor', label: 'Pent Min', long: 'Pentatonic Minor' },
    { value: 'lydian', label: 'Lydian' },
    { value: 'dorian', label: 'Dorian' },
    { value: 'mixolydian', label: 'Mixolyd', long: 'Mixolydian' },
    { value: 'harmonicMinor', label: 'Harm Min', long: 'Harmonic Minor' },
    { value: 'phrygian', label: 'Phrygian' },
];
const scaleShort = computed(() => SCALE_CHOICES.find((o) => o.value === keyScale.value)?.label ?? '');

// A stepper: its arrows go to the neighbouring choice (round the ends); a click on its name
// opens the whole list (openList), which a click elsewhere or Esc closes
function neighbour<T>(opts: readonly Choice<T>[], cur: T, d: number): T {
    const i = Math.max(0, opts.findIndex((o) => o.value === cur));
    return opts[(i + d + opts.length) % opts.length].value;
}
const openList = ref<null | 'scale' | 'pattern' | 'tones'>(null);
const closeList = () => { openList.value = null; };
onMounted(() => document.addEventListener('click', closeList));
onBeforeUnmount(() => document.removeEventListener('click', closeList));
// The keyboard: to the choice that's on, ↑ ↓ through the list, Escape back to the name (useLayer.ts)
const listEl = ref<HTMLElement | null>(null);
useLayer(openList, () => listEl.value, closeList, { list: true });

function stepScale(d: number) { chooseScale(neighbour(SCALE_CHOICES, keyScale.value, d)); }
function stepPattern(d: number) { arpPattern.value = neighbour(arpPatternOptions, arpPattern.value, d); }
function stepTones(d: number) { arpTones.value = neighbour(arpToneOptions, arpTones.value, d); }
function setPattern(v: ArpPattern) { arpPattern.value = v; }
function setTones(v: ArpTones) { arpTones.value = v; }
const patternLabel = computed(() => arpPatternOptions.find((o) => o.value === arpPattern.value)?.label ?? '');
const tonesLabel = computed(() => arpToneOptions.find((o) => o.value === arpTones.value)?.label ?? '');

// Is this key's note in the scale? Those keys are lit
function inScale(note: string) {
    if (keyScale.value === 'none') return false;
    const rel = ((NOTE_TO_SEMITONE[note] ?? 0) - (NOTE_TO_SEMITONE[keyRoot.value] ?? 0) + 12) % 12;
    return (SCALE_STEPS[keyScale.value] ?? []).includes(rel);
}

// The screen (src/lib/melody/roll.ts): the pattern, a line for each octave of the key, and
// what Generate would do: for a melody (random, so it can't be drawn) the band of notes it
// picks from, which is what Narrow and Wide change; for an arpeggio the notes it would write,
// as outlines, where they differ from the pattern (the Random pattern is shuffled afresh on
// every Generate, so it has none)
const ROLL_W = 352;
const ROLL_H = 120;
const uid = useId(); // the notes' gradients need ids no other Melody Maker has (the phone's)
// While playing (PR 80; roll.ts): each hit as long as it sounds (Attack + Decay at the tempo,
// cut where the next begins; repeats as their 2–4 hits, climbing or falling for Up / Down),
// and the hit the playhead is in, which glows
const stacked = computed(() => !props.compact || !!props.tall);
const falling = computed(() => stacked.value && fallingNotes.value);
const segmentsOf = (lane: Lane) => rollSegments({
    freqs: lane.frequencies,
    steps: lane.steps,
    ratchets: lane.ratchets,
    repeatNotes: lane.repeatNotes,
    chord: props.repeatChord,
    swing: props.swing,
    noteSteps: props.noteSteps ?? 1,
    range: { min: props.minFreq ?? 100, max: props.maxFreq ?? 2000 },
});
const segments = computed(() => segmentsOf({ frequencies: props.frequencies ?? [], steps: props.steps ?? [], ratchets: props.ratchets, repeatNotes: props.repeatNotes }));
const nextSegments = computed(() => (falling.value && props.nextLane ? segmentsOf(props.nextLane) : null));
// As the notes fall, what sounds is the bar that's at the keys
const shown = useBarShown(() => ({ at: props.barAt ?? 0, now: segments.value, next: nextSegments.value }), () => (falling.value ? props.playView?.pos : null));
const playingBar = computed(() => (falling.value ? shown.value.now : segments.value));
// It reads the playhead every frame, but only changes (and redraws the card) from hit to hit
const playingHit = computed(() => soundingKey(playingBar.value, props.playView?.pos ?? null));
// The badge in the screen's corner: the note of the hit playing, held until the next hit (a gap
// between short notes keeps it), gone once playing stops; or Drift's chord, when given
const lastHitNote = ref<string | null>(null);
watch(playingHit, (k) => {
    if (!k) return;
    const s = playingBar.value.find((x) => `${x.i}:${x.k}` === k);
    if (s) lastHitNote.value = hzNoteName(s.hz, preferFlat.value);
});
const stopped = computed(() => props.playView?.pos == null);
watch(stopped, (st) => { if (st) lastHitNote.value = null; });
const badgeNote = computed(() => (props.chord !== undefined ? props.chord : stopped.value ? null : lastHitNote.value));
// The piano (item 99): two octaves on a wide card, one on a narrow one or beside phone mode's screen;
// which two is where the song is (pianoAt), and the hit playing lights its key there
const NARROW_CARD = 560; // px: under it, two octaves of keys would be too thin for a finger
const cardWidth = ref(window.innerWidth); // (until it's measured: a part that's closed has no width)
const wide = computed(() => stacked.value && cardWidth.value >= NARROW_CARD);
const hasSets = computed(() => !stacked.value || mode.value === 'arp' || keyScale.value === 'none');
const rootSemitone = computed(() => NOTE_TO_SEMITONE[keyRoot.value] ?? 0);
const home = computed(() => 12 * (PRESETS.mid.minOct + (props.octaveShift ?? 0) + 1));
const songsHz = computed(() => props.songHz ?? segments.value.map((s) => s.hz));
const keyAt = computed(() => props.keyAt ?? home.value + rootSemitone.value);
const low = ref(0);
watch([songsHz, keyAt, () => props.keyKept, home, wide], (_, was) => {
    const now = was?.[3] === home.value && was[4] === wide.value ? low.value : undefined; // (another instrument, another width: afresh)
    low.value = pianoAt(songsHz.value, keyAt.value, home.value, wide.value ? 2 : 1, !!props.keyKept, now);
}, { immediate: true });
const pianoKeys = computed(() => (wide.value ? [0, 1] : [0]).flatMap((octave) => NATURALS.map((k) => ({ ...k, octave, at: octave * 12 + NOTE_TO_SEMITONE[k.n] }))));
const lit = computed(() => {
    const s = playingHit.value && playingBar.value.find((x) => `${x.i}:${x.k}` === playingHit.value);
    return s ? { at: foldTo(Math.round(midiOf(s.hz)), low.value, wide.value ? 24 : 12) - low.value, colour: `hsl(${padHue(s.hz)} 90% 62%)` } : null;
});
// `at` in these: how far above the piano's lowest C. On two octaves a key is a place, on one a name
const isKey = (n: RootNote, at: number) => keyRoot.value === n && (!wide.value || low.value + at === keyAt.value);
const octaveOf = (midi: number) => Math.floor(midi / 12) - 1;
const keyName = (n: RootNote, at: number) => (wide.value ? `${n}${octaveOf(low.value + at)}` : n);
const keyLook = (n: RootNote, at: number) => ({
    'is-active': isKey(n, at),
    'is-queued': props.queuedKey === n && (!wide.value || props.queuedAt == null || props.queuedAt === low.value + at),
    'in-scale': inScale(n), 'is-hit': lit.value?.at === at, 'is-far': tooFar(at),
});
// Too high or too low for the pads: most of the song would have to play in another octave
const far = computed(() => Array.from({ length: 24 }, (_, at) => wide.value && low.value + at !== keyAt.value
    && !reaches(songsHz.value, low.value + at - keyAt.value, props.minFreq ?? 100, props.maxFreq ?? 2000)));
const tooFar = (at: number) => far.value[at];
const keyRole = (n: RootNote, at: number) => ({
    role: 'radio', 'aria-checked': isKey(n, at), 'aria-label': keyName(n, at), title: keyTitle(n, at), disabled: tooFar(at),
    tabindex: isKey(n, at) ? 0 : -1,
});
// One Tab stop (press.ts): the arrow keys go along the piano, black keys too; Enter picks
const kbEl = ref<HTMLElement | null>(null);
function alongKeys(e: KeyboardEvent) {
    const keys = [...(kbEl.value?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [])], i = keys.indexOf(e.target as HTMLElement);
    const to = i < 0 ? null : arrowTo(e, i, 0, keys.length - 1);
    if (to === null) return;
    e.preventDefault();
    keys[to].focus();
}
const scaleNotes = computed(() => ROOTS.map((n) => inScale(n)));
const roll = computed(() => {
    const padLo = props.minFreq ?? 100, padHi = props.maxFreq ?? 2000;
    const rootSemi = NOTE_TO_SEMITONE[keyRoot.value] ?? 0;
    const now = rollNotes(props.frequencies ?? [], props.steps ?? []);
    // What Generate would do: a melody's pool of notes, or the arpeggio it would write
    let pool: number[] = [];
    let ghostNow: RollNote[] = [];
    if (mode.value === 'random') {
        pool = keyScale.value === 'none' ? []
            : buildCandidateMidiPool(keyRoot.value, keyScale.value, poolLo.value, poolHi.value, padLo, padHi);
    } else {
        const next = bakeArp(true);
        if (next) ghostNow = ghostNotes(now, rollNotes(next.freqs, next.steps));
    }
    const poolHz = pool.length ? [midiToFreq(Math.min(...pool)), midiToFreq(Math.max(...pool))] : [];
    // The screen fitted to all of it (item 61): the band counts, so Generate doesn't rescale it
    const { lo, hi } = rollWindow([...segments.value.map((s) => s.hz), ...ghostNow.map((g) => g.hz), ...poolHz], padLo, padHi);
    const y = (hz: number) => rollY(hz, lo, hi, ROLL_H);
    const U = ROLL_W / 16;
    const swungX = (i: number) => (i + (i % 2 === 1 ? props.swing ?? 0 : 0)) * U; // a swung step starts late
    const place = (notes: RollNote[]) => notes.map((n) => ({ i: n.i, x: swungX(n.i), y: y(n.hz) }));
    // Each hit, and again a bar earlier if it rings past the bar's end
    const notes = segments.value.flatMap((s) => (s.end > 16 ? [0, 16] : [0]).map((shift) => ({
        key: `${s.i}:${s.k}${shift ? 'w' : ''}`,
        hit: `${s.i}:${s.k}`,
        i: s.i,
        wrapped: shift > 0,
        x: (s.start - shift) * U + 1,
        w: Math.max(2, (s.end - s.start) * U - 2),
        y: y(s.hz),
        fx1: (s.start - shift) * U,
        fx2: (s.fadeEnd - shift) * U,
        colour: `hsl(${padHue(s.hz)} 90% 62%)`,
    })));
    let band: { y: number; h: number } | null = null;
    if (poolHz.length) {
        const top = y(poolHz[1]), bottom = y(poolHz[0]);
        band = { y: top - 4, h: bottom - top + 8 };
    }
    const octaves = rootOctavesHz(rootSemi, lo * 0.999, hi * 1.001);
    // Each octave's name, in % of the screen's height, clear of a note on its line (the first
    // usually is the key's): over it, or under it near the top, clear of the readouts
    const labels = octaves.map((hz) => {
        const below = y(hz) < 0.24 * ROLL_H;
        const top = ((y(hz) + (below ? 1 : -1) * 3.5) / ROLL_H) * 100;
        return { name: midiToName(Math.round(69 + 12 * Math.log2(hz / 440))), top, below };
    });
    return {
        rows: octaves.map(y),
        notes,
        on: now.length,
        ghost: place(ghostNow),
        ghostNotes: ghostNow,
        band,
        labels,
    };
});
const screenNote = computed(() => (mode.value === 'arp'
    ? `${patternLabel.value} · ${arpRate.value}${arpPattern.value === 'random' ? ' · shuffled on Generate' : ''}`
    : poolSummary.value));
const screenLabel = computed(() => {
    const on = roll.value.on;
    const what = mode.value === 'arp'
        ? (roll.value.ghost.length ? `Generate would write an arpeggio: ${patternLabel.value}, ${arpRate.value}` : `Arpeggio: ${patternLabel.value}, ${arpRate.value}`)
        : `A melody would use ${poolSummary.value}`;
    return `${keyRoot.value} ${scaleShort.value}. ${on} ${on === 1 ? 'step' : 'steps'} on. ${what}.`;
});
// THE CARD END

const poolSummary = computed(() => {
    const fMin = props.minFreq ?? 100;
    const fMax = props.maxFreq ?? 2000;

    if (keyScale.value === 'none') {
        const pref = preferredOctaveForPreset(rangePreset.value);
        if (pref === 'random') {
            return `${keyRoot.value} • random octaves`;
        }
        const semi = NOTE_TO_SEMITONE[keyRoot.value] ?? 0;
        let oct = pref;
        const inRange = (o: number) => {
            const m = 12 * (o + 1) + semi;
            const f = midiToFreq(m);
            return f >= fMin && f <= fMax;
        };
        if (!inRange(oct)) {
            for (const tryOct of [oct - 1, oct + 1, oct - 2, oct + 2]) {
                if (tryOct >= 0 && inRange(tryOct)) {
                    oct = tryOct;
                    break;
                }
            }
        }
        const m = 12 * (oct + 1) + semi;
        return `${midiToName(m)} only`;
    }

    const pool = buildCandidateMidiPool(
        keyRoot.value,
        keyScale.value,
        poolLo.value,
        poolHi.value,
        fMin,
        fMax
    );
    if (!pool.length) return '';
    // The lowest and the highest: the pool goes by C's octaves, so its first note isn't its lowest
    // (item 61: A minor's Narrow read "A3–G4"; it is C3–B4)
    return `${midiToName(Math.min(...pool))}–${midiToName(Math.max(...pool))} • ${pool.length} notes`;
});

watch(
    keyRoot,
    (v) => emit('key-root-change', v),
    { immediate: true }
);
watch(
    keyScale,
    (v) => emit('key-scale-change', v),
    { immediate: true }
);
watch(
    rangePreset,
    (v) => emit('range-preset-change', v),
    { immediate: true }
);

watch(
    () => props.initialKeyRoot,
    (v) => {
        if (v && v !== keyRoot.value) keyRoot.value = v as RootNote;
    }
);
watch(
    () => props.initialKeyScale,
    (v) => {
        if (v && v !== keyScale.value) keyScale.value = v as KeyScale;
    }
);
watch(
    () => props.initialRangePreset,
    (v) => {
        if (v && v !== rangePreset.value) rangePreset.value = v as PresetKey;
    }
);

// A key or scale picked here: the parent moves the pads (key-chosen, scale-chosen) and plays
// the key; a project loading sets keyRoot and keyScale through the initial-* props instead.
// The key lights once the parent has moved to it (initialKeyRoot): while playing, at the next
// bar (it blinks until then, queuedKey), or at once with Shift+click
function chooseKey(root: RootNote | undefined, e: MouseEvent, at: number) {
    if (!root) return;
    emit('key-chosen', root, e.shiftKey, wide.value ? low.value + at : undefined);
}
function chooseScale(v: string | number) {
    const to = v as KeyScale;
    if (to === keyScale.value) return;
    emit('scale-chosen', { from: keyScale.value, to });
    keyScale.value = to;
}
function keyTitle(root: RootNote, at: number) {
    const name = keyName(root, at);
    if (isKey(root, at)) return `${name}: the key now (click to hear it)`;
    if (tooFar(at)) return `${name}: too ${low.value + at < keyAt.value ? 'low' : 'high'} for this song`;
    return keyLook(root, at)['is-queued'] ? `${name}: the song moves here at the next bar (Shift+click: now)`
        : `${name}: moves the song here (while playing, at the next bar; Shift+click: now)`;
}

// What Generate makes, saved with the project like the arpeggio's settings
const mode = ref<'random' | 'arp'>(props.initialMode ?? 'random');
watch(mode, (v) => emit('mode-change', v));
watch(() => props.initialMode, (v) => { if (v) mode.value = v; });
const randomNote = computed(() => (keyScale.value === 'none'
    ? `No scale chosen: the pads that are on get ${keyRoot.value}, in the range's octaves. Pick a scale for a melody`
    : 'New notes for the pads that are on (all 16 if none is), from the scale and range; the first gets the key'));
// Until Generate is first pressed (remembered in this browser, useFirstGenerate.ts), the
// screen says to press it and the bar glows; not while the quick tour has a light of its own, nor for
// Drift, whose chords it doesn't write
const showHint = computed(() => !generatedOnce.value && !tour.value && props.chord === undefined);
// Out of sight (item 54), the hint's arrow and Generate's glow wait (`is-away`): running, they
// had the page draw 60 times a second while the card was scrolled away (below the fold at
// 1600 × 1000)
const mmRoot = ref<HTMLElement | null>(null);
const away = ref(false);
let mmScreen: OnScreen | null = null;
// (and its width, which decides the piano's octaves; 0 is a card out of sight, which keeps what it had.
// It's taken up a frame later: a size that changes while sizes are being told is an error to Safari)
const fit = (w: number) => { if (w) cardWidth.value = w; };
let sized: ResizeObserver | null = null;
onMounted(() => {
    const el = mmRoot.value;
    if (!el) return;
    mmScreen = watchOnScreen(el, (on) => { away.value = !on; });
    fit(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    sized = new ResizeObserver(([e]) => { const w = e.contentRect.width; requestAnimationFrame(() => fit(w)); });
    sized.observe(el);
});
onBeforeUnmount(() => { mmScreen?.stop(); sized?.disconnect(); });
const genWord = computed(() => (mode.value === 'arp' ? 'Generate arpeggio' : 'Generate melody'));
const hintWhat = computed(() => {
    if (mode.value === 'arp') return `for an arpeggio: ${patternLabel.value} · ${arpRate.value}`;
    if (keyScale.value === 'none') return `every pad gets ${keyRoot.value}: pick a Scale for a melody`;
    return `for a melody in ${keyRoot.value} ${SCALE_CHOICES.find((o) => o.value === keyScale.value)?.long ?? scaleShort.value}`;
});

const genRolls = ref(0); // Generate's die tumbles on each melody
function generate() {
    noteGenerated();
    count('dice/generate');
    if (mode.value === 'arp') bakeArp();
    else smartGenerate();
}

// RNG helpers
function makeRng(s: number) {
    return () => {
        s |= 0;
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t ^= t + Math.imul(t ^ (t >>> 7), 61 | s);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

let clickNonce = 0;
const seed = ref(1);

function freshRng() {
    const mixed =
        (seed.value | 0) ^
        ++clickNonce * 0x9e3779b9 ^
        (Date.now() & 0xffffffff);
    return makeRng(mixed);
}

// Always-on: start on tonic
const startOnTonic = ref(true);

// Smart generator
function smartGenerate(): void {
    if (!props.frequencies || !props.frequencies.length) return;

    const out = props.frequencies.slice();

    // You set the rhythm, Generate picks the notes: it fills the pads that are on. With none
    // on, every pad, turned on (PR 98: the Active Pads Only toggle, which could fill the pads
    // that are off too, where nothing is heard, went)
    const anyOn = !!props.steps && props.steps.length === out.length && props.steps.some(Boolean);
    const stepsMask = anyOn ? props.steps : out.map(() => true);
    const turnAllOn = () => { if (!anyOn) emit('update:steps', out.map(() => true)); };

    // No scale: lock everything to the key root in some octave(s)
    if (keyScale.value === 'none') {
        const fMin = props.minFreq ?? 100;
        const fMax = props.maxFreq ?? 2000;

        const pickOct = (): number => {
            const pref = preferredOctaveForPreset(rangePreset.value);
            if (pref === 'random') {
                const lo = PRESETS.wide.minOct;
                const hi = PRESETS.wide.maxOct;
                return Math.floor(lo + Math.random() * (hi - lo + 1));
            }
            return pref;
        };

        const semi = NOTE_TO_SEMITONE[keyRoot.value] ?? 0;

        for (let i = 0; i < out.length; i++) {
            if (!stepsMask[i]) continue;

            let oct = pickOct();

            const clampIntoRange = (o: number): number => {
                const midi = 12 * (o + 1) + semi;
                const f = midiToFreq(midi);
                if (f >= fMin && f <= fMax) return o;
                for (const tryOct of [
                    o - 1,
                    o + 1,
                    o - 2,
                    o + 2,
                    o - 3,
                    o + 3
                ]) {
                    if (tryOct < 0) continue;
                    const m = 12 * (tryOct + 1) + semi;
                    const ff = midiToFreq(m);
                    if (ff >= fMin && ff <= fMax) return tryOct;
                }
                return o;
            };

            oct = clampIntoRange(oct);
            const midi = 12 * (oct + 1) + semi;
            const hz = midiToFreq(midi);
            out[i] = Math.max(fMin, Math.min(fMax, hz));
        }

        turnAllOn();
        emit('update:frequencies', out);
        return;
    }

    // Scale modes (random style only)
    const freqMin = props.minFreq ?? 100;
    const freqMax = props.maxFreq ?? 2000;
    const pool = buildCandidateMidiPool(
        keyRoot.value,
        keyScale.value,
        poolLo.value,
        poolHi.value,
        freqMin,
        freqMax
    ).sort((a, b) => a - b);
    if (!pool.length) return;

    const stepsArr = SCALE_STEPS[keyScale.value] ?? SCALES.major;
    const rootSemi = NOTE_TO_SEMITONE[keyRoot.value] ?? 0;

    const tonicSemi = (rootSemi + stepsArr[0]) % 12;
    const tonicCandidates = pool.filter(
        (m) => (((m % 12) + 12) % 12) === tonicSemi
    );

    const center = pool[Math.floor(pool.length / 2)];
    const firstActive = stepsMask.findIndex(Boolean);

    const rand = freshRng();

    if (startOnTonic.value && firstActive >= 0 && tonicCandidates.length) {
        const m = tonicCandidates.reduce(
            (best, cur) =>
                Math.abs(cur - center) < Math.abs(best - center) ? cur : best,
            tonicCandidates[0]
        );
        out[firstActive] = midiToFreq(m);
    }

    for (let i = 0; i < out.length; i++) {
        if (!stepsMask[i]) continue;
        if (
            startOnTonic.value &&
            i === firstActive &&
            tonicCandidates.length
        ) {
            continue;
        }
        const midi = pool[Math.floor(rand() * pool.length)];
        out[i] = midiToFreq(midi);
    }

    turnAllOn();
    emit('update:frequencies', out);
}

function preferredOctaveForPreset(p: PresetKey): number | 'random' {
    if (p === 'low') return 3;
    if (p === 'mid') return 4;
    if (p === 'high') return 5;
    return 'random'; // 'wide'
}

// helper to clamp arp octaves to 1–3
function clampArpOctaves(v: number | undefined): 1 | 2 | 3 {
    if (!v || v <= 1) return 1;
    if (v >= 3) return 3;
    return 2;
}

// Arpeggiator
const arpPattern = ref<'up' | 'down' | 'updown' | 'random'>(
    props.initialArpPattern ?? 'up'
);
const arpRate = ref<ArpRate>(
    arpRateFrom(props.initialArpRate) ?? '1/16'
);
const arpOctaves = ref<1 | 2 | 3>(
    clampArpOctaves(props.initialArpOctaves)
);
const arpTones = ref<ArpTones>(
    props.initialArpTones ?? 'chord'
);
// Skip every other tone of the ladder (1-5-3-7…): a toggle on the card since PR 68, saved
const arpSkip = ref<boolean>(props.initialArpSkip ?? false);
const arpStride = computed<1 | 2>(() => (arpSkip.value ? 2 : 1));

// Report arp settings to the parent so they're saved with the project, and follow the
// parent's values when a project is loaded (the same pattern as key, scale and range).
watch(arpPattern, (v) => emit('arp-pattern-change', v));
watch(arpRate, (v) => emit('arp-rate-change', v));
watch(arpOctaves, (v) => emit('arp-octaves-change', v));
watch(arpTones, (v) => emit('arp-tones-change', v));

watch(() => props.initialArpPattern, (v) => { if (v) arpPattern.value = v; });
watch(() => props.initialArpRate, (v) => { const r = arpRateFrom(v); if (r) arpRate.value = r; });
watch(() => props.initialArpOctaves, (v) => { if (v) arpOctaves.value = clampArpOctaves(v); });
watch(() => props.initialArpTones, (v) => { if (v) arpTones.value = v; });
watch(arpSkip, (v) => emit('arp-skip-change', v));
watch(() => props.initialArpSkip, (v) => { if (typeof v === 'boolean') arpSkip.value = v; });

type ArpPattern = 'up' | 'down' | 'updown' | 'random';
const arpPatternOptions: Choice<ArpPattern>[] = [
    { label: 'Up', value: 'up' },
    { label: 'Down', value: 'down' },
    { label: 'Up/Down', value: 'updown' },
    // Shuffle (item 50; Random until then: only dice roll, and Generate is the roll); saved 'random'
    { label: 'Shuffle', value: 'random' }
];
const arpRateOptions = [
    { label: '1/8', value: '1/8' },
    { label: '1/16', value: '1/16' }
] as const;
const arpOctaveOptions = [
    { label: '1', value: 1 },
    { label: '2', value: 2 },
    { label: '3', value: 3 }
] as const;
// The tones name themselves (PR 76: their stepper has no caption, and a bare "Scale" under the
// Scale stepper would confuse)
const arpToneOptions: Choice<ArpTones>[] = [
    { label: 'Chord', long: 'Chord: 1-3-5', value: 'chord' },
    { label: '7th chord', long: '7th chord: 1-3-5-7', value: 'seventh' },
    { label: 'Whole scale', value: 'scale' }
];

function rotate<T>(arr: T[], n: number) {
    if (!arr.length) return arr;
    const k = ((n % arr.length) + arr.length) % arr.length;
    return arr.slice(k).concat(arr.slice(0, k));
}

function indicesWithStride(L: number, stride: number) {
    if (stride <= 1) return Array.from({ length: L }, (_, i) => i);
    const out: number[] = [];
    for (let start = 0; start < stride; start++) {
        for (let i = start; i < L; i += stride) out.push(i);
    }
    return out;
}

function nearestIndexIn(arr: number[], base: number): number | null {
    if (!arr.length) return null;
    let best = 0;
    let d = Math.abs(arr[0] - base);
    for (let i = 1; i < arr.length; i++) {
        const dd = Math.abs(arr[i] - base);
        if (dd < d) {
            d = dd;
            best = i;
        }
    }
    return best;
}

function bakeArp(dry = false): { steps: boolean[]; freqs: number[] } | void {
    if (!props.frequencies || !props.frequencies.length) return;

    // Rate places the notes (src/lib/melody/arp.ts): a note on every step at 1/16, every other
    // at 1/8; the steps between go off. "Active Pads Only" is the Melody
    // mode's: an arpeggio sets its own rhythm.
    const out = props.frequencies.slice();
    const slots = arpSlots(out.length, arpRate.value);

    const fMin = props.minFreq ?? 100;
    const fMax = props.maxFreq ?? 2000;

    // The pads' whole range: an arpeggio's span is its Octaves, not Range (Range is the
    // melody's; until PR 97 Narrow's two octaves cut a 3-octave arpeggio to two)
    const pool = buildCandidateMidiPool(
        keyRoot.value,
        keyScale.value,
        0,
        9,
        fMin,
        fMax
    ).sort((a, b) => a - b);
    if (!pool.length) return;

    const stepsArr = SCALE_STEPS[keyScale.value] ?? SCALES.major;
    const rootSemi = NOTE_TO_SEMITONE[keyRoot.value] ?? 0;
    const center = pool[Math.floor(pool.length / 2)];

    const toneSemitones = (mode: ArpTones): number[] => {
        if (mode === 'scale')
            return Array.from(
                new Set(stepsArr.map((s) => (rootSemi + s) % 12))
            );
        const chordIdx = mode === 'seventh' ? [0, 2, 4, 6] : [0, 2, 4]; // 1-3-5(-7)
        const semis = chordIdx
            .filter((i) => i < stepsArr.length)
            .map((i) => (rootSemi + stepsArr[i]) % 12);
        return Array.from(new Set(semis));
    };
    const degreeSemis = toneSemitones(arpTones.value);

    const groupsBySemi: Record<number, number[]> = {};
    for (const s of degreeSemis) groupsBySemi[s] = [];
    for (const m of pool) {
        const s = (((m % 12) + 12) % 12);
        if (groupsBySemi[s]) groupsBySemi[s].push(m);
    }
    for (const s of degreeSemis) groupsBySemi[s].sort((a, b) => a - b);

    const tonicSemi = (rootSemi + (stepsArr[0] ?? 0)) % 12;
    const tonicGroup = groupsBySemi[tonicSemi] || [];

    // ceiling pick helper
    const pickAtOrAbove = (g: number[], targetBase: number): number | null => {
        if (!g.length) return null;
        const idx = g.findIndex((m) => m >= targetBase);
        if (idx !== -1) return g[idx];
        return g[g.length - 1];
    };

    let ladder: number[] = [];
    let startTonicPick: number | null = null;

    if (tonicGroup.length) {
        // The key's root nearest the middle of the pads' range, an octave lower at a time
        // while the arpeggio's top (Octaves up) wouldn't fit
        let baseTonic = tonicGroup[nearestIndexIn(tonicGroup, center) ?? 0];
        const top = freqToMidi(fMax);
        while (baseTonic + 12 * arpOctaves.value > top && baseTonic - 12 >= pool[0]) baseTonic -= 12;

        for (let oct = 0; oct < arpOctaves.value; oct++) {
            const targetBase = baseTonic + 12 * oct;

            for (const s of degreeSemis) {
                const g = groupsBySemi[s] || [];
                if (!g.length) continue;

                const pick = pickAtOrAbove(g, targetBase);
                if (pick == null) continue;

                if (s === tonicSemi && oct === 0 && startTonicPick == null) {
                    startTonicPick = pick;
                }
                ladder.push(pick);
            }
        }

        ladder = [...new Set(ladder)].sort((a, b) => a - b);
        if (!ladder.length) return;
    } else {
        for (const s of degreeSemis) {
            const g = groupsBySemi[s] || [];
            if (!g.length) continue;
            const i0 = nearestIndexIn(g, center);
            if (i0 != null) ladder.push(g[i0]);
        }
        ladder = [...new Set(ladder)].sort((a, b) => a - b);
        if (!ladder.length) return;
    }

    // Stride then rotate to start on tonic
    const baseIdxRaw = indicesWithStride(ladder.length, arpStride.value);

    const tonicIdxInLadder = (() => {
        if (startTonicPick != null) {
            const exact = ladder.indexOf(startTonicPick);
            if (exact !== -1) return exact;
            const near = nearestIndexIn(ladder, startTonicPick);
            return near ?? 0;
        }
        return 0;
    })();

    const posInStrided = baseIdxRaw.indexOf(tonicIdxInLadder);
    const rotateBy =
        posInStrided !== -1
            ? posInStrided
            : nearestIndexIn(baseIdxRaw, tonicIdxInLadder) ?? 0;

    const baseIdx = rotate(baseIdxRaw, rotateBy);

    // Pattern ordering
    let orderIdx: number[] = [];
    switch (arpPattern.value) {
        case 'up': {
            orderIdx = baseIdx;
            break;
        }
        case 'down': {
            orderIdx = baseIdx.slice().reverse();
            break;
        }
        case 'updown': {
            const up = baseIdx;
            const down = baseIdx.slice().reverse().slice(1, -1);
            orderIdx = up.concat(down.length ? down : []);
            break;
        }
        case 'random':
        default: {
            if (dry) return; // shuffled afresh each time: nothing to preview
            orderIdx = baseIdx.slice();
            const r = freshRng();
            for (let i = orderIdx.length - 1; i > 0; i--) {
                const j = Math.floor(r() * (i + 1));
                [orderIdx[i], orderIdx[j]] = [orderIdx[j], orderIdx[i]];
            }
        }
    }
    const order = orderIdx.map((i) => ladder[i]);
    if (!order.length) return;

    // One note per slot: the cycle fitted to the bar (the ⋯ menu's Free cycle went in PR 68)
    const midiOf = (hz: number) => 69 + 12 * Math.log2(hz / 440);
    const seq = arpSequence(order, slots.length, {
        fit: true,
        direction: arpPattern.value,
        lo: Math.ceil(midiOf(fMin)),
        hi: Math.floor(midiOf(fMax)),
    });

    const stepsOut = out.map(() => false);
    slots.forEach((stepIndex, k) => {
        const midi = seq[k];
        out[stepIndex] = 440 * Math.pow(2, (midi - 69) / 12);
        stepsOut[stepIndex] = true;
    });

    if (dry) return { steps: stepsOut, freqs: out };
    emit('update:steps', stepsOut);
    emit('update:frequencies', out);
}

type UiSnapshot = {
    keyRoot: RootNote;
    keyScale: KeyScale;
    rangePreset: PresetKey;
    arpPattern: 'up' | 'down' | 'updown' | 'random';
    arpRate: string;
    arpOctaves: 1 | 2 | 3;
    arpTones: ArpTones;
    mode: 'random' | 'arp';
};

function getUi(): UiSnapshot {
    return {
        keyRoot: keyRoot.value,
        keyScale: keyScale.value,
        rangePreset: rangePreset.value,
        arpPattern: arpPattern.value,
        arpRate: arpRate.value,
        arpOctaves: arpOctaves.value,
        arpTones: arpTones.value,
        mode: mode.value
    };
}

function setUi(u: Partial<UiSnapshot>) {
    if (u.keyRoot) keyRoot.value = u.keyRoot;
    if (u.keyScale) keyScale.value = u.keyScale as KeyScale;
    if (u.rangePreset) rangePreset.value = u.rangePreset as PresetKey;

    if (u.arpPattern) arpPattern.value = u.arpPattern;
    { const r = arpRateFrom(u.arpRate); if (r) arpRate.value = r; }
    if (u.arpOctaves) arpOctaves.value = clampArpOctaves(u.arpOctaves);
    if (u.arpTones) arpTones.value = u.arpTones;
    if (u.mode) mode.value = u.mode;
}

defineExpose({ getUi, setUi, generate });
</script>

<style scoped>
.melody-maker {
    position: relative;
    width: 100%;
    max-width: none;
    flex: 1 1 0;
    display: flex;
    flex-direction: column;
}

/* What sits where. The screen, the piano right under it, then Scale and Generate (item 99, look B): one
   line of those on a wide card (`is-wide`, from the card's own width), two on a narrow one. An
   arpeggio's settings come in over the screen (`has-sets`), which gives them the height, so on a wide
   card the piano stays where it is. */
.mm-mode-body { grid-area: sets; }
.mm-screen { grid-area: screen; }
.mm-kb-wrap { grid-area: kb; }
.mm-scale-row { grid-area: scale; }
.mm-gen-bar { grid-area: gen; }

.melody-maker.is-stacked > .mm-card {
    grid-template: "screen" minmax(150px, 1fr) "kb" auto "scale" auto "gen" auto / minmax(0, 1fr);
}
.melody-maker.is-stacked.has-sets > .mm-card {
    grid-template: "sets" auto "screen" minmax(150px, 1fr) "kb" auto "scale" auto "gen" auto / minmax(0, 1fr);
}
.melody-maker.is-stacked.is-wide > .mm-card {
    grid-template: "screen screen" minmax(64px, 1fr) "kb kb" auto "scale gen" auto / minmax(0, 1.08fr) minmax(0, 1fr);
}
.melody-maker.is-stacked.is-wide.has-sets > .mm-card {
    grid-template: "sets sets" auto "screen screen" minmax(64px, 1fr) "kb kb" auto "scale gen" auto / minmax(0, 1.08fr) minmax(0, 1fr);
}
/* (as tall in both modes where nothing else sets its height: under 1200 px) */
.melody-maker.is-wide:not(.is-compact) > .mm-card {
    min-height: 288px;
}

.is-stacked .mm-mode-body > .is-hidden {
    display: none;
}

/* An arpeggio's settings on one line */
.is-stacked.is-wide .mm-mode-panel {
    flex-direction: row;
    gap: 14px;
}
.is-stacked.is-wide .mm-mode-panel > .mm-row {
    flex: 1 1 0;
}
.is-stacked.is-wide .mm-mode-panel > .mm-row:first-child {
    flex-grow: 1.6;
}
.is-stacked.is-wide .mm-mode-panel > .mm-mode-note {
    flex: 1;
}

/* Their lists open down, over the screen; Scale's opens up on a wide card, where it's on the last line */
.is-stacked .mm-list--up,
.is-stacked.is-compact .mm-list--up {
    top: calc(100% + 4px);
    bottom: auto;
}
.is-stacked.is-wide .mm-scale-row .mm-list {
    top: auto;
    bottom: calc(100% + 4px);
}

/* The keys need no caption here; a key waiting for the bar says so over the screen's foot */
.is-stacked .mm-kb-wrap {
    position: relative;
}
.is-stacked .mm-label {
    position: absolute;
    z-index: 3;
    left: 50%;
    bottom: calc(100% + 13px);
    transform: translateX(-50%);
    white-space: nowrap;
}
.is-stacked .mm-key-word {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
}
.is-stacked .mm-queued-note {
    padding: 3px 10px;
    border-radius: 5px;
    background: var(--mm-lcd-bg);
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--mm-lcd-ink) 30%, transparent);
    color: var(--hw-led);
}

/* Beside the screen (phone mode's Key page, PR 106): the piano, Scale and the maker's settings in a
   column, the screen with Generate under it on the right; shorter keys, tighter gaps. Nothing
   scrolls at 568 × 320, the first iPhone SE held sideways. */
.melody-maker.is-compact {
    height: 100%;
}

.melody-maker.is-compact > .mm-card {
    column-gap: 12px;
    row-gap: 6px;
    height: 100%;
}

/* The keyboard takes the height left (the plan's item 24), as tall in both modes (the plan's
   item 27: it was taller for a melody, whose Scale sat level with Generate): under Scale the
   maker's settings, Melody's note or the arpeggio's, in one cell as tall as the arpeggio's; the
   screen takes the right side down to Generate in both modes */
.melody-maker.is-compact:not(.is-stacked) > .mm-card {
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) auto auto auto;
    grid-template-areas: "kb screen" "scale screen" "sets screen" "sets gen";
}

.melody-maker.is-compact .mm-kb-wrap {
    min-height: 0;
    display: flex;
    flex-direction: column;
}

.melody-maker.is-compact .mm-kb-wrap .mm-field {
    flex: 1;
    min-height: 0;
}

.melody-maker.is-compact .mm-screen {
    min-height: 0;
}

.melody-maker.is-compact:not(.is-stacked) .mm-mode-body {
    align-self: start;
    padding-top: 6px;
    border-top: 1px dashed var(--pt-hairline);
}

.melody-maker.is-compact .mm-mode-panel {
    gap: 6px;
}

.melody-maker.is-compact .mm-mode-note {
    font-size: 11px;
    line-height: 1.35;
}

.melody-maker.is-compact .mm-gen-bar {
    align-self: end;
    height: 30px;
}

.melody-maker.is-compact .mm-label {
    font-size: 0.75rem;
    line-height: 1.3;
}

.melody-maker.is-compact .mm-kb {
    --whiteH: 100%;
    --blackH: 60%;
    flex: 1;
    min-height: 0;
    grid-template-rows: minmax(0, 1fr);
    padding-bottom: 2px;
}

/* Scale's row: tighter, so an arpeggio's Octaves (1 | 2 | 3) fits beside the stepper */
.melody-maker.is-compact .mm-scale-row {
    gap: 6px;
}

.melody-maker.is-compact .mm-scale-row .mm-stepper {
    flex: 1 1 0;
    gap: 3px;
}

.melody-maker.is-compact .mm-span {
    flex: 1.15 1 0;
}

.melody-maker.is-compact .mm-span .mm-seg {
    gap: 4px;
}

.melody-maker.is-compact .mm-step {
    width: 22px;
}

/* The scale list in two columns, so it stays on the page */
/* (Opening upwards over the keyboard since item 24: Scale's row sits near the card's foot) */
/* As tall as its scales (ten since item 87): it was 96 px with a scroll, a pixel short of the eight
   there were, so it showed scroll bars (item 77, the maintainer's note 9 after PR 196) */
.melody-maker.is-compact .mm-scale-row .mm-list {
    top: auto;
    bottom: calc(100% + 4px);
    display: grid;
    grid-template-columns: auto auto;
}

.melody-maker.is-compact .mm-list-item {
    padding: 3px 8px;
}

.melody-maker.is-compact .mm-hint-main {
    font-size: 13px;
}

.mm-field {
    display: flex;
    flex-direction: column;
    /* gap: 6px; */
    min-width: 0;
}

.mm-label {
    color: var(--pt-muted);
    font-weight: 600;
    font-size: 0.9rem;
}

.mm-hint {
    margin-top: 6px;
    color: var(--pt-muted);
    font-style: italic;
    font-size: 13px;
    text-align: center;
}

.mm-head-row2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    align-items: end;
}

.mm-primary {
    display: block;
    margin-top: 10px;
}

.mm-btn {
    height: 36px;
    padding: 0 14px;
    border-radius: 12px;
    border: 0;
    font-weight: 700;
}

/* Generate: a big cap in the accent's colours (_hardware.scss has the cap itself) */
.mm-primary-btn {
    --cap-travel: 3px;
    --cap-hi: hsl(var(--pt-accent) 80% 60%);
    --cap-lo: hsl(var(--pt-accent) 74% 50%); /* one hue (PR 93): the gradient is Play's */
    --cap-edge: color-mix(in oklab, var(--cap-lo), black 60%);
    --cap-ink: var(--pt-text);
    width: 100%;
    margin: 5px 0px;
}

.mm-ghost-btn {
    color: var(--pt-text);
    background: var(--pt-surface-1);
    border: 1px solid var(--pt-hairline);
}

.mm-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
}

/* Melody's note and the arpeggio's settings share one place: as tall as the taller, the one
   not chosen hidden (and out of the Tab order and screen readers) */
.mm-mode-body {
    display: grid;
}

.mm-mode-body > * {
    grid-area: 1 / 1;
}

/* Each mode's panel: its note or settings, then its toggle */
.mm-mode-panel {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 8px;
}

/* A toggle (a cap with an LED, _hardware.scss), sized like the cards' header pills */
.mm-toggle {
    --hw-led-size: 5px;
    padding: 2px 8px 2px 6px;
    border-radius: 5px;
    border: 1px solid transparent;
    font: inherit;
    font-size: 0.7rem;
    line-height: 1.4;
}

.mm-mode-body > .is-hidden {
    visibility: hidden;
}

.mm-mode-note {
    margin: 0;
    align-self: center;
    color: var(--pt-muted);
    font-size: 13px;
    line-height: 1.4;
    text-align: center;
}

:deep(.pt-selectbtn),
:deep(select.pt-select) {
    height: 36px;
    border-radius: 12px;
    padding: 8px 36px 8px 12px !important;
    box-shadow:
        inset 0 0 0 1px rgba(255, 255, 255, 0.03),
        0 2px 10px rgb(0 0 0 / 0.25) !important;
    font-size: 0.8rem;
    background: var(--pt-surface-1) !important;
    color: var(--pt-text) !important;
    border: 1px solid var(--pt-hairline) !important;
}

:deep(.pt-caret) {
    filter: none;
    color: #aab0c0;
    opacity: 0.95;
}

@media (max-width: 720px) {
    .mm-grid {
        grid-template-columns: 1fr 1fr;
    }

    .mm-head-row2 {
        grid-template-columns: 1fr;
    }
}

.arp-btn {
    background: none;
    border: 1px solid white;
}

.melody-btn {
    color: var(--pt-text-strong);
}

.mm-kb :where(.pt-seg-btn) {
    all: unset;
}

.mm-kb {
    --gap: 1px;
    --whiteH: 132px;
    --blackH: 80px;
    --radius: 7px;
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: var(--gap);
    /* margin: 6px 0 2px; */
    padding: 6px 6px 8px;
    padding-top: 0px;
    border-radius: var(--pt-radius-md);
    background: linear-gradient(180deg, transparent, rgb(0 0 0 / 0.05));
    --white1: color-mix(in oklab, white 94%, var(--pt-panel) 6%);
    --white2: color-mix(in oklab, white 83%, var(--pt-panel) 17%);
    --black1: color-mix(in oklab, #0b0f1a 90%, var(--pt-panel) 10%);
    --black2: color-mix(in oklab, #070a12 95%, var(--pt-panel) 5%);
}

/* Two octaves on a wide card */
.is-wide .mm-kb {
    --whiteH: 104px;
    --blackH: 64px;
    grid-template-columns: repeat(14, minmax(0, 1fr));
}

@supports not (color: color-mix(in oklab, white, black)) {
    .mm-kb {
        --white1: #eceff4;
        --white2: #cfd6e1;
        --black1: #0c111d;
        --black2: #080b13;
    }
}

.kb-cell {
    position: relative;
    height: var(--whiteH);
}

.kb-white {
    width: 100%;
    height: 100%;
    border-radius: 0 0 var(--radius) var(--radius);
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding-bottom: 5px;
    font-weight: 700;
    color: #111;
    cursor: pointer;
    transition:
        transform 0.03s ease,
        box-shadow 0.12s ease,
        filter 0.12s ease;
    background:
        linear-gradient(180deg, var(--white1), var(--white2)) padding-box,
        linear-gradient(145deg, rgb(0 0 0 / 0.18), rgb(255 255 255 / 0.06)) border-box;
    border: 1px solid rgb(0 0 0 / 0.48);
    box-shadow:
        inset 0 1px 0 rgb(255 255 255 / 0.06),
        0 2px 0 rgb(0 0 0 / 0.5),
        0 6px 14px rgb(0 0 0 / 0.22);
}

/* The key the pattern is in: filled, a deep shade of the LEDs' colour with a white letter, and
   pressed down (PR 125: PR 93's mint ring hardly showed on a white key; the wash before it
   took the accent from Generate) */
.kb-white.is-active,
.kb-black.is-active {
    --kb-on: color-mix(in oklab, var(--hw-led) 46%, #04140c);
    background: linear-gradient(180deg, color-mix(in oklab, var(--kb-on) 88%, #fff), var(--kb-on)) padding-box;
    border-color: color-mix(in oklab, var(--kb-on) 70%, #000);
    transform: translateY(2px);
    box-shadow:
        inset 0 0 0 2px color-mix(in oklab, var(--hw-led) 80%, #fff),
        inset 0 -6px 12px rgb(0 0 0 / 0.25),
        0 0 12px color-mix(in oklab, var(--hw-led), transparent 45%),
        0 1px 0 rgb(0 0 0 / 0.5);
}

/* Too high or too low for the song to go there (item 102): greyed out */
.mm-kb .is-far:not(.is-hit) {
    filter: brightness(0.72) saturate(0.4);
    cursor: default;
}
.mm-kb .is-far > span {
    opacity: 0.45;
}

/* The note playing, in its pad's colour (item 99), over whatever else the key is */
.kb-white.is-hit,
.kb-black.is-hit {
    background: linear-gradient(180deg, color-mix(in oklab, var(--hit), #fff 45%), var(--hit)) padding-box;
    border-color: color-mix(in oklab, var(--hit), #000 45%);
    box-shadow: 0 0 16px var(--hit), 0 1px 0 rgb(0 0 0 / 0.5);
    transform: translateY(2px);
}
.kb-white.is-hit .wlabel,
.kb-black.is-hit .blabel {
    color: #06141c;
    text-shadow: none;
}

.kb-white.is-active .wlabel {
    color: #fff;
    font-size: 1rem;
    text-shadow: 0 1px 2px rgb(0 0 0 / 0.5);
}

.kb-white .wlabel {
    position: absolute;
    bottom: 4px;
    left: 6px;
    font-size: 0.72rem;
    opacity: 0.9;
}

/* Which octave: the C's number */
.wlabel small {
    margin-left: 1px;
    font-size: 10px;
    font-weight: 500;
    opacity: 0.75;
}

.kb-black {
    --whiteW: 100%;
    width: calc(0.6 * var(--whiteW));
    height: var(--blackH);
    position: absolute;
    top: 0;
    right: calc(-0.3 * var(--whiteW) - var(--gap) / 2);
    border-radius: 0 0 6px 6px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding-bottom: 2px;
    font-size: 0.7rem;
    font-weight: 700;
    color: #e7ecff;
    cursor: pointer;
    transition:
        transform 0.03s ease,
        box-shadow 0.12s ease,
        filter 0.12s ease;
    background:
        linear-gradient(180deg, var(--black1), var(--black2)) padding-box,
        linear-gradient(145deg, #1a2334, #0b0f1a) border-box;
    border: 1px solid rgb(0 0 0 / 0.7);
    box-shadow:
        inset 0 1px 0 rgb(255 255 255 / 0.05),
        0 2px 0 rgb(0 0 0 / 0.78),
        0 6px 12px rgb(0 0 0 / 0.32);
    z-index: 2;
}

.kb-black.is-active .blabel {
    color: #fff;
    font-size: 1rem;
    text-shadow: 0 1px 2px rgb(0 0 0 / 0.5);
}

.kb-cell.has-sharp {
    padding-top: 0;
}

.mm-kb :where(button) {
    outline: none;
}

/* The key with the keyboard's focus: inside it, as the keys touch (item 86; it had none) */
.mm-kb button:focus-visible {
    outline: 3px solid hsl(var(--pt-accent) 85% 42%);
    outline-offset: -4px;
}

.mm-kb .kb-black:focus-visible {
    outline-color: var(--pt-ring);
}

/* A key clicked while playing, waiting for the next bar (DrumSequencer's BAR QUEUE): a ghost of
   the chosen key's colour, pulsing, until the pattern moves there and it lights. (An outline
   wouldn't show: the keys turn theirs off.) */
.kb-white.is-queued::after,
.kb-black.is-queued::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: color-mix(in oklab, var(--hw-led), transparent 70%);
    box-shadow: inset 0 0 0 2px var(--hw-led);
    pointer-events: none;
    animation: mm-ghost 0.9s ease-in-out infinite;
}

.kb-white.is-queued {
    position: relative;
}

@keyframes mm-ghost {
    0%, 100% { opacity: 0.25; }
    50% { opacity: 0.6; }
}

@media (prefers-reduced-motion: reduce) {
    .kb-white.is-queued::after,
    .kb-black.is-queued::after {
        animation: none;
        opacity: 0.45;
    }
}

/* What's waiting, beside the "Key" caption, and how not to wait */
.mm-queued-note {
    text-transform: none;
    letter-spacing: 0;
    font-weight: 600;
    color: hsl(var(--pt-accent) 85% 65%);
}

/* A touch screen (a phone, a tablet) has no Shift key: the key just waits for the bar */
@media (pointer: coarse) {
    .mm-shift-hint {
        display: none;
    }
}

/* @media (max-width: 560px) {
    .mm-kb {
        --whiteH: 50px;
        --blackH: 30px;
    }
} */
/* THE CARD (PR 76) START */
.mm-card {
    --mm-lcd-bg: #0c1118;
    --mm-lcd-ink: #cfe0ff;
    position: relative;
    flex: 1 1 auto;
    display: grid;
    gap: 9px 14px;
    min-height: 0;
}

.theme-analog .mm-card {
    --mm-lcd-bg: #160f05;
    --mm-lcd-ink: #ffcf8a;
}

/* The scale's notes, lit on the keys */
.kb-white.in-scale::before,
.kb-black.in-scale::before {
    content: "";
    position: absolute;
    left: 50%;
    width: 6px;
    height: 6px;
    margin-left: -3px;
    border-radius: 50%;
    background: var(--hw-led);
    box-shadow: 0 0 5px var(--hw-led), 0 0 0 1px rgba(0, 0, 0, 0.45);
    pointer-events: none;
}

/* On a white key the LED's pale green hardly showed: a bigger dot, ringed dark (PR 80), in a
   deeper shade of the LEDs' colour (PR 93; the accent until then) */
.kb-white.in-scale::before {
    bottom: 23px;
    width: 9px;
    height: 9px;
    margin-left: -4.5px;
    background: color-mix(in oklab, var(--hw-led), black 22%);
    box-shadow: 0 0 0 1.5px #14161f, 0 0 6px color-mix(in oklab, var(--hw-led), transparent 30%);
}

.kb-black.in-scale::before {
    top: 6px;
}

/* A line of controls */
.mm-row {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
}

.mm-cap {
    flex: none;
    color: var(--pt-muted);
    font-weight: 600;
    font-size: 0.72rem;
}

/* A stepper: ◂ name ▸; the name is a window that opens the list */
.mm-stepper {
    position: relative;
    flex: 1 1 0;
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
}

.mm-scale-row .mm-stepper {
    flex: 1.15 1 0;
}

.mm-step {
    flex: none;
    width: 24px;
    height: 26px;
    border: 0;
    border-radius: 6px;
    font: inherit;
    font-size: 0.8rem;
}

.mm-step-name {
    flex: 1;
    min-width: 0;
    height: 26px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 0 4px;
    border: 0;
    border-radius: 5px;
    background: var(--mm-lcd-bg);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.07), inset 0 1px 5px rgba(0, 0, 0, 0.7);
    color: var(--mm-lcd-ink);
    font: inherit;
    font-size: 0.68rem;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    white-space: nowrap;
    cursor: pointer;
}

.mm-step-name:hover,
.mm-step-name[aria-expanded="true"] {
    box-shadow: inset 0 0 0 1px hsl(var(--pt-accent) 80% 65% / 0.7), inset 0 1px 5px rgba(0, 0, 0, 0.7);
}

.mm-caret {
    font-size: 10px;
    opacity: 0.7;
}

.mm-list {
    position: absolute;
    left: 28px;
    top: calc(100% + 4px);
    z-index: 30;
    min-width: calc(100% - 56px);
    width: max-content;
    display: flex;
    flex-direction: column;
    padding: 4px;
    border-radius: 8px;
    background: #0c1118;
    box-shadow: 0 0 0 1px hsl(var(--pt-accent) 80% 65% / 0.6), 0 10px 24px rgba(0, 0, 0, 0.6);
}

/* Near the card's bottom (the arpeggio's steppers): the list opens upwards */
.mm-list--up {
    top: auto;
    bottom: calc(100% + 4px);
}

.mm-list-item {
    padding: 5px 8px;
    border: 0;
    border-radius: 5px;
    background: none;
    color: #cfe0ff;
    font: inherit;
    font-size: 0.68rem;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
}

.mm-list-item:hover,
.mm-list-item:focus-visible {
    background: rgba(255, 255, 255, 0.1);
}

.mm-list-item.on {
    color: var(--hw-led, #5effb0);
}

.mm-list-item.on::before {
    content: "● ";
    font-size: 0.5rem;
    vertical-align: middle;
}

/* A switch on a line: its options share its width */
.mm-seg {
    flex: 1 1 0;
    display: flex;
    flex-wrap: nowrap;
    gap: 5px;
    min-width: 0;
}

.mm-seg .pt-seg-btn {
    flex: 1 1 0;
    min-width: 0;
    padding-left: 2px;
    padding-right: 2px;
    white-space: nowrap;
}

.mm-range {
    flex: 1 1 0;
}

/* Range, or Octaves with its caption: one box, the same share of the row in both modes */
.mm-span {
    flex: 1 1 0;
    display: flex;
    align-items: center;
    gap: inherit;
    min-width: 0;
}

/* The screen */
.mm-screen {
    position: relative;
    min-height: 64px;
    border-radius: 6px;
    background: var(--mm-lcd-bg);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.07), inset 0 2px 10px rgba(0, 0, 0, 0.7), 0 0 0 2px rgba(0, 0, 0, 0.45);
    overflow: hidden;
}

.mm-roll {
    position: absolute;
    inset: 2px;
    width: calc(100% - 4px);
    height: calc(100% - 4px);
}

.mm-rowline {
    stroke: var(--mm-lcd-ink);
    stroke-opacity: 0.3;
    stroke-dasharray: 2 3;
    vector-effect: non-scaling-stroke;
}

.mm-beat {
    stroke: var(--mm-lcd-ink);
    stroke-opacity: 0.14;
    vector-effect: non-scaling-stroke;
}

/* The key's octaves, named (item 61) */
.mm-oct {
    position: absolute;
    left: 7px;
    transform: translateY(-100%);
    font-size: 10px;
    line-height: 1;
    letter-spacing: 0.06em;
    color: var(--mm-lcd-ink);
    opacity: 0.65;
    pointer-events: none;
}
.mm-oct.below { transform: none; }

/* The notes a melody can use */
.mm-band {
    fill: var(--hw-led);
    fill-opacity: 0.13;
}

/* The arpeggio Generate would write */
.mm-ghost {
    fill: none;
    stroke: var(--mm-lcd-ink);
    stroke-opacity: 0.75;
    stroke-width: 1;
    stroke-dasharray: 2 2;
    vector-effect: non-scaling-stroke;
}

/* The hit that's sounding */
.mm-note.is-playing,
.mm-tail.is-playing {
    stroke: #fff;
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
    filter: brightness(1.3) drop-shadow(0 0 3px currentColor);
}

.mm-read {
    position: absolute;
    top: 4px;
    font-size: 10px;
    line-height: 1;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--mm-lcd-ink);
    opacity: 0.9;
    white-space: nowrap;
}

.mm-read--l {
    left: 7px;
}

.mm-read--r {
    right: 7px;
}

/* The makers */
.mm-card .mm-mode-panel {
    min-width: 0;
    justify-content: flex-start;
    gap: 7px;
}

.mm-card .mm-mode-note {
    font-size: 11px;
}

.mm-card .mm-toggle {
    flex: none;
    white-space: nowrap;
}
/* THE CARD END */
/* GENERATE (PR 82) START */
/* Generate: the card's last line, a cap in the accent's colours (as Play and Save), naming
   what it makes */
.mm-gen-bar {
    --cap-hi: hsl(var(--pt-accent) 78% 58%);
    --cap-lo: hsl(var(--pt-accent) 74% 46%); /* one hue (PR 93): the gradient is Play's alone */
    --cap-edge: color-mix(in oklab, var(--cap-lo), black 60%);
    --cap-ink: #fff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    height: 34px;
    border: 0;
    border-radius: 8px;
    font: inherit;
    font-size: 0.86rem;
    font-weight: 700;
    letter-spacing: 0.02em;
    text-shadow: 0 1px 0 rgb(0 0 0 / 0.35);
}

/* Its word at 4.5 : 1 or more (item 85): white on a deeper pink, dark on Analog's orange */
.theme-synthwave .mm-gen-bar {
    --cap-hi: hsl(var(--pt-accent) 78% 46%);
    --cap-lo: hsl(var(--pt-accent) 82% 38%);
}

.theme-analog .mm-gen-bar {
    --cap-ink: #1d1206;
    text-shadow: none;
}

.mm-gen-bar svg {
    flex: none;
    width: 18px;
    height: 18px;
}

/* Until it's first pressed, it glows. The glow is a layer of its own whose opacity pulses, which
   the compositor does alone (item 48): a pulsing drop-shadow filter on the cap painted it again
   every frame, and kept the page's main thread about 8 % busy at rest (1 % without it). */
.mm-gen-bar.is-fresh {
    position: relative;
}

.mm-gen-bar.is-fresh::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: 0 0 7px 1px hsl(var(--pt-accent) 90% 62% / 0.85);
    opacity: 0;
    pointer-events: none;
    will-change: opacity;
    animation: mm-gen-glow 1.6s ease-in-out infinite;
}

@keyframes mm-gen-glow {
    0%, 100% { opacity: 0; }
    50% { opacity: 1; }
}

/* Out of sight, the glow and the hint's arrow wait (item 54) */
.melody-maker.is-away .mm-gen-bar.is-fresh::after,
.melody-maker.is-away .mm-hint-arrow {
    animation-play-state: paused;
}

/* The hint on the screen */
.mm-hint-lcd {
    position: absolute;
    inset: 18px 10px 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    color: var(--mm-lcd-ink);
    text-align: center;
    pointer-events: none;
}

.mm-hint-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    padding: 6px 12px;
    border-radius: 5px;
    background: color-mix(in srgb, var(--mm-lcd-bg) 88%, transparent);
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--mm-lcd-ink) 25%, transparent);
}

/* A wide card's Generate is under its right half */
.is-wide .mm-hint-lcd {
    left: 52%;
}

.mm-hint-main {
    font-size: 15px;
    letter-spacing: 0.04em;
}

.mm-hint-main b {
    color: hsl(var(--pt-accent) 90% 70%);
}

.mm-hint-sub {
    font-size: 10px;
    opacity: 0.75;
    letter-spacing: 0.04em;
}

.mm-hint-arrow {
    order: 3;
    font-size: 18px;
    line-height: 1;
    animation: mm-hint-bob 1.2s ease-in-out infinite;
}

@keyframes mm-hint-bob {
    50% { transform: translateY(3px); }
}

@media (prefers-reduced-motion: reduce) {
    .mm-hint-arrow,
    .mm-gen-bar.is-fresh::after {
        animation: none;
    }

    /* A steady glow */
    .mm-gen-bar.is-fresh::after {
        opacity: 0.7;
    }
}
/* GENERATE END */

/* Generate's icon for an arpeggio (item 50): notes going up, not a die */
.mm-gen-arp path {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    opacity: .7;
}

.mm-gen-arp circle {
    fill: currentColor;
}
</style>
