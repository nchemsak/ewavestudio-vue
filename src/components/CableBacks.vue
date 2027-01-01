<!-- src/components/CableBacks.vue -->
<!-- The backs of the Full view's four parts, "All cables" (the plan's items 83 and 89): four plates in the
     boxes' places, in the order the sound travels, with the cables between them. What's on them, and which
     of the front's switches each cable or key is, is src/lib/cables.ts; the front is PartBoxes.vue and
     DrumSequencer. docs/cables.md.
     A key with a lamp turns something on; a cable says where something goes. The coloured cables are yours:
     while a plug is in hand the sockets it fits light up, and a label says what they are. Put in one of
     them it goes there; dropped on a socket it doesn't fit, or off the board, it swings back; dropped on
     bare metal it hangs loose, and a label says what that means. A click on a socket does the same. The
     black cables stay. The pads and Play stay at the front, so what's patched is heard at once, and a
     cable gets slightly lighter as a note goes through it.
     A chunk of its own, fetched as the Full view shows. -->
<template>
    <div ref="box" class="cb" :class="{ holding: held }" :inert="!open" @click.capture="swallow">
        <p class="cb-tape">Pull a plug and put it where you want it. Black cables stay.</p>
        <section v-for="(p, i) in back.plates" :key="p.id" class="cb-plate" :class="`is-${p.id}`" :style="{ '--i': i }" role="group" :aria-label="`The back of ${p.name}`">
            <i v-for="k in 4" :key="k" class="cb-screw" aria-hidden="true"></i>
            <div class="cb-top" aria-hidden="true"><span class="cb-name">{{ p.name }}</span><i class="cb-vents"></i></div>

            <div v-for="(row, r) in p.rows" :key="r" class="cb-row">
                <div v-for="b in row" :key="b.title" class="cb-bay" :style="b.px ? { flex: `0 0 ${b.px}px`, marginLeft: 'auto' } : { flexGrow: b.size ?? 1 }">
                    <span class="cb-title">{{ b.title }}</span>
                    <component :is="j.act ? 'button' : 'span'" v-for="j in b.jacks" :key="j.id" :type="j.act ? 'button' : undefined" class="cb-jack"
                        :class="{ on: j.on, may: may.includes(j.id), its: held && its === j.id, idle: j.why }" :style="{ '--jc': j.colour }"
                        :aria-pressed="j.act ? !!j.on : undefined" :aria-label="j.act && j.says" :title="tip(j)" :aria-hidden="!j.act || undefined" @click="j.act && emit('patch', j.act)">
                        <span class="cb-word">{{ j.name }}</span>
                        <!-- (a cable's end stays where it is as its key goes down) -->
                        <span v-if="j.key" class="cb-seat" :data-jack="j.id"><i class="cb-key hw-cap" :class="{ 'hw-down': j.on }"></i></span>
                        <i v-else class="cb-hole" :class="{ plugged: takes.has(j.id) }" :data-jack="j.id" @pointerdown="grab($event, j.id)"></i>
                    </component>
                </div>
            </div>

            <!-- Bare metal, which the cables hang over: vents, a sticker, a fan -->
            <div class="cb-metal" aria-hidden="true">
                <i class="cb-slots"></i>
                <AppLogo v-if="p.id === 'compose'" class="cb-sticker" words />
                <i v-if="p.id === 'fx'" class="cb-fan"></i>
            </div>
        </section>

        <svg class="cb-cords" :class="{ up: corded }" :width="size.w" :height="size.h" aria-hidden="true">
            <CordShape v-for="(c, i) in cords" :key="`s-${c.id}`" shadow :d="shades[i] ?? ''" :width="c.width" :plugs="plugs[i]" />
            <CordShape v-for="(c, i) in cords" :key="c.id" :data-cord="c.id" :d="paths[i] ?? ''" :colour="c.colour" :width="c.width" :plugs="plugs[i]" />
        </svg>
        <!-- (their light as notes pass, on a layer of its own) -->
        <canvas ref="canvas" class="cb-cords cb-light" :class="{ up: corded }" aria-hidden="true"></canvas>
        <!-- A plug that hangs loose: take it where it hangs, or click it to put it back -->
        <button v-for="l in loose" :key="l.id" type="button" class="cb-loose" :style="{ left: `${l.x}px`, top: `${l.y}px`, rotate: `${l.turn}deg` }" aria-hidden="true" tabindex="-1"
            @pointerdown="take($event, l.id, l.end)" @click="plugIn(l.id)"></button>
        <!-- What a loose plug means, or where the one in hand fits (the sockets say so to a screen reader) -->
        <p v-for="t in labels" :key="t.text" class="cb-label" :class="{ beside: t.beside }" :style="{ left: `${t.x}px`, top: `${t.y}px` }" aria-hidden="true">{{ t.text }}</p>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch, type Ref } from 'vue';
import AppLogo from './AppLogo.vue';
import CordShape, { type CordPlug } from './CordShape.vue';
import { useCords, type CordSpec } from '../composables/useCords';
import { allBacks, lightIn, type Act, type Back, type Cable, type Jack, type PatchState } from '../lib/cables';
import type { MachineId } from '../lib/machines/mix';

const props = defineProps<{
    /** Turned to face us */
    open: boolean;
    state: PatchState;
    /** Refs, so a step doesn't redraw the plates */
    clock: { step: Ref<number>; playing: Ref<boolean> };
    /** Whether an instrument plays at a step */
    hits: (step: number, id: MachineId) => boolean;
}>();
const emit = defineEmits<{ (e: 'patch', act: Act): void }>();

// Turned away, the board keeps what it showed, so it doesn't change on its way round
const back = shallowRef<Back>(allBacks(props.state));
watch(() => (props.open ? allBacks(props.state) : null), (b) => { if (b) back.value = b; });
const jacks = computed(() => new Map(back.value.plates.flatMap((p) => p.rows.flat()).flatMap((b) => b.jacks).map((j) => [j.id, j])));
const cable = (id: string): Cable | undefined => back.value.cables.find((c) => c.id === id);
/** The sockets with a plug in them that can be taken */
const takes = computed(() => new Set(back.value.cables.flatMap((c) => (c.out ? [] : [c.a && c.from, c.b && c.to].filter(Boolean)))));
const tip = (j: Jack) => j.why ?? (!j.act ? undefined : j.key ? `Turn ${j.name} ${j.on ? 'off' : 'on'}` : j.on ? j.says : `Plug in: ${j.says}`);

// THE CORDS START
const box = ref<HTMLElement | null>(null);
const size = ref({ w: 0, h: 0 });
const corded = ref(false); // they swing in once the plates have turned
const { cords, paths, shades, plugs, canvas, set, run, push } = useCords();
type Point = { x: number; y: number };
/** `w`: a socket's width; `s`: a plug's size in it */
type Spot = Point & { w: number; s: number };
type End = 'a' | 'b';
const loose = ref<(Point & { id: string; end: End; turn: number })[]>([]);
const labels = ref<(Point & { text: string; beside?: boolean })[]>([]);
/** The end each cable was pulled out at (the far one, when it was switched off elsewhere) */
const pulledAt = new Map<string, End>();
const HOLE = 26, TIP = 39; // (a socket's width; a loose plug's length, past the cord's end)
const flat = (p: Point) => ({ x: p.x, y: p.y, dx: 0, dy: 0 });
const inIt = (p: Spot): CordPlug => ({ kind: 'front', x: p.x, y: p.y, size: p.s });

function spots(): Map<string, Spot> {
    const el = box.value!, o = el.getBoundingClientRect(), at = new Map<string, Spot>();
    el.querySelectorAll<HTMLElement>('[data-jack]').forEach((j) => {
        const r = j.getBoundingClientRect();
        if (r.width) at.set(j.dataset.jack!, { x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top, w: r.width, s: r.width / HOLE });
    });
    return at;
}

/** Where every cable hangs now, each by itself: none looks at how many there are, or which are in (they moved
    when another was switched, until item 89). `move`: a plug that has to be in another socket goes there */
function lay(move = false) {
    const el = box.value;
    if (!el || !corded.value) return;
    const o = el.getBoundingClientRect(), at = spots(), hand = held.value;
    size.value = { w: Math.round(o.width), h: Math.round(o.height) };
    const old = new Set(cords.value.map((c) => c.id));
    const list: CordSpec[] = [], hanging: typeof loose.value = [];
    for (const c of back.value.cables) {
        const a = at.get(c.from);
        // (the speakers' leaves by the page's side)
        const b = c.to !== 'page' ? at.get(c.to) : a && { x: innerWidth - o.left + 40, y: a.y + 70, w: 0, s: 0 };
        if (!a || !b) continue;
        const spec = { id: c.id, colour: c.colour, light: lightIn(c), width: c.width ?? 8.6 };
        const add = (from: Point, to: Point, hang: CordSpec['hang'], its: CordPlug[], off?: number) => list.push({ ...spec, a: flat(from), b: flat(to), hang, plugs: its, off });
        if (hand?.id === c.id) {
            // In hand: its tip away from the cord; over a socket it fits it's in that already
            const fixed = hand.end === 'a' ? b : a, over = hand.over ? at.get(hand.over) : undefined;
            const side = Math.max(-1, Math.min(1, (hand.x - fixed.x) / 160));
            const plug: CordPlug = over ? inIt(over) : { kind: 'loose', x: hand.x, y: hand.y, turn: 180 + side * 38 };
            const near = { sag: 96, lean: 0 }, far = over ? near : { sag: 52, lean: -.7 * side };
            if (hand.end === 'a') add(over ?? hand, b, { sagA: far.sag, leanA: far.lean, sagB: near.sag }, [plug, inIt(b)]);
            else add(a, over ?? hand, { sagA: near.sag, sagB: far.sag, leanB: far.lean }, [inIt(a), plug]);
        } else if (c.out) {
            // Pulled out: it hangs from the socket it's still in, its plug at the end
            const end = pulledAt.get(c.id) ?? 'b', from = end === 'b' ? a : b, d = c.dangle ?? { x: 20, y: 110, turn: 0 };
            const to = { x: from.x + d.x, y: from.y + d.y }, turn = (d.turn * Math.PI) / 180, short = d.y < 60;
            const plug: CordPlug = { kind: 'loose', ...to, turn: d.turn };
            // (out of the socket it falls, and it comes into the plug along its length)
            const lead = short ? 20 : 40, fall = short ? 40 : 46;
            const hang = { sag: fall, lean: d.x / 90 }, into = { sag: -Math.cos(turn) * lead, lean: -Math.tan(turn) };
            hanging.push({ id: c.id, end, turn: d.turn, x: to.x - Math.sin(turn) * 18, y: to.y + Math.cos(turn) * 18 });
            if (end === 'b') add(from, to, { sagA: hang.sag, leanA: hang.lean, sagB: into.sag, leanB: into.lean }, [inIt(from), plug]);
            else add(to, from, { sagA: into.sag, leanA: into.lean, sagB: hang.sag, leanB: hang.lean }, [plug, inIt(from)]);
        } else if (c.link) add({ x: a.x + a.w / 2 - 2, y: a.y + 2 }, { x: b.x - b.w / 2 + 2, y: b.y + 2 }, c.hang, [], 4);
        else add(a, b, c.hang, c.to === 'page' ? [inIt(a)] : [inIt(a), inIt(b)]);
    }
    loose.value = hanging;
    labels.value = hand ? [inHand(hand, o.width)] : back.value.notes.flatMap((t) => {
        const its = hanging.filter((l) => t.of.includes(l.id));
        if (!its.length) return [];
        if (t.beside) return [{ text: t.text, x: its[0].x + TIP - 8, y: its[0].y, beside: true }];
        return [{ text: t.text, x: inside(its.reduce((n, l) => n + l.x, 0) / its.length, t.text, o.width), y: Math.max(...its.map((l) => l.y)) + 40 }];
    });
    set(list, move);
    list.forEach((c, i) => { if (!old.has(c.id)) push(c.id, (i % 2 ? 1 : -1) * 130, 170); });
}
/** A label's middle, so that it stays on the board (its letters are 6.9 px wide) */
const inside = (x: number, text: string, width: number) => { const half = text.length * 3.45 + 14; return Math.max(half, Math.min(width - half, x)); };

// They're measured flat, once the turn's over; and gone as soon as it's turned away
watch(() => props.open, async (open) => {
    corded.value = false;
    set([]);
    loose.value = [];
    labels.value = [];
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
    for (const c of back.value.cables) if (!c.out && c.by?.some((id) => props.hits(s, id))) run(c.id, c.after);
});
// THE CORDS END

// A PLUG IN HAND START
/** `over`: the socket it fits that it's at; `up`: a finger's label goes over it, not under the hand */
type Held = Point & { id: string; end: End; over: string; up: boolean };
const held = ref<Held | null>(null);
/** The sockets it fits, ringed while it's in hand, and the one its other end is in */
const may = computed(() => (held.value ? cable(held.value.id)?.[held.value.end]?.fits ?? [] : []));
const its = computed(() => { const c = held.value && cable(held.value.id); return c ? (held.value!.end === 'a' ? c.to : c.from) : ''; });
const inHand = (h: Held, width: number) => {
    const text = cable(h.id)?.[h.end]?.says ?? '';
    return { text, x: inside(h.x, text, width), y: h.y + (h.up ? -92 : 58) };
};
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
        const at = { x: m.clientX - o.left, y: m.clientY - o.top };
        held.value = { id, end, ...at, over: nearest(at, cable(id)?.[end]?.fits ?? []), up: e.pointerType === 'touch' };
        lay();
        if (was) push(id, (was.x - at.x) * 5, (was.y - at.y) * 5);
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
function nearest(p: Point, ids: string[]) {
    const at = spots(), far = (id: string) => { const s = at.get(id); return s ? Math.hypot(s.x - p.x, s.y - p.y) : Infinity; };
    const [id] = [...ids].sort((m, n) => far(m) - far(n));
    return id && far(id) < 30 ? id : '';
}
/** On a plate, but in no bay: the sockets' and the keys' own places */
function onMetal(p: Point) {
    const o = box.value!.getBoundingClientRect(), x = p.x + o.left, y = p.y + o.top;
    const within = (e: Element) => { const r = e.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
    return within(box.value!) && ![...box.value!.querySelectorAll('.cb-bay')].some(within);
}
function drop(dropped: boolean) {
    const h = held.value!, c = cable(h.id), pull = c?.[h.end]?.pull;
    held.value = null;
    if (dropped && c) {
        const home = c.out ? '' : h.end === 'a' ? c.from : c.to;
        if (h.over && h.over !== home) {
            pulledAt.delete(c.id);
            const act = jacks.value.get(h.over)?.act;
            if (act) emit('patch', act);
        } else if (!h.over && !c.out && pull && onMetal(h)) {
            pulledAt.set(c.id, h.end);
            emit('patch', pull);
        }
    }
    nextTick(() => lay(true)); // (anywhere else: back where it was)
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
/* THE PLACES START: where the boxes and the open part are. Laid over the front, so only what's turned to us
   takes the pointer; and nowhere at all while the front shows */
.cb {
    position: relative;
    display: grid;
    grid-area: parts-start / 1 / part-end / -1;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
    align-self: start;
    height: calc(var(--part-h) + 94px); /* (the boxes' 82 px and the 12 px under them) */
    margin-top: var(--parts-gap);
    pointer-events: none;
    z-index: 4;
}

:not([data-turning]) > .cb { display: none; }
.cb-plate, .cb-loose { pointer-events: auto; }
/* THE PLACES END */

/* THE TURN START */
.cb-plate {
    transform: perspective(2400px) rotateY(-180deg);
    visibility: hidden;
    -webkit-backface-visibility: hidden;
    backface-visibility: hidden;
    transition: transform .46s cubic-bezier(.45, .05, .3, 1) calc(var(--i) * 65ms), visibility 0s .72s;
}

[data-cables="all"] .cb-plate {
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
    gap: 22px;
    min-width: 0;
    padding: 42px 14px 14px;
    border-radius: 16px;
    border: 1px solid rgb(255 255 255 / .12);
    background:
        repeating-linear-gradient(90deg, rgb(255 255 255 / .014) 0 1px, transparent 1px 3px),
        linear-gradient(165deg, color-mix(in oklab, var(--back-metal), white 9%), var(--back-metal) 45%, color-mix(in oklab, var(--back-metal), black 28%));
    box-shadow: inset 0 1px 0 rgb(255 255 255 / .16), 0 2px 0 rgb(0 0 0 / .55), 0 12px 24px rgb(0 0 0 / .42);
    color: #e9e7e2;
}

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

/* Along the top: the name and the vents */
.cb-top {
    position: absolute;
    top: 6px;
    left: 36px;
    right: 62px;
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
    width: 60px;
    height: 11px;
    margin-left: auto;
    border-radius: 3px;
    background: repeating-linear-gradient(90deg, #0b0c11 0 5px, transparent 5px 11px);
    opacity: .85;
}

/* A label of embossed tape, in the gap over them, by the key that turned them round */
.cb-tape {
    position: absolute;
    right: 146px;
    bottom: calc(100% + 33px);
    margin: 0;
    padding: 5px 9px;
    border-radius: 2px;
    background: linear-gradient(color-mix(in oklab, var(--back-metal), black 30%), color-mix(in oklab, var(--back-metal), black 58%));
    box-shadow: 0 1px 2px rgb(0 0 0 / .6), inset 0 1px 0 rgb(255 255 255 / .1);
    font: 700 11px/1 var(--pt-font);
    letter-spacing: .04em;
    white-space: nowrap;
    color: #f1efe6;
    opacity: 0;
    visibility: hidden;
    transition: opacity .15s, visibility 0s .15s;
}

/* (a low window's gap is lower: DrumSequencer's --parts-gap) */
@media (max-height: 719.98px) {
    .cb-tape { bottom: calc(100% + 21px); }
}

[data-cables="all"] > .cb > .cb-tape {
    opacity: 1;
    visibility: visible;
    transition: opacity .2s .5s, visibility 0s .5s;
}

/* One of paper: what a loose plug means, or where the one in hand fits */
.cb-label {
    position: absolute;
    margin: 0;
    padding: 5px 9px;
    border-radius: 3px;
    background: #efe6cf;
    box-shadow: 0 3px 7px rgb(0 0 0 / .56);
    font: 600 11.5px/1.25 var(--pt-font);
    white-space: nowrap;
    color: #2a2622;
    transform: translateX(-50%) rotate(-1.6deg);
    pointer-events: none;
    z-index: 7;
}

.cb-label.beside {
    padding-block: 3px;
    transform: translateY(-50%) rotate(-1.6deg);
}

/* THE SOCKETS START: a bay's are in a recess, their words over them, so a cable never hides one */
.cb-row {
    display: flex;
    gap: 8px;
}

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
    transition: opacity .15s;
}

button.cb-jack { cursor: pointer; }
.cb-jack.on { color: color-mix(in oklab, var(--jc, #fff), white 12%); }

.cb-jack:focus-visible {
    outline: 2px solid var(--pt-ring);
    outline-offset: 1px;
}

.cb-word {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
}

.cb-hole {
    flex: none;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: radial-gradient(circle, #05060a 0 32%, #1a1c24 34% 40%, #8d93a3 44% 52%, #d9dce4 58%, #6b7080 70%, #2a2d38 74%);
    box-shadow: 0 1px 3px rgb(0 0 0 / .8);
    touch-action: none;
}

.cb-hole.plugged { cursor: grab; }
button.cb-jack:not(.on):hover .cb-hole { box-shadow: 0 0 0 3px color-mix(in oklab, var(--jc, #fff), transparent 35%); }

.cb-seat {
    flex: none;
    width: 38px;
    height: 27px;
    margin-block: -.5px;
}

/* A key with a lamp: what turns something on (its cap is the metal's, a step lighter) */
.cb-key {
    --cap-hi: color-mix(in oklab, var(--back-metal), white 30%);
    --cap-lo: color-mix(in oklab, var(--back-metal), white 13%);
    --cap-edge: color-mix(in oklab, var(--back-metal), black 62%);
    display: grid;
    place-items: center;
    height: 100%;
    border-radius: 7px;
    outline: 1px solid rgb(0 0 0 / .5);
}

/* (down it's in the dark of the recess, so a step lighter) */
.cb-key.hw-down {
    --cap-hi: color-mix(in oklab, var(--back-metal), white 36%);
    --cap-lo: color-mix(in oklab, var(--back-metal), white 24%);
}

.cb-key::before {
    content: "";
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: #1d1b1f;
    box-shadow: inset 0 1px 2px #000;
}

.cb-key.hw-down::before {
    background: var(--hw-led);
    box-shadow: 0 0 8px var(--hw-led);
}

button.cb-jack:hover .cb-key { filter: brightness(1.12); }

/* With a plug in hand: what it fits is lit, the rest steps back */
.holding,
.holding * { cursor: grabbing !important; }

.holding .cb-jack:not(.may, .its) { opacity: .38; }
.holding .cb-jack.may { color: var(--hw-led); opacity: 1; }
.cb-jack.may .cb-hole { box-shadow: 0 0 0 3px var(--hw-led), 0 0 18px 4px color-mix(in oklab, var(--hw-led), transparent 45%); }

/* It would do nothing now (its title says what's missing) */
.cb-jack.idle { opacity: .5; }
.cb-jack.idle:focus-visible { opacity: 1; }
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

.is-fx .cb-slots { right: 136px; }
.is-song .cb-slots { left: 124px; }

.cb-fan {
    --grille: color-mix(in oklab, var(--back-metal), white 8%);
    position: absolute;
    right: 24px;
    bottom: 14px;
    height: min(94px, calc(100% - 22px));
    aspect-ratio: 1;
    border-radius: 50%;
    background:
        linear-gradient(90deg, transparent 47%, var(--grille) 47% 53%, transparent 53%),
        linear-gradient(0deg, transparent 47%, var(--grille) 47% 53%, transparent 53%),
        repeating-radial-gradient(circle, var(--grille) 0 2.5px, #0b0c11 2.5px 9px);
    box-shadow: 0 0 0 4px color-mix(in oklab, var(--back-metal), white 5%), inset 0 4px 14px rgb(0 0 0 / .8);
}

/* (beside its Tunes socket, clear of the cables) */
.cb-sticker {
    position: absolute;
    left: 92px;
    top: -40px;
    --logo-size: 48px;
    --pt-text-strong: #2b2541;
    padding: 8px 14px 8px 9px;
    border-radius: 9px;
    background: #f3efe6;
    box-shadow: 0 2px 6px rgb(0 0 0 / .55);
    transform: translate(-50%, -50%) rotate(-6deg);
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

.cb-light { will-change: transform; } /* (a layer of its own) */

.cb-cords.up {
    opacity: 1;
    transition: opacity .2s;
}
</style>
