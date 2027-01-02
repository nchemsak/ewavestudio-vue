<!-- src/components/GuitarHelper.vue -->
<!-- The guitar helper (item 98; docs/guitar.md): the chord of what's playing and the one after it, big
     enough to read with a guitar in both hands, and where the fingers go (GuitarNeck.vue; look B of
     three mockups). It follows the song or the loop by itself (src/lib/guitarSong.ts). Off until it's
     turned on in the settings (useGuitar.ts); then a little guitar in the top bar opens it.
     In the Full view a small window over the app (item 116, look A of two; a strip along the foot before it,
     which moved the page): dragged by its top edge, pulled larger by its corner, and opened where it was
     left (floatingWindow.ts). The app behind it stays as it is and works, so it's no layer. The Simple view's
     is the same window, smaller, with a place of its own (item 119: it was the whole screen, "too large").
     In phone mode the whole screen, with Play and the song's parts by their chords, each a jump, along its foot.
     Its switch: the chords, or Play along, five notes in one place that always fit. Behind "⋯" what's set
     once: the capo, only where one makes the song easier, and which hand. -->
<template>
    <!-- (in the Simple view under its menu and its sheets; a drag of the window is no swipe to another page) -->
    <Teleport :to="simple ? '.phone-layout' : 'body'">
        <div v-if="open" class="gh" :class="small ? 'gh-full' : ['gh-win', { simple }]" @pointerdown.stop :style="small ? undefined : { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` }">
            <section ref="sheet" class="gh-sheet" role="dialog" :aria-modal="small ? 'true' : undefined" aria-label="Guitar helper" tabindex="-1" @keydown.esc="onEsc">
                <button v-if="!small" type="button" class="gh-grip" aria-label="Move the guitar helper: drag it, or the arrow keys" title="Drag to move it"
                    @pointerdown="grab($event, false)" @keydown="nudge($event, false)"></button>
                <div class="gh-in" :class="{ along }">
                    <header class="gh-head">
                        <b class="gh-title"><GuitarIcon v-if="small" /><span>{{ where || (small ? 'Guitar' : '') }}</span></b>
                        <KeySwitch :g="SHOW" />
                        <div ref="moreBox" class="gh-more">
                            <button type="button" class="hw-cap gh-key gh-dots" :class="{ 'hw-down': more }" aria-label="Guitar settings" title="The capo, and which hand" :aria-expanded="more ? 'true' : 'false'"
                                @click="more = !more">⋯</button>
                            <div v-if="more" ref="moreSheet" class="gh-set" role="group" aria-label="Guitar settings" tabindex="-1">
                                <KeySwitch v-for="g in settings" :key="g.label" :g="g" />
                            </div>
                        </div>
                        <button type="button" class="hw-cap gh-x" aria-label="Close" @click="emit('close')">✕</button>
                    </header>

                    <div class="gh-now"><ChordName class="gh-name" :name="now.name" /></div>
                    <div v-if="small" class="gh-lamps" aria-hidden="true"><i v-for="i in place.lamps" :key="i" :class="{ lit: i > place.lamps - place.lit, bar: i % 4 === 1 && i > 1 }"></i></div>
                    <p v-if="along" class="gh-tip">Every dot fits. <b>Green</b> fits best right now.</p>
                    <div v-else class="gh-next" :class="{ soon }">
                        <template v-if="next"><span class="gh-words">Next</span><ChordName class="gh-name" :name="next.name" /></template>
                        <span v-else class="gh-words">It stays on this chord</span>
                    </div>
                    <GuitarNeck class="gh-neck" :shape="now.shape" :next="next?.shape ?? null" :soon="soon" :hand="hand" :names="names"
                        :to="frets" :capo="capo" :left="guitar.left" :name="now.name" />

                    <footer v-if="small" class="gh-foot">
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
                <button v-if="!small" type="button" class="gh-size" aria-label="The guitar helper's size: drag its corner, or the arrow keys" title="Drag to make it larger or smaller"
                    @pointerdown="grab($event, true)" @keydown="nudge($event, true)"></button>
            </section>
        </div>
    </Teleport>
</template>

<script setup lang="ts">
import { computed, h, nextTick, onBeforeUnmount, onMounted, ref, watch, type FunctionalComponent, type Ref } from 'vue';
import { plateSpelling } from '../audio/drift';
import { arrowTo } from '../lib/press';
import { count } from '../lib/analytics';
import { SCALES, keyPrefersFlats, type KeyScale } from '../lib/melody/theory';
import { chordNotes, chordOf, handPlace, playedChord, type PlayedChord } from '../lib/guitar';
import { guitarBars, heardNotes, rootPc, songCapo, songPlace, type HeardPattern } from '../lib/guitarSong';
import { EDGE, dragBox, fitBox, readBox, type Box } from '../lib/floatingWindow';
import { remember, remembered } from '../lib/storage/namespace';
import { bassOf, chainBarSlots, chainCells, rhythmOf } from '../lib/patterns/slots';
import type { ProjectState } from '../lib/project/snapshot';
import { guitar, setGuitar } from '../composables/useGuitar';
import { useLayer } from '../composables/useLayer';
import GuitarIcon from './GuitarIcon.vue';
import GuitarNeck from './GuitarNeck.vue';
import { pageFloor } from '../lib/pageFloor';

const props = defineProps<{
    open: boolean;
    small: boolean;       // phone mode: the whole screen, not a window
    simple?: boolean;     // the Simple view: its window has a place of its own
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

// A switch: two keys, the chosen one lit, one Tab stop
type Switch = { label: string; options: string[]; tips: string[]; at: number; pick: (i: number) => void };
const KeySwitch: FunctionalComponent<{ g: Switch }> = ({ g }) => h('div', { class: 'gh-sw', role: 'radiogroup', 'aria-label': g.label, onKeydown: (e: KeyboardEvent) => onKey(e, g) },
    g.options.map((o, i) => h('button', {
        key: o, type: 'button', role: 'radio', class: ['hw-cap hw-led-mini gh-key', { 'hw-down': g.at === i }],
        'aria-checked': g.at === i ? 'true' : 'false', tabindex: g.at === i ? 0 : -1, title: g.tips[i], onClick: () => g.pick(i),
    }, o)));
KeySwitch.props = ['g'];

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
const along = ref(false); // Play along (Solo until item 111), not Chords
// The capo's fret, where one makes the song (or the loop) easier, and whether it's used
const best = computed(() => songCapo([...songBars.value, ...loopBars.value]));
const capo = computed(() => (guitar.withCapo ? best.value : 0));
// Playing along, a chord is called what it sounds as: no fingers are on it
function played(name: string): PlayedChord {
    const p = playedChord(name, along.value ? 0 : capo.value) ?? playedChord('Am')!;
    return along.value ? { ...p, name } : p;
}
const now = computed(() => played(place.value.now.name));
const next = computed(() => (place.value.next ? played(place.value.next.name) : null));
// As many frets as the furthest of all its chords needs, so the neck keeps still
const frets = computed(() => Math.max(4, ...bars.value.flatMap((b) => played(b.name).shape.frets.map((f) => f ?? 0))));
const hand = computed(() => {
    if (!along.value) return null;
    const at = place.value.now, c = chordOf(at.name);
    return handPlace(rootPc(at.root), scale.value, c ? chordNotes(c) : [], capo.value);
});
const where = computed(() => (hand.value ? `Frets ${hand.value.from} to ${hand.value.to}` : capo.value ? `Capo on fret ${capo.value}` : ''));
const names = computed(() => {
    const root = place.value.now.root, steps: readonly number[] = SCALES[scale.value as keyof typeof SCALES] ?? SCALES.major;
    return plateSpelling(steps.map((s) => rootPc(root) + s), keyPrefersFlats(root) ? 'flat' : 'sharp');
});

const SHOW = computed((): Switch => ({
    label: 'Show', options: ['Chords', 'Play along'], tips: ['Where the fingers go', 'Five notes that always fit, in one place for your hand'], at: along.value ? 1 : 0,
    pick: (i) => { along.value = i === 1; if (i) count('guitar/solo'); }, // (the counter's name for it since item 98)
}));
const settings = computed((): Switch[] => [
    ...(best.value ? [{ label: 'Capo', options: ['No capo', `Capo ${best.value}`], tips: ['Without a capo', `With a capo on fret ${best.value} the chords are easier`],
        at: guitar.withCapo ? 1 : 0, pick: (i: number) => setGuitar({ withCapo: i === 1 }) }] : []),
    { label: 'Hand', options: ['Righty', 'Lefty'], tips: ['A right-handed guitar', 'A left-handed guitar'], at: guitar.left ? 1 : 0, pick: (i) => setGuitar({ left: i === 1 }) },
]);
// What's shown END

// The window's place START
const LEAST = { w: 360, h: 264 };
const kept = computed(() => (props.simple ? 'guitar-window-simple' : 'guitar-window'));
const room = ref({ w: innerWidth, h: innerHeight }), foot = ref(innerHeight); // (the Simple view's transport, along its foot)
const measure = () => {
    room.value = { w: document.documentElement.clientWidth, h: pageFloor() };
    foot.value = document.querySelector('.pv-transport')?.getBoundingClientRect().top ?? room.value.h;
};
// (and a frame later: a window just made small has the instruments along its foot only then)
const measureSoon = () => { measure(); requestAnimationFrame(measure); };
addEventListener('resize', measureSoon);
watch(() => [props.open, props.simple], measureSoon);
onMounted(measureSoon); // (open as it's first fetched)
onBeforeUnmount(() => removeEventListener('resize', measureSoon));
// Where it was put; until then at the app's right edge over the pads, at the foot of a narrower page, and in
// the Simple view at its smallest in the corner over the transport, which has Play
const put = ref<Box | null>(null);
watch(kept, (k) => { put.value = readBox(remembered(k)); }, { immediate: true });
const box = computed(() => {
    const { w, h } = room.value;
    return fitBox(put.value ?? (props.simple ? { ...LEAST, x: w, y: foot.value - LEAST.h - EDGE } : { w: 430, h: 306, x: Math.min(w, (w + 1304) / 2) - 430, y: w < 1200 ? h : 300 }), room.value, LEAST);
});
function set(b: Box) { put.value = b; }
const keep = () => remember(kept.value, JSON.stringify(put.value));
function grab(e: PointerEvent, size: boolean) {
    if (e.button || !e.isPrimary) return;
    const key = e.currentTarget as HTMLElement, from = box.value, { clientX, clientY } = e;
    key.setPointerCapture(e.pointerId);
    const move = (m: PointerEvent) => set(dragBox(from, m.clientX - clientX, m.clientY - clientY, size, room.value, LEAST));
    const done = () => { key.removeEventListener('pointermove', move); if (put.value) keep(); };
    key.addEventListener('pointermove', move);
    key.addEventListener('lostpointercapture', done, { once: true });
}
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
function nudge(e: KeyboardEvent, size: boolean) {
    const to = ARROWS[e.key];
    if (!to) return;
    e.preventDefault();
    set(dragBox(box.value, to[0] * 24, to[1] * 24, size, room.value, LEAST));
    keep();
}
// The window's place END

// The keyboard START
const sheet = ref<HTMLElement | null>(null);
useLayer(() => props.open && props.small, () => sheet.value, () => emit('close'));
// The window is no layer: the page stays in use. Opened, the keyboard goes to it all the same, and back to the
// key that opened it if it's still there when it closes; Escape closes it from inside it
const win = computed(() => props.open && !props.small);
let opener: HTMLElement | null = null;
watch(win, async (on, was) => {
    if (on) {
        opener = document.activeElement as HTMLElement | null;
        await nextTick();
        sheet.value?.focus({ preventScroll: true });
    } else if (was && !props.open && sheet.value?.contains(document.activeElement)) {
        await nextTick();
        opener?.focus({ preventScroll: true });
    }
}, { immediate: true });
function onEsc(e: KeyboardEvent) {
    if (!win.value || more.value) return; // (a layer's Escape is useLayer's)
    e.preventDefault();
    emit('close');
}
// What "⋯" opens: Escape, its key again or a press elsewhere puts it away
const more = ref(false), moreBox = ref<HTMLElement | null>(null), moreSheet = ref<HTMLElement | null>(null);
useLayer(more, () => moreSheet.value, () => { more.value = false; });
const pressed = (e: PointerEvent) => { if (!moreBox.value?.contains(e.target as Node)) more.value = false; };
watch(more, (on) => (on ? addEventListener('pointerdown', pressed, true) : removeEventListener('pointerdown', pressed, true)));
watch(() => props.open, (on) => { if (!on) more.value = false; }, { flush: 'sync' });
onBeforeUnmount(() => removeEventListener('pointerdown', pressed, true));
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
.gh { --gh-on: #0f1a13; }
.theme-sunrise .gh { --gh-on: #fff; }
.gh-full { position: fixed; inset: 0; z-index: 1190; }
.gh-sheet { color: var(--pt-text); background: var(--pt-panel); }
.gh-full .gh-sheet { position: absolute; inset: 0; container-type: size; overflow: hidden; }
.gh-sheet:focus { outline: none; }
.gh-in { position: absolute; inset: 0; display: grid; }

.gh-head { grid-area: head; display: flex; align-items: center; gap: max(8px, 1.4cqw); min-width: 0; }
.gh-title { display: flex; align-items: center; gap: 6px; min-width: 0; margin-right: auto; font-size: clamp(13px, 1.6cqw, 22px); }
.gh-title > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
:deep(.gh-sw) { display: flex; gap: 4px; }
:deep(.gh-key) { padding: 0 max(8px, 1cqw); height: clamp(32px, 5cqh, 46px); font: 600 clamp(12px, 1.3cqw, 17px)/1 var(--pt-font); white-space: nowrap; }
:deep(.gh-key.hw-down) { color: var(--hw-led); }
.gh-x, .gh-dots { width: clamp(32px, 5cqh, 46px); height: clamp(32px, 5cqh, 46px); padding: 0; font: 600 15px/1 var(--pt-font); }
.gh-more { position: relative; }
.gh-set { position: absolute; z-index: 2; top: calc(100% + 6px); right: 0; display: grid; gap: 8px; padding: 10px; border: 1px solid var(--pt-hairline); border-radius: 10px; background: var(--pt-surface-2); box-shadow: 0 10px 30px rgb(0 0 0 / .5); outline: none; }
.gh-set :deep(.gh-key) { flex: 1; }

.gh-now, .gh-next { display: grid; justify-items: start; align-content: center; min-width: 0; min-height: 0; }
.gh-now { grid-area: now; }
.gh-next, .gh-tip { grid-area: next; }
.gh-tip { margin: 0; color: var(--pt-muted); }
.gh-tip b { color: var(--hw-led); }
.gh-words { min-height: 1.2em; line-height: 1.2; color: var(--pt-muted); }
.gh-chord { font-weight: 800; line-height: .86; letter-spacing: -.03em; white-space: nowrap; color: var(--hw-led); }
.gh-next .gh-chord { color: var(--pt-muted); }
.gh-next.soon .gh-chord { color: var(--pt-text); }
:deep(.gh-kind) { margin-left: .04em; font-size: .52em; letter-spacing: 0; }
:deep(.gh-sign) { margin: 0 -.08em 0 -.1em; font-size: .6em; letter-spacing: 0; vertical-align: .32em; }
.gh-neck { grid-area: neck; }

/* ── The window (the Full and Simple views) ── its letters grow with it; the chords over the neck */
.gh-win { position: fixed; z-index: 1000; }
.gh-win.simple { z-index: 40; }
.gh-win .gh-sheet { position: absolute; inset: 0; container-type: size; border: 1px solid color-mix(in oklab, var(--pt-text) 34%, transparent); border-radius: 14px; box-shadow: 0 18px 50px rgb(0 0 0 / .65); }
.gh-win .gh-in { inset: 16px 0 0; grid-template: "head head" 30px "now next" auto "neck neck" minmax(0, 1fr) / auto minmax(0, 1fr); gap: 8px 22px; padding: 6px 14px 14px; }
.gh-win .gh-head { gap: 10px; }
.gh-win .gh-title { font-size: 13px; }
.gh-win :deep(.gh-key) { height: 28px; padding: 0 10px; font-size: 12px; }
.gh-win .gh-x, .gh-win .gh-dots { width: 32px; height: 28px; padding: 0; }
.gh-win .gh-now .gh-name { font-size: clamp(42px, min(11.6cqw, 19cqh), 150px); }
.gh-win .gh-next { display: flex; align-items: baseline; align-self: end; gap: 8px; }
.gh-win .gh-next .gh-name { font-size: clamp(24px, min(6.2cqw, 10cqh), 80px); }
.gh-win .gh-words, .gh-win .gh-tip { min-height: 0; font-size: clamp(12.5px, 1.9cqw, 18px); line-height: 1.35; }
.gh-win .gh-tip { align-self: center; }
@container (max-width: 400px) {
    .gh-win .gh-in { padding-inline: 10px; }
    .gh-win .gh-head { gap: 6px; }
    .gh-win .gh-title { font-size: 12px; }
    .gh-win :deep(.gh-key) { padding: 0 7px; }
}
/* Its top edge, to drag it by, and its corner */
.gh-grip, .gh-size { position: absolute; z-index: 1; padding: 0; border: 0; background: none; touch-action: none; user-select: none; }
.gh-grip { inset: 0 0 auto; height: 22px; border-radius: 13px 13px 0 0; cursor: move; }
.gh-grip::before { content: ''; position: absolute; top: 5px; left: 50%; width: 82px; height: 12px; margin-left: -41px; background: radial-gradient(circle, color-mix(in oklab, var(--pt-text) 45%, transparent) 1.2px, transparent 1.6px) center / 7px 6px; }
.gh-size { right: 0; bottom: 0; width: 26px; height: 26px; cursor: nwse-resize; }
.gh-size::before { content: ''; position: absolute; right: 5px; bottom: 5px; width: 11px; height: 11px; border: solid color-mix(in oklab, var(--pt-text) 55%, transparent); border-width: 0 2.5px 2.5px 0; border-radius: 0 0 9px; }
.gh-grip:focus-visible, .gh-size:focus-visible { outline: 2px solid var(--pt-ring); outline-offset: -3px; }

/* (for a finger: a tablet's) */
@media (pointer: coarse) {
    .gh-win .gh-in { inset-block-start: 24px; }
    .gh-grip { height: 32px; }
    .gh-grip::before { top: 9px; }
    .gh-size { width: 38px; height: 38px; }
}

/* ── The whole screen (phone mode) ── */
.gh-full .gh-in { grid-template: "head head head" auto "now lamps next" minmax(0, 5fr) "neck neck neck" minmax(0, 6fr) "foot foot foot" auto / minmax(0, 1fr) auto minmax(0, 1fr); gap: 2cqh 2cqw; align-items: center; padding: max(8px, 2.4cqmin) max(10px, 2.8cqmin); }
.gh-full .gh-now, .gh-full .gh-next { gap: 1.2cqh; }
.gh-full .gh-next { justify-items: end; text-align: right; }
.gh-full .gh-words { font-size: clamp(11px, 1.7cqw, 24px); }
.gh-full .gh-now .gh-name { font-size: min(13cqw, 32cqh); }
.gh-full .gh-next .gh-name { font-size: min(8cqw, 19cqh); }
.gh-full .gh-tip { font-size: clamp(11px, 1.7cqw, 24px); line-height: 1.35; }
.gh-full .gh-neck { height: 100%; }
.gh-lamps { grid-area: lamps; display: flex; flex-wrap: wrap; justify-content: center; gap: max(4px, .7cqw); }
.gh-lamps i { width: clamp(8px, 1.6cqw, 22px); aspect-ratio: 1; border-radius: 50%; background: var(--hw-led-off); }
.gh-lamps i.lit { background: var(--hw-led); }
.gh-lamps i.bar { margin-left: max(6px, 1.2cqw); }

.gh-foot { grid-area: foot; display: flex; align-items: stretch; gap: max(8px, 1.4cqw); height: clamp(36px, 7cqh, 60px); }
.gh-play { flex: none; aspect-ratio: 1.4; padding: 0; border: 0; border-radius: 10px; color: var(--gh-on); background: var(--hw-led); cursor: pointer; }
.gh-play.playing { box-shadow: 0 0 18px color-mix(in oklab, var(--hw-led) 45%, transparent); }
.gh-play svg { display: block; width: 50%; margin: auto; fill: currentColor; }
.gh-play:focus-visible, .gh-part:focus-visible { outline: 2px solid var(--pt-ring); outline-offset: 2px; }
.gh-strip { flex: 1; min-width: 0; display: flex; gap: 2px; }
.gh-part { position: relative; flex: 1 1 0; min-width: 0; container-type: inline-size; overflow: hidden; padding: 0; border: 0; border-radius: 6px; color: var(--pt-muted); background: var(--pt-inset); font: 600 clamp(12px, 2.4cqh, 18px)/1 var(--pt-font); }
button.gh-part { cursor: pointer; }
.gh-part > span { position: absolute; inset: 0; display: grid; place-items: center; }
.gh-part .gh-chord { color: inherit; }
.gh-part i { position: absolute; inset: 0 auto 0 0; background: color-mix(in oklab, var(--hw-led) 34%, transparent); }
.gh-part.now { color: var(--pt-text); box-shadow: inset 0 0 0 1.5px var(--hw-led); }
.gh-part.ask { color: var(--pt-text); box-shadow: inset 0 0 0 2px var(--pt-text); }
.gh-part :deep(.gh-kind), .gh-part :deep(.gh-sign) { font-size: .86em; }
/* A part too short for its chord's name: the bar alone */
@container (max-width: 20px) { .gh-part > span > * { display: none; } }
@container (max-width: 34px) { .gh-part > span:not([data-n='1'], [data-n='2']) > * { display: none; } }
@container (max-width: 50px) { .gh-part > span:is([data-n='5'], [data-n='6'], [data-n='7']) > * { display: none; } }
@media (forced-colors: active) {
    .gh-sheet, .gh-set { border: 1px solid CanvasText; }
    .gh-lamps i { border: 1px solid CanvasText; }
    .gh-lamps i.lit { forced-color-adjust: none; background: Highlight; }
    .gh-part.now { outline: 2px solid Highlight; outline-offset: -2px; }
}
</style>
