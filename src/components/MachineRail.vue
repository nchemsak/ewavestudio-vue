<!-- src/components/MachineRail.vue -->
<!-- The machine rail (PR 108, option A of three mockups): the column beside the transport and
     the Step Sequencer where the big screen was. On top, the monitor: the output's scope and
     spectrogram (monitorViews.ts; the big screen's F1 and F3). Under it, one row per machine:
     its LED (a click mutes it), its name, its level and a tiny row of its 16 steps. There's one
     machine for now, Rhythm (the synth lane); Bass, Drums and Drift (the plan's items 4–6) add
     rows, and patterns A–F (PR 109; E and F since item 70) and the chain (item 2) go under them, so the screens shrink
     to a strip as they come. A row will pick which machine the pads and the Sound section show.
     Patterns A–F (six since item 70): a cap per slot, each in its colour (look B of item 70's
     mockups, "lit keys": a wash of it, fainter while empty; the current one down and lit in it,
     its letter dark; a slot waiting for the bar pulsing) and Copy (then a slot: it gets a copy of
     the current pattern). The chain (PR 110) under them: a Chain toggle (the song's bars under
     it) and 16 cells (item 53) in two rows, each a slot or empty (a click steps it through —
     A B C D E F, Shift+click back) over how many times it plays (×1 ×2 ×4 ×8, the same), each in
     its slot's colour; while it plays, the cell playing is lit. The Song dice (the plan's item
     35) beside Copy: DrumSequencer makes the song's other slots, its intro and the chain from
     the pattern showing (src/lib/patterns/song.ts); the caption names what it made.
     Since item 83 the Full view has it as its Song part from 1200 px (`song`; docs/cables.md): the
     page's width, the mixer and the screens at the left, Chop, the ambient sounds and the chain at
     the right; since item 96 under the top line every part has: Mixer, over its columns' names, and
     Song, with the pattern keys. In a small window it's the Song tab's (`tab`, item 112), laid out as
     beside a tablet's transport. -->
<template>
    <aside class="pt-card machine-rail" :class="{ 'is-part': song }" :id="song || tab ? 'song-panel' : undefined" :aria-label="song || tab ? 'Song' : 'Instruments'">
        <div class="mr-monitor">
            <!-- A click switches the scope between the wave and XY (the plan's item 31): the left
                 channel across, the right up -->
            <button type="button" class="mr-screen mr-scope" role="switch" :aria-checked="scopeMode === 'xy'"
                aria-label="XY scope" :title="scopeMode === 'xy' ? 'XY: left across, right up (click: wave)' : 'Wave (click: XY)'"
                @click="toggleScope">
                <canvas ref="scopeEl" aria-hidden="true"></canvas>
                <span class="mr-label" aria-hidden="true">{{ scopeMode === 'xy' ? 'XY · L → R ↑' : 'Scope' }}</span>
            </button>
            <div class="mr-screen">
                <canvas ref="specEl" aria-hidden="true"></canvas>
                <span class="mr-label" aria-hidden="true">Spectrogram</span>
            </div>
        </div>

        <!-- A click on a row (its name or its steps) picks the machine the pads and the Sound section show -->
        <h2 v-if="song" class="mr-title mr-mixer">Mixer</h2>
        <div class="mr-rows" role="list">
            <div class="mr-heads" aria-hidden="true"><span></span><span></span><span></span><span>Level</span><span>Pedals</span><span></span><span></span><span>Steps</span></div>
            <!-- A pattern's own mix (item 73, look B of three mockups): while the pattern showing has
                 its own (the Pedals' JUST B), a tag over the steps says so, in its colour -->
            <span v-if="ownMix" class="mr-own-tag" :style="slotColour(currentSlot)">{{ slots[currentSlot]?.name }} only</span>
            <div v-for="m in rows" :key="m.id" class="mr-row" :data-machine="m.id" :class="{ 'is-chosen': m.id === chosen, 'is-soloed-out': m.soloedOut }" role="listitem"
                @click="onRowClick(m.id, $event)">
                <button type="button" class="mr-led" :class="{ lit: !m.muted }" role="switch" :aria-checked="!m.muted"
                    :aria-label="`${m.name} on`" :title="`Turn ${m.name} ${m.muted ? 'on' : 'off'}`"
                    @click="emit('toggle-mute', m.id)"></button>
                <button type="button" class="mr-name" :aria-pressed="m.id === chosen ? 'true' : 'false'"
                    :aria-label="`Show ${m.name}`" :title="`Show ${m.name}`"
                    @click="emit('choose', m.id)">{{ m.name }}</button>
                <!-- Its level as it plays: eight LEDs, the last two amber (meterLeds) -->
                <LevelMeter class="mr-meter" :read="() => (meter ? meter(m.id) : 0)" :active="active" :label="`${m.name} level meter`" />
                <!-- Level and Pedals (the plan's item 28): a short title, and while turned the value pops
                     up over the knob, as on the pedals -->
                <div class="mr-level" :title="`Level ${pct(m.level)}`">
                    <span v-if="turning === `${m.id}:level`" class="mr-pop">{{ pct(m.level) }}</span>
                    <!-- One knob per machine in the source: MIDI learn's ids must each be on one knob -->
                    <Knob v-if="m.id === 'rhythm'" midi-id="synth.volume" :modelValue="m.level" @update:modelValue="(v: number) => emit('update:level', m.id, v)"
                        :label="`${m.name} level`" hideLabel size="mini"
                        :value-text="`${Math.round(m.level * 100)}%`" :min="0" :max="1" :step="0.01" :useThemeArc="true"
                        @knobStart="turning = `${m.id}:level`" @knobEnd="turning = null" />
                    <Knob v-else-if="m.id === 'drift'" midi-id="drift.level" :modelValue="m.level" @update:modelValue="(v: number) => emit('update:level', m.id, v)"
                        :label="`${m.name} level`" hideLabel size="mini"
                        :value-text="`${Math.round(m.level * 100)}%`" :min="0" :max="1" :step="0.01" :useThemeArc="true"
                        @knobStart="turning = `${m.id}:level`" @knobEnd="turning = null" />
                    <Knob v-else-if="m.id === 'drums'" midi-id="drums.level" :modelValue="m.level" @update:modelValue="(v: number) => emit('update:level', m.id, v)"
                        :label="`${m.name} level`" hideLabel size="mini"
                        :value-text="`${Math.round(m.level * 100)}%`" :min="0" :max="1" :step="0.01" :useThemeArc="true"
                        @knobStart="turning = `${m.id}:level`" @knobEnd="turning = null" />
                    <Knob v-else midi-id="bass.level" :modelValue="m.level" @update:modelValue="(v: number) => emit('update:level', m.id, v)"
                        :label="`${m.name} level`" hideLabel size="mini"
                        :value-text="`${Math.round(m.level * 100)}%`" :min="0" :max="1" :step="0.01" :useThemeArc="true"
                        @knobStart="turning = `${m.id}:level`" @knobEnd="turning = null" />
                </div>
                <!-- Pedals: how much of it goes through the pedals; the rest skips them -->
                <div class="mr-level" :title="m.id === 'drift' ? `Reverb ${pct(m.pedals)}` : `Pedals ${pct(m.pedals)}`">
                    <span v-if="turning === `${m.id}:pedals`" class="mr-pop">{{ pct(m.pedals) }}</span>
                    <!-- Drift goes straight to the reverb: its Pedals is its reverb send -->
                    <Knob v-if="m.id === 'drift'" midi-id="drift.pedals" :modelValue="m.pedals" @update:modelValue="(v: number) => emit('update:pedals', m.id, v)"
                        label="Drift into the reverb" hideLabel size="mini"
                        :value-text="`${Math.round(m.pedals * 100)}%`" :min="0" :max="1" :step="0.01" :useThemeArc="true"
                        @knobStart="turning = `${m.id}:pedals`" @knobEnd="turning = null" />
                    <Knob v-else-if="m.id === 'rhythm'" midi-id="synth.pedals" :modelValue="m.pedals" @update:modelValue="(v: number) => emit('update:pedals', m.id, v)"
                        :label="`${m.name} into the pedals`" hideLabel size="mini"
                        :value-text="`${Math.round(m.pedals * 100)}%`" :min="0" :max="1" :step="0.01" :useThemeArc="true"
                        @knobStart="turning = `${m.id}:pedals`" @knobEnd="turning = null" />
                    <Knob v-else-if="m.id === 'drums'" midi-id="drums.pedals" :modelValue="m.pedals" @update:modelValue="(v: number) => emit('update:pedals', m.id, v)"
                        :label="`${m.name} into the pedals`" hideLabel size="mini"
                        :value-text="`${Math.round(m.pedals * 100)}%`" :min="0" :max="1" :step="0.01" :useThemeArc="true"
                        @knobStart="turning = `${m.id}:pedals`" @knobEnd="turning = null" />
                    <Knob v-else midi-id="bass.pedals" :modelValue="m.pedals" @update:modelValue="(v: number) => emit('update:pedals', m.id, v)"
                        :label="`${m.name} into the pedals`" hideLabel size="mini"
                        :value-text="`${Math.round(m.pedals * 100)}%`" :min="0" :max="1" :step="0.01" :useThemeArc="true"
                        @knobStart="turning = `${m.id}:pedals`" @knobEnd="turning = null" />
                </div>
                <!-- FX and Solo (the plan's item 12, option A of three mockups): FX down (lit) while
                     the machine goes through the pedals as Pedals says; up, it plays dry, round every
                     pedal. S down: only the soloed machines are heard -->
                <button type="button" class="hw-cap hw-cap-sm hw-led-mini mr-fx" :class="{ 'hw-down': m.fx }" role="switch"
                    :aria-checked="m.fx ? 'true' : 'false'" :aria-label="`${m.name} FX`"
                    :title="m.fx ? 'FX on' : 'FX off'"
                    @click="emit('toggle-fx', m.id)">FX</button>
                <button type="button" class="hw-cap hw-cap-sm mr-solo" :class="{ 'hw-down': m.soloed }" role="switch"
                    :aria-checked="m.soloed ? 'true' : 'false'" :aria-label="`Solo ${m.name}`"
                    :title="m.soloed ? 'Solo on' : 'Solo'"
                    @click="emit('toggle-solo', m.id)">S</button>
                <div class="mr-cells" aria-hidden="true" :class="{ 'mr-barcells': m.bars, 'mr-dashes': m.bars && !barNamesFit }"
                    :ref="m.bars ? setBarCells : undefined"
                    :style="m.bars ? { gridTemplateColumns: `repeat(${m.bars.length}, minmax(0, 1fr))` } : undefined">
                    <!-- Drift: a cell per bar, its chord's name, the bar playing outlined. Where a
                         name doesn't fit its cell (item 37: 8 bars), every bar draws its plates as
                         dashes in their colours instead, the name on hover -->
                    <template v-if="m.bars">
                        <i v-for="(c, i) in m.bars" :key="i" class="mr-bar" :class="{ on: !!c, now: playing && i === m.barNow }"
                            :title="`Bar ${i + 1}: ${c || 'nothing held'}`"><span class="mr-bar-name">{{ c || '·' }}</span><span
                            v-if="!barNamesFit" class="mr-bar-dots"><b v-for="(h, k) in m.barDots?.[i] ?? []" :key="k"
                            :style="{ background: `hsl(${h} 80% 62%)` }"></b></span></i>
                    </template>
                    <template v-else-if="m.stack">
                        <i v-for="(col, i) in m.stack" :key="i" class="mr-stack" :class="{ beat: i % 4 === 0, now: playing && i === currentStep }"><b
                            v-for="(h, k) in col" :key="k" :style="h != null ? { background: `hsl(${h} 80% 58%)` } : undefined"></b></i>
                    </template>
                    <i v-else v-for="(c, i) in m.cells" :key="i" :style="c.style"
                        :class="{ on: c.on, beat: i % 4 === 0, now: playing && i === currentStep }"></i>
                </div>
            </div>
        </div>
        <!-- Chop (the plan's item 65, ChopRow.vue): a row of its own, apart from the machines -->
        <slot name="chop" />
        <slot name="ambience" />

        <!-- Patterns A–F and the chain, each pattern in its colour (item 70); a container, so a
             narrow rail (beside the transport on a tablet) tightens them -->
        <div class="mr-patterns">
        <h2 v-if="song" class="mr-title mr-song">Song</h2>
        <div ref="slotsEl" class="mr-slots" role="group" aria-label="Patterns">
            <!-- The song's crash and its sweep (items 104 and 106, SongKeys.vue): beside SONG -->
            <slot name="crash" />
            <!-- The caption: Pattern, Copy A to, or for a few seconds what the pattern die rolled (a
                 bubble over the row where the caption has no room); with the pointer on it, what it
                 rolls ("Roll B · breakdown"). What Roll a song and the Song dice made is in the
                 transport's display, under KEY (item 92; here until then) -->
            <span class="mr-cap" :class="{ 'is-song': (!!slotNote || dieHover) && !copyArmed }" aria-hidden="true">{{ copyArmed ? `${copyEvolve ? 'Evolve' : 'Copy'} ${slots[currentSlot]?.name} to` : dieHover ? `Roll ${slots[currentSlot]?.name} · ${slotPlace}` : slotNote || 'Pattern' }}</span>
            <span v-for="(s, i) in slots" :key="s.name" class="mr-slot-key" :style="slotColour(i)">
                <button type="button" class="hw-cap hw-cap-sm mr-slot"
                    :class="{ 'hw-down': i === currentSlot, 'is-queued': i === queuedSlot, empty: !s.filled, target: copyArmed && i !== currentSlot, 'has-die': i === currentSlot }"
                    :aria-pressed="i === currentSlot ? 'true' : 'false'" :aria-label="`Pattern ${s.name}`" :title="slotTitle(i)"
                    @click="emit('choose-slot', i, $event.shiftKey)">{{ s.name }}</button>
                <!-- The pattern die (item 69, mockup 2 of its round): the slot showing's key carries a
                     small die; its letter picks it, its die rolls it again for its place in the song -->
                <button v-if="i === currentSlot" type="button" class="mr-slot-die" :aria-label="`Roll ${s.name} again`"
                    :title="`Roll ${s.name} again: ${slotPlace} (Ctrl+Z goes back)`"
                    @mouseenter="dieHover = true" @mouseleave="dieHover = false" @focus="dieHover = true" @blur="dieHover = false"
                    @click="rollSlot"><DiceFace :size="15" :rolls="slotRolls" :start="3" /></button>
                <!-- A pattern with its own pedals and mix (item 73): a dot in its colour -->
                <i v-if="ownMarks?.[i]" class="mr-own-mark" aria-hidden="true"></i>
            </span>
            <!-- Copy; pressed again while down it reads Evolve (item 63): the slot clicked gets a
                 variation; a third press puts it back up. As wide as Evolve always -->
            <button type="button" class="hw-cap hw-cap-sm mr-copy" :class="{ 'hw-down': copyArmed }" :aria-pressed="copyArmed ? 'true' : 'false'"
                :title="copyTitle" @click="pressCopy">{{ copyArmed && copyEvolve ? 'Evolve' : 'Copy' }}</button>
            <!-- The Song dice (the plan's item 35): B, C, D and the chain from the pattern showing; the
                 die (item 50, DiceFace.vue) -->
            <button type="button" class="mr-dice" aria-label="Song dice"
                title="Song dice: B, C, D and their order, from this pattern (Ctrl+Z goes back)"
                @click="rollSong"><DiceFace :size="24" :rolls="songRolls" :start="4" song /></button>
        </div>
        <!-- The song (PR 110's chain; 16 cells since item 53): two rows of eight cells, dim while Play
             loops the pattern showing (Loop | Song beside Play since item 92, LoopSong.vue; a key here
             with the song's length until then), each its pattern's letter over how many times
             it plays (×1 ×2 ×4 ×8), over Chop's mark (item 75, look B of three mockups: a click
             marks the cell, a cut edge drawn; with any cell marked, Chop plays only in those) and
             beside it the crash's (item 79: a cymbal drawn; marked, the song's crash plays there:
             the Sizzle from its beat 1, or Backwards into it, item 104), and between them the sweep's (item
             106: a wedge drawn; marked, the song is swept into it, and lands on it) -->
        <div class="mr-chain" role="group" aria-label="Song">
            <div class="mr-links" :class="{ off: !chainOn && chainUsable }">
                <div v-for="(c, i) in chain" :key="i" class="mr-link" :class="{ filled: c != null, now: i === chainPlaying }" :style="slotColour(c)">
                    <button type="button" class="mr-link-slot"
                        :aria-label="`Song cell ${i + 1}: ${c == null ? 'empty' : `pattern ${slots[c]?.name}`}`"
                        :title="`Cell ${i + 1}: ${c == null ? 'empty' : slots[c]?.name} (Shift+click: back)`"
                        @click="emit('chain-cell', i, $event.shiftKey)">{{ c == null ? '' : slots[c]?.name }}</button>
                    <button type="button" class="mr-link-rep" :class="{ more: (repeats[i] ?? 1) > 1 }" :disabled="c == null"
                        :aria-label="`Cell ${i + 1} plays ×${repeats[i] ?? 1}`" :title="`Cell ${i + 1}: ×${repeats[i] ?? 1} (Shift+click: back)`"
                        @click="emit('chain-repeat', i, $event.shiftKey)">×{{ repeats[i] ?? 1 }}</button>
                    <button type="button" class="mr-link-chop" :class="{ on: !!chainChop?.[i], idle: !chopOn }" :disabled="c == null"
                        :aria-pressed="chainChop?.[i] ? 'true' : 'false'" :aria-label="`Cell ${i + 1}: Chop`"
                        :title="chopTitle(i)" @click="emit('chain-chop', i)"></button>
                    <button type="button" class="mr-link-sweep" :class="{ on: !!chainSweep?.[i] }" :disabled="c == null"
                        :aria-pressed="chainSweep?.[i] ? 'true' : 'false'" :aria-label="`Cell ${i + 1}: Sweep`"
                        :title="`Cell ${i + 1}: ${!chainSweep?.[i] ? 'no sweep' : SWEEP_TIPS[sweepSound ?? 'boom']}`" @click="emit('chain-sweep', i)"></button>
                    <button type="button" class="mr-link-crash" :class="{ on: !!chainCrash?.[i] }" :disabled="c == null"
                        :aria-pressed="chainCrash?.[i] ? 'true' : 'false'" :aria-label="`Cell ${i + 1}: Crash`"
                        :title="`Cell ${i + 1}: ${!chainCrash?.[i] ? 'no crash' : crashBack ? 'a backwards crash into its beat 1' : 'a crash on its beat 1'}`" @click="emit('chain-crash', i)"></button>
                </div>
            </div>
        </div>
        </div>
        <p v-if="queuedSlot != null" class="visually-hidden" role="status">Pattern {{ slots[queuedSlot]?.name }} at the next bar</p>
    </aside>
</template>

<script setup lang="ts">
import type { SweepSound } from '../lib/machines/sweep';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import Knob from './Knob.vue';
import DiceFace from './DiceFace.vue';
import LevelMeter from './LevelMeter.vue';
import { padHue } from '../lib/padColour';
import { startScope, startSpectrogram, type ScopeMode, type StereoScope } from './monitorViews';
import { wakeViews } from '../lib/viewClock';
import { storageKey } from '../lib/storage/namespace';
import { railNamesFit } from '../lib/driftView';
import { slotColour } from '../lib/patterns/slots';

export type RailMachine = {
    id: string; name: string;
    steps: boolean[]; pitches: number[]; velocities: number[]; hueScale?: number;
    muted: boolean; level: number; pedals: number;
    // FX (through the pedals) and Solo, and whether another machine's solo silences it (item 12)
    fx?: boolean; soloed?: boolean; soloedOut?: boolean;
    // Drums (the plan's item 5): per step, each slot's colour where its row is on, else null
    stack?: (number | null)[][];
    // Drift (the plan's item 6): each bar's chord's name ('' for nothing held), and the bar playing
    bars?: string[];
    barNow?: number;
    // Each bar's held plates, lowest first, as hues (item 37: drawn where a name doesn't fit)
    barDots?: number[][];
};

const props = defineProps<{
    analyser: AnalyserNode;
    stereo?: StereoScope;   // the output's left and right, for the XY scope
    sampleRate: number;
    active: () => boolean;  // whether anything sounds (the screens rest otherwise)
    // One row per machine: its steps, their pitches (in the pads' colours: Bass's are drawn two
    // octaves up, `hueScale` 4), mute and level
    machines: RailMachine[];
    chosen: string;         // the machine the pads and Sound show
    currentStep: number;
    playing: boolean;
    project?: unknown;      // the project open: another one empties the spectrogram
    meter?: (id: string) => number; // a machine's level now (the engine's machineLevel)
    slots: { name: string; filled: boolean }[]; // patterns A–F
    currentSlot: number;
    queuedSlot: number | null;  // waiting for the bar
    copyArmed: boolean;
    copyEvolve: boolean; // Copy pressed again: Evolve (item 63)
    ownMarks?: boolean[]; // each pattern: has it pedals and a mix of its own (item 73)
    ownMix?: boolean;     // the pattern showing has its own mix
    chain: (number | null)[];   // the chain's cells (PR 110), 16 since item 53
    repeats: number[];          // each cell ×1, ×2, ×4 or ×8 (item 53)
    chainOn: boolean;
    chainUsable: boolean;       // a cell is filled
    chainPlaying: number;       // the cell playing, −1 for none
    chainChop?: boolean[];      // Chop's marks on the cells (item 75; none marked: Chop plays in all)
    chopOn?: boolean;           // Chop is on (its row under the machines), else the marks are dim
    chainCrash?: boolean[];     // the crash's marks on the cells (item 79): it plays on a cell's beat 1
    chainSweep?: boolean[];     // the sweep's marks (item 106): it leads into a cell, and lands on it
    sweepSound?: SweepSound;
    crashBack?: boolean;        // the song's crash is Backwards (item 104): it ends there
    slotNote?: string;          // what the pattern die rolled, for a few seconds ("B again · bridge")
    slotPlace?: string;         // the slot showing's place in the song, which the pattern die rolls (item 69): "breakdown"
    song?: boolean;             // the Full view's Song part, the page's width (item 83)
    tab?: boolean;              // the Song tab's, in a small window (item 112)
}>();
const emit = defineEmits<{
    (e: 'toggle-mute', id: string): void;
    (e: 'update:level', id: string, v: number): void;
    (e: 'update:pedals', id: string, v: number): void;
    (e: 'choose', id: string): void;
    (e: 'choose-slot', index: number, now: boolean): void;
    (e: 'update:copyArmed', v: boolean): void;
    (e: 'update:copyEvolve', v: boolean): void;
    (e: 'chain-cell', index: number, back: boolean): void;
    (e: 'chain-repeat', index: number, back: boolean): void;
    (e: 'chain-chop', index: number): void;
    (e: 'chain-crash', index: number): void;
    (e: 'chain-sweep', index: number): void;
    (e: 'toggle-fx', id: string): void;
    (e: 'toggle-solo', id: string): void;
    (e: 'song'): void;
    (e: 'roll-slot'): void;
}>();

// The song's length in bars (each filled cell's ×N), under Chain
const SWEEP_TIPS: Record<SweepSound, string> = { boom: 'a boom on its beat 1', wind: 'a wind rising into its beat 1', both: 'a wind rising into its beat 1, and a boom on it' };

// A cell's Chop mark, in words (item 75)
function chopTitle(i: number): string {
    const marked = !!props.chainChop?.[i];
    const what = marked ? 'Chop plays here' : props.chain.some((c, k) => c != null && props.chainChop?.[k])
        ? 'no Chop here (click: Chop here too)' : 'click: Chop only in the cells marked';
    return `Cell ${i + 1}: ${what}${props.chopOn ? '' : ' (Chop is off: switch it on in its row)'}`;
}

// The pattern die (item 69): its die tumbles on each roll; the pointer (or focus) on it shows what
// it rolls in the caption
const slotRolls = ref(0);
const dieHover = ref(false);
// (the die moves with the slot showing, so a pointer left on the old one never leaves it)
watch(() => props.currentSlot, () => { dieHover.value = false; });
function rollSlot() {
    slotRolls.value++;
    emit('roll-slot');
}

// The Song dice: its die tumbles on each roll
const songRolls = ref(0);
function rollSong() {
    songRolls.value++;
    emit('song');
}

// Short titles (the plan's item 28): the knob's or switch's state, no instructions
function slotTitle(i: number) {
    const s = props.slots[i];
    if (props.copyArmed && i !== props.currentSlot) return `${props.copyEvolve ? 'Evolve' : 'Copy'} to ${s.name}`;
    if (i === props.queuedSlot) return `Pattern ${s.name}: next bar (Shift+click: now)`;
    return `Pattern ${s.name}${s.filled ? '' : ' (empty)'}`;
}

// Drift's bars (item 37): their chord names while every one fits its cell, else each bar's
// plates as dashes. The cells' width is watched; a name is measured in the cells' own font, and
// again once the app's typeface is in (_type.scss: until then the browser draws another)
const barCellsEl = ref<HTMLElement | null>(null);
const barCellsW = ref(0);
const barObserver = typeof ResizeObserver !== 'undefined'
    ? new ResizeObserver((entries) => { barCellsW.value = entries[0]?.contentRect.width ?? 0; })
    : null;
function setBarCells(el: unknown) {
    const next = el instanceof HTMLElement ? el : null;
    if (next === barCellsEl.value) return;
    if (barCellsEl.value) barObserver?.unobserve(barCellsEl.value);
    barCellsEl.value = next;
    if (next) barObserver?.observe(next);
}
const fontsIn = ref(0);
const onFonts = () => { fontsIn.value++; };
onMounted(() => document.fonts?.addEventListener?.('loadingdone', onFonts));
onBeforeUnmount(() => {
    barObserver?.disconnect();
    document.fonts?.removeEventListener?.('loadingdone', onFonts);
});
let measureCtx: CanvasRenderingContext2D | null = null;
function nameWidth(text: string): number {
    const cell = barCellsEl.value?.querySelector('.mr-bar');
    if (!cell) return [...text].length * 5;
    measureCtx ??= document.createElement('canvas').getContext('2d');
    if (!measureCtx) return [...text].length * 5;
    const cs = getComputedStyle(cell);
    measureCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    return measureCtx.measureText(text).width;
}
const barNamesFit = computed(() => {
    void fontsIn.value;
    const bars = props.machines.find((m) => m.bars)?.bars;
    return bars ? railNamesFit(bars, barCellsW.value, nameWidth) : true;
});

// Level and Pedals: the knob being turned ('bass:level'), for its pop-up
const turning = ref<string | null>(null);
const pct = (v: number) => `${Math.round(v * 100)}%`;

// Copy, pressed: down ("Copy A to"); again: Evolve ("Evolve A to", item 63); again: up
function pressCopy() {
    if (!props.copyArmed) { emit('update:copyEvolve', false); emit('update:copyArmed', true); }
    else if (!props.copyEvolve) emit('update:copyEvolve', true);
    else emit('update:copyArmed', false);
}
const copyTitle = computed(() => {
    const a = props.slots[props.currentSlot]?.name;
    if (!props.copyArmed) return `Copy ${a}`;
    return props.copyEvolve ? 'Evolve to… (Esc: cancel)' : 'Copy to… (again: Evolve; Esc: cancel)';
});

// While Copy is down, Esc or a click anywhere but the patterns puts it back up
const slotsEl = ref<HTMLElement | null>(null);
function onDownElsewhere(e: PointerEvent) {
    if (!slotsEl.value?.contains(e.target as Node)) emit('update:copyArmed', false);
}
function onEsc(e: KeyboardEvent) {
    if (e.key === 'Escape') emit('update:copyArmed', false);
}
function listen(on: boolean) {
    const f = on ? window.addEventListener : window.removeEventListener;
    f('pointerdown', onDownElsewhere as any, true);
    f('keydown', onEsc as any);
}
watch(() => props.copyArmed, (on) => listen(on));
onBeforeUnmount(() => listen(false));

// Each step: off, or its pad's colour (the note), brighter when louder (the velocity)
const rows = computed(() => props.machines.map((m) => ({
    ...m,
    cells: m.steps.map((on, i) => ({
        on,
        style: on ? { background: `hsl(${padHue((m.pitches[i] || 220) * (m.hueScale ?? 1))} 80% ${38 + 24 * (m.velocities[i] ?? 1)}%)` } : undefined,
    })),
})));

// A click on the row's steps picks it too (the LED, the name and the knob do their own)
function onRowClick(id: string, e: MouseEvent) {
    if ((e.target as HTMLElement).closest('.mr-led, .mr-name, .mr-level, .mr-fx, .mr-solo')) return;
    emit('choose', id);
}


// Wave or XY: this browser's choice, remembered (not a project's)
const SCOPE_KEY = storageKey('scope-mode');
function savedScope(): ScopeMode {
    try { return localStorage.getItem(SCOPE_KEY) === 'xy' ? 'xy' : 'wave'; } catch { return 'wave'; }
}
const scopeMode = ref<ScopeMode>(savedScope());
function toggleScope() {
    scopeMode.value = scopeMode.value === 'xy' ? 'wave' : 'xy';
    try { localStorage.setItem(SCOPE_KEY, scopeMode.value); } catch { /* not kept */ }
    wakeViews(); // at rest too, the other view's resting picture
}

const scopeEl = ref<HTMLCanvasElement | null>(null);
const specEl = ref<HTMLCanvasElement | null>(null);
const stops: (() => void)[] = [];
let spectrogram: ReturnType<typeof startSpectrogram> | null = null;
onMounted(() => {
    if (scopeEl.value) stops.push(startScope(scopeEl.value, props.analyser, props.active, () => scopeMode.value, props.stereo));
    if (!specEl.value) return;
    spectrogram = startSpectrogram(specEl.value, props.analyser, props.sampleRate, props.active, () => props.playing);
    stops.push(spectrogram.stop);
});
// File → New, or another song opened: the spectrogram starts again (item 109, the maintainer's note 2 after PR 229)
watch(() => props.project, () => spectrogram?.clear());
onBeforeUnmount(() => stops.forEach((s) => s()));
</script>

<style scoped>
.machine-rail {
    --mr-lcd-bg: #0f141b;
    --mr-ink: #c7d6ff;
    display: flex;
    flex-direction: column;
    gap: 6px; /* 10 until PR 110, 8 until item 75 (the chain's Chop row) */
    padding: 12px;
    min-height: 0;
}

.theme-analog .machine-rail {
    --mr-lcd-bg: #1a1208;
    --mr-ink: #ffb547;
}

.theme-synthwave .machine-rail {
    --mr-lcd-bg: #2a0f52;
    --mr-ink: #e8dcff;
}

/* The Full view's Song part (item 83): the mixer over the screens, beside Chop, the ambient sounds
   and the chain. Item 96 (the maintainer's note 2 after PR 217: more spacing for Level, Pedals and
   Steps, and for Cut, Fill, Every and Depth): under the part's top line, as the other three's
   (DrumSequencer's ONE TOP LINE), Mixer over its columns' names at the left and Song with the pattern
   keys at the right (on a row of their own until then); Chop's and the ambient sounds' rows taller,
   out of the song's cells, and their words 11 px */
.machine-rail.is-part {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    grid-template-rows: 26px auto;
    grid-template-areas: "left slots" "left right";
    gap: 10px 26px;
    padding: 11px 16px 16px;
}

/* Each column's pieces share its place, one under another: the rows over the screens (36 px, four rows
   of 40 and their gaps), Chop's 58 px over the ambient sounds' over the song's cells */
.is-part > .mr-rows { grid-area: left; align-self: start; gap: 6px; }
.is-part > .mr-monitor { grid-area: left; margin-top: 222px; }
.is-part > :deep(.chop-box) { grid-area: right; }
.is-part > :deep(.amb-box) { grid-area: right; margin-top: 66px; }
.is-part > .mr-patterns { display: contents; }
.is-part .mr-slots { grid-area: slots; padding: 0 0 0 60px; background: none; }
.is-part .mr-chain { grid-area: right; margin-top: 132px; }

.mr-title { align-self: center; pointer-events: none; }
.mr-mixer { grid-area: 1 / 1; }
.mr-song { grid-area: slots; }

/* The columns' names over them, 11 px, the two knobs' far enough apart for theirs */
.is-part :is(.mr-row, .mr-heads) { grid-template-columns: 14px 48px 30px 42px 46px 26px 20px minmax(0, 1fr); }
.is-part .mr-heads { height: 26px; margin-bottom: 4px; background: none; font-size: 11px; line-height: 11px; }
.is-part .mr-row { padding-block: 6px; min-height: 40px; }
.is-part .mr-cells { height: 18px; }
.is-part .mr-own-tag { top: 6px; right: 0; }

/* The caption of the keys beside them, as Sound's "Presets" is beside its own */
.is-part .mr-cap { margin-right: 6px; text-align: right; font-size: 11px; }

/* Chop's and the ambient sounds' rows, whose words are over their controls: room for both */
.is-part :deep(:is(.chop-row, .amb-row)) { height: 58px; padding: 0 12px; column-gap: 10px; }
.is-part :deep(.chop-row) { grid-template-columns: 14px 54px 62px 56px 42px 42px minmax(0, 1fr); }
.is-part :deep(:is(.cr-cap, .amb-word)) { font-size: 11px; line-height: 11px; }
.is-part :deep(:is(.cr-pick, .cr-every, .cr-depth)) { align-self: center; justify-content: space-between; height: 42px; }
.is-part :deep(.amb-knob) { gap: 4px; }
.is-part :deep(:is(.cr-win, .cr-n)) { height: 26px; }
.is-part :deep(.cr-n) { width: 26px; }
.is-part :deep(.cr-toggle) { height: 32px; }
.is-part :deep(.cr-screen) { height: 40px; }
.is-part :deep(.amb-key) { height: 34px; }

/* As tall as the other three parts (item 88): the song's cells' letter, ×N and marks are easier to hit */
.is-part .mr-link { grid-template-rows: minmax(16px, 1fr) 17px 13px; }
.is-part .mr-link button { height: auto; }
.is-part .mr-link-slot { font-size: 14px; }
.is-part .mr-link-rep { font-size: 11px; }

/* The monitor takes whatever the rows leave: two screens, the scope beside the spectrogram
   (over it until item 65, whose Chop row took a screen's height) */
.mr-monitor {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: row;
    gap: 5px; /* 8 until PR 122 (Drift's row) */
}

.mr-screen {
    position: relative;
    flex: 1 1 0;
    min-height: 26px; /* 44 until PR 110 (the chain's row), 32 until PR 122 (Drift's row) */
    border-radius: 6px;
    background: var(--mr-lcd-bg);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.07), inset 0 2px 10px rgba(0, 0, 0, 0.6), 0 0 0 2px rgba(0, 0, 0, 0.45);
    overflow: hidden;
}

.mr-scope {
    display: block;
    width: 100%;
    padding: 0;
    border: 0;
    cursor: pointer;
    font: inherit;
    color: inherit;
}

.mr-scope:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 2px;
}

.mr-screen canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
}

.mr-label {
    position: absolute;
    top: 4px;
    left: 7px;
    font: 700 10px/10px var(--pt-font);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--mr-ink);
    opacity: 0.6;
    pointer-events: none;
}

.mr-rows {
    display: flex;
    flex-direction: column;
    gap: 3px; /* 5 until PR 122 (Drift's row) */
    container-type: inline-size;
}

/* A narrow rail (rows under 310 px: beside the transport on a tablet, 720–1199 px): the meter
   and the steps go on a second line, under the LED and name and under the knobs and caps, so the
   steps keep a usable width (PR 130: with FX and S on one line they had none) */
@container (max-width: 309px) {
    .mr-rows .mr-row {
        grid-template-columns: 14px minmax(0, 1fr) 28px 28px 22px 18px;
        grid-template-areas: "led name level pedals fx solo" "meter meter steps steps steps steps";
        row-gap: 3px;
        gap: 3px 5px;
        padding: 4px 6px;
    }

    .mr-rows .mr-heads {
        grid-template-columns: 14px minmax(0, 1fr) 28px 28px 22px 18px;
        gap: 5px;
        padding: 0 6px;
    }

    .mr-rows .mr-heads span:nth-child(3),
    .mr-rows .mr-heads span:last-child {
        display: none;
    }

    .mr-row > .mr-led { grid-area: led; }
    .mr-row > .mr-name { grid-area: name; }
    .mr-row > .mr-meter { grid-area: meter; }
    .mr-row > .mr-level:nth-child(4) { grid-area: level; }
    .mr-row > .mr-level:nth-child(5) { grid-area: pedals; }
    .mr-row > .mr-fx { grid-area: fx; }
    .mr-row > .mr-solo { grid-area: solo; }
    .mr-row > .mr-cells { grid-area: steps; height: 10px; }
}

.mr-row,
.mr-heads {
    display: grid;
    grid-template-columns: 14px 46px 30px 30px 30px 24px 18px minmax(0, 1fr); /* FX and S since PR 130 */
    align-items: center;
    gap: 6px; /* 8 until PR 130 */
    padding: 4px 8px;
    border-radius: 6px;
    background: var(--pt-inset, rgba(0, 0, 0, 0.3));
}

/* Captions over the knobs and the steps (PR 116) */
.mr-heads {
    padding: 0 8px;
    font: 700 10px/9px var(--pt-font);
    letter-spacing: 0;
    text-transform: uppercase;
    color: var(--pt-text-dim, #b9a8d8);
    text-align: center;
}

.mr-heads span:last-child {
    text-align: left;
}

/* FX and Solo (the plan's item 12): two caps between Pedals and the steps */
.mr-fx,
.mr-solo {
    height: 18px;
    padding: 0;
    font: 700 10px var(--pt-font);
}

/* Its light clear of its letters */
.mr-fx {
    padding-top: 4px;
    border: 0;
    line-height: 14px;
}

/* A soloed machine's S in amber, the solo colour (the rail's LEDs are mint) */
.mr-solo.hw-down {
    --cap-ink: #ffd166;
}

/* Silenced by another machine's solo: its name and steps dim */
.mr-row.is-soloed-out .mr-name,
.mr-row.is-soloed-out .mr-cells {
    opacity: 0.35;
}

/* The meter: eight LEDs, green, the last two amber (PR 116; option L of the mockups). LevelMeter.vue
   draws them (since item 54; the same LEDs), here 30 px wide */
.mr-row > .mr-meter {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 1px;
    width: 30px;
    height: 10px;
}

.mr-row.is-chosen {
    box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--hw-led, #7dffb0), transparent 35%);
}

/* The LED: a 12 px light on a 22 px button, so a finger can hit it */
.mr-led {
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    margin: -4px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    cursor: pointer;
}

.mr-led::before {
    content: "";
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--hw-led-off, #2b3a33);
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.6);
}

.mr-led.lit::before {
    background: var(--hw-led, #7dffb0);
    box-shadow: 0 0 6px var(--hw-led, #7dffb0);
}

.mr-led:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 2px;
}

.mr-name {
    padding: 0;
    border: 0;
    background: none;
    text-align: left;
    cursor: pointer;
    font: 700 12px var(--pt-font);
    letter-spacing: 0.04em;
    color: var(--pt-text, #e8e2ff);
    opacity: 0.7;
}

.mr-row.is-chosen .mr-name {
    opacity: 1;
}

.mr-name:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 2px;
}

.mr-row:not(.is-chosen) {
    cursor: pointer;
}

.mr-level {
    position: relative;
    display: flex;
    justify-content: center;
}

/* The value while a Level or Pedals knob turns, as the pedals' pop-up (.custom-tooltip) */
.mr-pop {
    position: absolute;
    left: 50%;
    bottom: calc(100% + 3px);
    transform: translateX(-50%);
    padding: 2px 6px;
    font-size: 12px;
    line-height: 1.2;
    background: rgba(0, 0, 0, 0.85);
    color: #fff;
    border-radius: 4px;
    white-space: nowrap;
    pointer-events: none;
    user-select: none;
    z-index: 5;
}

.mr-cells {
    display: grid;
    grid-template-columns: repeat(16, minmax(0, 1fr));
    gap: 2px;
    height: 16px;
}

.mr-cells i {
    border-radius: 2px;
    background: rgba(255, 255, 255, 0.07);
}

.mr-cells i.beat:not(.on) {
    background: rgba(255, 255, 255, 0.13);
}

.mr-cells i.now {
    outline: 1px solid #fff;
    outline-offset: 0;
}

/* Drums: its four rows stacked in each step */
.mr-cells i.mr-stack {
    display: flex;
    flex-direction: column;
    gap: 1px;
    background: none;
}

.mr-stack b {
    flex: 1;
    border-radius: 1px;
    background: rgba(255, 255, 255, 0.07);
}

.mr-stack.beat b {
    background: rgba(255, 255, 255, 0.12);
}

/* Drift's bars: a cell each, its chord's name */
.mr-cells i.mr-bar {
    display: flex;
    align-items: center;
    justify-content: center;
    font: 700 10px/1 var(--pt-font);
    font-style: normal;
    color: var(--pt-text-dim, #b9a8d8);
    background: rgba(255, 255, 255, .06);
    border-radius: 2px;
    overflow: hidden;
    white-space: nowrap;
}

.mr-cells i.mr-bar.on {
    color: var(--pt-text, #fff);
    background: rgba(255, 255, 255, .13);
}

.mr-cells i.mr-bar.now {
    outline: 1px solid var(--hw-led, #5dffb0);
    outline-offset: 0;
}

/* Where a name doesn't fit (item 37): the bar's held plates as dashes, lowest at the bottom, in
   their notes' colours, as Drift's own bars draw them */
.mr-dashes .mr-bar-name {
    display: none;
}

.mr-bar-dots {
    align-self: stretch;
    display: flex;
    flex-direction: column-reverse;
    justify-content: center;
    gap: 1px;
    width: 100%;
    padding: 2px 3px;
}

.mr-bar-dots b {
    flex: 0 1 3px;
    min-height: 1px;
    border-radius: 1px;
}

/* Patterns A–F and the chain: a container (the Song dice, item 35, needed the room) */
.mr-patterns {
    container: mr-patterns / inline-size;
    display: flex;
    flex-direction: column;
    gap: 8px; /* the rail's until item 75 (6 since) */
}

/* Patterns A–F (PR 109; option A of PR 108's mockups; six since item 70): a caption, six caps,
   Copy and the Song dice */
.mr-slots {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: flex-end; /* the caps stay put while the caption is a bubble */
    gap: 5px;
    padding: 4px 8px;
    border-radius: 6px;
    background: var(--pt-inset, rgba(0, 0, 0, 0.3));
}

.mr-cap {
    min-width: 0;
    flex: 1 1 auto;
    font: 700 10px/10px var(--pt-font);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--pt-text, #e8e2ff);
    opacity: 0.75;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.mr-slot {
    position: relative;
    min-width: 30px;
    height: 24px;
    padding: 0;
    font: 700 11px var(--pt-font);
}

.mr-copy {
    height: 24px;
    min-width: 60px; /* as wide as Evolve (item 63): pressed again, the row doesn't move */
    padding: 0 8px;
    margin-left: 4px;
    font: 700 10px var(--pt-font);
    letter-spacing: 0.04em;
    text-transform: uppercase;
}

/* The Song dice (the plan's item 35): the die, as tall as the caps; it sinks a pixel when pressed */
.mr-dice {
    display: inline-flex;
    flex: none;
    padding: 0;
    border: 0;
    border-radius: 7px;
    background: none;
    cursor: pointer;
}

.mr-dice:active {
    transform: translateY(1px);
}

.mr-dice:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 2px;
}

/* The pattern die (item 69, mockup 2): the slot showing's key is wider, its die on it, beside the
   letter. A key of its own, so the die is a button beside the slot's, not in it */
.mr-slot-key {
    position: relative;
    display: inline-flex;
    flex: none;
}

.mr-slot.has-die {
    min-width: 46px;
    padding-right: 17px;
}

.mr-slot-die {
    position: absolute;
    top: 50%;
    right: 5px;
    display: inline-flex;
    padding: 0;
    border: 0;
    border-radius: 4px;
    background: none;
    cursor: pointer;
    /* on the key's face, which is down (a small cap's 1 px) */
    transform: translateY(calc(-50% + 1px));
}

.mr-slot-die:active {
    transform: translateY(calc(-50% + 2px));
}

.mr-slot-die:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 1px;
}

/* What the Song dice made, in the caption's place. A Mash-up names four kinds (item 87): on two
   lines, no taller than the keys beside it */
.mr-cap.is-song {
    opacity: 1;
    color: var(--hw-led, #7dffb0);
    white-space: normal;
    line-height: 11px;
    max-height: 22px;
}

/* Where the caption has no room (six keys since item 70, the crash's since item 104 and the sweep's since item
   106: below 440 px; the rail beside the transport, and a phone held upright), no word Pattern, and what was
   rolled is a bubble over the row, as a knob's value pops up. The two keys at the left and Copy are narrower,
   so the patterns keep their width */
@container mr-patterns (max-width: 439px) {
    .mr-slots { gap: 4px; }
    .mr-cap:not(.is-song) { display: none; }
    .mr-slots > :deep(.ck) { gap: 3px; margin-right: auto; }
    .mr-slots :deep(.ck-key) { width: 24px; }
    .mr-copy { min-width: 50px; padding: 0 4px; margin-left: 0; }

    .mr-cap.is-song {
        position: absolute;
        left: 50%;
        bottom: calc(100% + 4px);
        transform: translateX(-50%);
        width: max-content;
        max-width: 100%;
        max-height: none;
        padding: 3px 8px;
        border-radius: 4px;
        background: rgba(0, 0, 0, 0.85);
        text-align: center;
        z-index: 5;
        pointer-events: none;
    }

    /* What the Song dice made: the keys stay put under the bubble */
    .mr-cap.is-song + .mr-slot-key {
        margin-left: auto;
    }
}

/* Below 380 px (350 until item 106's key; 260 px with four patterns): the slots share what's left, the
   die's key as wide as its letter and its die */
@container mr-patterns (max-width: 379px) {
    .mr-slot-key {
        flex: 1 1 0;
        min-width: 0;
    }

    .mr-slot {
        flex: 1 1 auto;
        min-width: 0;
    }

    .mr-slot-key:has(.has-die) {
        flex: 0 0 40px;
    }

    .mr-slot.has-die {
        min-width: 0;
        padding: 0 18px 0 4px;
    }

    .mr-slot-die { right: 3px; } /* (clear of the key's middle) */
}

/* A narrow rail (720–860 px): the two keys and Copy narrower still */
@container mr-patterns (max-width: 329px) {
    .mr-slots :deep(.ck-key) { width: 22px; }
    .mr-copy { min-width: 44px; padding: 0 3px; }
}

@container mr-patterns (max-width: 259px) {
    .mr-slots {
        gap: 3px;
        padding: 4px 6px;
    }

    .mr-slot-key:has(.has-die) {
        flex: 0 0 32px;
    }
}

/* Each key in its pattern's colour (item 70, look B, "lit keys", as a pad controller's): its
   cap's colours a wash of it, its letter white */
.mr-slot {
    --cap-hi: color-mix(in oklab, var(--slot) 52%, var(--slot-wash));
    --cap-lo: color-mix(in oklab, var(--slot) 42%, var(--slot-wash-2));
    --cap-ink: #fff;
}

/* An empty slot: fainter, its letter dim (until it's the one showing) */
.mr-slot.empty:not(.hw-down) {
    --cap-hi: color-mix(in oklab, var(--slot) 18%, var(--slot-wash));
    --cap-lo: color-mix(in oklab, var(--slot) 12%, var(--slot-wash-2));
    color: color-mix(in oklab, #fff, transparent 45%);
}

/* The one showing: down and lit in its colour, its letter dark (the LED's mint still marks a
   slot waiting for the bar, and Copy's targets) */
.mr-slot.hw-down {
    --cap-hi: var(--slot);
    --cap-lo: color-mix(in oklab, var(--slot), black 8%);
    color: var(--slot-ink);
    box-shadow: inset 0 2px 4px rgb(0 0 0 / 0.35), 0 0 10px color-mix(in oklab, var(--slot), transparent 50%);
}

/* Waiting for the bar: a pulsing ghost of the LEDs' colour, as a Melody Maker key's */
.mr-slot.is-queued::after,
.mr-slot.target::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: color-mix(in oklab, var(--hw-led, #7dffb0), transparent 70%);
    box-shadow: inset 0 0 0 2px var(--hw-led, #7dffb0);
    pointer-events: none;
    animation: mr-ghost 0.9s ease-in-out infinite;
}

/* Copy is down: the slots it could go to are outlined, steady */
.mr-slot.target::after {
    background: none;
    box-shadow: inset 0 0 0 1px var(--hw-led, #7dffb0);
    animation: none;
    opacity: 0.7;
}


/* The song (PR 110; item 53): 16 cells in two
   rows, each its letter over its ×N, in its pattern's colour (item 70) */
.mr-chain {
    display: flex;
    align-items: stretch;
    gap: 4px;
    padding: 4px 8px;
    border-radius: 6px;
    background: var(--pt-inset, rgba(0, 0, 0, 0.3));
}

.mr-links {
    flex: 1;
    min-width: 0;
    display: grid;
    grid-template-columns: repeat(8, minmax(0, 1fr));
    gap: 3px;
    transition: opacity 0.15s;
}

/* Play loops the pattern showing: the song waits, dim, until the mouse or the keyboard is on it */
.mr-links.off:not(:hover, :focus-within) {
    opacity: 0.42;
}

.mr-link {
    /* Three rows: the letter, ×N, and Chop's mark beside the sweep's (item 106) and the crash's (item 79) */
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 0.8fr) minmax(0, 0.8fr);
    min-width: 0;
    border: 1px dashed rgba(255, 255, 255, 0.22);
    border-radius: 4px;
    overflow: hidden;
}

.mr-link.filled {
    border-style: solid;
    border-color: color-mix(in oklab, var(--slot) 55%, transparent);
    background: color-mix(in oklab, var(--slot) 40%, var(--slot-wash-2));
}

/* The cell playing: lit in its colour, its letter dark, outlined in the LEDs' colour */
.mr-link.now {
    border-color: var(--hw-led, #7dffb0);
    background: var(--slot);
    box-shadow: 0 0 6px color-mix(in oklab, var(--hw-led, #7dffb0), transparent 55%);
}

.mr-link button {
    min-width: 0;
    padding: 0;
    border: 0;
    background: none;
    color: var(--pt-text, #e8e2ff);
    cursor: pointer;
}

.mr-link button:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: -2px;
}

/* 16 px since item 75 (18 before): with ×N's row 2 px shorter, the third row keeps the rail
   level with the pads */
.mr-link-slot,
.mr-link-rep {
    grid-column: 1 / -1;
}

.mr-link-slot {
    height: 16px;
    font: 700 11px var(--pt-font);
}

.mr-link.now button {
    color: var(--slot-ink);
}

.mr-link.now .mr-link-rep {
    border-top-color: rgb(0 0 0 / 0.2) !important;
}

/* Its ×N: dim at ×1, lit above (11 px since item 75, 13 before) */
.mr-link-rep {
    height: 11px;
    font: 700 10px/10px var(--pt-font);
    border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
    opacity: 0.45;
}

.mr-link-rep.more {
    opacity: 1;
    background: rgba(255, 255, 255, 0.07) !important;
}

/* An empty cell has no ×N */
.mr-link-rep:disabled {
    visibility: hidden;
}

/* Chop's mark (item 75): a third row; marked, a cut edge (a zigzag) in white; unmarked, the edge
   faint; dim while Chop is off. An empty cell has none */
.mr-link-chop {
    height: 8px;
    border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
    background: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='6' height='5' viewBox='0 0 6 5'%3E%3Cpath d='M0 4.5 L1.5 1 L3 4.5 L4.5 1 L6 4.5' fill='none' stroke='%23fff' stroke-opacity='.22' stroke-width='1'/%3E%3C/svg%3E") repeat-x left center / 6px 5px !important;
}

.mr-link-chop:hover {
    background-color: rgba(255, 255, 255, 0.08) !important;
}

.mr-link-chop.on {
    background: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='6' height='5' viewBox='0 0 6 5'%3E%3Cpath d='M0 4.5 L1.5 1 L3 4.5 L4.5 1 L6 4.5' fill='none' stroke='%23fff' stroke-width='1.2'/%3E%3C/svg%3E") repeat-x left center / 6px 5px, rgba(0, 0, 0, 0.25) !important;
}

.mr-link-chop.idle {
    opacity: 0.5;
}

.mr-link.now .mr-link-chop {
    border-top-color: rgb(0 0 0 / 0.2) !important;
}

.mr-link-chop:disabled {
    visibility: hidden;
}

/* The crash's mark (item 79): a cymbal drawn, beside Chop's, lit where the cell starts with it */
.mr-link-crash {
    height: 8px;
    border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
    border-left: 1px solid rgba(255, 255, 255, 0.08) !important;
    background: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M0.5 5 L4 3 L6 3 L9.5 5 M4 3 Q5 0.6 6 3' fill='none' stroke='%23fff' stroke-opacity='.22' stroke-width='1'/%3E%3C/svg%3E") no-repeat center / 10px 6px !important;
}

.mr-link-crash:hover {
    background-color: rgba(255, 255, 255, 0.08) !important;
}

.mr-link-crash.on {
    background: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M0.5 5 L4 3 L6 3 L9.5 5 M4 3 Q5 0.6 6 3' fill='none' stroke='%23fff' stroke-width='1.2'/%3E%3C/svg%3E") no-repeat center / 10px 6px, rgba(0, 0, 0, 0.25) !important;
}

.mr-link.now .mr-link-crash {
    border-color: rgb(0 0 0 / 0.2) !important;
}

.mr-link-crash:disabled,
.mr-link-sweep:disabled {
    visibility: hidden;
}

/* The sweep's mark (item 106): a wedge that grows into the cell */
.mr-link-sweep {
    height: 8px;
    border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
    border-left: 1px solid rgba(255, 255, 255, 0.08) !important;
    background: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M0.5 5.3 L9.5 5.3 L9.5 0.7 Z' fill='%23fff' fill-opacity='.22'/%3E%3C/svg%3E") no-repeat center / 10px 6px !important;
}

.mr-link-sweep:hover {
    background-color: rgba(255, 255, 255, 0.08) !important;
}

.mr-link-sweep.on {
    background: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M0.5 5.3 L9.5 5.3 L9.5 0.7 Z' fill='%23fff'/%3E%3C/svg%3E") no-repeat center / 10px 6px, rgba(0, 0, 0, 0.25) !important;
}

.mr-link.now .mr-link-sweep {
    border-color: rgb(0 0 0 / 0.2) !important;
}

/* Both show only where they're on (item 85): the others wait for the mouse over their cell, or the
   keyboard, faint on a touch screen. Until then a faint saw-tooth and hat on every cell */
.mr-link-chop:not(.on),
.mr-link-sweep:not(.on),
.mr-link-crash:not(.on) {
    opacity: 0;
    transition: opacity 0.12s;
}

.mr-link:hover .mr-link-chop:not(.on),
.mr-link:hover .mr-link-sweep:not(.on),
.mr-link:hover .mr-link-crash:not(.on),
.mr-link-sweep:not(.on):focus-visible,
.mr-link-chop:not(.on):focus-visible,
.mr-link-crash:not(.on):focus-visible {
    opacity: 1;
}

@media (hover: none) {
    .mr-link-chop:not(.on),
    .mr-link-sweep:not(.on),
    .mr-link-crash:not(.on) { opacity: 0.4; }
}

@keyframes mr-ghost {
    0%, 100% { opacity: 0.25; }
    50% { opacity: 0.6; }
}

@media (prefers-reduced-motion: reduce) {
    .mr-slot.is-queued::after {
        animation: none;
        opacity: 0.45;
    }
}

/* A pattern's own pedals and mix (item 73): the tag over the steps, the dot on a key */
.mr-rows {
    position: relative;
}
.mr-own-tag {
    position: absolute;
    top: -2px;
    right: 4px;
    padding: 0 6px;
    border-radius: 4px;
    font-size: 10px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: #14101c;
    background: var(--slot);
    pointer-events: none;
}
.mr-own-mark {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--slot);
    box-shadow: 0 0 5px var(--slot), 0 0 0 1px #0008;
    pointer-events: none;
}
</style>
