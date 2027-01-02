<!-- src/components/DrumSound.vue -->
<!-- The Drums machine's Sound section (the plan's item 5): a card per slot (its colour along the
     top, its LED, ◂ name ▸ stepping through the sounds it can play, a picture of its hit, which
     plays it when clicked while stopped, with the slot's SNAP in its corner (item 68), and Tune,
     Decay and Level). The name opens the list of every sound, by kind, the ones kept from the Synth
     at its end, each with ✕ to delete it; a sound picked is heard, while stopped. At its top, your own file
     (item 118, src/audio/drumFile.ts), which can also be dropped on the slot; what came of it is said on the slot's screen. Until item 115 a
     shelf under the cards had them all again, to hear and delete: without it the cards are `tall`,
     unless the drummer's card is under them. `compact` (the phone's and the Simple view's Sound
     page, PR 121): the four cards and the `mix` slot (the machine's meter, Level and Pedals). -->
<template>
    <div class="drum-sound" :class="{ compact, tall }">
        <div class="ds-slots" :style="{ gridArea: tall ? 'slots / slots / shelf / slots' : 'slots' }">
            <div v-for="(sl, k) in drums.slots" :key="k" class="pt-card dsl" :class="{ picked: k === picked, over: over === k }"
                :style="{ '--h': hues[k] }" role="group" :aria-label="`Drum slot ${k + 1}`" @dragover="dragOver($event, k)" @dragleave="dragOut" @drop="dropped($event, k)">
                <div class="dsl-head">
                    <button type="button" class="dsl-led" :class="{ lit: !sl.muted }" role="switch" :aria-checked="!sl.muted ? 'true' : 'false'"
                        :aria-label="`${names[k]} on`" @click="sl.muted = !sl.muted"></button>
                    <span class="dsl-n">{{ k + 1 }}</span>
                    <!-- The drummer's drum (item 106): its name, no list -->
                    <div v-if="hands[k] != null" class="dsl-stepper"><span class="dsl-val dsl-hand">{{ names[k] }}</span></div>
                    <div v-else class="dsl-stepper">
                        <button type="button" class="dsl-arr" :aria-label="`Slot ${k + 1}: previous sound`" @click="step(k, -1)">◂</button>
                        <!-- A click on the name opens the list (the plan's item 29), as Scale's stepper does -->
                        <button type="button" class="dsl-val" :aria-label="`Slot ${k + 1} sound: ${names[k]}`" aria-haspopup="listbox"
                            :aria-expanded="openList === k" :title="`Slot ${k + 1} plays ${names[k]}: click for the list`"
                            @click.stop="openList = openList === k ? null : k">{{ names[k] }}<span class="dsl-caret" aria-hidden="true">▾</span></button>
                        <button type="button" class="dsl-arr" :aria-label="`Slot ${k + 1}: next sound`" @click="step(k, 1)">▸</button>
                        <div v-if="openList === k" :ref="(el) => { listEl = el as HTMLElement | null; }" class="dsl-list" :class="{ right: k >= 2, up: listUp }" :style="listMax ? { maxHeight: `${listMax}px` } : undefined"
                            role="listbox" :aria-label="`Slot ${k + 1} sound`" @click.stop>
                            <button type="button" role="option" aria-selected="false" class="dsl-opt dsl-file" title="A sound from this computer or phone, up to 10 MB: its first 5 seconds are kept in the song" @click="pickFile(k)">Your own file…</button>
                            <template v-for="g in listGroups" :key="g.kind">
                                <span class="dsl-kind" aria-hidden="true">{{ g.kind }}</span>
                                <span v-for="c in g.items" :key="c.ref" role="none" class="dsl-one" :class="{ kept: g.kept }" :style="{ '--h': c.hue }">
                                    <button type="button" role="option" class="dsl-opt" :class="{ on: c.ref === refs[k] }"
                                        :aria-selected="c.ref === refs[k] ? 'true' : 'false'" @click="choose(k, c.ref)">{{ c.name }}</button>
                                    <button v-if="g.kept" type="button" class="dsl-x" :aria-label="`Delete ${c.name}`"
                                        :title="refs.includes(c.ref) ? `Delete ${c.name} (its slot goes back to the kit's sound)` : `Delete ${c.name}`"
                                        @click="remove(c.ref, c.name)">✕</button>
                                </span>
                            </template>
                        </div>
                    </div>
                </div>
                <!-- The Simple view's: how loud it is, stairs under its name (item 97), as on its Pads page -->
                <Stairs v-if="play" class="dsl-stairs" :level="knobs[k].level" :label="`${names[k]} level`" @level="(v) => { knobs[k].level = v; }" />
                <div class="dsl-scr">
                    <button type="button" class="dsl-screen" :aria-label="`Hear slot ${k + 1}: ${names[k]}`"
                        :title="playing ? names[k] : `Click to hear ${names[k]}`" @click="emit('preview', k)">
                        <svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path :d="pictures[k]" /></svg>
                        <span v-if="over === k || waits[k]" class="dsl-read">{{ over === k ? 'DROP IT HERE' : waits[k] }}</span>
                    </button>
                    <!-- Snap (the plan's item 68): the start of the slot's hits sharpened -->
                    <PillSwitch v-if="hands[k] == null" class="dsl-snap" :model-value="sl.snap" label="SNAP" :name="`Slot ${k + 1} snap`"
                        @update:model-value="(on) => { sl.snap = on; if (on) count('tool/snap'); }"
                        tip="Snap: a sharper start to each hit, louder for its first few milliseconds" />
                </div>
                <!-- Written out per slot: MIDI learn's ids must each be on one knob in the source -->
                <div class="dsl-knobs">
                    <span class="dsl-k">
                        <Knob v-if="k === 0" midi-id="drums.1.tune" v-bind="tuneOf[k]" :size="size" v-model="knobs[k].tune" :label="`${names[k]} tune`" :value-text="tuneText(knobs[k].tune)" />
                        <Knob v-else-if="k === 1" midi-id="drums.2.tune" v-bind="tuneOf[k]" :size="size" v-model="knobs[k].tune" :label="`${names[k]} tune`" :value-text="tuneText(knobs[k].tune)" />
                        <Knob v-else-if="k === 2" midi-id="drums.3.tune" v-bind="tuneOf[k]" :size="size" v-model="knobs[k].tune" :label="`${names[k]} tune`" :value-text="tuneText(knobs[k].tune)" />
                        <Knob v-else midi-id="drums.4.tune" v-bind="tuneOf[k]" :size="size" v-model="knobs[k].tune" :label="`${names[k]} tune`" :value-text="tuneText(knobs[k].tune)" />
                        <i>Tune</i><b>{{ tuneText(knobs[k].tune) }}</b>
                    </span>
                    <span class="dsl-k">
                        <Knob v-if="k === 0" midi-id="drums.1.decay" v-bind="DECAY" :size="size" v-model="knobs[k].decay" :label="`${names[k]} decay`" :value-text="pct(knobs[k].decay)" />
                        <Knob v-else-if="k === 1" midi-id="drums.2.decay" v-bind="DECAY" :size="size" v-model="knobs[k].decay" :label="`${names[k]} decay`" :value-text="pct(knobs[k].decay)" />
                        <Knob v-else-if="k === 2" midi-id="drums.3.decay" v-bind="DECAY" :size="size" v-model="knobs[k].decay" :label="`${names[k]} decay`" :value-text="pct(knobs[k].decay)" />
                        <Knob v-else midi-id="drums.4.decay" v-bind="DECAY" :size="size" v-model="knobs[k].decay" :label="`${names[k]} decay`" :value-text="pct(knobs[k].decay)" />
                        <i>Decay</i><b>{{ pct(knobs[k].decay) }}</b>
                    </span>
                    <span v-if="!play" class="dsl-k">
                        <Knob v-if="k === 0" midi-id="drums.1.level" v-bind="LEVEL" :size="size" v-model="knobs[k].level" :label="`${names[k]} level`" :value-text="pct(knobs[k].level)" />
                        <Knob v-else-if="k === 1" midi-id="drums.2.level" v-bind="LEVEL" :size="size" v-model="knobs[k].level" :label="`${names[k]} level`" :value-text="pct(knobs[k].level)" />
                        <Knob v-else-if="k === 2" midi-id="drums.3.level" v-bind="LEVEL" :size="size" v-model="knobs[k].level" :label="`${names[k]} level`" :value-text="pct(knobs[k].level)" />
                        <Knob v-else midi-id="drums.4.level" v-bind="LEVEL" :size="size" v-model="knobs[k].level" :label="`${names[k]} level`" :value-text="pct(knobs[k].level)" />
                        <i>Level</i><b>{{ pct(knobs[k].level) }}</b>
                    </span>
                </div>
            </div>
            <div v-if="compact && $slots.mix" class="pt-card dsl dsl-mix"><slot name="mix" /></div>
            <DrummerCard v-if="compact && drummer" small :drums="drums" :now="drummer" :hues="hues" @played-by="(on) => emit('played-by', on)" @solo="emit('solo')" />
        </div>

        <input ref="fileEl" type="file" accept="audio/*,.wav,.mp3,.m4a,.aac,.ogg,.opus,.flac,.aif,.aiff" class="dsl-pick" tabindex="-1" aria-hidden="true" @change="filePicked" />

        <!-- The drummer's card (item 106), under them while it plays -->
        <DrummerCard v-if="!compact && drummer" v-show="drums.drummer.on" :drums="drums" :now="drummer" :hues="hues" style="grid-area: shelf" @solo="emit('solo')" />
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import Knob from './Knob.vue';
import PillSwitch from './PillSwitch.vue';
import Stairs from './Stairs.vue';
// (with this page, not after it: a chunk of its own from item 106 to 120, its strip came a moment late and the four
// cards over it jumped up to make room, the maintainer's note 2 after PR 239)
import DrummerCard from './DrummerCard.vue';
import type { DrummerNow } from './drummerNow';
import { count } from '../lib/analytics';
import { say } from '../lib/say';
import { useLayer } from '../composables/useLayer';
import { DRUM_RANGES, KIT_ROWS, type KitId } from '../audio/drums';
import type { SampleData } from '../audio/sample';
import { deleteKept, keepSound, kitRef, projectSounds, slotSound, soundName, stepSound, type Drums } from '../lib/machines/drums';
import { soundHue } from '../lib/machines/drumColours';
import { drummerPart, knobsOf } from '../lib/machines/drummer';
import { useDrumPictures } from '../composables/useDrumPictures';
import { pageFloor } from '../lib/pageFloor';

const props = defineProps<{
    drums: Drums;
    kit: Record<KitId, SampleData> | null;
    picked: number;
    playing: boolean;
    compact?: boolean;
    play?: boolean; // the Simple view's: each drum's level is its stairs
    names: string[]; // what each slot plays (the drummer's drums, while it does)
    drummer?: DrummerNow; // the drummer as it is now (item 106)
}>();
const emit = defineEmits<{
    (e: 'preview', slot: number): void;
    (e: 'chosen', slot: number): void; // another sound in it, to be heard
    (e: 'played-by', drummer: boolean): void;
    (e: 'solo'): void; // the pattern's drum solo on or off (item 113)
}>();

// The Full view's, with the room to itself: taller cards, larger knobs
const tall = computed(() => !props.compact && !props.drums.drummer.on);
const size = computed(() => (tall.value ? 'small' : 'mini'));
const TUNE = { hideLabel: true, min: DRUM_RANGES.tune[0], max: DRUM_RANGES.tune[1], step: 1, bipolar: true, useThemeArc: true } as const;
const DECAY = { hideLabel: true, min: DRUM_RANGES.decay[0], max: DRUM_RANGES.decay[1], step: 0.01, useThemeArc: true } as const;
const LEVEL = { hideLabel: true, min: DRUM_RANGES.level[0], max: DRUM_RANGES.level[1], step: 0.01, useThemeArc: true } as const;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const tuneText = (t: number) => `${t > 0 ? '+' : ''}${t} st`;

const refs = computed(() => props.drums.slots.map((_, k) => slotSound(props.drums, k)));
// The drummer's three (item 106): the slots it plays, what their knobs turn, and its takes' pictures
const hands = computed(() => props.drums.slots.map((_, k) => (props.drums.drummer.on ? drummerPart(k) : null)));
const knobs = computed(() => props.drums.slots.map((_, k) => knobsOf(props.drums, k)));
const tuneOf = computed(() => hands.value.map((h) => (h == null ? TUNE : { ...TUNE, step: 0.5 })));
const { takes: kitNow, pictures } = useDrumPictures(() => props.drums, () => props.kit, () => props.drummer?.state);
// Words on a screen only while the drummer's drum can't be shown (it's being fetched, or it couldn't be), or about a file
const waits = computed(() => hands.value.map((h, k) => (h == null || kitNow.value ? (note.value?.k === k ? note.value.text : '') : props.drummer?.state === 'failed' ? 'NO DRUMMER' : 'DRUMMER…')));
const hues = computed(() => refs.value.map((r) => soundHue(r)));
function setSound(k: number, sound: string) {
    const d = props.drums;
    d.slots = d.slots.map((s, j) => (j === k ? { ...s, sound } : s));
}
function step(k: number, by: 1 | -1) {
    setSound(k, stepSound(refs.value[k], projectSounds(props.drums), by));
    emit('chosen', k);
}

// The list a slot's name opens (the plan's item 29): your own files (item 118), the kit by kind, a Homemade song's hits (item
// 90), then the hits kept from the Synth; yours and the kept are deleted there (item 115); Esc or a click elsewhere closes it
const openList = ref<number | null>(null);
function keptOf(kind: string, file?: true) {
    const items = props.drums.kept.filter((k) => k.file === file).map((k) => ({ ref: k.id, name: k.name, hue: soundHue(k.id) }));
    return items.length ? [{ kind, kept: true, items }] : [];
}
const listGroups = computed((): { kind: string; kept?: boolean; items: { ref: string; name: string; hue: number }[] }[] => [
    ...keptOf('Your files', true), // (under the key that brings them in)
    ...KIT_ROWS.map((r) => ({ kind: r.kind, items: r.ids.map((id) => ({ ref: kitRef(id), name: soundName(kitRef(id), []), hue: soundHue(kitRef(id)) })) })),
    ...(props.drums.made.length ? [{ kind: 'From Synth', items: props.drums.made.map((k) => ({ ref: k.id, name: k.name, hue: soundHue(k.id) })) }] : []),
    ...keptOf('Kept from Synth'),
]);
function choose(k: number, sound: string) {
    setSound(k, sound);
    openList.value = null;
    emit('chosen', k);
}
function remove(ref: string, name: string) {
    const at = listGroups.value.flatMap((g) => (g.kept ? g.items : [])).findIndex((k) => k.ref === ref);
    deleteKept(props.drums, ref);
    say(`Deleted ${name}`);
    // The keyboard goes to the next one's ✕, or to the sound the slot has
    nextTick(() => {
        const xs = listEl.value?.querySelectorAll<HTMLElement>('.dsl-x') ?? [];
        (xs[Math.min(at, xs.length - 1)] ?? listEl.value?.querySelector<HTMLElement>('.dsl-opt.on'))?.focus({ preventScroll: true });
    });
}
// Your own file (item 118): picked from the list's top, or dropped on a slot. What came of it stays on the slot's screen
// a few seconds; a file dropped beside the slots does nothing (the browser would leave the app to play it)
const fileEl = ref<HTMLInputElement | null>(null);
const over = ref<number | null>(null);
const note = ref<{ k: number; text: string } | null>(null);
let pickFor = 0, noteTimer: ReturnType<typeof setTimeout> | undefined;
const PROBLEMS = { big: ['OVER 10 MB', "That file is too big: 10 MB at most"], unplayable: ["CAN'T PLAY IT", "This browser can't play that file"], silent: ['SILENT', "That file is silent"] } as const;
function tell(k: number, text: string, aloud: string) {
    note.value = { k, text };
    clearTimeout(noteTimer);
    if (!aloud) return;
    say(aloud);
    noteTimer = setTimeout(() => { note.value = null; }, 4000);
}
async function takeFile(k: number, file?: File | null) {
    if (!file || hands.value[k] != null) return;
    tell(k, 'READING…', '');
    const got = await import('../audio/drumFile').then((m) => m.readDrumFile(file)).catch(() => 'unplayable' as const);
    if (typeof got === 'string') return tell(k, PROBLEMS[got][0], PROBLEMS[got][1]);
    keepSound(props.drums, k, got.sound, got.name);
    tell(k, got.cut ? 'ITS FIRST 5 S' : '', `${got.name} in slot ${k + 1}${got.cut ? ', its first 5 seconds' : ''}`);
    emit('chosen', k);
    count('tool/drum_file');
}
function pickFile(k: number) {
    pickFor = k;
    openList.value = null;
    fileEl.value?.click();
}
function filePicked(e: Event) {
    const el = e.target as HTMLInputElement;
    takeFile(pickFor, el.files?.[0]);
    el.value = ''; // (the same file can be picked again)
}
const aFile = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
function dragOver(e: DragEvent, k: number) {
    if (!aFile(e) || hands.value[k] != null) return;
    over.value = k;
    e.preventDefault();
    e.dataTransfer!.dropEffect = 'copy';
}
const dragOut = (e: DragEvent) => { if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) over.value = null; };
function dropped(e: DragEvent, k: number) {
    over.value = null;
    if (aFile(e)) takeFile(k, e.dataTransfer!.files[0]);
}
function guard(e: DragEvent) {
    if (!aFile(e) || (e.target as HTMLElement)?.matches?.('input[type="file"]')) return;
    if (e.type === 'dragover' && !e.defaultPrevented) e.dataTransfer!.dropEffect = 'none';
    e.preventDefault();
}
onMounted(() => { for (const t of ['dragover', 'drop'] as const) window.addEventListener(t, guard); });
onBeforeUnmount(() => { clearTimeout(noteTimer); for (const t of ['dragover', 'drop'] as const) window.removeEventListener(t, guard); });

// Upwards where below it would be cut off, by the window or a card or page that clips, and no
// taller than the room on its side (item 74, note 13: the 4th slot's list on an iPad ran 39 px
// past the frame's bottom)
const LIST_MAX = 330; // (.dsl-list's)
const listEl = ref<HTMLElement | null>(null);
const listUp = ref(false);
const listMax = ref(0);
watch(openList, (k) => {
    listUp.value = false;
    listMax.value = 0;
    if (k == null) return;
    nextTick(() => {
        const el = listEl.value, anchor = el?.parentElement;
        if (!el || !anchor) return;
        let top = 0, bottom = pageFloor();
        for (let p = anchor.parentElement; p; p = p.parentElement) {
            if (getComputedStyle(p).overflowY === 'visible') continue;
            const r = p.getBoundingClientRect();
            top = Math.max(top, r.top);
            bottom = Math.min(bottom, r.bottom);
        }
        const a = anchor.getBoundingClientRect(), below = bottom - a.bottom - 8, above = a.top - top - 8;
        if (el.getBoundingClientRect().bottom <= bottom - 4) return;
        listUp.value = above > below;
        listMax.value = Math.max(120, Math.floor(Math.min(LIST_MAX, listUp.value ? above : below)));
    });
});
const closeList = () => { openList.value = null; };
onMounted(() => document.addEventListener('click', closeList));
onBeforeUnmount(() => document.removeEventListener('click', closeList));
// The keyboard: to the slot's own sound, ↑ ↓ through the list, Escape back to the name (useLayer.ts)
useLayer(() => (openList.value == null ? 0 : openList.value + 1), () => listEl.value, closeList, { list: true });
</script>

<style scoped>
.drum-sound {
    display: contents;
}

.ds-slots {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
    min-width: 0;
}

.dsl {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px 10px;
    border-top: 3px solid hsl(var(--h) 80% 60%);
    min-width: 0;
}

.dsl.picked {
    box-shadow: inset 0 0 0 1px hsl(var(--h) 80% 60% / .6);
}

.dsl-head {
    display: flex;
    align-items: center;
    gap: 6px;
}

.dsl-led {
    flex: none;
    width: 9px;
    height: 9px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--hw-led-off, #2c3a33);
    box-shadow: inset 0 1px 1px rgba(0, 0, 0, .5);
    cursor: pointer;
}

.dsl-led.lit {
    background: var(--hw-led, #5dffb0);
    box-shadow: 0 0 6px var(--hw-led, #5dffb0);
}

.dsl-n {
    font: 700 10px var(--pt-font);
    color: var(--pt-text-dim, #b9a8d8);
}

.dsl-stepper {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    background: var(--pt-inset, rgba(0, 0, 0, .3));
    border-radius: 6px;
}

.dsl-arr {
    flex: none;
    border: 0;
    background: none;
    color: var(--pt-text, #fff);
    width: 22px;
    height: 22px;
    cursor: pointer;
}

.dsl-stepper {
    position: relative;
}

.dsl-val {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: center;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
    font: 700 11px var(--pt-font);
    color: hsl(var(--h) 85% 72%);
}

.dsl-hand {
    display: grid;
    place-content: center;
    min-height: 22px;
    cursor: default;
}

.dsl-caret {
    margin-left: 3px;
    font-size: 10px;
    opacity: .7;
}

/* The list a slot's name opens: over the card, the kit by kind in two columns, then the kept */
.dsl-list {
    position: absolute;
    top: calc(100% + 4px);
    left: 0;
    min-width: max(100%, 176px);
    z-index: 20;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 3px;
    padding: 6px;
    max-height: 330px;
    overflow-y: auto;
    border-radius: 8px;
    background: var(--pt-surface-2, #1c1530);
    box-shadow: 0 8px 24px rgba(0, 0, 0, .55), inset 0 0 0 1px rgba(255, 255, 255, .08);
}

/* Upwards where below it would be cut off (the script, item 74) */
.dsl-list.up {
    top: auto;
    bottom: calc(100% + 4px);
}

/* The right-hand slots' lists open leftwards, so they stay on the screen */
.dsl-list.right {
    left: auto;
    right: 0;
}

.dsl-kind {
    grid-column: 1 / -1;
    margin-top: 2px;
    font: 700 10px/10px var(--pt-font);
    letter-spacing: .1em;
    text-transform: uppercase;
    color: var(--pt-text-dim, #b9a8d8);
}

.dsl-one {
    display: flex;
    min-width: 0;
}

/* A kept one the list's whole width, its ✕ at the end */
.dsl-one.kept {
    grid-column: 1 / -1;
    gap: 3px;
}

.dsl-x {
    flex: none;
    width: 30px;
    padding: 0;
    border: 0;
    border-radius: 5px;
    background: var(--pt-inset, rgba(0, 0, 0, .3));
    color: var(--pt-text-dim, #b9a8d8);
    font: 700 11px var(--pt-font);
    cursor: pointer;
}

.dsl-x:hover {
    color: #ff7a8a;
}

.dsl-opt {
    flex: 1;
    min-width: 0;
    padding: 4px 6px;
    border: 0;
    border-radius: 5px;
    background: var(--pt-inset, rgba(0, 0, 0, .3));
    text-align: left;
    font: 700 10px var(--pt-font);
    color: var(--pt-text, #fff);
    cursor: pointer;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

/* Your own file: the list's whole width, a dashed place to put it */
.dsl-file {
    grid-column: 1 / -1;
    padding: 6px;
    border: 1px dashed hsl(var(--h) 80% 60% / .7);
    background: none;
    text-align: center;
}

.dsl-pick {
    display: none;
}

/* A file held over a slot */
.dsl.over .dsl-screen {
    box-shadow: inset 0 0 0 2px hsl(var(--h) 85% 66%);
}

.dsl-opt:hover,
.dsl-opt:focus-visible {
    color: hsl(var(--h) 85% 72%);
}

.dsl-opt.on {
    color: hsl(var(--h) 85% 72%);
    box-shadow: inset 0 0 0 1px hsl(var(--h) 80% 60% / .7);
}

.dsl-scr {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    min-height: 54px;
}

/* SNAP in the screen's top-right corner, beside its reading */
.dsl-snap {
    position: absolute;
    top: 2px;
    right: 3px;
}

.dsl-screen {
    --sp-bg: #0c1118;
    --sp-ink: #cfe0ff;
    position: relative;
    flex: 1 1 auto;
    min-height: 54px;
    width: 100%;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: var(--sp-bg);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .07), inset 0 2px 10px rgba(0, 0, 0, .6);
    overflow: hidden;
    cursor: pointer;
}

.theme-synthwave .dsl-screen {
    --sp-bg: #2a0f52;
}

.theme-analog .dsl-screen {
    --sp-bg: #160f05;
    --sp-ink: #ffcf8a;
}

.dsl-screen svg {
    position: absolute;
    inset: 7px 0;
    width: 100%;
    height: calc(100% - 14px);
}

.dsl-screen path {
    fill: hsl(var(--h) 85% 62% / .55);
    stroke: hsl(var(--h) 85% 72%);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
}

.dsl-screen:hover path {
    fill: hsl(var(--h) 85% 66% / .75);
}

.dsl-read {
    position: absolute;
    top: 3px;
    left: 6px;
    font: 700 10px/10px var(--pt-font);
    letter-spacing: .02em;
    color: var(--sp-ink);
}

.dsl-knobs {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    justify-items: center;
}

.dsl-k {
    display: flex;
    flex-direction: column;
    align-items: center;
    line-height: 1.2;
}

.dsl-k i,
.dsl-k b {
    font: 700 10px/11px var(--pt-font);
    font-style: normal;
    color: var(--pt-text-dim, #b9a8d8);
}

.dsl-k b {
    color: var(--pt-text, #fff);
}

/* With the room to themselves (item 115): larger names, screens and knobs */
.tall .dsl {
    gap: 10px;
    padding: 11px 14px 13px;
}

.tall .dsl-head {
    gap: 8px;
}

.tall .dsl-led {
    width: 11px;
    height: 11px;
}

.tall .dsl-n {
    font-size: 12px;
}

.tall .dsl-val {
    font-size: 13px;
}

.tall :is(.dsl-arr, .dsl-hand) {
    min-height: 28px;
}

.tall .dsl-arr {
    width: 28px;
}

.tall .dsl-screen {
    min-height: 110px;
}

.tall .dsl-snap {
    top: 5px;
    right: 6px;
}

.tall .dsl-k {
    gap: 2px;
}

.tall :is(.dsl-k i, .dsl-k b) {
    font: 700 11.5px/13px var(--pt-font);
}

@media (max-width: 719.98px) {
    .ds-slots {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

/* Compact (phone mode's Sound page): the four cards and Mix across, filling the page's height */
.compact .ds-slots {
    grid-template-columns: repeat(4, minmax(0, 1fr)) auto;
    grid-template-rows: minmax(0, 1fr) 46px; /* (who plays them, item 106) */
    gap: 6px;
    height: 100%;
}

.compact .dsl {
    padding: 6px;
    gap: 4px;
}

.compact .dsl-scr,
.compact .dsl-screen {
    min-height: 40px;
}

/* A narrow card: SNAP in the screen's bottom corner, where a hit has faded */
.compact .dsl-snap {
    top: auto;
    bottom: 2px;
}

.compact .dsl-arr {
    width: 18px;
}

/* A small phone: the ▾ gives its room to the name (a tap on it opens the list all the same) */
@media (max-width: 699.98px) {
    .compact .dsl-caret {
        display: none;
    }
}

.compact .dsl-mix {
    border-top-color: transparent;
    justify-content: center;
}
</style>
