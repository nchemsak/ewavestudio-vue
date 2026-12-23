<!-- src/components/Mock83Wires.vue
     Item 83's mockups G and H (no PR): E's cables behind F's front. The pads, Play and the
     instruments stay as they are, so what's patched is seen and heard at once.
       g: the Cables key, over the boxes, turns the four parts round together.
       h: the open part turns round by itself (its box says so), its back the page's width.
     What's on them, and what each cable stands for, is src/lib/mock83Wiring.ts. A click on a socket
     plugs it in or pulls it out; a plug can also be taken in hand and dropped in another socket. -->
<template>
    <button v-if="look === 'g'" type="button" class="hw-cap hw-led-left m83w-key" :class="{ 'hw-down': open }" :aria-pressed="open"
        :title="open ? 'Turn everything back to the front' : 'Turn everything round: the cables are on the back'" @click="emit('turn')">Cables</button>

    <div v-if="used" ref="box" class="m83w" :class="[`m83w-${look}`, { holding: held }]" :inert="!open" @click.capture="swallow">
        <section v-for="(p, i) in shown" :key="p.id" class="m83w-plate" :class="`is-${p.id}`" :style="{ '--i': i }" :aria-label="`${p.name}, the back`">
            <i v-for="k in 4" :key="k" class="m83w-screw" aria-hidden="true"></i>
            <span class="m83w-name" aria-hidden="true">{{ p.name }}</span>
            <i class="m83w-vents" aria-hidden="true"></i>
            <div v-for="(row, r) in p.corner ? [...p.rows, [p.corner]] : p.rows" :key="r" class="m83w-row" :class="{ corner: r === p.rows.length }">
                <div v-for="b in row" :key="b.title" class="m83w-bay" :class="{ toned: b.tone, lit: b.lit }" :style="b.px ? { flex: `0 0 ${b.px}px`, marginLeft: 'auto' } : { flexGrow: b.flex ?? 1, '--tone': b.tone }">
                    <span class="m83w-title">{{ b.title }}</span>
                    <component :is="j.act ? 'button' : 'span'" v-for="j in b.jacks" :key="j.id" :type="j.act ? 'button' : undefined"
                        class="m83w-jack" :class="{ on: j.on, pair: j.pair, may: may.includes(j.id) }" :style="{ '--jc': j.colour, flexGrow: j.pair ? 1.7 : 1 }"
                        :aria-pressed="j.act ? !!j.on : undefined" :aria-label="j.act ? j.say ?? j.name : undefined" :title="j.act ? j.say : undefined"
                        @click="j.act && emit('patch', ...j.act)">
                        <span class="m83w-holes"><i :data-jack="j.id" @pointerdown="grab($event, j.id)"></i><i v-if="j.pair" :data-jack="`${j.id}-b`" @pointerdown="grab($event, `${j.id}-b`)"></i></span>
                        <span class="m83w-word">{{ j.name }}</span>
                    </component>
                </div>
            </div>
            <div class="m83w-metal" aria-hidden="true">
                <i class="m83w-slots"></i>
                <img v-if="p.id === 'compose'" class="m83w-sticker" :src="logo" alt="" />
                <span v-if="p.id === 'sound' && look === 'h'" class="m83w-serial"><b>Ephemeral Wave Studio 2</b>Made in a browser. No batteries needed.</span>
                <i v-if="p.id === 'fx' || (p.id === 'song' && look === 'h')" class="m83w-fan"></i>
            </div>
        </section>
        <button v-for="l in loose" :key="l.id" type="button" class="m83w-loose" :style="{ left: `${l.x}px`, top: `${l.y}px` }" aria-hidden="true" tabindex="-1"
            @pointerdown="take($event, l.id, 'b')" @click="plugIn(l.id)"></button>
        <svg ref="svg" class="m83-cords m83w-cords" :class="{ up: corded }" :width="size.w" :height="size.h" aria-hidden="true">
            <g v-for="(c, i) in cords" :key="c.id">
                <Mock83Cord :d="paths[i] ?? ''" :r="backs[i] ?? ''" :colour="c.colour" :width="c.width" :plugs="plugs[i]" />
                <path v-for="k in 3" :key="k" class="m83-run" :data-light="c.id" :style="{ '--k': c.colour }" pathLength="100" />
            </g>
        </svg>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import logo from '../assets/eWaveLogo.webp';
import Mock83Cord from './Mock83Cord.vue';
import { useMock83Cords, type CordSpec } from '../composables/useMock83Cords';
import { wiring, type Cable, type PatchState } from '../lib/mock83Wiring';

const props = defineProps<{
    look: 'g' | 'h';
    open: boolean;
    /** The part open on the front: song, compose, sound or fx */
    part: string;
    state: PatchState;
    /** 0–15, the step playing */
    step: number;
    playing: boolean;
    /** Whether an instrument plays at a step */
    hits: (step: number, id?: string) => boolean;
}>();
const emit = defineEmits<{ (e: 'turn'): void; (e: 'patch', kind: string, id: string): void }>();

const wires = computed(() => wiring(props.look, props.state));
const shown = computed(() => (props.look === 'g' ? wires.value.plates : wires.value.plates.filter((p) => p.id === props.part)));
const actOf = (id: string) => wires.value.plates.flatMap((p) => [...p.rows.flat(), ...(p.corner ? [p.corner] : [])]).flatMap((b) => b.jacks).find((j) => j.id === id)?.act;

const used = ref(false), corded = ref(false);
const box = ref<HTMLElement | null>(null), svg = ref<SVGSVGElement | null>(null);
const size = ref({ w: 0, h: 0 });
const { cords, paths, backs, plugs, set, run, push } = useMock83Cords(svg);
type Pt = { x: number; y: number };

// THE CORDS START
const loose = ref<(Pt & { id: string })[]>([]);
function lay(move = false) {
    const el = box.value;
    if (!el || !corded.value) return;
    const o = el.getBoundingClientRect(), big = props.look === 'h';
    size.value = { w: Math.round(o.width), h: Math.round(o.height) };
    const at = (id: string) => { const r = el.querySelector(`[data-jack="${id}"]`)?.getBoundingClientRect(); return r && r.width ? { x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top, s: r.width / 32 * 1.15 } : null; };
    const list: CordSpec[] = [], hanging: (Pt & { id: string })[] = [];
    wires.value.cables.forEach((c, k) => {
        // (the speakers' leaves the page at the side it's nearer)
        const a = at(c.from), b = c.to === 'page' ? a && { x: a.x < o.width / 2 ? -o.left - 40 : innerWidth - o.left + 40, y: a.y + (big ? 130 : 46), s: 0 } : at(c.to);
        if (!a || !b) return;
        const width = c.width ?? (big ? 9.5 : 8), hand = held.value?.id === c.id ? held.value : null;
        const from = hand?.end === 'a' ? { ...hand, s: a.s * 1.2 } : a, to = hand?.end === 'b' ? { ...hand, s: b.s * 1.2 } : b;
        const spec = { id: c.id, colour: c.colour, width };
        const front = (p: Pt & { s: number }) => ({ kind: 'front' as const, x: p.x, y: p.y, size: p.s });
        if (c.out && hand?.end !== 'b') {
            // Pulled out: it hangs from the socket it's still in, its plug at the end
            const S = big ? .95 : .8, end = { x: from.x + Math.sign(b.x - from.x || 1) * (16 + (k % 3) * 9), y: from.y + (big ? 142 : 106) + (k % 3) * 11 };
            hanging.push({ id: c.id, x: end.x, y: end.y - 14 });
            list.push({ ...spec, a: { ...from, dx: 0, dy: 0 }, b: { x: end.x, y: end.y - 30 * S, dx: 0, dy: -1 }, hang: { reach: 24, sagA: 58, sagB: 0 }, plugs: [front(from), { kind: 'side', ...end, turn: 270, size: S }] });
            return;
        }
        const far = Math.hypot(to.x - from.x, to.y - from.y);
        // (never below its own metal: a cord's belly is three quarters of its sag)
        const sag = c.hang ?? Math.min((o.height - Math.max(from.y, to.y) - 18) / .75, (big ? 62 + far * .34 : 74 + far * .15) + (k % 4) * 9);
        list.push({ ...spec, a: { ...from, dx: 0, dy: 0 }, b: { ...to, dx: 0, dy: 0 }, hang: c.to === 'page' ? { sagA: big ? 150 : 60, sagB: 0 } : { sagA: sag }, plugs: c.to === 'page' ? [front(from)] : [front(from), front(to)] });
    });
    loose.value = hanging;
    set(list, move);
}
const swing = () => cords.value.forEach((c, i) => push(c.id, (i % 2 ? 1 : -1) * 130, 170));
// THE CORDS END

// THE TURN START
let turns = 0;
watch(() => props.open, async (open) => {
    if (open) used.value = true;
    await nextTick();
    const grid = document.querySelector<HTMLElement>('.ds-grid');
    if (!grid) return;
    const turn = ++turns;
    if (!open) corded.value = false;
    // (a frame, so a back drawn for the first time starts turned away)
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    grid.classList.toggle('m83-turned', open);
    const fronts = props.look === 'g' ? '.m83f-part, .ds-rail, .ds-sound, .ds-compose' : '.ds-rail, .ds-sound, .ds-compose';
    grid.querySelectorAll<HTMLElement>(fronts).forEach((e) => { e.inert = open; });
    if (!open) return;
    // The cords swing in once every piece has turned
    await Promise.allSettled(grid.getAnimations({ subtree: true }).filter((a) => (a as CSSTransition).transitionProperty === 'transform').map((a) => a.finished));
    if (turn !== turns) return;
    corded.value = true;
    await nextTick();
    lay();
    swing();
});
watch(() => (props.look === 'h' && props.open ? `${props.part} ${props.part === 'sound' ? props.state.chosen : ''}` : ''), async (now, was) => {
    if (!now || !was) return;
    await nextTick();
    lay();
    swing();
});
watch(wires, () => nextTick(() => lay(true)));
// THE TURN END

// A PLUG IN HAND START
const held = ref<(Pt & { id: string; end: 'a' | 'b' }) | null>(null);
const cable = (id: string): Cable | undefined => wires.value.cables.find((c) => c.id === id);
const may = computed(() => (held.value ? cable(held.value.id)?.[held.value.end] ?? [] : []));
let dragged = false;
function grab(e: PointerEvent, jack: string) {
    const c = wires.value.cables.find((x) => (x.b && !x.out && x.to === jack) || (x.a && x.from === jack) || (x.pull && !x.out && x.from === jack));
    if (c) take(e, c.id, c.to === jack && !c.out ? 'b' : c.a ? 'a' : 'b');
}
function take(e: PointerEvent, id: string, end: 'a' | 'b') {
    if (e.button) return;
    const from = { x: e.clientX, y: e.clientY };
    const move = (m: PointerEvent) => {
        const o = box.value?.getBoundingClientRect();
        if (!o || (!held.value && Math.hypot(m.clientX - from.x, m.clientY - from.y) < 6)) return;
        const was = held.value;
        held.value = { id, end, x: m.clientX - o.left, y: m.clientY - o.top };
        lay();
        if (was) push(id, (was.x - held.value.x) * 5, (was.y - held.value.y) * 5);
        m.preventDefault();
    };
    const done = (up: PointerEvent) => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', done);
        removeEventListener('pointercancel', done);
        if (!held.value) return;
        dragged = true;
        setTimeout(() => { dragged = false; });
        drop(up.type === 'pointerup');
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', done);
    addEventListener('pointercancel', done);
}
function drop(dropped: boolean) {
    const h = held.value!, c = cable(h.id), el = box.value;
    held.value = null;
    if (dropped && c && el) {
        const o = el.getBoundingClientRect();
        const near = Array.from(el.querySelectorAll<HTMLElement>('[data-jack]')).map((j) => { const r = j.getBoundingClientRect(); return { id: j.dataset.jack!, d: Math.hypot(r.left + r.width / 2 - o.left - h.x, r.top + r.height / 2 - o.top - h.y) }; })
            .filter((j) => j.d < 42 && (c[h.end] ?? []).includes(j.id)).sort((a, b) => a.d - b.d)[0]?.id;
        const here = h.end === 'a' ? c.from : c.out ? '' : c.to, act = near ? actOf(near) : h.end === 'b' && !c.out ? c.pull : undefined;
        if (act && near !== here) emit('patch', ...act);
    }
    nextTick(() => lay(true));
}
const plugIn = (id: string) => { const act = actOf(cable(id)?.to ?? ''); if (act) emit('patch', ...act); };
const swallow = (e: Event) => { if (dragged) { e.stopPropagation(); e.preventDefault(); } };
// A PLUG IN HAND END

watch(() => (props.playing && props.open ? props.step : -1), (s) => {
    if (s < 0) return;
    const on = new Set(cords.value.map((c) => c.id));
    for (const c of wires.value.cables) if (!c.out && on.has(c.id) && c.by?.some((id) => props.hits(s, id))) run(c.id, c.after);
});
const onSize = () => lay();
let ro: ResizeObserver | null = null;
watch(box, (el) => { ro?.disconnect(); if (el) { ro = new ResizeObserver(onSize); ro.observe(el); } });
onMounted(() => addEventListener('resize', onSize));
onBeforeUnmount(() => { turns++; ro?.disconnect(); removeEventListener('resize', onSize); });
</script>

<style scoped>
.m83w { display: none; }
.m83w-key { display: none; }

@media (min-width: 1200px) {
    /* Over the boxes, at the right: the mint cord never comes this far */
    .m83w-key {
        display: inline-flex;
        grid-area: parts;
        justify-self: end;
        align-self: start;
        margin-top: 30px;
        height: 36px;
        gap: 9px;
        padding: 0 16px 0 15px;
        border-radius: 9px;
        font: 700 13px Cousine, ui-monospace, monospace;
        z-index: 2;
    }

    .m83w { position: absolute; z-index: 4; }
    .m83w-g {
        grid-row: 3 / 5;
        grid-column: 1 / -1;
        inset: 92px 0 auto;
        height: 473px;
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 16px;
        perspective: 2400px;
    }
    .m83w-h { grid-area: part; inset: 12px 0 auto; height: 379px; display: grid; perspective: 2400px; }
}

.m83w-plate {
    --plate: var(--m83-plate, #2a2c36);
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 42px 14px 14px;
    border-radius: 16px;
    border: 1px solid rgb(255 255 255 / .12);
    background:
        repeating-linear-gradient(90deg, rgb(255 255 255 / .014) 0 1px, transparent 1px 3px),
        linear-gradient(165deg, color-mix(in oklab, var(--plate), white 9%), var(--plate) 45%, color-mix(in oklab, var(--plate), black 28%));
    box-shadow: inset 0 1px 0 rgb(255 255 255 / .16), 0 2px 0 rgb(0 0 0 / .55), 0 12px 24px rgb(0 0 0 / .42);
    color: #e9e7f2;
}
.m83w-h .m83w-plate { padding: 46px 22px 20px; border-radius: var(--piece-r); }

.m83w-screw {
    position: absolute;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: linear-gradient(35deg, transparent 44%, #14151b 44% 56%, transparent 56%), radial-gradient(circle at 35% 30%, #c9ccd6, #777b89 70%);
    box-shadow: 0 1px 2px rgb(0 0 0 / .7);
}
.m83w-screw:nth-of-type(1) { top: 12px; left: 12px; }
.m83w-screw:nth-of-type(2) { top: 12px; right: 12px; transform: rotate(50deg); }
.m83w-screw:nth-of-type(3) { bottom: 12px; left: 12px; transform: rotate(110deg); }
.m83w-screw:nth-of-type(4) { bottom: 12px; right: 12px; transform: rotate(20deg); }

.m83w-name {
    position: absolute;
    top: 12px;
    left: 36px;
    font: 700 14px/1 Cousine, ui-monospace, monospace;
    letter-spacing: .2em;
    text-transform: uppercase;
    color: rgb(255 255 255 / .68);
}
.m83w-vents {
    position: absolute;
    right: 36px;
    top: 13px;
    width: 104px;
    height: 11px;
    background: repeating-linear-gradient(90deg, #0b0c11 0 5px, transparent 5px 11px);
    border-radius: 3px;
    opacity: .85;
}
.m83w-h .m83w-vents { width: 214px; }

/* A row of bays; a bay's sockets are in a recess, their words over them, so a cord never hides one */
.m83w-row { display: flex; gap: 8px; }
.m83w-g .m83w-row + .m83w-row { margin-top: 8px; }
.m83w-g .m83w-row.corner { position: absolute; left: 34px; bottom: 26px; width: 84px; }
.m83w-h .m83w-row { gap: 12px; }
.m83w-bay {
    position: relative;
    display: flex;
    flex: 1 1 0;
    min-width: 0;
    padding: 29px 6px 9px;
    border-radius: 11px;
    background: linear-gradient(180deg, rgb(0 0 0 / .38), rgb(0 0 0 / .22));
    box-shadow: inset 0 1px 4px rgb(0 0 0 / .6), inset 0 0 0 1px rgb(255 255 255 / .05);
}
.m83w-h .m83w-bay { padding: 36px 8px 13px; }
.m83w-title {
    position: absolute;
    top: 10px;
    left: 11px;
    right: 4px;
    overflow: hidden;
    font: 700 10.5px/1 Cousine, ui-monospace, monospace;
    letter-spacing: .06em;
    text-transform: uppercase;
    white-space: nowrap;
    color: rgb(255 255 255 / .66);
}
.m83w-h .m83w-title { top: 12px; left: 13px; font-size: 12px; }
/* A pedal's own bay is the pedal */
.m83w-bay.toned { background: color-mix(in oklab, var(--tone), #17131f 72%); }
.m83w-bay.toned .m83w-title { color: color-mix(in oklab, var(--tone), white 20%); }
.m83w-bay.toned::after {
    content: "";
    position: absolute;
    top: 11px;
    right: 12px;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: #4a1016;
}
.m83w-bay.toned.lit { background: color-mix(in oklab, var(--tone), #17131f 46%); }
.m83w-bay.toned.lit::after { background: #ff4545; box-shadow: 0 0 7px 1px #ff4545; }

.m83w-jack {
    display: flex;
    flex-direction: column-reverse;
    align-items: center;
    gap: 6px;
    flex: 1 1 0;
    min-width: 0;
    padding: 4px 0;
    border: 0;
    border-radius: 9px;
    background: none;
    color: rgb(255 255 255 / .74);
    font: 700 10.5px/1 Cousine, ui-monospace, monospace;
    letter-spacing: .02em;
    white-space: nowrap;
}
.m83w-h .m83w-jack { gap: 9px; font-size: 12px; }
button.m83w-jack { cursor: pointer; }
.m83w-jack.on { color: color-mix(in oklab, var(--jc, #fff), white 12%); }
.m83w-jack:focus-visible { outline: 2px solid hsl(var(--pt-accent) 82% 62%); }
.m83w-word { max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
.m83w-holes { display: flex; gap: 6px; }
.m83w-holes i {
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: radial-gradient(circle, #05060a 0 32%, #1a1c24 34% 40%, #8d93a3 44% 52%, #d9dce4 58%, #6b7080 70%, #2a2d38 74%);
    box-shadow: 0 1px 3px rgb(0 0 0 / .8);
    touch-action: none;
}
.m83w-h .m83w-holes i { width: 34px; height: 34px; }
.m83w-h .pair .m83w-holes { gap: 5px; }
.m83w-h .pair .m83w-holes i { width: 27px; height: 27px; margin-block: 3.500px; }
.m83w-g .is-fx .m83w-row:first-of-type .m83w-holes { gap: 4px; }
button.m83w-jack:not(.on):hover i, .m83w-jack.may i { box-shadow: 0 0 0 3px color-mix(in oklab, var(--jc, #fff), transparent 35%); }
button.m83w-jack.on i { cursor: grab; }
.holding, .holding * { cursor: grabbing !important; }

/* The bare metal under them, which the cords hang over: vents, a fan, a sticker */
.m83w-metal { position: relative; flex: 1 1 auto; min-height: 96px; }
.m83w-slots {
    position: absolute;
    left: 22px;
    right: 22px;
    bottom: 22px;
    height: min(72px, calc(100% - 34px));
    background: repeating-linear-gradient(180deg, #0b0c11 0 6px, rgb(255 255 255 / .05) 6px 7px, transparent 7px 15px);
    border-radius: 4px;
    opacity: .7;
}
.m83w-h .m83w-slots { right: auto; width: 36%; height: min(118px, calc(100% - 50px)); }
.m83w-g .is-fx .m83w-slots { right: 136px; }
.m83w-g .is-song .m83w-slots { left: 124px; }
.m83w-fan {
    position: absolute;
    right: 24px;
    bottom: 14px;
    height: min(94px, calc(100% - 22px));
    aspect-ratio: 1;
    border-radius: 50%;
    background:
        linear-gradient(90deg, transparent 47%, #3a3d49 47% 53%, transparent 53%),
        linear-gradient(0deg, transparent 47%, #3a3d49 47% 53%, transparent 53%),
        repeating-radial-gradient(circle, #3a3d49 0 2.500px, #0b0c11 2.500px 9px);
    box-shadow: 0 0 0 4px #343743, inset 0 4px 14px rgb(0 0 0 / .8);
}
.m83w-h .m83w-fan { right: 48px; height: min(170px, calc(100% - 34px)); }
.m83w-sticker {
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
/* (G: beside its Tunes socket, clear of the cords) */
.m83w-g .m83w-sticker { width: 126px; left: 92px; top: -40px; }
.m83w-serial {
    position: absolute;
    right: 40px;
    bottom: 4px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 10px 14px;
    border-radius: 6px;
    background: #b9bcc6;
    color: #23252d;
    font: 700 10px/1.2 Cousine, ui-monospace, monospace;
    letter-spacing: .04em;
    box-shadow: 0 1px 2px rgb(0 0 0 / .6);
}
.m83w-serial b { font-size: 12px; letter-spacing: .08em; text-transform: uppercase; }

/* A loose plug can be picked up where it hangs */
.m83w-loose { position: absolute; width: 34px; height: 46px; margin: -23px 0 0 -17px; padding: 0; border: 0; background: none; cursor: grab; touch-action: none; z-index: 6; }

.m83w-cords { z-index: 5; opacity: 0; transition: opacity .12s; }
.m83w-cords.up { opacity: 1; transition: opacity .2s; }
</style>
