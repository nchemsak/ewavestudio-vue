<!-- src/components/DrummerCard.vue -->
<!-- The drummer's card (item 106, look A of two mockups; docs/drums.md, "The drummer"), under the
     slots' cards while it plays: a picture of the bar it's playing (the pattern's hits filled, its own
     outlined), its kit (Recorded, Made), a drum solo in the pattern showing (item 113), and
     Busy, Room, Grit and Behind. Its style is the header's stepper. `small` (the Simple view's and the phone's Sound page): a row, with the switch between the
     machine and the drummer in front, and no picture. -->
<template>
    <div v-if="small" class="dm-row" role="group" aria-label="Who plays">
        <PlayedBy small :on="d.on" @set="(on) => emit('played-by', on)" />
        <template v-if="d.on">
            <DrummerKitSwitch :kit="d.kit" :fetching="now.state === 'loading'" @pick="pickKit" />
            <button type="button" class="hw-cap hw-cap-sm hw-led-left dm-solo" :class="{ 'hw-down': !!now.solo }" :aria-pressed="now.solo ? 'true' : 'false'" :title="soloTip" @click="emit('solo')">Drum solo</button>
            <div class="dm-knobs">
                <span v-for="k in KNOBS" :key="k.key" class="dm-k"><Knob v-model="d[k.key]" v-bind="k.turn" hide-label size="mini" :label="k.name" :value-text="k.text(d[k.key])" /><i>{{ k.name }}</i></span>
            </div>
        </template>
    </div>
    <div v-else class="pt-card dm" role="group" aria-label="Drummer">
        <MachinePicture machine="drums" class="dm-pic" aria-hidden="true" />
        <div class="dm-main">
            <div class="dm-head">
                <h3 class="pt-title">Drummer</h3>
                <span class="dm-note" role="status">{{ note }}<span v-if="now.state === 'loading'" class="visually-hidden">. Fetching its drums</span></span>
                <button type="button" class="hw-cap hw-cap-sm hw-led-left dm-solo" :class="{ 'hw-down': !!now.solo }" :aria-pressed="now.solo ? 'true' : 'false'" :title="soloTip" @click="emit('solo')">Drum solo</button>
                <DrummerKitSwitch :kit="d.kit" :fetching="now.state === 'loading'" @pick="pickKit" />
            </div>
            <div class="dm-screen" role="img" :aria-label="`What the drummer plays: ${added} of its own hits in this bar`" :title="`This bar as it's played: ${now.solo ? 'the solo, all the drummer\'s own' : 'your pads filled, the drummer\'s own hits outlined'}`">
                <svg viewBox="0 0 640 72" preserveAspectRatio="none" aria-hidden="true">
                    <rect v-if="now.step >= 0" class="dm-at" :x="now.step * 40" y="0" width="40" height="72" />
                    <template v-for="(row, r) in rows" :key="r">
                        <rect v-for="i in 16" :key="`d${i}`" class="dm-dot" :x="i * 40 - 22" :y="row.y - 1" width="4" height="2" />
                        <rect v-for="(h, i) in row.hits" :key="i" :class="{ added: h.added }" :style="{ '--h': row.hue }" :x="h.x" :y="row.y - h.h / 2" :width="h.w" :height="h.h" rx="3" />
                    </template>
                </svg>
                <span v-for="(row, r) in rows" :key="r" class="dm-name" :style="{ top: `${(row.y / 72) * 100}%` }" aria-hidden="true">{{ row.name }}</span>
            </div>
        </div>
        <!-- Written out: MIDI learn's ids must each be on one knob in the source. Always there, so they can be linked;
             they rest while the machine plays -->
        <div class="dm-knobs">
            <span class="dm-k" title="Busy: how much it adds between your hits"><Knob midi-id="drums.busy" v-model="d.busy" :disabled="!d.on" v-bind="KNOBS[0].turn" hide-label size="small" label="Busy" :value-text="pct(d.busy)" /><i>Busy</i><b>{{ pct(d.busy) }}</b></span>
            <span class="dm-k" title="Room: how much of the room is heard round the drums"><Knob midi-id="drums.room" v-model="d.room" :disabled="!d.on" v-bind="KNOBS[1].turn" hide-label size="small" label="Room" :value-text="pct(d.room)" /><i>Room</i><b>{{ pct(d.room) }}</b></span>
            <span class="dm-k" title="Grit: driven, like a break off a record"><Knob midi-id="drums.grit" v-model="d.grit" :disabled="!d.on" v-bind="KNOBS[2].turn" hide-label size="small" label="Grit" :value-text="pct(d.grit)" /><i>Grit</i><b>{{ pct(d.grit) }}</b></span>
            <span class="dm-k" title="Behind: how late the snare comes, for a lazy feel (below 0: early, for a pushing one)"><Knob midi-id="drums.behind" v-model="d.behind" :disabled="!d.on" v-bind="KNOBS[3].turn" hide-label size="small" label="Behind" :value-text="ms(d.behind)" /><i>Behind</i><b>{{ ms(d.behind) }}</b></span>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue';
import Knob from './Knob.vue';
import MachinePicture from './MachinePicture.vue';
import PlayedBy from './PlayedBy.vue';
import DrummerKitSwitch from './DrummerKitSwitch.vue';
import type { DrummerNow } from './drummerNow';
import { count } from '../lib/analytics';
import { DRUMMER_RANGES, type DrummerKit } from '../lib/machines/drummer';
import type { Drums } from '../lib/machines/drums';

const props = defineProps<{ drums: Drums; now: DrummerNow; hues: number[]; small?: boolean }>();
const emit = defineEmits<{ 'played-by': [drummer: boolean]; solo: [] }>();
const d = computed(() => props.drums.drummer);

const pct = (v: number) => `${Math.round(v * 100)}%`, ms = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v)} ms`;
const turn = (k: 'busy' | 'room' | 'grit' | 'behind') => ({ min: DRUMMER_RANGES[k][0], max: DRUMMER_RANGES[k][1], step: k === 'behind' ? 1 : 0.01, useThemeArc: true, ...(k === 'behind' ? { detents: [0] } : {}) });
const KNOBS = [
    { key: 'busy', name: 'Busy', turn: turn('busy'), text: pct }, { key: 'room', name: 'Room', turn: turn('room'), text: pct },
    { key: 'grit', name: 'Grit', turn: turn('grit'), text: pct }, { key: 'behind', name: 'Behind', turn: turn('behind'), text: ms },
] as const;
function pickKit(kit: DrummerKit) {
    if (kit === d.value.kit) return;
    d.value.kit = kit;
    count('tool/drummer_kit');
}
const note = computed(() => (props.now.state === 'failed' ? 'No drums without internet: the machine plays for now' : props.now.solo ? 'Four bars of solo' : 'Your beat, plus fills'));
// A drum solo in the pattern showing (item 113): which one, DrumSequencer says
const soloTip = computed(() => (props.now.solo ? 'Drum solo: this pattern is one, in place of its beat. Press for the beat again' : 'Drum solo: four bars of one in this pattern, in place of its beat'));

// The bar as it's played START
const code = shallowRef<typeof import('../audio/drummer') | null>(null);
watch(() => d.value.on && !props.small, async (on) => { if (on && !code.value) code.value = await import('../audio/drummer').catch(() => null); }, { immediate: true });
const hits = computed(() => (code.value && d.value.on && !props.small ? code.value.drummerBar(props.drums.rows, props.drums.slots.map((s) => s.muted), props.drums.rows[0]?.steps.length ?? 16,
    0, 15 / props.now.tempo, props.now.swing, props.now.bar, d.value, props.now.phrase, props.now.solo) : []));
const ROWS = [{ name: 'Kick', y: 13, slot: 0, drums: ['kick'] }, { name: 'Snare', y: 36, slot: 1, drums: ['snare', 'rimshot', 'tom', 'hitom'] }, { name: 'Hats', y: 59, slot: 3, drums: ['closed', 'half', 'open', 'ride'] }];
const rows = computed(() => ROWS.map((r) => ({
    name: r.name, y: r.y, hue: props.hues[r.slot] ?? 0,
    hits: hits.value.filter((h) => r.drums.includes(h.drum)).map((h) => {
        const half = h.step % 1 > 0, w = (half ? 8 : h.added ? 20 : 30), tall = 6 + 12 * Math.sqrt(h.vel);
        return { added: h.added, w, h: tall, x: Math.min(638 - w, h.step * 40 + 20 - w / 2) }; // (one after the last step, whole)
    }),
})));
const added = computed(() => hits.value.filter((h) => h.added).length);
// The bar as it's played END
</script>

<style scoped>
.dm {
    display: grid;
    grid-template-columns: 104px minmax(0, 1fr) auto;
    align-items: center;
    gap: 18px;
    padding: 10px 14px;
    min-width: 0;
}

.dm-pic {
    width: 104px;
    height: 104px;
}

.dm-main {
    min-width: 0;
    display: grid;
    gap: 7px;
}

.dm-head {
    display: flex;
    align-items: center;
    gap: 12px;
}

.dm-head .pt-title { margin: 0; }

.dm-note {
    flex: 1;
    min-width: 0;
    font: 400 10.5px/13px var(--pt-font);
    color: var(--pt-muted);
}

.dm-solo {
    flex: none;
    padding: 6px 10px;
    font: 700 11px/12px var(--pt-font);
    white-space: nowrap;
}

.dm-screen {
    position: relative;
    height: 84px;
    padding-left: 52px;
    border-radius: 6px;
    background: var(--sp-bg, #0c1118);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .07), inset 0 2px 10px rgba(0, 0, 0, .6);
    overflow: hidden;
}

.theme-synthwave .dm-screen { --sp-bg: #2a0f52; }
.theme-analog .dm-screen { --sp-bg: #160f05; --sp-ink: #ffcf8a; }

.dm-screen svg {
    display: block;
    width: 100%;
    height: 100%;
}

.dm-screen rect {
    fill: hsl(var(--h) 85% 62%);
}

.dm-screen rect.added {
    fill: none;
    stroke: hsl(var(--h) 85% 68%);
    stroke-width: 1.5;
    vector-effect: non-scaling-stroke;
}

.dm-screen .dm-dot { fill: var(--sp-ink, #cfe0ff); opacity: .22; }
.dm-screen .dm-at { fill: var(--sp-ink, #cfe0ff); opacity: .12; }

.dm-name {
    position: absolute;
    left: 9px;
    transform: translateY(-50%);
    font: 700 10px/10px var(--pt-font);
    letter-spacing: .04em;
    text-transform: uppercase;
    color: var(--sp-ink, #cfe0ff);
}

.dm-knobs {
    display: flex;
    gap: 6px;
}

.dm-k {
    display: grid;
    justify-items: center;
    min-width: 58px;
    gap: 1px;
}

.dm-k i,
.dm-k b {
    font: 700 10.5px/12px var(--pt-font);
    color: var(--pt-muted);
}

.dm-k b { font-weight: 400; color: var(--pt-text); }

/* A phone held up: the knobs under the screen, and no picture */
@media (max-width: 699.98px) {
    .dm { grid-template-columns: minmax(0, 1fr); gap: 8px; }
    .dm-pic { display: none; }
    .dm-knobs { justify-content: space-evenly; }
    .dm-head { flex-wrap: wrap; }
}

/* The small views' row */
.dm-row {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
}

.dm-row .dm-knobs { margin-left: auto; }
.dm-row .dm-k { min-width: 48px; }

/* A small phone: closer together; under 655 px there's no room for the solo's key (a pad changed ends one) */
@media (max-width: 699.98px) {
    .dm-row { gap: 8px; }
    .dm-row .dm-k { min-width: 44px; }
}

@media (max-width: 654.98px) {
    .dm-row .dm-solo { display: none; }
}
</style>
