<!-- src/components/DrumSound.vue -->
<!-- The Drums machine's Sound section (the plan's item 5; the mockups' slot cards and shelf): a
     card per slot (its colour along the top, its LED, ◂ name ▸ stepping through the sounds it
     can play, a picture of its hit, which plays it when clicked while stopped, and Tune, Decay
     and Level), then the Sounds shelf beside the pedals: the kit's four, and the sounds kept
     from Rhythm (Keep as drum, on Rhythm's Sound), each to hear with a click, a kept one with ✕
     to delete it. A lit sound is in a slot. `compact` (phone mode's Sound page, PR 121): the four
     cards and the `mix` slot (the machine's meter, Level and Pedals), no shelf. Each card's
     screen has the slot's SNAP in its corner (the plan's item 68). -->
<template>
    <div class="drum-sound" :class="{ compact }">
        <div class="ds-slots" style="grid-area: slots">
            <div v-for="(sl, k) in drums.slots" :key="k" class="pt-card dsl" :class="{ picked: k === picked }"
                :style="{ '--h': hues[k] }" role="group" :aria-label="`Drum slot ${k + 1}`">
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
                            <template v-for="g in listGroups" :key="g.kind">
                                <span class="dsl-kind" aria-hidden="true">{{ g.kind }}</span>
                                <button v-for="c in g.items" :key="c.ref" type="button" role="option" class="dsl-opt"
                                    :class="{ on: c.ref === refs[k] }" :aria-selected="c.ref === refs[k] ? 'true' : 'false'"
                                    :style="{ '--h': c.hue }" @click="choose(k, c.ref)">{{ c.name }}</button>
                            </template>
                        </div>
                    </div>
                </div>
                <!-- The Simple view's: how loud it is, stairs under its name (item 97), as on its Pads page -->
                <Stairs v-if="play" class="dsl-stairs" :level="knobs[k].level" :label="`${names[k]} level`" @level="(v) => { knobs[k].level = v; }" />
                <div class="dsl-scr">
                    <button type="button" class="dsl-screen" :aria-label="`Hear slot ${k + 1}: ${names[k]}`"
                        :title="playing ? `${names[k]}: ${readings[k].toLowerCase()}` : `Click to hear ${names[k]}`" @click="emit('preview', k)">
                        <svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path :d="pictures[k]" /></svg>
                        <span class="dsl-read">{{ readings[k] }}</span>
                    </button>
                    <!-- Snap (the plan's item 68): the start of the slot's hits sharpened -->
                    <PillSwitch v-if="hands[k] == null" class="dsl-snap" :model-value="sl.snap" label="SNAP" :name="`Slot ${k + 1} snap`"
                        @update:model-value="(on) => { sl.snap = on; if (on) count('tool/snap'); }"
                        tip="Snap: a sharper start to each hit, louder for its first few milliseconds" />
                </div>
                <!-- Written out per slot: MIDI learn's ids must each be on one knob in the source -->
                <div class="dsl-knobs">
                    <span class="dsl-k">
                        <Knob v-if="k === 0" midi-id="drums.1.tune" v-bind="tuneOf[k]" v-model="knobs[k].tune" :label="`${names[k]} tune`" :value-text="tuneText(knobs[k].tune)" />
                        <Knob v-else-if="k === 1" midi-id="drums.2.tune" v-bind="tuneOf[k]" v-model="knobs[k].tune" :label="`${names[k]} tune`" :value-text="tuneText(knobs[k].tune)" />
                        <Knob v-else-if="k === 2" midi-id="drums.3.tune" v-bind="tuneOf[k]" v-model="knobs[k].tune" :label="`${names[k]} tune`" :value-text="tuneText(knobs[k].tune)" />
                        <Knob v-else midi-id="drums.4.tune" v-bind="tuneOf[k]" v-model="knobs[k].tune" :label="`${names[k]} tune`" :value-text="tuneText(knobs[k].tune)" />
                        <i>Tune</i><b>{{ tuneText(knobs[k].tune) }}</b>
                    </span>
                    <span class="dsl-k">
                        <Knob v-if="k === 0" midi-id="drums.1.decay" v-bind="DECAY" v-model="knobs[k].decay" :label="`${names[k]} decay`" :value-text="pct(knobs[k].decay)" />
                        <Knob v-else-if="k === 1" midi-id="drums.2.decay" v-bind="DECAY" v-model="knobs[k].decay" :label="`${names[k]} decay`" :value-text="pct(knobs[k].decay)" />
                        <Knob v-else-if="k === 2" midi-id="drums.3.decay" v-bind="DECAY" v-model="knobs[k].decay" :label="`${names[k]} decay`" :value-text="pct(knobs[k].decay)" />
                        <Knob v-else midi-id="drums.4.decay" v-bind="DECAY" v-model="knobs[k].decay" :label="`${names[k]} decay`" :value-text="pct(knobs[k].decay)" />
                        <i>Decay</i><b>{{ pct(knobs[k].decay) }}</b>
                    </span>
                    <span v-if="!play" class="dsl-k">
                        <Knob v-if="k === 0" midi-id="drums.1.level" v-bind="LEVEL" v-model="knobs[k].level" :label="`${names[k]} level`" :value-text="pct(knobs[k].level)" />
                        <Knob v-else-if="k === 1" midi-id="drums.2.level" v-bind="LEVEL" v-model="knobs[k].level" :label="`${names[k]} level`" :value-text="pct(knobs[k].level)" />
                        <Knob v-else-if="k === 2" midi-id="drums.3.level" v-bind="LEVEL" v-model="knobs[k].level" :label="`${names[k]} level`" :value-text="pct(knobs[k].level)" />
                        <Knob v-else midi-id="drums.4.level" v-bind="LEVEL" v-model="knobs[k].level" :label="`${names[k]} level`" :value-text="pct(knobs[k].level)" />
                        <i>Level</i><b>{{ pct(knobs[k].level) }}</b>
                    </span>
                </div>
            </div>
            <div v-if="compact && $slots.mix" class="pt-card dsl dsl-mix"><slot name="mix" /></div>
            <DrummerCard v-if="compact && drummer" small :drums="drums" :now="drummer" :hues="hues" @played-by="(on) => emit('played-by', on)" />
        </div>

        <!-- The drummer's card (item 106), in the shelf's place while it plays -->
        <DrummerCard v-if="!compact && drummer" v-show="drums.drummer.on" :drums="drums" :now="drummer" :hues="hues" style="grid-area: shelf" />
        <div v-if="!compact" v-show="!drums.drummer.on" class="pt-card ds-shelf" style="grid-area: shelf" role="group" aria-label="Drum sounds">
            <div class="ds-shelf-head" title="Click a sound to hear it. A slot's ◂ ▸ step through them"><h3 class="pt-title">Sounds</h3></div>
            <div class="ds-group">
                <span class="ds-cap">Kit</span>
                <!-- A row per kind (KIT_ROWS): kicks, snares, percussion, cymbals; as many columns as
                     the longest row (five since item 68's Crack), so each kind stays on one line.
                     From 1200 px two kinds a row, so the shelf is a flat strip (item 83) -->
                <div class="ds-chips ds-kit" :style="{ '--kit-cols': KIT_COLS, '--kit-wide': KIT_WIDE }">
                    <button v-for="c in kitChips" :key="c.ref" type="button" class="ds-chip" :class="{ used: c.used, 'row-start': c.rowStart, 'pair-start': c.pairStart }" :style="{ '--h': c.hue }"
                        :aria-label="`Hear ${c.name}`" :title="c.used ? `Hear ${c.name} (it's in a slot)` : `Hear ${c.name}`" @click="emit('preview-sound', c.ref)">
                        <svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path :d="c.picture" /></svg>{{ c.name }}</button>
                </div>
            </div>
            <div class="ds-group">
                <span class="ds-cap">Kept from Synth <small>{{ drums.kept.length }} of {{ KEPT_MAX }}</small></span>
                <div class="ds-chips">
                    <span v-for="c in keptChips" :key="c.ref" class="ds-chipwrap">
                        <button type="button" class="ds-chip" :class="{ used: c.used }" :style="{ '--h': c.hue }"
                            :aria-label="`Hear ${c.name}`" :title="c.used ? `Hear ${c.name} (it's in a slot)` : `Hear ${c.name}`" @click="emit('preview-sound', c.ref)">
                            <svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path :d="c.picture" /></svg>{{ c.name }}</button>
                        <button type="button" class="ds-x" :aria-label="`Delete ${c.name}`"
                            :title="c.used ? `Delete ${c.name} (its slot goes back to the kit's sound)` : `Delete ${c.name}`"
                            @click="deleteKept(drums, c.ref)">✕</button>
                    </span>
                    <p v-if="!drums.kept.length" class="ds-empty">None yet. On Synth's Sound, <b>Keep as drum</b> puts a hit of Synth's sound here and in a slot.</p>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import Knob from './Knob.vue';
import PillSwitch from './PillSwitch.vue';
import Stairs from './Stairs.vue';
import type { DrummerNow } from './drummerNow';
import { count } from '../lib/analytics';
import { useLayer } from '../composables/useLayer';
import { drumHitShape, DRUM_RANGES, KIT_ROWS, type KitId } from '../audio/drums';
import type { SampleData } from '../audio/sample';
import { drumPicture, hitSeconds } from '../lib/drumPicture';
import { deleteKept, KEPT_MAX, kitRef, projectSounds, slotData, slotSound, soundName, stepSound, type Drums } from '../lib/machines/drums';
import { soundHue } from '../lib/machines/drumColours';
import { drummerPart, knobsOf } from '../lib/machines/drummer';
import { PART_TAKES, useDrumPictures } from '../composables/useDrumPictures';

// (a chunk of its own, with its switches: item 106)
const DrummerCard = defineAsyncComponent(() => import('./DrummerCard.vue'));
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
    (e: 'preview-sound', ref: string): void;
    (e: 'played-by', drummer: boolean): void;
}>();

const TUNE = { hideLabel: true, size: 'mini', min: DRUM_RANGES.tune[0], max: DRUM_RANGES.tune[1], step: 1, bipolar: true, useThemeArc: true } as const;
const DECAY = { hideLabel: true, size: 'mini', min: DRUM_RANGES.decay[0], max: DRUM_RANGES.decay[1], step: 0.01, useThemeArc: true } as const;
const LEVEL = { hideLabel: true, size: 'mini', min: DRUM_RANGES.level[0], max: DRUM_RANGES.level[1], step: 0.01, useThemeArc: true } as const;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const tuneText = (t: number) => `${t > 0 ? '+' : ''}${t} st`;

const refs = computed(() => props.drums.slots.map((_, k) => slotSound(props.drums, k)));
// The drummer's three (item 106): the slots it plays, what their knobs turn, and its takes' pictures
const hands = computed(() => props.drums.slots.map((_, k) => (props.drums.drummer.on ? drummerPart(k) : null)));
const knobs = computed(() => props.drums.slots.map((_, k) => knobsOf(props.drums, k)));
const tuneOf = computed(() => hands.value.map((h) => (h == null ? TUNE : { ...TUNE, step: 0.5 })));
const { takes: kitNow, pictures } = useDrumPictures(() => props.drums, () => props.kit, () => props.drummer?.state);
const WORDS = ['KICKS', 'SNARES', 'HATS'];
const readings = computed(() => hands.value.map((h, k) => (h == null ? `${sources.value[k].toUpperCase()} · ${lengths.value[k]}`
    : kitNow.value ? `${props.compact ? '' : 'DRUMMER · '}${PART_TAKES[h].reduce((n, d) => n + (kitNow.value!.drums[d]?.length ?? 0), 0)} ${WORDS[h]}`
        : props.drummer?.state === 'failed' ? `NO DRUMMER: ${sources.value[k].toUpperCase()}` : 'DRUMMER…')));
const sources = computed(() => refs.value.map((r) => (r.startsWith('kit:') ? 'Kit' : r.startsWith('made:') ? 'Synth' : 'Kept')));
const hues = computed(() => refs.value.map((r) => soundHue(r)));
const datas = computed(() => props.drums.slots.map((_, k) => slotData(props.drums, k, props.kit)));
const lengths = computed(() => datas.value.map((d, k) => {
    if (!d) return '…';
    const s = props.drums.slots[k];
    return `${Math.round(drumHitShape(hitSeconds(d), s.tune, s.decay).seconds * 1000)} MS`;
}));

function setSound(k: number, sound: string) {
    const d = props.drums;
    d.slots = d.slots.map((s, j) => (j === k ? { ...s, sound } : s));
}
function step(k: number, by: 1 | -1) {
    setSound(k, stepSound(refs.value[k], projectSounds(props.drums), by));
}

// The list a slot's name opens (the plan's item 29): the kit by kind, a Homemade song's hits (item 90), then the kept sounds; Esc or
// a click elsewhere closes it
const openList = ref<number | null>(null);
const listGroups = computed(() => [
    ...KIT_ROWS.map((r) => ({ kind: r.kind, items: r.ids.map((id) => ({ ref: kitRef(id), name: soundName(kitRef(id), []), hue: soundHue(kitRef(id)) })) })),
    ...(props.drums.made.length ? [{ kind: 'From Synth', items: props.drums.made.map((k) => ({ ref: k.id, name: k.name, hue: soundHue(k.id) })) }] : []),
    ...(props.drums.kept.length ? [{ kind: 'Kept', items: props.drums.kept.map((k) => ({ ref: k.id, name: k.name, hue: soundHue(k.id) })) }] : []),
]);
function choose(k: number, sound: string) {
    setSound(k, sound);
    openList.value = null;
}
// Upwards where below it would be cut off, by the window or a card or page that clips, and no
// taller than the room on its side (item 74, note 13: the 4th slot's list on an iPad ran 39 px
// past the frame's bottom)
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
        let top = 0, bottom = window.innerHeight;
        for (let p = anchor.parentElement; p; p = p.parentElement) {
            if (getComputedStyle(p).overflowY === 'visible') continue;
            const r = p.getBoundingClientRect();
            top = Math.max(top, r.top);
            bottom = Math.min(bottom, r.bottom);
        }
        const a = anchor.getBoundingClientRect(), below = bottom - a.bottom - 8, above = a.top - top - 8;
        if (el.getBoundingClientRect().bottom <= bottom - 4) return;
        listUp.value = above > below;
        listMax.value = Math.max(120, Math.floor(Math.min(260, listUp.value ? above : below)));
    });
});
const closeList = () => { openList.value = null; };
onMounted(() => document.addEventListener('click', closeList));
onBeforeUnmount(() => document.removeEventListener('click', closeList));
// The keyboard: to the slot's own sound, ↑ ↓ through the list, Escape back to the name (useLayer.ts)
useLayer(() => (openList.value == null ? 0 : openList.value + 1), () => listEl.value, closeList, { list: true });

// The pictures START (their drawing: src/lib/drumPicture.ts)
// The pictures END

const used = computed(() => new Set(refs.value));
const KIT_COLS = Math.max(...KIT_ROWS.map((r) => r.ids.length));
const KIT_WIDE = Math.max(...KIT_ROWS.map((r, i) => (i % 2 ? 0 : r.ids.length + (KIT_ROWS[i + 1]?.ids.length ?? 0))));
const kitChips = computed(() => KIT_ROWS.flatMap((r, row) => r.ids.map((id, i) => {
    const ref = kitRef(id);
    return { ref, name: soundName(ref, []), hue: soundHue(ref), used: used.value.has(ref), rowStart: i === 0, pairStart: i === 0 && row % 2 === 0, picture: drumPicture(props.kit?.[id] ?? null, 0, 1, 60) };
})));
const keptChips = computed(() => props.drums.kept.map((k) => ({
    ref: k.id, name: k.name, hue: soundHue(k.id), used: used.value.has(k.id), picture: drumPicture(k, 0, 1, 60),
})));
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
    max-height: 260px;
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

.dsl-opt {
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
    inset: 14px 0 2px;
    width: 100%;
    height: calc(100% - 16px);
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

/* The shelf */
.ds-shelf {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px 14px;
    min-width: 0;
}

.ds-shelf-head {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 4px 10px;
}

.ds-empty {
    grid-column: 1 / -1;
    margin: 0;
    font: 10px/13.5px var(--pt-font);
    color: var(--pt-text-dim, #b9a8d8);
}

.ds-cap {
    display: block;
    margin-bottom: 4px;
    font: 700 10px/10px var(--pt-font);
    letter-spacing: .1em;
    text-transform: uppercase;
    color: var(--pt-text-dim, #b9a8d8);
}

.ds-cap small {
    font-size: 10px;
    font-weight: 400;
    letter-spacing: 0;
    text-transform: none;
}

.ds-chips {
    display: grid;
    grid-template-columns: repeat(var(--kit-cols, 4), minmax(0, 1fr));
    gap: 6px;
}

/* Each kind starts a row of the shelf (KIT_ROWS), so a kind with three leaves a gap */
.ds-chip.row-start {
    grid-column-start: 1;
}

.ds-chipwrap {
    position: relative;
    display: flex;
    min-width: 0;
}

.ds-chip {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    padding: 4px 6px;
    border: 0;
    border-radius: 6px;
    background: var(--pt-inset, rgba(0, 0, 0, .3));
    font: 700 10px var(--pt-font);
    color: var(--pt-text-dim, #b9a8d8);
    cursor: pointer;
    white-space: nowrap;
    overflow: hidden;
}

.ds-chip.used {
    color: hsl(var(--h) 85% 72%);
    box-shadow: inset 0 0 0 1px hsl(var(--h) 80% 60% / .6);
}

.ds-chip svg {
    width: 100%;
    height: 22px;
}

.ds-chip path {
    fill: hsl(var(--h) 85% 62% / .45);
    stroke: hsl(var(--h) 85% 70%);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
}

.ds-x {
    position: absolute;
    right: 2px;
    bottom: 1px;
    width: 18px;
    height: 18px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--pt-text-dim, #b9a8d8);
    font-size: 10px;
    cursor: pointer;
}

.ds-x:hover {
    color: #ff7a8a;
}

@media (max-width: 719.98px) {
    .ds-slots {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

/* From 1200 px (item 83, the page's width): a flat strip under the slots, two kinds of the kit a row,
   the kept sounds beside them, their headings in one line */
@media (min-width: 1200px) {
    .ds-shelf {
        display: grid;
        grid-template-columns: minmax(0, 9fr) minmax(0, 4fr);
        gap: 6px 22px;
        padding: 9px 14px 12px;
    }

    .ds-shelf-head {
        grid-area: 1 / 1;
    }

    .ds-shelf > .ds-group {
        display: contents;
    }

    .ds-shelf > .ds-group > .ds-cap {
        grid-area: 1 / 2;
        align-self: end;
        margin: 0;
    }

    .ds-shelf-head + .ds-group > .ds-cap {
        display: none; /* (the kit is what's under Sounds) */
    }

    .ds-shelf > .ds-group > .ds-chips {
        align-content: start;
    }

    .ds-shelf .ds-kit {
        grid-template-columns: repeat(var(--kit-wide), minmax(0, 1fr));
    }

    .ds-chip.row-start {
        grid-column-start: auto;
    }

    .ds-chip.pair-start {
        grid-column-start: 1;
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

/* A narrow card: SNAP in the screen's bottom corner, under the reading, where a hit has faded */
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
