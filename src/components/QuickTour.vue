<!-- src/components/QuickTour.vue -->
<!-- The quick tour (item 57, look B of three mockups, "the spotlight"; A was a note beside the control,
     C a paper tag tied to it): the page goes dark and one thing is lit, with a few big words beside it.
     Five steps (src/lib/tour.ts), in the three views, then four more for who wants them (item 88: a sound, a
     pedal, a tune, another pattern: the last card asks); from the help, all nine. It moves on when the thing is done: the
     lights come up, what was done is heard, then they go down round the next. Next goes on without doing it;
     Skip and Escape end it. useTour.ts says when it shows.
     Everything works in the dark: it takes no press but its own keys', nor the keyboard's focus, plays
     nothing and changes nothing. Something else pressed brings the lights up for a while, and so do a
     menu, a sheet and a notice; left alone for a minute like that, it ends by itself.
     docs/conventions.md, "The quick tour". -->
<template>
    <Teleport to="#tour">
        <div class="qt" :class="[`qt-${view}`, { on: showing, calm }]" role="region" aria-label="Quick tour">
            <template v-if="spot">
                <i class="qt-night" :class="{ gliding }" :style="night" aria-hidden="true"></i>
                <i v-if="stop" class="qt-stop" :style="stop" aria-hidden="true"></i>
                <i :key="`ring-${step.id}`" class="qt-ring" :style="ring" aria-hidden="true"></i>
                <svg v-if="arrow" :key="`arrow-${step.id}`" class="qt-arrow" aria-hidden="true"><path class="qt-case" :d="arrow" /><path :d="arrow" /></svg>
                <div ref="noteEl" class="qt-note" :style="place">
                    <div :key="step.id" class="qt-says">
                        <b class="qt-title">{{ title }}</b>
                        <p class="qt-words">{{ words }}</p>
                    </div>
                    <div class="qt-foot">
                        <span class="qt-dots" role="img" :aria-label="where"><i v-for="(s, i) in steps" v-show="s !== TOUR_MORE" :key="s.id"
                            :class="{ now: i === at, lit: i < at || done.has(s.id) }"></i></span>
                        <button v-if="asking" type="button" class="qt-skip" @click="next">Done</button>
                        <button v-else-if="!last" type="button" class="qt-skip" title="Ends the tour. About and help has it again" @click="end('skipped')">Skip</button>
                        <button v-if="asking" type="button" class="qt-next hw-cap" @click="showMore">Show me</button>
                        <button v-else type="button" class="qt-next hw-cap" @click="next">{{ last ? 'Done' : 'Next' }}</button>
                    </div>
                </div>
            </template>
        </div>
    </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from 'vue';
import { PEDALS, TOUR_MORE, TOUR_STEPS, padToTap, placeWords, round, tourTitle, tourWords, type Box, type TourStep, type TourStepId, type TourView } from '../lib/tour';
import { count } from '../lib/analytics';
import { say } from '../lib/say';
import { openLayers } from '../composables/useLayer';
import { notice } from '../composables/useNotices';
import { usePhoneMode } from '../composables/usePhoneMode';
import { tourSeen } from '../composables/useTour';
import { pageFloor } from '../lib/pageFloor';

const props = defineProps<{
    view: TourView;
    first: boolean; // by itself, on a first visit (or asked for, in the help)
    playing: boolean;
    empty: boolean; // nothing to play
    machine: string;
    rolls: number; // songs rolled
    unsaved: boolean;
}>();
// (go: show the small views' `page` and the Full view's `part`, please, and with `notes` an instrument the
// Melody Maker writes for)
const emit = defineEmits<{ end: []; go: [page: 'play' | 'fx' | 'key', part: NonNullable<TourStep['more']>['part'] | '', notes: boolean] }>();
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = computed(() => props.view === 'phone');
const { hint: upright } = usePhoneMode(); // (a phone held upright: PhoneHint.vue covers the app)

// STEPS START
const AWAY_MS = 5000;  // the lights stay up after something else was pressed
const LEFT_MS = 60000; // out of sight this long, it's over
const FADE_MS = 350;
const done = reactive(new Set<TourStepId>());
if (props.playing && !props.first) done.add('play');
if (props.machine === 'drums') done.add('drums');
const all = ref(!props.first); // the nine, or a first visit's five and the card that asks
const steps = computed(() => (all.value ? TOUR_STEPS : [...TOUR_STEPS.filter((s) => !s.more), TOUR_MORE]));
const at = ref(steps.value.findIndex((s) => !done.has(s.id)));
const step = computed(() => steps.value[at.value]);
const last = computed(() => at.value === steps.value.length - 1);
const asking = computed(() => step.value === TOUR_MORE);
const left = () => TOUR_STEPS.filter((s) => s.more && !done.has(s.id));
function showMore() {
    count('tour/more');
    all.value = true;
    at.value--; // (the last of the five)
    next();
}
const words = computed(() => tourWords(step.value.id, { view: props.view, first: props.first, drift: props.machine === 'drift', what: picked.what, empty: step.value.id === 'jump' ? picked.empty : props.empty }));
const where = computed(() => (asking.value ? `The first ${at.value} steps are done` : `Step ${at.value + 1} of ${steps.value.length - (all.value ? 0 : 1)}`));
const title = computed(() => tourTitle(step.value, picked.what));

const listening = ref(false); // it's done, and heard before the next
let rest: ReturnType<typeof setTimeout> | undefined;
/** A step done; one that isn't lit yet is passed over when its turn comes */
function did(id: TourStepId, ms?: number) {
    if (done.has(id)) return;
    done.add(id);
    count(`tour/${id}`);
    if (step.value.id !== id) return;
    listening.value = true;
    clearTimeout(rest);
    rest = setTimeout(next, ms ?? step.value.rest);
}
function next() {
    clearTimeout(rest);
    glides = showing.value; // (Next; with the lights up in between, the next is lit where it is)
    listening.value = away.value = false;
    const to = steps.value.findIndex((s, i) => i > at.value && !done.has(s.id));
    if (to < 0 || (steps.value[to] === TOUR_MORE && !left().length)) return end('done');
    at.value = to;
}
const over = ref(false);
function end(how: 'done' | 'skipped' | 'left') {
    if (over.value) return;
    over.value = true;
    count(`tour/${how}`);
    if (how !== 'left') say('The tour is over. About and help has it again.');
    clearTimeout(rest);
    setTimeout(() => emit('end'), FADE_MS);
}
watch(() => props.playing, (on) => { if (on) did('play'); });
watch(() => props.machine, (m) => { if (m === 'drums') did('drums'); });
watch(() => props.rolls, () => did('song', props.playing ? undefined : 1500));
// Keep it: a save, or the menu it's in opened
const kept = () => { if (step.value.id === 'keep' && !listening.value) did('keep', 0); };
watch(() => props.unsaved, (on, was) => { if (was && !on) kept(); });
watch(openLayers, (n) => { if (n) kept(); });
// STEPS END

// PLACES START
// Where the lit control is, looked at a few times a second while the tour is on: a pad's rows, a rolled
// song or a turned tablet move it
let controls: HTMLElement[] = [];
const noteEl = ref<HTMLElement | null>(null);
const size = reactive({ width: 400, height: 170 });
const page = reactive({ width: innerWidth, height: innerHeight });
// (`play`: the Play key, which the words never cover)
const spot = shallowRef<{ ring: Box; area: Box; corner: number; play: Box | null; playCorner: number; id: TourStepId } | null>(null);
const boxOf = (el: Element): Box => { const { left, top, width, height } = el.getBoundingClientRect(); return { left, top, width, height }; };
const drawnOnes = (q: string) => [...document.querySelectorAll<HTMLElement>(q)].filter((el) => el.getClientRects().length > 0);
// (a small window's foot covers the page under it, but what's on it)
const floor = (el?: Element) => (el?.closest('.ds-foot') ? innerHeight : pageFloor());
const inSight = (b: Box, el?: Element) => b.top >= -2 && b.left >= -2 && b.top + b.height <= floor(el) + 2 && b.left + b.width <= innerWidth + 2;
const cornerOf = (el: Element) => parseFloat(getComputedStyle(el).borderTopLeftRadius) || 8;

const PLAYS = { ...TOUR_STEPS[0].at, full: '.ds-transport .tk-play, .ds-foot .tk-play' }; // (a small window has a second at its foot)

const pads = computed(() => step.value.id === 'pad');
const wide = computed(() => Math.min(page.width - 2 * edge.value, phone.value ? (pads.value || step.value.more ? 248 : 300) : pads.value && props.view === 'simple' ? 312 : 400));
const edge = computed(() => (phone.value ? 8 : 14));
const gap = computed(() => (phone.value ? 24 : pads.value && props.view === 'simple' ? 38 : 54));
const wordsFor = (area: Box, ring: Box, keep: Box[]) => placeWords(area, ring, { width: wide.value, height: size.height }, page, step.value.sides[props.view], { gap: gap.value, edge: edge.value, keep });

// Of several, the one to press, the same until it's done: a pad that's off (padToTap()), a pedal that's off, a
// pattern that isn't showing, one with something in it first
let pick: HTMLElement | null = null;
const picked = reactive({ what: '', empty: false }); // the pedal, or the pattern's letter
const isOn = (el: Element) => (el.getAttribute('aria-pressed') ?? el.getAttribute('aria-checked')) === 'true';
const pedalOf = (el: Element) => PEDALS.findIndex((p) => el.closest(`.${p}-pedal`));
function choose(ones: HTMLElement[]) {
    const off = ones.filter((el) => !isOn(el));
    if (step.value.id === 'pedal') {
        const [it] = (off.length ? off : ones).sort((a, b) => pedalOf(a) - pedalOf(b));
        picked.what = off.length ? PEDALS[pedalOf(it)] : '';
        return it;
    }
    if (step.value.id === 'jump') {
        const it = off.find((el) => !el.classList.contains('empty')) ?? off[0] ?? ones[0];
        picked.what = it.textContent!.trim();
        picked.empty = it.classList.contains('empty');
        return it;
    }
    return ones[0];
}
function look() {
    page.width = innerWidth;
    const n = noteEl.value;
    if (n?.offsetHeight) size.height = n.offsetHeight;
    const s = step.value;
    controls = drawnOnes(s.at[props.view]);
    page.height = floor(controls[0]);
    if (!pads.value) {
        // (chosen among those out of sight too: the page moves to it)
        if (!(pick && controls.includes(pick)) || (s.id === 'jump' && isOn(pick))) pick = controls.length ? choose(controls) : null; // (a song may have come to that pattern)
        controls = pick ? [pick] : [];
    }
    const seen = controls.map((el) => ({ el, box: boxOf(el) })).filter(({ el, box }) => inSight(box, el));
    if (!seen.length) { spot.value = null; return; }
    const key = drawnOnes(PLAYS[props.view]).find((el) => inSight(boxOf(el), el));
    const play = key && s.id !== 'play' ? boxOf(key) : null, keep = play ? [play] : [];
    let ring = seen.find(({ el }) => el === pick), area: Box;
    if (pads.value) {
        area = round(seen.map(({ box }) => box));
        if (!ring) {
            const free = seen.filter(({ el }) => !isOn(el));
            ring = free[padToTap(free.map(({ box }) => box), wordsFor(area, area, keep).side)] ?? seen[0];
        }
    } else {
        ring = seen[0];
        // What's lit round it, where that leaves the words room: the top bar round Save, the keyboard over
        // Generate, the pedal its switch is on
        const pedal = ring.el.closest('.fx-pair > *');
        const about = pedal && s.id === 'pedal' ? [boxOf(pedal)] : s.light?.[props.view] ? drawnOnes(s.light[props.view]!).map(boxOf) : [];
        area = round([ring.box, ...about]);
        if (s.more && !(inSight(area, ring.el) && wordsFor(area, ring.box, keep).fits)) area = ring.box;
    }
    pick = ring.el;
    const now = { ring: ring.box, area, corner: cornerOf(ring.el), play, playCorner: play ? cornerOf(key!) : 0, id: s.id };
    if (JSON.stringify(now) !== JSON.stringify(spot.value)) spot.value = now;
}

const moving = ref(false); // the page, to what's next
// A step begins: the small views go to their Pads page if it isn't there, and one of the four more to its own
// page or part; then the Full view's page moves if the control is out of the window, or its words have no
// room beside it (a low window, or a narrow one)
async function bring() {
    pick = null;
    Object.assign(picked, { what: '', empty: false });
    look();
    const to = step.value.more;
    if (!controls.length || to) {
        emit('go', to?.page ?? 'play', to?.part ?? '', step.value.id === 'tune');
        await nextTick();
        pick = null;
        look();
    }
    if (!controls.length) { if (to) next(); return; } // (nowhere to be seen: on to the next)
    const area = pads.value ? round(controls.map(boxOf)) : boxOf(controls[0]);
    if (inSight(area, controls[0]) && note.value?.fits) return;
    const by = area.top + area.height / 2 - innerHeight / 2;
    if (Math.abs(by) < 8) return;
    moving.value = true;
    (props.view === 'full' ? window : document.querySelector('.phone-layout'))?.scrollBy({ top: by, behavior: calm ? 'auto' : 'smooth' });
    settle(600);
}
let still: ReturnType<typeof setTimeout> | undefined;
const settle = (ms: number) => { clearTimeout(still); still = setTimeout(() => { pick = null; look(); moving.value = false; }, ms); };
const onScroll = () => { if (moving.value) settle(160); look(); };

const gliding = ref(false); // the light, from one control to the next; never as the page scrolls
let glides = false;
let glided: ReturnType<typeof setTimeout> | undefined;
watch([step, () => props.view, upright], async () => {
    clearTimeout(glided);
    gliding.value = glides;
    glides = false;
    glided = setTimeout(() => { gliding.value = false; }, 700);
    if (upright.value) return;
    await bring();
    await nextTick();
    look(); // (its words are drawn now, and measured)
}, { flush: 'post' });

const px = (n: number) => `${Math.round(n * 10) / 10}px`;
const boxStyle = (b: Box, by: number, corner: number) => ({ left: px(b.left - by), top: px(b.top - by), width: px(b.width + 2 * by), height: px(b.height + 2 * by), borderRadius: px(corner + by) });
const note = computed(() => { const s = spot.value; return s && wordsFor(s.area, s.ring, s.play ? [s.play] : []); });
const place = computed(() => (note.value ? { left: px(note.value.left), top: px(note.value.top), width: px(note.value.width) } : {}));
const ring = computed(() => (spot.value ? boxStyle(spot.value.ring, phone.value ? 3 : 4, spot.value.corner) : {}));
// (in the dark, Stop's own lamp stays lit)
const stop = computed(() => (props.playing && spot.value?.play ? boxStyle(spot.value.play, 0, spot.value.playCorner) : null));
// The light: clear over the area and `by` round it, then dark within `soft`. A key's is a round pool (its
// edge starts just inside the key), a row of pads' a long box with a short edge, so the words can be near
const night = computed(() => {
    const a = spot.value?.area;
    if (!a) return {};
    const [by, soft] = pads.value ? (phone.value ? [5, 26] : props.view === 'simple' ? [8, 40] : [8, 64])
        : step.value.light?.[props.view] || step.value.id === 'pedal' ? [8, 48] : phone.value ? [-3, 58] : [-6, 112];
    return { '--qt-l': px(a.left - by), '--qt-r': px(a.left + a.width + by), '--qt-t': px(a.top - by), '--qt-b': px(a.top + a.height + by), '--qt-soft': px(soft) };
});
// The arrow, drawn by hand from beside the title to the ring
const arrow = computed(() => {
    const b = spot.value?.ring, n = note.value;
    if (!b || !n || gap.value < 50) return ''; // (no room for it)
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    let from: number[], to: number[], bow: number[];
    if (n.side === 'below' || n.side === 'above') {
        const down = n.side === 'below' ? 1 : -1, near = cx < n.left + n.width / 2 ? 1 : -1;
        to = [cx, cy + down * (b.height / 2 + 14)];
        from = [near > 0 ? Math.max(n.left + 26, cx + 46) : Math.min(n.left + n.width - 26, cx - 46), n.side === 'below' ? n.top - 4 : n.top + n.height + 4];
        bow = [cx + near * 4, from[1]];
    } else {
        const way = n.side === 'right' ? 1 : -1;
        to = [cx + way * (b.width / 2 + 14), cy];
        from = [n.side === 'right' ? n.left - 6 : n.left + n.width + 6, n.top + 26];
        bow = [(to[0] + from[0]) / 2, from[1]];
    }
    const a = Math.atan2(to[1] - bow[1], to[0] - bow[0]);
    const p = ([x, y]: number[]) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`;
    const wing = (d: number) => p([to[0] - 13 * Math.cos(a + d), to[1] - 13 * Math.sin(a + d)]);
    return `M${p(from)} Q${p(bow)} ${p(to)} M${wing(0.5)} L${p(to)} L${wing(-0.5)}`;
});
// PLACES END

// LIGHTS START
// Something else pressed, or the keyboard gone elsewhere: the lights are up meanwhile, and for a while after
const away = ref(false);
let back: ReturnType<typeof setTimeout> | undefined;
function lightsUp(ms = AWAY_MS) {
    away.value = true;
    clearTimeout(back);
    back = setTimeout(() => { away.value = false; }, ms);
}
const within = (el: EventTarget | null, q: string) => !!(el as Element | null)?.closest?.(q);
const mine = (el: EventTarget | null) => within(el, '.qt');
const lit = (el: EventTarget | null) => controls.some((c) => c.contains(el as Node));
const PAD = TOUR_STEPS.find((s) => s.id === 'pad')!.at;
const MORE = TOUR_STEPS.filter((s) => s.did);
function onPress(e: Event) {
    if (mine(e.target)) return;
    if (within(e.target, PAD[props.view])) did('pad', props.playing ? undefined : 1200);
    if (e.type === 'click') for (const s of MORE) {
        const el = (e.target as Element | null)?.closest?.(s.did!);
        if (el && !(s.id === 'jump' && isOn(el))) did(s.id, props.playing ? undefined : 1500);
    }
    if (!lit(e.target) && e.type === 'pointerdown') { if (asking.value && showing.value) end('done'); else lightsUp(30000); } // (till it's let go)
}
const onLetGo = () => { if (away.value) lightsUp(); };
function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape' && !e.defaultPrevented && !openLayers.value) end(asking.value ? 'done' : 'skipped');
}
function onKeyUp(e: KeyboardEvent) {
    const on = document.activeElement;
    if (e.key === 'Tab' && on !== document.body && !mine(on) && !lit(on)) lightsUp();
}

// It waits on an upright phone, whose Play counts, and while something is over the page
const showing = computed(() => !!spot.value && !listening.value && !away.value && !moving.value && !upright.value && !openLayers.value && !notice.value && !over.value);
let spoken = '';
watch(() => (showing.value ? step.value.id : ''), (now) => {
    if (!now || now === spoken) return;
    const hello = !spoken;
    if (hello) { tourSeen(); count('tour/shown'); }
    spoken = now;
    say(`${hello ? 'Quick tour. ' : ''}${where.value}${asking.value ? '. ' : ': '}${title.value}${/\?$/.test(title.value) ? '' : '.'} ${words.value}${hello ? ' Escape ends the tour.' : ''}`);
});
let lost: ReturnType<typeof setTimeout> | undefined;
watch(() => showing.value || listening.value || upright.value, (well) => {
    clearTimeout(lost);
    if (!well) lost = setTimeout(() => end('left'), LEFT_MS);
}, { immediate: true });
// LIGHTS END

let timer: ReturnType<typeof setInterval> | undefined;
const early = { capture: true, passive: true };
onMounted(async () => {
    timer = setInterval(look, 150);
    addEventListener('scroll', onScroll, early);
    addEventListener('resize', look);
    for (const t of ['pointerdown', 'click']) addEventListener(t, onPress, early);
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, onLetGo, early);
    addEventListener('keydown', onKey);
    addEventListener('keyup', onKeyUp);
    if (props.playing) did('play'); // (pressed in the page's first second)
    if (!upright.value) await bring();
    await nextTick();
    look();
});
onBeforeUnmount(() => {
    clearInterval(timer);
    for (const t of [rest, back, lost, still, glided]) clearTimeout(t);
    removeEventListener('scroll', onScroll, early);
    removeEventListener('resize', look);
    for (const t of ['pointerdown', 'click']) removeEventListener(t, onPress, early);
    for (const t of ['pointerup', 'pointercancel']) removeEventListener(t, onLetGo, early);
    removeEventListener('keydown', onKey);
    removeEventListener('keyup', onKeyUp);
});
</script>

<style scoped lang="scss">
@use 'sass:list';

/* (registered, so the light can glide; a browser that can't has it jump) */
@property --qt-l { syntax: '<length>'; inherits: false; initial-value: 0px; }
@property --qt-r { syntax: '<length>'; inherits: false; initial-value: 0px; }
@property --qt-t { syntax: '<length>'; inherits: false; initial-value: 0px; }
@property --qt-b { syntax: '<length>'; inherits: false; initial-value: 0px; }
@property --qt-soft { syntax: '<length>'; inherits: false; initial-value: 60px; }

.qt {
    --night: 9 3 24;
    --mint: #5effb0; /* (the dark themes' LED: Sunrise's is for paper, and this is always in the dark) */
    position: fixed;
    inset: 0;
    z-index: 2400;
    pointer-events: none;
    font-family: var(--pt-font);
    opacity: 0;
    visibility: hidden;
    transition: opacity 0.35s ease, visibility 0s 0.35s;

    &.on {
        opacity: 1;
        visibility: visible;
        transition: opacity 0.35s ease;

        .qt-note { pointer-events: auto; }
    }
}
.theme-dark .qt { --night: 4 5 8; }
.theme-analog .qt { --night: 9 7 4; }
.theme-sunrise .qt { --night: 32 24 54; }

/* The dark, with a soft-edged window in it: a wash across and one down, each clear between two edges. One
   over the other they leave a blurred box, round for a key and long for a row of pads. (A round gradient
   spilt past a long row, a shadow's edge was hard, and a mask is slow on an old tablet.) */
@function wash($angle, $a, $z) {
    $stops: ($angle,);
    @each $far, $dark in (1: 1, 0.8: 0.9, 0.6: 0.65, 0.4: 0.35, 0.2: 0.1, 0: 0) {
        $stops: list.append($stops, rgb(var(--night) / #{$dark}) calc(var(#{$a}) - #{$far} * var(--qt-soft)), comma);
    }
    @each $far, $dark in (0: 0, 0.2: 0.1, 0.4: 0.35, 0.6: 0.65, 0.8: 0.9, 1: 1) {
        $stops: list.append($stops, rgb(var(--night) / #{$dark}) calc(var(#{$z}) + #{$far} * var(--qt-soft)), comma);
    }
    @return linear-gradient(#{$stops});
}
.qt-night {
    position: fixed;
    inset: 0;
    opacity: 0.85;
    background: wash(90deg, '--qt-l', '--qt-r'), wash(180deg, '--qt-t', '--qt-b');

    &.gliding { transition: --qt-l 0.6s cubic-bezier(0.5, 0, 0.2, 1), --qt-r 0.6s cubic-bezier(0.5, 0, 0.2, 1), --qt-t 0.6s cubic-bezier(0.5, 0, 0.2, 1), --qt-b 0.6s cubic-bezier(0.5, 0, 0.2, 1), --qt-soft 0.6s ease; }
}

.qt-ring {
    position: fixed;
    box-shadow: 0 0 0 3px var(--mint), 0 0 20px 6px rgb(94 255 176 / 0.55), inset 0 0 14px rgb(94 255 176 / 0.3);
    animation: qt-pulse 1.15s ease-in-out 0.45s 3;
}
@keyframes qt-pulse {
    50% { box-shadow: 0 0 0 5px var(--mint), 0 0 36px 14px rgb(94 255 176 / 0.6), inset 0 0 22px rgb(94 255 176 / 0.45); }
}
/* (on Sunrise's paper: a dark edge, or it's green on white) */
.theme-sunrise .qt-ring { outline: 2px solid rgb(var(--night) / 0.7); outline-offset: 3px; }
.qt-stop { position: fixed; box-shadow: inset 0 0 0 2px rgb(94 255 176 / 0.6), 0 0 14px rgb(94 255 176 / 0.25); }
.qt-arrow {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    fill: none;
    stroke: var(--mint);
    stroke-width: 3.5;
    stroke-linecap: round;
    stroke-linejoin: round;
    filter: drop-shadow(0 0 6px rgb(94 255 176 / 0.6));
    animation: qt-up 0.4s 0.35s ease backwards;

    .qt-case { stroke: rgb(var(--night) / 0.75); stroke-width: 8; }
}

.qt-note {
    position: fixed;
    box-sizing: border-box;
    color: #f3eeff;
    text-shadow: 0 2px 14px rgb(0 0 0 / 0.8);

    /* (a little more dark behind the words, so what's under them doesn't show through) */
    &::before {
        content: '';
        position: absolute;
        inset: 0;
        z-index: -1;
        border-radius: 40px;
        background: rgb(var(--night) / 0.7);
        box-shadow: 0 0 30px 20px rgb(var(--night) / 0.7);
    }
}
.qt-says { animation: qt-up 0.5s 0.12s ease backwards; }
@keyframes qt-up { from { opacity: 0; transform: translateY(10px); } }
.qt-title { display: block; color: #fff; font-size: 40px; font-weight: 800; line-height: 1.05; }
.qt-words { margin: 8px 0 0; font-size: 18px; line-height: 1.42; text-wrap: balance; }
.qt-foot { display: flex; align-items: center; gap: 12px; margin-top: 18px; }
.qt-dots {
    display: flex;
    gap: 6px;
    margin-right: auto;

    i { width: 9px; height: 9px; border-radius: 50%; background: rgb(255 255 255 / 0.28); }
    i.lit { background: var(--mint); box-shadow: 0 0 8px var(--mint); }
    i.now { background: transparent; box-shadow: inset 0 0 0 2px var(--mint); }
}
.qt-skip {
    min-height: 36px;
    padding: 0 4px;
    border: 0;
    background: none;
    color: inherit;
    font: 600 14px/1 var(--pt-font);
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
}
.qt-next { min-width: 70px; height: 36px; padding: 0 14px; border-radius: 8px; font: 700 14px/1 var(--pt-font); text-shadow: none; cursor: pointer; }
.qt-skip:focus-visible, .qt-next:focus-visible { outline: 3px solid var(--mint); outline-offset: 3px; }

.qt-simple { .qt-skip, .qt-next { height: 44px; } .qt-next { min-width: 78px; } }
.qt-phone {
    .qt-title { font-size: 25px; }
    .qt-words { margin-top: 3px; font-size: 14px; line-height: 1.4; }
    .qt-foot { margin-top: 8px; }
    .qt-dots i { width: 8px; height: 8px; }
    .qt-note::before { border-radius: 24px; box-shadow: 0 0 18px 10px rgb(var(--night) / 0.7); }
}
.calm, .calm * { animation: none !important; transition: none !important; }

/* High contrast (docs/accessibility.md): the browser drops the shadows, so the ring is a line and the words
   have a box */
@media (forced-colors: active) {
    .qt-night, .qt-stop { display: none; }
    .qt-ring { outline: 4px solid Highlight; outline-offset: 2px; }
    .qt-note { padding: 14px 16px; border: 2px solid CanvasText; background: Canvas; }
    .qt-note::before { display: none; }
    .qt-dots i { border: 1px solid CanvasText; }
    .qt-dots i.lit { background: Highlight; forced-color-adjust: none; }
}
</style>
