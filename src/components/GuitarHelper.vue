<!-- src/components/GuitarHelper.vue -->
<!-- The guitar helper (item 98; docs/guitar.md): the chord of what's playing and the one after it, big
     enough to read with a guitar in both hands, and where the fingers go (GuitarNeck.vue; look B of
     three mockups). It follows the song or the loop by itself (src/lib/guitarSong.ts). Off until it's
     turned on in the settings (useGuitar.ts); then a little guitar in the top bar opens it over the app.
     Its switches: the chords or the notes to solo with; the capo, only where one makes the song easier;
     which hand. Along the foot Play, and the song's parts by their chords, each a jump. -->
<template>
    <Teleport to="body">
        <div v-if="open" class="gh" :class="{ 'gh-over': !small }">
            <div class="gh-scrim" @click="emit('close')"></div>
            <section ref="sheet" class="gh-sheet" role="dialog" aria-modal="true" aria-label="Guitar helper" tabindex="-1">
                <div class="gh-in">
                    <header class="gh-head">
                        <b class="gh-title"><GuitarIcon /><span>Guitar</span></b>
                        <div v-for="g in switches" :key="g.label" class="gh-sw" role="radiogroup" :aria-label="g.label" @keydown="onKey($event, g)">
                            <button v-for="(o, i) in g.options" :key="o" type="button" role="radio" class="hw-cap hw-led-mini gh-key" :class="{ 'hw-down': g.at === i }"
                                :aria-checked="g.at === i ? 'true' : 'false'" :tabindex="g.at === i ? 0 : -1" :title="g.tips[i]" @click="g.pick(i)">{{ o }}</button>
                        </div>
                        <button type="button" class="hw-cap gh-x" aria-label="Close" @click="emit('close')">✕</button>
                    </header>

                    <div class="gh-main" :class="{ solo }">
                        <div class="gh-now">
                            <ChordName class="gh-name" :name="now.name" /><span class="gh-words">{{ now.words }}</span>
                        </div>
                        <div class="gh-lamps" aria-hidden="true"><i v-for="i in place.lamps" :key="i" :class="{ lit: i > place.lamps - place.lit, bar: i % 4 === 1 && i > 1 }"></i></div>
                        <div class="gh-next" :class="{ soon }">
                            <template v-if="next"><span class="gh-words">Next</span><ChordName class="gh-name" :name="next.name" /><span class="gh-words">{{ next.words }}</span></template>
                            <span v-else class="gh-words">It stays on this chord</span>
                        </div>
                        <GuitarNeck class="gh-neck" :shape="now.shape" :next="next?.shape ?? null" :soon="soon" :solo="solo" :notes="notes" :names="names"
                            :to="frets" :capo="capo" :left="guitar.left" :name="now.name" />
                    </div>

                    <footer class="gh-foot">
                        <button type="button" class="gh-play" :class="{ playing }" :aria-label="playing ? 'Stop' : 'Play'" @click="emit('play')">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="playing ? 'M6 6h12v12H6z' : 'M7 4l13 8-13 8z'" /></svg></button>
                        <!-- The song's parts (or Drift's bars, while the pattern loops), by their chords -->
                        <div class="gh-strip" :role="inSong ? 'toolbar' : undefined" :aria-label="inSong ? 'Jump in the song' : undefined" @keydown="onStripKey">
                            <component :is="inSong ? 'button' : 'span'" v-for="p in parts" :key="p.cell" :type="inSong ? 'button' : undefined" class="gh-part"
                                :class="{ now: p === partNow, ask: p.cell === clock.jump.value }" :style="{ flexGrow: p.bars }"
                                :tabindex="inSong ? (p === partNow ? 0 : -1) : undefined" :aria-pressed="inSong ? (p.cell === clock.jump.value ? 'true' : 'false') : undefined"
                                :aria-label="inSong ? `Jump to bar ${p.bar + 1}, ${p.name}` : undefined" :title="inSong ? `Jump to bar ${p.bar + 1}` : undefined"
                                @click="inSong && emit('jump', p.cell)"><i v-if="p === partNow" :style="{ width: `${(((bar - p.bar) * 4 + beat + (playing ? 1 : 0)) / (p.bars * 4)) * 100}%` }"></i><span :data-n="p.name.length"><ChordName :name="p.name" /></span></component>
                        </div>
                    </footer>
                </div>
            </section>
        </div>
    </Teleport>
</template>

<script setup lang="ts">
import { computed, h, nextTick, onBeforeUnmount, ref, watch, type FunctionalComponent, type Ref } from 'vue';
import { plateSpelling } from '../audio/drift';
import { arrowTo } from '../lib/press';
import { count } from '../lib/analytics';
import { SCALES, keyPrefersFlats, type KeyScale } from '../lib/melody/theory';
import { chordNotes, chordOf, playedChord, soloNotes, type PlayedChord } from '../lib/guitar';
import { guitarBars, heardNotes, rootPc, songCapo, songPlace, type HeardPattern } from '../lib/guitarSong';
import { bassOf, chainBarSlots, chainCells, rhythmOf } from '../lib/patterns/slots';
import type { ProjectState } from '../lib/project/snapshot';
import { guitar, setGuitar } from '../composables/useGuitar';
import { useLayer } from '../composables/useLayer';
import GuitarIcon from './GuitarIcon.vue';
import GuitarNeck from './GuitarNeck.vue';

const props = defineProps<{
    open: boolean;
    small: boolean;       // the Simple view and phone mode: the whole screen
    playing: boolean;
    song: ProjectState;   // the project's settings (refs)
    clock: {              // where the song is
        step: Ref<number>; songBar: Ref<number>; driftBar: Ref<number>;
        jump: Ref<number | null>;  // the cell a jump asked for goes to
    };
}>();
const emit = defineEmits<{ close: []; play: []; jump: [cell: number] }>();

// A chord's name: its letter large, ♯ and ♭ raised beside it, the rest smaller
const ChordName: FunctionalComponent<{ name: string }> = ({ name }) => {
    const [, letter = name, sign = '', rest = ''] = /^([A-G])([#b]?)(.*)$/.exec(name) ?? [];
    return h('b', { class: 'gh-chord' }, [letter, sign && h('span', { class: 'gh-sign' }, sign === '#' ? '♯' : '♭'), rest && h('span', { class: 'gh-kind' }, rest.replace('b', '♭'))]);
};
ChordName.props = ['name'];

// What plays START
// (the pattern showing is the lanes as they're edited; the others are in their slots)
const scale = computed(() => props.song.melody.keyScale as KeyScale);
const patterns = computed((): HeardPattern[] => {
    const { slots, current, songParts } = props.song.patterns, synth = props.song.instruments.value[0], bass = props.song.bass.lane;
    return slots.value.map((slot, i) => {
        const s = (i === current.value ? synth : rhythmOf(slot)) as Parameters<typeof heardNotes>[0] | undefined, b = i === current.value ? bass : bassOf(slot);
        return {
            part: songParts.value[i] ?? null,
            notes: [...(s && !synth?.muted ? heardNotes(s) : []), ...(b && !bass.muted ? heardNotes(b, true) : [])],
        };
    });
});
const drift = computed(() => (props.song.drift.muted ? null : props.song.drift));
const songSlots = computed(() => chainBarSlots(props.song.patterns.chain.value, props.song.patterns.repeats.value));
const inSong = computed(() => props.song.patterns.chainOn.value && songSlots.value.length > 0);
// Drift's own bars go on across the song's where it doesn't follow the patterns: from which one
const shift = computed(() => (props.playing && props.clock.songBar.value >= 0 ? props.clock.driftBar.value - props.clock.songBar.value : 0));
const barsOf = (song: number[] | null) => guitarBars({
    root: props.song.melody.keyRoot, scale: scale.value, patterns: patterns.value, drift: drift.value, song, showing: props.song.patterns.current.value, shift: shift.value,
});
const songBars = computed(() => (songSlots.value.length ? barsOf(songSlots.value) : []));
const loopBars = computed(() => barsOf(null));
const bars = computed(() => (inSong.value ? songBars.value : loopBars.value));

// The song's parts: its cells, or the loop's bars
type Part = { cell: number; bar: number; bars: number; name: string };
const parts = computed((): Part[] => {
    const called = (bar: number) => played(bars.value[bar]!.name).name;
    if (!inSong.value) return bars.value.map((_, bar) => ({ cell: bar, bar, bars: 1, name: called(bar) }));
    let at = 0;
    return chainCells(props.song.patterns.chain.value).map((cell) => {
        const n = props.song.patterns.repeats.value[cell] ?? 1, part = { cell, bar: at, bars: n, name: called(at) };
        at += n;
        return part;
    });
});
// Where it is: playing, the bar and beat heard; stopped, where Play starts
const bar = computed(() => {
    const at = inSong.value ? (props.playing ? props.clock.songBar.value : parts.value.find((p) => p.cell === props.clock.jump.value)?.bar ?? 0)
        : props.playing ? props.clock.driftBar.value : 0;
    return Math.min(Math.max(0, at), bars.value.length - 1);
});
const beat = computed(() => (props.playing ? Math.floor(Math.max(0, props.clock.step.value) / 4) : 0));
const partNow = computed(() => parts.value.find((p) => bar.value < p.bar + p.bars));
const place = computed(() => songPlace(bars.value, bar.value, beat.value, (name) => played(name).name));
const soon = computed(() => !!place.value.next && place.value.lit <= 4);
// What plays END

// What's shown START
const solo = ref(false);
// The capo's fret, where one makes the song (or the loop) easier, and whether it's used
const best = computed(() => songCapo([...songBars.value, ...loopBars.value]));
const capo = computed(() => (guitar.capo ? best.value : 0));
// Soloing, the names are the sound's own: so are the notes on the neck
function played(name: string): PlayedChord {
    const p = playedChord(name, solo.value ? 0 : capo.value) ?? playedChord('Am')!;
    return solo.value ? { ...p, name, words: '' } : p;
}
const now = computed(() => played(place.value.now.name));
const next = computed(() => (place.value.next ? played(place.value.next.name) : null));
// As many frets as the furthest of all its chords needs, so the neck keeps still
const frets = computed(() => (solo.value ? 12 : Math.max(4, ...bars.value.flatMap((b) => played(b.name).shape.frets.map((f) => f ?? 0)))));
const notes = computed(() => {
    const at = place.value.now, c = chordOf(at.name);
    return soloNotes(rootPc(at.root), scale.value, c ? chordNotes(c) : [], 12).filter((n) => n.fret >= capo.value);
});
const names = computed(() => {
    const root = place.value.now.root, steps: readonly number[] = SCALES[scale.value as keyof typeof SCALES] ?? SCALES.major;
    return plateSpelling(steps.map((s) => rootPc(root) + s), keyPrefersFlats(root) ? 'flat' : 'sharp');
});

type Switch = { label: string; options: string[]; tips: string[]; at: number; pick: (i: number) => void };
const switches = computed((): Switch[] => [
    { label: 'Show', options: ['Chords', 'Solo'], tips: ['Where the fingers go', 'Every note that fits, the chord’s the largest'], at: solo.value ? 1 : 0,
        pick: (i) => { solo.value = i === 1; if (i) count('guitar/solo'); } },
    ...(best.value ? [{ label: 'Capo', options: ['No capo', `Capo ${best.value}`], tips: ['Without a capo', `With a capo on fret ${best.value} the chords are easier`],
        at: guitar.capo ? 1 : 0, pick: (i: number) => setGuitar({ capo: i === 1 }) }] : []),
    { label: 'Hand', options: ['Righty', 'Lefty'], tips: ['A right-handed guitar', 'A left-handed guitar'], at: guitar.left ? 1 : 0, pick: (i) => setGuitar({ left: i === 1 }) },
]);
// What's shown END

// The keyboard START
const sheet = ref<HTMLElement | null>(null);
useLayer(() => props.open, () => sheet.value, () => emit('close'));
const focusAt = (box: HTMLElement, selector: string, i: number) => nextTick(() => box.querySelectorAll<HTMLElement>(selector)[i]?.focus());
function onKey(e: KeyboardEvent, g: Switch) {
    const to = arrowTo(e, g.at, 0, 1);
    if (to == null) return;
    e.preventDefault();
    g.pick(to);
    focusAt(e.currentTarget as HTMLElement, 'button', to);
}
function onStripKey(e: KeyboardEvent) {
    if (!inSong.value) return;
    const box = e.currentTarget as HTMLElement, i = [...box.querySelectorAll('button')].indexOf((e.target as HTMLElement).closest('button')!);
    const to = i < 0 ? null : arrowTo(e, i, 0, parts.value.length - 1);
    if (to == null) return;
    e.preventDefault();
    focusAt(box, 'button', to);
}
// The keyboard END

// The screen stays on while it's open: both hands are on the guitar (a tablet sleeps after two minutes)
let awake: { release: () => Promise<void> } | null = null;
async function keepAwake() {
    if (!props.open) { awake?.release().catch(() => {}); awake = null; return; }
    if (document.visibilityState !== 'visible') return;
    try {
        const lock = await (navigator as any).wakeLock?.request('screen');
        if (!lock) return;
        awake?.release().catch(() => {});
        awake = lock;
        if (!props.open) keepAwake(); // (closed meanwhile)
    } catch { /* a low battery, or a browser without it: it sleeps as it always did */ }
}
watch(() => props.open, (on) => { if (on) count('guitar/open'); keepAwake(); }, { immediate: true });
document.addEventListener('visibilitychange', keepAwake); // (the browser lets it go with the page out of sight)
onBeforeUnmount(() => { document.removeEventListener('visibilitychange', keepAwake); awake?.release().catch(() => {}); });
</script>

<style scoped>
.gh { position: fixed; inset: 0; z-index: 1190; display: grid; place-items: stretch; --gh-on: #0f1a13; }
.theme-sunrise .gh { --gh-on: #fff; }
.gh-scrim { position: absolute; inset: 0; background: rgb(8 4 16 / .6); }
/* The Full view's: nearly the whole window, the app behind it */
.gh-over { padding: 3vmin; }
.gh-sheet { position: relative; container-type: size; overflow: hidden; color: var(--pt-text); background: var(--pt-panel); }
.gh-over .gh-sheet { border: 1px solid var(--pt-hairline); border-radius: 16px; box-shadow: 0 18px 50px rgb(0 0 0 / .5); }
.gh-in { position: absolute; inset: 0; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; gap: 2cqh; padding: max(8px, 2.4cqmin) max(10px, 2.8cqmin); }

.gh-head { display: flex; align-items: center; gap: max(8px, 1.4cqw); }
.gh-title { display: flex; align-items: center; gap: 6px; margin-right: auto; font-size: clamp(13px, 1.6cqw, 22px); }
.gh-sw { display: flex; gap: 4px; }
.gh-key { padding: 0 max(8px, 1cqw); height: clamp(32px, 5cqh, 46px); font: 600 clamp(12px, 1.3cqw, 17px)/1 var(--pt-font); white-space: nowrap; }
.gh-key.hw-down { color: var(--hw-led); }
.gh-x { width: clamp(32px, 5cqh, 46px); height: clamp(32px, 5cqh, 46px); padding: 0; font: 600 15px/1 var(--pt-font); }

.gh-main { min-height: 0; display: grid; grid-template: minmax(0, 5fr) minmax(0, 6fr) / minmax(0, 1fr) auto minmax(0, 1fr); gap: 2cqh 2cqw; align-items: center; }
.gh-main.solo { grid-template-rows: minmax(0, 4fr) minmax(0, 7fr); }
.gh-now, .gh-next { display: grid; justify-items: start; align-content: center; gap: 1.2cqh; min-width: 0; min-height: 0; }
.gh-next { justify-items: end; text-align: right; }
.gh-words { min-height: 1.2em; font-size: clamp(11px, 1.7cqw, 24px); line-height: 1.2; color: var(--pt-muted); }
.gh-chord { font-weight: 800; line-height: .86; letter-spacing: -.03em; white-space: nowrap; }
.gh-main .gh-name { font-size: min(13cqw, 32cqh); color: var(--hw-led); }
.gh-main.solo .gh-name { font-size: min(12cqw, 25cqh); }
.gh-main .gh-next .gh-name { font-size: min(8cqw, 19cqh); color: var(--pt-muted); }
.gh-main.solo .gh-next .gh-name { font-size: min(7cqw, 15cqh); }
.gh-main .gh-next.soon .gh-name { color: var(--pt-text); }
:deep(.gh-kind) { margin-left: .04em; font-size: .52em; letter-spacing: 0; }
:deep(.gh-sign) { margin: 0 -.08em 0 -.1em; font-size: .6em; letter-spacing: 0; vertical-align: .32em; }
.gh-lamps { display: flex; flex-wrap: wrap; justify-content: center; gap: max(4px, .7cqw); }
.gh-lamps i { width: clamp(8px, 1.6cqw, 22px); aspect-ratio: 1; border-radius: 50%; background: var(--hw-led-off); }
.gh-lamps i.lit { background: var(--hw-led); }
.gh-lamps i.bar { margin-left: max(6px, 1.2cqw); }
.gh-neck { grid-column: 1 / -1; }

.gh-foot { display: flex; align-items: stretch; gap: max(8px, 1.4cqw); height: clamp(36px, 7cqh, 60px); }
.gh-play { flex: none; aspect-ratio: 1.4; padding: 0; border: 0; border-radius: 10px; color: var(--gh-on); background: var(--hw-led); cursor: pointer; }
.gh-play.playing { box-shadow: 0 0 18px color-mix(in oklab, var(--hw-led) 45%, transparent); }
.gh-play svg { display: block; width: 50%; margin: auto; fill: currentColor; }
.gh-play:focus-visible, .gh-part:focus-visible { outline: 2px solid var(--pt-ring); outline-offset: 2px; }
.gh-strip { flex: 1; min-width: 0; display: flex; gap: 2px; }
.gh-part { position: relative; flex: 1 1 0; min-width: 0; container-type: inline-size; overflow: hidden; padding: 0; border: 0; border-radius: 6px; color: var(--pt-muted); background: var(--pt-inset); font: 600 clamp(12px, 2.4cqh, 18px)/1 var(--pt-font); }
button.gh-part { cursor: pointer; }
.gh-part > span { position: absolute; inset: 0; display: grid; place-items: center; }
.gh-part i { position: absolute; inset: 0 auto 0 0; background: color-mix(in oklab, var(--hw-led) 34%, transparent); }
.gh-part.now { color: var(--pt-text); box-shadow: inset 0 0 0 1.5px var(--hw-led); }
.gh-part.ask { color: var(--pt-text); box-shadow: inset 0 0 0 2px var(--pt-text); }
.gh-part :deep(.gh-kind), .gh-part :deep(.gh-sign) { font-size: .86em; }
/* A part too short for its chord's name: the bar alone */
@container (max-width: 20px) { .gh-part > span > * { display: none; } }
@container (max-width: 34px) { .gh-part > span:not([data-n='1'], [data-n='2']) > * { display: none; } }
@container (max-width: 50px) { .gh-part > span:is([data-n='5'], [data-n='6'], [data-n='7']) > * { display: none; } }
/* Upright (a tablet): the letters larger, the lamps under them, the neck as wide as the screen */
@container (max-aspect-ratio: 1/1) {
    .gh-main, .gh-main.solo { grid-template: auto auto auto / minmax(0, 1fr) minmax(0, 1fr); align-content: space-evenly; }
    .gh-main .gh-name, .gh-main.solo .gh-name { font-size: 19cqw; }
    .gh-main .gh-next .gh-name, .gh-main.solo .gh-next .gh-name { font-size: 13cqw; }
    .gh-lamps { grid-area: 2 / 1 / 3 / -1; }
    .gh-neck { height: 41cqw; }
}

/* The narrowest phones: the icon says it */
@container (max-width: 620px) { .gh-title span { display: none; } }

@media (forced-colors: active) {
    .gh-lamps i { border: 1px solid CanvasText; }
    .gh-lamps i.lit { forced-color-adjust: none; background: Highlight; }
    .gh-part.now { outline: 2px solid Highlight; outline-offset: -2px; }
}
</style>
