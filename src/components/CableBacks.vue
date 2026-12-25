<!-- src/components/CableBacks.vue -->
<!-- The backs of the Full view's four parts, with their cables (the plan's item 83; H of its
     mockups, with G's four at once). What's on them, and which of the front's switches each cable is,
     is src/lib/cables.ts; the front is PartBoxes.vue and DrumSequencer. docs/cables.md.
       view="part": the open part's own back, the page's width, turned round in its place.
       view="all": all four, smaller, in the boxes' places, with the cables between them; a plate's
         magnifier opens its own back.
     A click on a socket plugs it in or pulls it out. A plug can also be taken in hand: dropped in
     another socket it goes there, dropped anywhere else it stays out. The pads and Play stay at the
     front, so what's patched is heard at once, and a light runs along a cable at each note.
     A chunk of its own, fetched as the Full view shows. -->
<template>
    <div ref="box" class="cb" :class="[`cb-${view}`, { holding: held }]" :inert="!open" @click.capture="swallow">
        <p v-if="view === 'all'" class="cb-tape">{{ HINT }}</p>
        <section v-for="(p, i) in back.plates" :key="p.id" class="cb-plate" :class="`is-${p.id}`" :style="{ '--i': i }" role="group" :aria-label="`The back of ${p.name}`">
            <i v-for="k in 4" :key="k" class="cb-screw" aria-hidden="true"></i>
            <div class="cb-top">
                <span class="cb-name" aria-hidden="true">{{ p.name }}</span>
                <p v-if="view === 'part'" class="cb-tape">{{ HINT }}</p>
                <i class="cb-vents" aria-hidden="true"></i>
                <button v-if="view === 'all'" type="button" class="hw-cap hw-cap-sm cb-zoom" :aria-label="`${p.name}'s own back`" :title="`Open ${p.name}'s own back`"
                    @click="emit('zoom', p.id)"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6.8" cy="6.8" r="4.6" /><path d="M10.3 10.3 L14 14" /><path d="M6.8 4.7 V8.9 M4.7 6.8 H8.9" /></svg></button>
            </div>

            <div v-for="(row, r) in p.corner ? [...p.rows, [p.corner]] : p.rows" :key="r" class="cb-row" :class="{ corner: r === p.rows.length }">
                <div v-for="b in row" :key="b.title" class="cb-bay" :class="{ toned: b.tone, lit: b.lit }"
                    :style="b.px ? { flex: `0 0 ${b.px}px`, marginLeft: 'auto' } : { flexGrow: b.size ?? 1, '--tone': b.tone }">
                    <span class="cb-title">{{ b.title }}</span>
                    <component :is="j.act ? 'button' : 'span'" v-for="j in b.jacks" :key="j.id" :type="j.act ? 'button' : undefined" class="cb-jack"
                        :class="{ on: j.on, pair: j.pair, ends: j.ends, may: may.includes(j.id), waits: j.waits, idle: j.why }" :style="{ '--jc': j.colour, flexGrow: j.pair ? 1.7 : 1 }"
                        :aria-pressed="j.act && !j.also ? !!j.on : undefined" :aria-label="j.act && !j.also ? j.says : undefined" :title="j.why ?? (j.says && (j.on ? j.says : `Plug in: ${j.says}`))"
                        :tabindex="j.also ? -1 : undefined" :aria-hidden="j.also || !j.act || undefined" @click="j.act && emit('patch', j.act)">
                        <span class="cb-word"><b v-for="w in j.ends ?? [j.name]" :key="w">{{ w }}</b></span>
                        <span class="cb-holes"><i :data-jack="j.id" @pointerdown="grab($event, j.id)"></i><i v-if="j.pair || j.ends" :data-jack="`${j.id}-b`" @pointerdown="grab($event, `${j.id}-b`)"></i></span>
                    </component>
                </div>
            </div>

            <!-- Bare metal, which the cables hang over: vents, a sticker, a fan -->
            <div class="cb-metal" aria-hidden="true">
                <i class="cb-slots"></i>
                <img v-if="p.id === 'compose'" class="cb-sticker" :src="logo" alt="" />
                <span v-if="p.id === 'sound' && view === 'part'" class="cb-serial"><b>Ephemeral Wave Studio</b>Made in a browser. No batteries needed.</span>
                <i v-if="p.id === 'fx' || (p.id === 'song' && view === 'part')" class="cb-fan"></i>
            </div>
        </section>

        <!-- A plug that hangs loose: take it where it hangs, or click it to put it back -->
        <button v-for="l in loose" :key="l.id" type="button" class="cb-loose" :style="{ left: `${l.x}px`, top: `${l.y}px` }" aria-hidden="true" tabindex="-1"
            @pointerdown="take($event, l.id, l.end)" @click="plugIn(l.id)"></button>
        <svg class="cb-cords" :class="{ up: corded }" :width="size.w" :height="size.h" aria-hidden="true">
            <CordShape v-for="(c, i) in cords" :key="c.id" :d="paths[i] ?? ''" :r="backs[i] ?? ''" :colour="c.colour" :width="c.width" :plugs="plugs[i]" />
        </svg>
        <CordLights ref="lights" class="cb-cords" :class="{ up: corded }" :cords="cords" :width="size.w" :height="size.h" />
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch, type Ref } from 'vue';
import logo from '../assets/eWaveLogo.webp';
import CordLights from './CordLights.vue';
import CordShape, { type CordPlug } from './CordShape.vue';
import { useCords, type CordSpec } from '../composables/useCords';
import { allBacks, partBack, type Act, type Back, type Cable, type PartId, type PatchState } from '../lib/cables';
import { BELLY } from '../lib/cord';
import type { MachineId } from '../lib/machines/mix';

const props = defineProps<{
    view: 'part' | 'all';
    /** Turned to face us */
    open: boolean;
    /** The part open on the front */
    part: PartId;
    state: PatchState;
    /** Refs, so a step doesn't redraw the plates */
    clock: { step: Ref<number>; playing: Ref<boolean> };
    /** Whether an instrument plays at a step */
    hits: (step: number, id: MachineId) => boolean;
}>();
const emit = defineEmits<{ (e: 'patch', act: Act): void; (e: 'zoom', part: PartId): void }>();

const HINT = 'Click a socket, or drag a plug. Plugged in is on.';

// Turned away, a back keeps what it showed, so it doesn't change on its way round
const draw = (): Back => (props.view === 'all' ? allBacks(props.state) : partBack(props.part, props.state));
const back = shallowRef<Back>(draw());
watch(() => (props.open ? draw() : null), (b) => { if (b) back.value = b; });
const jacks = computed(() => new Map(back.value.plates.flatMap((p) => [...p.rows.flat(), ...(p.corner ? [p.corner] : [])]).flatMap((b) => b.jacks).map((j) => [j.id, j])));
const cable = (id: string): Cable | undefined => back.value.cables.find((c) => c.id === id);

// THE CORDS START
const box = ref<HTMLElement | null>(null), lights = ref<InstanceType<typeof CordLights> | null>(null);
const size = ref({ w: 0, h: 0 });
const corded = ref(false); // they swing in once the plates have turned
const { cords, paths, backs, plugs, set, run, push } = useCords(lights);
type Point = { x: number; y: number };
type Socket = Point & { s: number }; // `s`: a plug's size there
type End = 'a' | 'b';
const loose = ref<(Point & { id: string; end: End })[]>([]);
/** The end each cable was pulled out at (the far one, when it was switched off elsewhere) */
const pulledAt = new Map<string, End>();

/** Where every cable hangs now. `move`: a plug that has to be in another socket goes there */
function lay(move = false) {
    const el = box.value;
    if (!el || !corded.value) return;
    const o = el.getBoundingClientRect(), big = props.view === 'part';
    size.value = { w: Math.round(o.width), h: Math.round(o.height) };
    const at = new Map<string, Socket>();
    el.querySelectorAll<HTMLElement>('[data-jack]').forEach((j) => {
        const r = j.getBoundingClientRect();
        if (r.width) at.set(j.dataset.jack!, { x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top, s: (r.width / 32) * 1.15 });
    });
    const old = new Set(cords.value.map((c) => c.id));
    const list: CordSpec[] = [], hanging: (Point & { id: string; end: End })[] = [];
    const front = (p: Socket): CordPlug => ({ kind: 'front', x: p.x, y: p.y, size: p.s });
    back.value.cables.forEach((c, k) => {
        const a = at.get(c.from);
        // (the speakers' leaves by the page's side, the one it's nearer)
        const b = c.to !== 'page' ? at.get(c.to) : a && { x: a.x < o.width / 2 ? -o.left - 40 : innerWidth - o.left + 40, y: a.y + (big ? 130 : 46), s: 0 };
        if (!a || !b) return;
        const spec = { id: c.id, colour: c.colour, width: c.width ?? (big ? 9.5 : 8) };
        const hand = held.value?.id === c.id ? held.value : null, end = pulledAt.get(c.id) ?? 'b';
        if (c.out && !hand) {
            // Pulled out: it hangs from the socket it's still in, its plug at the end
            const from = end === 'b' ? a : b, other = end === 'b' ? b : a, S = big ? .95 : .8;
            const tip = { x: from.x + Math.sign(other.x - from.x || 1) * (16 + (k % 3) * 9), y: from.y + (big ? 142 : 106) + (k % 3) * 11 };
            const still = { ...from, dx: 0, dy: 0 }, swings = { x: tip.x, y: tip.y - 30 * S, dx: 0, dy: -1 };
            const its = [front(from), { kind: 'side', ...tip, turn: 270, size: S } as CordPlug];
            hanging.push({ id: c.id, end, x: tip.x, y: tip.y - 14 });
            list.push(end === 'b' ? { ...spec, a: still, b: swings, hang: { reach: 24, sagA: 58, sagB: 0 }, plugs: its } : { ...spec, a: swings, b: still, hang: { reach: 24, sagA: 0, sagB: 58 }, plugs: its.reverse() });
            return;
        }
        const from = hand?.end === 'a' ? { ...hand, s: a.s * 1.2 } : a, to = hand?.end === 'b' ? { ...hand, s: b.s * 1.2 } : b;
        if (c.to === 'page') return void list.push({ ...spec, a: { ...from, dx: 0, dy: 0 }, b: { ...to, dx: 0, dy: 0 }, hang: { sagA: big ? 150 : 60, sagB: 0 }, plugs: [front(from)] });
        // The further apart, the lower it hangs, but not below its own metal
        const far = Math.hypot(to.x - from.x, to.y - from.y);
        const sag = c.hang ?? Math.min((o.height - Math.max(from.y, to.y) - 18) / BELLY, (big ? 62 + far * .34 : 74 + far * .15) + (k % 4) * 9);
        list.push({ ...spec, a: { ...from, dx: 0, dy: 0 }, b: { ...to, dx: 0, dy: 0 }, hang: { sagA: sag }, plugs: [front(from), front(to)] });
    });
    loose.value = hanging;
    set(list, move);
    list.forEach((c, i) => { if (!old.has(c.id)) push(c.id, (i % 2 ? 1 : -1) * 130, 170); });
}

// They're measured flat, once the turn's over; and gone as soon as it's turned away
watch(() => props.open, async (open) => {
    corded.value = false;
    set([]);
    loose.value = [];
    if (!open) return;
    await nextTick();
    await new Promise((done) => requestAnimationFrame(done)); // (the turn has started)
    await Promise.allSettled((box.value?.getAnimations({ subtree: true }) ?? []).filter((a) => (a as CSSTransition).transitionProperty === 'transform').map((a) => a.finished));
    if (!props.open || corded.value) return;
    corded.value = true;
    lay();
});
watch(back, () => lay(true), { flush: 'post' });

watch(() => (props.open && props.clock.playing.value ? props.clock.step.value : -1), (s) => {
    if (s < 0) return;
    const there = new Set(cords.value.map((c) => c.id));
    for (const c of back.value.cables) if (!c.out && there.has(c.id) && c.by?.some((id) => props.hits(s, id))) run(c.id, c.after);
});
// THE CORDS END

// A PLUG IN HAND START
const held = ref<(Point & { id: string; end: End }) | null>(null);
/** The sockets it fits, ringed while it's in hand */
const may = computed(() => (held.value ? cable(held.value.id)?.[held.value.end]?.fits ?? [] : []));
let dragged = false;
function grab(e: PointerEvent, jack: string) {
    const c = back.value.cables.find((x) => !x.out && ((x.b && x.to === jack) || (x.a && x.from === jack)));
    if (c) take(e, c.id, c.b && c.to === jack ? 'b' : 'a');
}
function take(e: PointerEvent, id: string, end: End) {
    if (e.button || held.value) return;
    const start = { x: e.clientX, y: e.clientY };
    const move = (m: PointerEvent) => {
        const o = box.value?.getBoundingClientRect(), was = held.value;
        if (!o || m.pointerId !== e.pointerId || (!was && Math.hypot(m.clientX - start.x, m.clientY - start.y) < 6)) return;
        held.value = { id, end, x: m.clientX - o.left, y: m.clientY - o.top };
        lay();
        if (was) push(id, (was.x - held.value.x) * 5, (was.y - held.value.y) * 5);
        m.preventDefault();
    };
    const done = (up: PointerEvent) => {
        if (up.pointerId !== e.pointerId) return;
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', done);
        removeEventListener('pointercancel', done);
        if (!held.value) return; // (a click)
        dragged = true;
        setTimeout(() => { dragged = false; });
        drop(up.type === 'pointerup');
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', done);
    addEventListener('pointercancel', done);
}
function drop(dropped: boolean) {
    const h = held.value!, c = cable(h.id), grip = c?.[h.end], el = box.value;
    held.value = null;
    if (dropped && c && grip && el) {
        const o = el.getBoundingClientRect(), reach = props.view === 'part' ? 42 : 34;
        const near = [...el.querySelectorAll<HTMLElement>('[data-jack]')].map((j) => {
            const r = j.getBoundingClientRect();
            return { id: j.dataset.jack!, d: Math.hypot(r.left + r.width / 2 - o.left - h.x, r.top + r.height / 2 - o.top - h.y) };
        }).filter((j) => j.d < reach && grip.fits.includes(j.id)).sort((p, q) => p.d - q.d)[0]?.id;
        const home = c.out ? '' : h.end === 'a' ? c.from : c.to;
        if (near && near !== home) {
            pulledAt.delete(c.id);
            if (grip.leaves && grip.pull) emit('patch', grip.pull);
            const act = jacks.value.get(near)?.act;
            if (act) emit('patch', act);
        } else if (!near && !c.out && grip.pull) {
            pulledAt.set(c.id, h.end);
            emit('patch', grip.pull);
        }
    }
    nextTick(() => lay(true));
}
/** A loose plug clicked: back in where it was */
function plugIn(id: string) {
    const c = cable(id), act = c && jacks.value.get(pulledAt.get(id) === 'a' ? c.from : c.to)?.act;
    if (act) emit('patch', act);
}
/** The click that ends a drag isn't one */
const swallow = (e: Event) => { if (dragged) { e.stopPropagation(); e.preventDefault(); } };
// A PLUG IN HAND END

let ro: ResizeObserver | null = null;
const onSize = () => lay();
onMounted(() => {
    addEventListener('resize', onSize);
    if (box.value) { ro = new ResizeObserver(onSize); ro.observe(box.value); }
});
onBeforeUnmount(() => { ro?.disconnect(); removeEventListener('resize', onSize); });
</script>

<style scoped>
/* THE PLACES START: the part's own back is where the part is, all four where the boxes are. Laid over
   the front, so only what's turned to us takes the pointer; and nowhere at all while the front shows */
.cb {
    position: relative;
    display: grid;
    align-self: start;
    pointer-events: none;
    z-index: 4;
}

:not([data-turning]) > .cb { display: none; }
.cb-plate, .cb-loose { pointer-events: auto; }

.cb-part {
    grid-area: part;
    height: var(--part-h);
    margin-top: 12px;
}

.cb-all {
    grid-area: parts-start / 1 / part-end / -1;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
    height: calc(var(--part-h) + 94px); /* (the boxes' 82 px and the 12 px under them) */
    margin-top: var(--parts-gap);
}
/* THE PLACES END */

/* THE TURN START: away on the left before they come, on the right once they've gone by (the part's
   own, as all four turn in) */
.cb-plate {
    transform: perspective(2400px) rotateY(-180deg);
    visibility: hidden;
    -webkit-backface-visibility: hidden;
    backface-visibility: hidden;
    transition: transform .46s cubic-bezier(.45, .05, .3, 1) calc(var(--i) * 65ms), visibility 0s .72s;
}

[data-cables="all"] .cb-part .cb-plate {
    transform: perspective(2400px) rotateY(180deg);
}

[data-cables="part"] .cb-part .cb-plate,
[data-cables="all"] .cb-all .cb-plate {
    transform: perspective(2400px) rotateY(0deg);
    visibility: visible;
    transition-delay: calc(var(--i) * 65ms), 0s;
}

@media (prefers-reduced-motion: reduce) {
    .cb-plate { transition: none; }
}
/* THE TURN END */

.cb-plate {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
    padding: 42px 14px 14px;
    border-radius: 16px;
    border: 1px solid rgb(255 255 255 / .12);
    background:
        repeating-linear-gradient(90deg, rgb(255 255 255 / .014) 0 1px, transparent 1px 3px),
        linear-gradient(165deg, color-mix(in oklab, var(--back-metal), white 9%), var(--back-metal) 45%, color-mix(in oklab, var(--back-metal), black 28%));
    box-shadow: inset 0 1px 0 rgb(255 255 255 / .16), 0 2px 0 rgb(0 0 0 / .55), 0 12px 24px rgb(0 0 0 / .42);
    color: #e9e7f2;
}

.cb-part .cb-plate {
    padding: 46px 22px 20px;
    border-radius: var(--piece-r);
}

/* (the first and the last box stand on their part's corner) */
.cb-part .is-song { border-top-left-radius: 0; }
.cb-part .is-fx { border-top-right-radius: 0; }

.cb-screw {
    position: absolute;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: linear-gradient(35deg, transparent 44%, #14151b 44% 56%, transparent 56%), radial-gradient(circle at 35% 30%, #c9ccd6, #777b89 70%);
    box-shadow: 0 1px 2px rgb(0 0 0 / .7);
}

.cb-screw:nth-of-type(1) { top: 12px; left: 12px; }
.cb-screw:nth-of-type(2) { top: 12px; right: 12px; transform: rotate(50deg); }
.cb-screw:nth-of-type(3) { bottom: 12px; left: 12px; transform: rotate(110deg); }
.cb-screw:nth-of-type(4) { bottom: 12px; right: 12px; transform: rotate(20deg); }

/* Along the top: the name, the tape that says how, the vents, all four's magnifier */
.cb-top {
    position: absolute;
    top: 6px;
    left: 36px;
    right: 36px;
    display: flex;
    align-items: center;
    gap: 14px;
    height: 24px;
}

.cb-name {
    font: 700 14px/1 var(--pt-font);
    letter-spacing: .2em;
    text-transform: uppercase;
    color: rgb(255 255 255 / .68);
}

.cb-vents {
    width: 214px;
    height: 11px;
    margin-left: auto;
    border-radius: 3px;
    background: repeating-linear-gradient(90deg, #0b0c11 0 5px, transparent 5px 11px);
    opacity: .85;
}

.cb-all .cb-vents { width: 60px; }

/* A label of embossed tape */
.cb-tape {
    margin: 0;
    padding: 5px 9px;
    border-radius: 2px;
    background: linear-gradient(#1d1f29, #111218);
    box-shadow: 0 1px 2px rgb(0 0 0 / .6), inset 0 1px 0 rgb(255 255 255 / .1);
    font: 700 11px/1 var(--pt-font);
    letter-spacing: .04em;
    white-space: nowrap;
    color: #f1efe6;
}

/* (all four's is in the gap over them, by the key that turned them round) */
.cb-all > .cb-tape {
    position: absolute;
    right: 146px;
    bottom: calc(100% + 33px);
    opacity: 0;
    visibility: hidden;
    transition: opacity .15s, visibility 0s .15s;
}

/* (a low window's gap is lower: DrumSequencer's --parts-gap) */
@media (max-height: 719.98px) {
    .cb-all > .cb-tape { bottom: calc(100% + 21px); }
}

[data-cables="all"] > .cb-all > .cb-tape {
    opacity: 1;
    visibility: visible;
    transition: opacity .2s .5s, visibility 0s .5s;
}

.cb-zoom {
    display: grid;
    place-items: center;
    width: 30px;
    height: 22px;
    padding: 0;
    border-radius: 6px;
}

.cb-zoom svg {
    width: 15px;
    height: 15px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
}

/* THE SOCKETS START: a bay's are in a recess, their words over them, so a cable never hides one */
.cb-row {
    display: flex;
    gap: 8px;
}

.cb-all .cb-row + .cb-row { margin-top: 8px; }

.cb-all .cb-row.corner {
    position: absolute;
    left: 34px;
    bottom: 26px;
    width: 84px;
}

.cb-part .cb-row { gap: 12px; }

.cb-bay {
    position: relative;
    display: flex;
    flex: 1 1 0;
    min-width: 0;
    padding: 29px 6px 9px;
    border-radius: 11px;
    background: linear-gradient(180deg, rgb(0 0 0 / .38), rgb(0 0 0 / .22));
    box-shadow: inset 0 1px 4px rgb(0 0 0 / .6), inset 0 0 0 1px rgb(255 255 255 / .05);
}

.cb-part .cb-bay { padding: 36px 8px 13px; }

.cb-title {
    position: absolute;
    top: 10px;
    left: 11px;
    right: 4px;
    overflow: hidden;
    font: 700 10.5px/1 var(--pt-font);
    letter-spacing: .06em;
    text-transform: uppercase;
    white-space: nowrap;
    color: rgb(255 255 255 / .66);
}

.cb-part .cb-title {
    top: 12px;
    left: 13px;
    font-size: 12px;
}

/* A pedal's own bay is the pedal, its light in the corner */
.cb-bay.toned { background: color-mix(in oklab, var(--tone), #17131f 72%); }
.cb-bay.toned .cb-title { color: color-mix(in oklab, var(--tone), white 20%); }

.cb-bay.toned::after {
    content: "";
    position: absolute;
    top: 11px;
    right: 12px;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: #4a1016;
}

.cb-bay.toned.lit { background: color-mix(in oklab, var(--tone), #17131f 46%); }
.cb-bay.toned.lit::after { background: #ff4545; box-shadow: 0 0 7px 1px #ff4545; }

.cb-jack {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    flex: 1 1 0;
    min-width: 0;
    padding: 4px 0;
    border: 0;
    border-radius: 9px;
    background: none;
    color: rgb(255 255 255 / .74);
    font: 700 10.5px/1 var(--pt-font);
    letter-spacing: .02em;
    white-space: nowrap;
}

.cb-part .cb-jack {
    gap: 9px;
    font-size: 12px;
}

button.cb-jack { cursor: pointer; }
.cb-jack.on { color: color-mix(in oklab, var(--jc, #fff), white 12%); }

.cb-jack:focus-visible,
.cb-zoom:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 1px;
}

.cb-word {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
}

.cb-word b { font-weight: inherit; }

.cb-holes {
    display: flex;
    justify-content: center;
    gap: 6px;
}

.cb-holes i {
    flex: none;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: radial-gradient(circle, #05060a 0 32%, #1a1c24 34% 40%, #8d93a3 44% 52%, #d9dce4 58%, #6b7080 70%, #2a2d38 74%);
    box-shadow: 0 1px 3px rgb(0 0 0 / .8);
    touch-action: none;
}

.cb-part .cb-holes i {
    width: 34px;
    height: 34px;
}

/* Two holes with one name share a groove, so a row of pairs isn't a row of holes */
.pair .cb-holes {
    gap: 2px;
    margin-block: -2px;
    padding: 2px;
    border-radius: 99px;
    background: rgb(0 0 0 / .55);
    box-shadow: inset 0 1px 2px rgb(0 0 0 / .7), 0 1px 0 rgb(255 255 255 / .08);
}

.cb-part .pair .cb-holes { margin-block: 1.5px; }

.cb-part .pair .cb-holes i {
    width: 27px;
    height: 27px;
}

/* A pedal's In and Out: a word over each */
.ends .cb-word,
.ends .cb-holes {
    display: flex;
    justify-content: space-around;
    width: 100%;
}

.ends .cb-word b {
    flex: 1;
    text-align: center;
}

.ends .cb-holes i { margin-inline: auto; }

button.cb-jack:not(.on):hover i,
.cb-jack.may i { box-shadow: 0 0 0 3px color-mix(in oklab, var(--jc, #fff), transparent 35%); }

button.cb-jack.on i { cursor: grab; }

.holding,
.holding * { cursor: grabbing !important; }

/* It would do nothing now (its title says what's missing) */
.cb-jack.idle { opacity: .5; }
.cb-jack.idle:focus-visible { opacity: 1; }

/* The key picked, on its way to the next bar */
.cb-jack.waits { animation: cb-waits .5s ease-in-out infinite alternate; }
@keyframes cb-waits { to { opacity: .45; } }
@media (prefers-reduced-motion: reduce) { .cb-jack.waits { animation: none; } }
/* THE SOCKETS END */

/* THE METAL START */
.cb-metal {
    position: relative;
    flex: 1 1 auto;
    min-height: 96px;
}

.cb-slots {
    position: absolute;
    left: 22px;
    right: 22px;
    bottom: 22px;
    height: min(72px, calc(100% - 34px));
    border-radius: 4px;
    background: repeating-linear-gradient(180deg, #0b0c11 0 6px, rgb(255 255 255 / .05) 6px 7px, transparent 7px 15px);
    opacity: .7;
}

.cb-part .cb-slots {
    right: auto;
    width: 36%;
    height: min(118px, calc(100% - 50px));
}

.cb-all .is-fx .cb-slots { right: 136px; }
.cb-all .is-song .cb-slots { left: 124px; }

.cb-fan {
    position: absolute;
    right: 24px;
    bottom: 14px;
    height: min(94px, calc(100% - 22px));
    aspect-ratio: 1;
    border-radius: 50%;
    background:
        linear-gradient(90deg, transparent 47%, #3a3d49 47% 53%, transparent 53%),
        linear-gradient(0deg, transparent 47%, #3a3d49 47% 53%, transparent 53%),
        repeating-radial-gradient(circle, #3a3d49 0 2.5px, #0b0c11 2.5px 9px);
    box-shadow: 0 0 0 4px #343743, inset 0 4px 14px rgb(0 0 0 / .8);
}

.cb-part .cb-fan {
    right: 48px;
    height: min(170px, calc(100% - 34px));
}

.cb-sticker {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 168px;
    padding: 8px;
    border-radius: 9px;
    background: #f3efe6;
    box-shadow: 0 2px 6px rgb(0 0 0 / .55);
    transform: translate(-50%, -50%) rotate(-6deg);
}

/* (of all four: beside its Tunes socket, clear of the cables) */
.cb-all .cb-sticker {
    left: 92px;
    top: -40px;
    width: 126px;
}

.cb-serial {
    position: absolute;
    right: 40px;
    bottom: 4px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 10px 14px;
    border-radius: 6px;
    background: #b9bcc6;
    box-shadow: 0 1px 2px rgb(0 0 0 / .6);
    font: 700 10px/1.2 var(--pt-font);
    letter-spacing: .04em;
    color: #23252d;
}

.cb-serial b {
    font-size: 12px;
    letter-spacing: .08em;
    text-transform: uppercase;
}
/* THE METAL END */

.cb-loose {
    position: absolute;
    width: 34px;
    height: 46px;
    margin: -23px 0 0 -17px;
    padding: 0;
    border: 0;
    background: none;
    cursor: grab;
    touch-action: none;
    z-index: 6;
}

.cb-cords {
    position: absolute;
    top: 0;
    left: 0;
    overflow: visible;
    pointer-events: none;
    opacity: 0;
    transition: opacity .12s;
    z-index: 5;
}

.cb-cords.up {
    opacity: 1;
    transition: opacity .2s;
}
</style>
