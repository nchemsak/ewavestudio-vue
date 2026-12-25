<!-- src/components/QuickTour.vue -->
<!-- Item 57's mockups (`look`), on the branch only: a, a note beside the lit control; b, the lights
     down and a spotlight on it; c, a paper tag tied to it with string. The steps, what they light and
     where the words go are src/lib/tour.ts's.
     It moves on when the thing is done: the words go at once, what was done is heard, then the next
     thing lights. Next goes on without it; Skip and Escape end it. Everything on the page works
     meanwhile; it waits while a menu, a list or a sheet is open, or its control is out of sight. -->
<template>
    <Teleport to="body">
        <div class="qt" :class="[`qt-${look}`, `qt-${view}`, { on: showing, calm: still }]" role="region" aria-label="Quick tour">
            <template v-if="lit">
                <i v-if="look === 'b'" class="qt-veil" :style="veil" aria-hidden="true"></i>
                <i v-if="look !== 'c'" :key="`ring-${step.id}`" class="qt-ring" :style="ring" aria-hidden="true"></i>
                <svg v-if="look === 'b' && arrow" :key="`arrow-${step.id}`" class="qt-arrow" aria-hidden="true"><path :d="arrow.line" /><path :d="arrow.head" /></svg>
                <i v-if="look === 'c'" :key="`glow-${step.id}`" class="qt-glow" :style="ring" aria-hidden="true"></i>
                <svg v-if="look === 'c'" :key="`string-${step.id}`" class="qt-string" aria-hidden="true">
                    <g v-for="(t, i) in twine.slice(0, 2)" :key="i"><path class="shade" :d="t.d" /><path class="cord" :d="t.d" /><path class="turn" :d="t.turns" /></g>
                </svg>
                <div ref="noteEl" :key="step.id" class="qt-note" :style="place" :data-side="note?.side" :data-hole="hole">
                    <svg v-if="look === 'c'" class="qt-paper" :viewBox="`0 0 ${size.width} ${size.height}`" aria-hidden="true">
                        <path class="sheet" :d="tagShape(0)" /><path class="line" :d="tagShape(5)" />
                        <circle class="eye" :cx="holeAt.x" :cy="holeAt.y" r="9" /><circle class="through" :cx="holeAt.x" :cy="holeAt.y" r="4.6" />
                    </svg>
                    <i v-if="look === 'a'" class="qt-tail" :style="tail" aria-hidden="true"></i>
                    <div class="qt-in">
                        <b class="qt-title">{{ step.title }}</b>
                        <p class="qt-words">{{ view === 'full' ? step.fullWords ?? step.words : step.words }}</p>
                        <div class="qt-foot">
                            <span class="qt-dots" role="img" :aria-label="`Step ${at + 1} of ${TOUR_STEPS.length}`"><i v-for="(s, i) in TOUR_STEPS" :key="s.id"
                                :class="{ lit: done.has(s.id) || i < at, now: i === at }"></i></span>
                            <button v-if="!last" type="button" class="qt-skip" @click="end('skipped')">Skip</button>
                            <button type="button" class="qt-next" :class="{ 'hw-cap': look !== 'c' }" @click="next()">{{ last ? 'Done' : 'Next' }}</button>
                        </div>
                    </div>
                </div>
                <!-- (its other strand, over the paper and into the hole) -->
                <svg v-if="look === 'c' && twine[2]" :key="`over-${step.id}`" class="qt-string" aria-hidden="true">
                    <path class="shade" :d="twine[2].d" /><path class="cord" :d="twine[2].d" /><path class="turn" :d="twine[2].turns" />
                    <circle v-if="knot" class="shade" :cx="knot[0]" :cy="knot[1] + 2.5" :r="small ? 4.6 : 6" /><circle v-if="knot" class="knot" :cx="knot[0]" :cy="knot[1]" :r="small ? 4 : 5.4" />
                </svg>
            </template>
        </div>
    </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { PADS, TOUR_STEPS, placeNote, type Box, type TourStepId, type TourView } from '../lib/tour';
import { openLayers } from '../composables/useLayer';
import { rest57, step57 } from '../lib/mock57';

const props = defineProps<{
    look: 'a' | 'b' | 'c';
    view: TourView;
    playing: boolean;
    machine: string;
    rolls: number;     // songs rolled
    unsaved: boolean;
}>();
const emit = defineEmits<{ end: [how: 'done' | 'skipped'] }>();
const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// STEPS START
const at = ref(step57);
const step = computed(() => TOUR_STEPS[at.value]);
const last = computed(() => at.value === TOUR_STEPS.length - 1);
const done = reactive(new Set<TourStepId>());
const listening = ref(false); // done, and heard before the next
let wait: ReturnType<typeof setTimeout> | undefined;
function did(id: TourStepId, ms?: number) {
    if (done.has(id)) return;
    done.add(id);
    if (step.value.id !== id) return;
    listening.value = true;
    clearTimeout(wait);
    wait = setTimeout(next, (ms ?? step.value.rest) * rest57);
}
function next() {
    clearTimeout(wait);
    listening.value = false;
    const to = TOUR_STEPS.findIndex((s, i) => i > at.value && !done.has(s.id));
    if (to < 0) return end('done');
    at.value = to;
}
function end(how: 'done' | 'skipped') { clearTimeout(wait); emit('end', how); }
watch(() => props.playing, (on) => { if (on) did('play'); });
watch(() => props.machine, (m) => { if (m === 'drums') did('drums'); });
watch(() => props.rolls, () => did('song', props.playing ? undefined : 1200));
watch(() => props.unsaved, (on, was) => { if (was && !on && last.value) end('done'); });
watch(openLayers, (n) => { if (n && last.value && !listening.value) end('done'); }); // (☰, or File)
const onPress = (e: Event) => { if ((e.target as Element | null)?.closest?.(PADS)) did('pad', props.playing ? undefined : 900); };
const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !openLayers.value) end('skipped'); };
// STEPS END

// PLACES START
const lit = ref<Box | null>(null);
const around = ref<Box | null>(null); // (b: the pads together, the one to tap ringed)
const corner = ref(10);
const seen = (el: Element | undefined | null): el is HTMLElement => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.top >= -2 && r.left >= -2 && r.bottom <= innerHeight + 2 && r.right <= innerWidth + 2;
};
const boxOf = (el: Element): Box => { const { left, top, width, height } = el.getBoundingClientRect(); return { left, top, width, height }; };
let pad: HTMLElement | null = null; // the one to tap, the same till it's done
function target(): HTMLElement | undefined {
    if (step.value.id !== 'pad') return [...document.querySelectorAll<HTMLElement>(step.value.at[props.view])].find(seen);
    if (pad && seen(pad)) return pad;
    const all = [...document.querySelectorAll<HTMLElement>(PADS)].filter(seen);
    const free = all.filter((p, i) => i > 1 && p.getAttribute('aria-pressed') !== 'true');
    // In the small views the words go to its right: the free pad nearest that side, so they cover no pads
    if (props.view !== 'full') free.sort((a, b) => { const p = boxOf(a), q = boxOf(b); return Math.round(q.left - p.left) || p.top - q.top; });
    pad = free[0] ?? all[2] ?? null;
    return pad ?? undefined;
}
const noteEl = ref<HTMLElement | null>(null);
const size = reactive({ width: 288, height: 128 });
const keep = ref<Box[]>([]);
function measure() {
    const el = target();
    const was = lit.value, now = el ? boxOf(el) : null;
    if (JSON.stringify(was) !== JSON.stringify(now)) lit.value = now;
    if (el) corner.value = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 8;
    if (props.look === 'b' && step.value.id === 'pad' && props.view === 'full' && el) {
        const all = [...document.querySelectorAll<HTMLElement>(PADS)].filter(seen).map(boxOf);
        const l = Math.min(...all.map((b) => b.left)), t = Math.min(...all.map((b) => b.top));
        around.value = { left: l, top: t, width: Math.max(...all.map((b) => b.left + b.width)) - l, height: Math.max(...all.map((b) => b.top + b.height)) - t };
    } else around.value = null;
    const stop = [...document.querySelectorAll<HTMLElement>(TOUR_STEPS[0].at[props.view])].find(seen);
    keep.value = stop && stop !== el ? [boxOf(stop)] : [];
    const n = noteEl.value;
    if (n && n.offsetWidth && (n.offsetWidth !== size.width || n.offsetHeight !== size.height)) { size.width = n.offsetWidth; size.height = n.offsetHeight; }
}
const tick = ref(0);
let timer: ReturnType<typeof setInterval> | undefined;
const showing = computed(() => !!lit.value && !listening.value && !openLayers.value);
onMounted(() => {
    timer = setInterval(measure, 120);
    addEventListener('scroll', measure, { capture: true, passive: true });
    addEventListener('resize', measure);
    addEventListener('click', onPress, true);
    addEventListener('pointerdown', onPress, true);
    addEventListener('keydown', onKey);
    measure();
    nextTick(measure);
});
onBeforeUnmount(() => {
    clearInterval(timer); clearTimeout(wait);
    removeEventListener('scroll', measure, { capture: true });
    removeEventListener('resize', measure);
    removeEventListener('click', onPress, true);
    removeEventListener('pointerdown', onPress, true);
    removeEventListener('keydown', onKey);
});
watch(() => [at.value, props.view], async () => { pad = null; await nextTick(); measure(); await nextTick(); measure(); }, { flush: 'post' });

const small = computed(() => props.view === 'phone');
const note = computed(() => {
    void tick.value;
    if (!lit.value) return null;
    const page = { width: innerWidth, height: innerHeight };
    const gap = props.look === 'a' ? (small.value ? 14 : 18) : props.look === 'b' ? (small.value ? 26 : 54) : (small.value ? 20 : 34);
    const wide = props.look === 'b' && around.value, b = lit.value;
    const from = wide ? { left: b.left, width: b.width, top: wide.top, height: wide.height } : b;
    return placeNote(from, size, page, step.value.sides[props.view], { gap, edge: small.value ? 8 : 14, keep: keep.value });
});
const px = (n: number) => `${Math.round(n * 10) / 10}px`;
const place = computed(() => (note.value ? { left: px(note.value.left), top: px(note.value.top) } : {}));
const ring = computed(() => {
    const b = lit.value, by = small.value ? 3 : 4;
    return b ? { left: px(b.left - by), top: px(b.top - by), width: px(b.width + 2 * by), height: px(b.height + 2 * by), borderRadius: px(corner.value + by) } : {};
});
// a's tail: on the note's side toward the control, at the control's middle
const tail = computed(() => {
    const b = lit.value, n = note.value;
    if (!b || !n) return {};
    const flat = n.side === 'below' || n.side === 'above';
    const mid = flat ? b.left + b.width / 2 - n.left : b.top + b.height / 2 - n.top;
    const along = Math.max(22, Math.min(mid, (flat ? n.width : n.height) - 22));
    return flat ? { left: px(along) } : { top: px(along) };
});
// b's light: a soft round pool on the control
const veil = computed(() => {
    const b = around.value ?? lit.value;
    if (!b) return {};
    const by = small.value ? 24 : 40, wide = around.value ? 1.1 : 1;
    return { '--x': px(b.left + b.width / 2), '--y': px(b.top + b.height / 2), '--rx': px((b.width * 0.68 + by) * wide), '--ry': px(b.height * 0.7 + by) };
});
const arrow = computed(() => {
    const b = lit.value, n = note.value;
    if (!b || !n || small.value) return null;
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    // from beside the title to the ring, bowed
    let from: [number, number], to: [number, number], bow: [number, number];
    const leftEnd = cx < n.left + n.width / 2;
    if (n.side === 'below' || n.side === 'above') {
        const down = n.side === 'below' ? 1 : -1;
        to = [cx, cy + down * (b.height / 2 + 14)];
        from = [leftEnd ? Math.max(n.left + 26, cx + 46) : Math.min(n.left + n.width - 26, cx - 46), n.side === 'below' ? n.top - 4 : n.top + n.height + 4];
        bow = [cx + (leftEnd ? 4 : -4), from[1]];
    } else {
        const way = n.side === 'right' ? 1 : -1;
        to = [cx + way * (b.width / 2 + 14), cy];
        from = [n.side === 'right' ? n.left - 6 : n.left + n.width + 6, n.top + 26];
        bow = [(to[0] + from[0]) / 2, from[1]];
    }
    const a = Math.atan2(to[1] - bow[1], to[0] - bow[0]);
    const wing = (d: number) => `${px2(to[0] - 13 * Math.cos(a + d))} ${px2(to[1] - 13 * Math.sin(a + d))}`;
    return { line: `M${px2(from[0])} ${px2(from[1])} Q${px2(bow[0])} ${px2(bow[1])} ${px2(to[0])} ${px2(to[1])}`,
        head: `M${wing(0.5)} L${px2(to[0])} ${px2(to[1])} L${wing(-0.5)}` };
});
const px2 = (n: number) => Math.round(n * 10) / 10;

// c's tag: the hole at the end nearer the control, two clipped corners, the string round the control
const CLIP = computed(() => (small.value ? 18 : 24));
const hole = computed(() => {
    const b = lit.value, n = note.value;
    if (!b || !n) return 'left';
    if (n.side === 'right') return 'left';
    if (n.side === 'left') return 'right';
    return b.left + b.width / 2 > n.left + n.width / 2 ? 'right' : 'left';
});
const holeAt = computed(() => ({ x: hole.value === 'left' ? CLIP.value * 0.86 : size.width - CLIP.value * 0.86, y: size.height / 2 }));
function tagShape(inset: number) {
    const w = size.width - inset, h = size.height - inset, i = inset, r = 7 - Math.min(5, inset / 1.4), c = CLIP.value + inset * 0.35;
    const cut = Math.min(h / 2 - 12, c * 1.15);
    const d = `M${i + c} ${i} H${w - r} Q${w} ${i} ${w} ${i + r} V${h - r} Q${w} ${h} ${w - r} ${h} H${i + c} L${i} ${h - cut} V${i + cut} Z`;
    if (hole.value === 'left') return d;
    const m = (x: number) => size.width - x;
    return `M${m(i + c)} ${i} H${m(w - r)} Q${m(w)} ${i} ${m(w)} ${i + r} V${h - r} Q${m(w)} ${h} ${m(w - r)} ${h} H${m(i + c)} L${m(i)} ${h - cut} V${i + cut} Z`;
}
// (the tag hangs turned a little about its hole)
const TURN = computed(() => (hole.value === 'left' ? 2.2 : -2.2));
const eye = computed(() => (note.value ? [note.value.left + holeAt.value.x, note.value.top + holeAt.value.y] : [0, 0]));
const knot = computed<[number, number] | null>(() => {
    const b = lit.value, n = note.value;
    if (!b || !n) return null;
    const by = small.value ? 4 : 5, clamp = (v: number, a: number, z: number) => Math.max(a, Math.min(v, z));
    if (n.side === 'below' || n.side === 'above') {
        const x = clamp(eye.value[0], b.left + Math.min(18, b.width / 2), b.left + b.width - Math.min(18, b.width / 2));
        return [x, n.side === 'below' ? b.top + b.height + by : b.top - by];
    }
    return [n.side === 'right' ? b.left + b.width + by : b.left - by, clamp(eye.value[1], b.top + 14, b.top + b.height - 14)];
});
// The string is twine, its second colour wound round it
function twist(d: string) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    const len = path.getTotalLength(), wide = small.value ? 1.7 : 2.2, step = small.value ? 5 : 6.2;
    let turns = '';
    for (let s = step / 2; s < len; s += step) {
        const p = path.getPointAtLength(s), q = path.getPointAtLength(Math.min(len, s + 0.5)), a = Math.atan2(q.y - p.y, q.x - p.x);
        const tx = Math.cos(a), ty = Math.sin(a), on = wide * 0.95;
        turns += `M${px2(p.x - tx * on + ty * wide)} ${px2(p.y - ty * on - tx * wide)}L${px2(p.x + tx * on - ty * wide)} ${px2(p.y + ty * on + tx * wide)}`;
    }
    return { d, turns };
}
const twine = computed(() => {
    const b = lit.value, k = knot.value;
    if (!b || !k) return [];
    const by = small.value ? 4 : 5, l = b.left - by, t = b.top - by, w = b.width + 2 * by, h = b.height + 2 * by, r = Math.min(corner.value + by, w / 2, h / 2);
    const loop = `M${px2(l + r)} ${px2(t)} H${px2(l + w - r)} A${r} ${r} 0 0 1 ${px2(l + w)} ${px2(t + r)} V${px2(t + h - r)} A${r} ${r} 0 0 1 ${px2(l + w - r)} ${px2(t + h)} H${px2(l + r)} A${r} ${r} 0 0 1 ${px2(l)} ${px2(t + h - r)} V${px2(t + r)} A${r} ${r} 0 0 1 ${px2(l + r)} ${px2(t)}Z`;
    const [ex, ey] = eye.value, mx = (k[0] + ex) / 2, my = (k[1] + ey) / 2, dx = ex - k[0], dy = ey - k[1], len = Math.hypot(dx, dy) || 1;
    const strand = (off: number) => `M${px2(k[0])} ${px2(k[1])} Q${px2(mx - (dy / len) * off)} ${px2(my + (dx / len) * off)} ${px2(ex)} ${px2(ey)}`;
    return [loop, strand(small.value ? -7 : -11), strand(small.value ? 4 : 6)].map(twist);
});
// PLACES END
</script>

<style scoped lang="scss">
@property --x { syntax: '<length>'; inherits: true; initial-value: 0px; }
@property --y { syntax: '<length>'; inherits: true; initial-value: 0px; }
@property --rx { syntax: '<length>'; inherits: true; initial-value: 100px; }
@property --ry { syntax: '<length>'; inherits: true; initial-value: 100px; }

.qt {
    position: fixed;
    inset: 0;
    z-index: 2400;
    pointer-events: none;
    font-family: var(--pt-font);
    opacity: 0;
    visibility: hidden;
    transition: opacity 0.25s ease, visibility 0s 0.25s;
    --edge: var(--hw-led);

    &.on {
        opacity: 1;
        visibility: visible;
        transition: opacity 0.25s ease;

        .qt-note { pointer-events: auto; }
    }
}
.theme-sunrise .qt { --edge: #2b2541; }

.qt-ring {
    position: fixed;
    box-shadow: 0 0 0 3px var(--hw-led), 0 0 18px 5px color-mix(in srgb, var(--hw-led) 55%, transparent), inset 0 0 14px color-mix(in srgb, var(--hw-led) 30%, transparent);
    animation: qt-pulse 1.15s ease-in-out 3;
}
@keyframes qt-pulse {
    50% { box-shadow: 0 0 0 5px var(--hw-led), 0 0 34px 14px color-mix(in srgb, var(--hw-led) 60%, transparent), inset 0 0 22px color-mix(in srgb, var(--hw-led) 45%, transparent); }
}

.qt-note {
    position: fixed;
    box-sizing: border-box;
    width: 288px;
    color: var(--pt-text);
}
.qt-title { display: block; font-size: 19px; font-weight: 800; line-height: 1.2; color: var(--pt-text-strong); }
.qt-words { margin: 5px 0 0; font-size: 14.5px; line-height: 1.42; }
.qt-foot { display: flex; align-items: center; gap: 12px; margin-top: 12px; }
.qt-dots {
    display: flex;
    gap: 6px;
    margin-right: auto;

    i { width: 9px; height: 9px; border-radius: 50%; background: var(--hw-led-off); }
    i.lit { background: var(--hw-led); box-shadow: 0 0 6px var(--hw-led); }
    i.now { background: transparent; box-shadow: inset 0 0 0 2px var(--hw-led); }
}
.qt-skip {
    padding: 8px 4px;
    border: 0;
    background: none;
    color: inherit;
    font: 600 13.5px/1 var(--pt-font);
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
}
.qt-next { min-width: 70px; height: 36px; padding: 0 14px; border-radius: 8px; font: 700 14px/1 var(--pt-font); cursor: pointer; }
.qt-skip:focus-visible, .qt-next:focus-visible { outline: 2px solid var(--pt-ring); outline-offset: 2px; }
.qt-simple { .qt-skip, .qt-next { height: 44px; } .qt-next { min-width: 78px; } }
.qt-phone {
    .qt-note { width: 246px; }
    .qt-title { font-size: 16px; }
    .qt-words { margin-top: 2px; font-size: 12.5px; line-height: 1.35; }
    .qt-foot { margin-top: 6px; }
    .qt-dots i { width: 8px; height: 8px; }
}

/* A: a note beside it */
.qt-a {
    .qt-note {
        padding: 14px 16px 13px;
        border: 2px solid var(--edge);
        border-radius: 14px;
        background: linear-gradient(160deg, var(--pt-surface-1), var(--pt-panel));
        box-shadow: 0 16px 44px rgb(0 0 0 / 0.55), 0 0 22px color-mix(in srgb, var(--hw-led) 20%, transparent);
        animation: qt-in 0.3s cubic-bezier(0.2, 0.9, 0.3, 1.2);
    }
    .qt-tail {
        position: absolute;
        width: 15px;
        height: 15px;
        background: var(--pt-surface-1);
        border: 2px solid var(--edge);
        border-right: 0;
        border-bottom: 0;
    }
    [data-side='below'] .qt-tail { top: -9.5px; margin-left: -7.5px; transform: rotate(45deg); }
    [data-side='above'] .qt-tail { bottom: -9.5px; margin-left: -7.5px; transform: rotate(225deg); background: var(--pt-panel); }
    [data-side='right'] .qt-tail { left: -9.5px; margin-top: -7.5px; transform: rotate(-45deg); }
    [data-side='left'] .qt-tail { right: -9.5px; margin-top: -7.5px; transform: rotate(135deg); background: var(--pt-panel); }
}
@keyframes qt-in { from { opacity: 0; transform: scale(0.94); } }
.qt-a.qt-phone .qt-note { padding: 9px 12px 8px; }

/* B: the lights down, a spotlight */
.qt-b {
    --dark: 9 3 24;

    .qt-veil {
        position: fixed;
        inset: 0;
        background: radial-gradient(var(--rx) var(--ry) at var(--x) var(--y), transparent 58%, rgb(var(--dark) / 0.55) 84%, rgb(var(--dark) / 0.85) 118%);
        transition: --x 0.6s cubic-bezier(0.5, 0, 0.2, 1), --y 0.6s cubic-bezier(0.5, 0, 0.2, 1), --rx 0.6s ease, --ry 0.6s ease;
    }
    .qt-ring { animation: qt-pulse 1.15s ease-in-out 0.45s 3; }
    .qt-note { width: 400px; color: #f3eeff; text-shadow: 0 2px 14px rgb(0 0 0 / 0.8); animation: qt-up 0.5s 0.12s ease backwards; }
    .qt-title { font-size: 40px; line-height: 1.05; color: #fff; }
    .qt-words { margin-top: 8px; font-size: 18px; }
    .qt-foot { margin-top: 18px; }
    .qt-dots i { background: rgb(255 255 255 / 0.28); }
    .qt-dots i.lit { background: #5effb0; box-shadow: 0 0 8px #5effb0; }
    .qt-dots i.now { background: transparent; box-shadow: inset 0 0 0 2px #5effb0; }
    .qt-arrow {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        fill: none;
        stroke: #5effb0;
        stroke-width: 3.5;
        stroke-linecap: round;
        stroke-linejoin: round;
        filter: drop-shadow(0 0 6px rgb(94 255 176 / 0.6));
        animation: qt-up 0.4s 0.35s ease backwards;
    }
}
.theme-dark .qt-b { --dark: 4 5 8; }
.theme-analog .qt-b { --dark: 9 7 4; }
.theme-sunrise .qt-b {
    --dark: 32 24 54;
    .qt-ring { box-shadow: 0 0 0 3px #5effb0, 0 0 26px 8px rgb(94 255 176 / 0.7); animation: none; }
}
@keyframes qt-up { from { opacity: 0; transform: translateY(10px); } }
.qt-b.qt-phone {
    .qt-note { width: 300px; }
    .qt-title { font-size: 25px; }
    .qt-words { margin-top: 3px; font-size: 14px; }
    .qt-foot { margin-top: 8px; }
}

/* C: a paper tag on a string */
.qt-c {
    --paper: #f8efd9;
    --paper-line: #b9a47c;
    --tag-ink: #2b2541;
    --cord: #fff6e6;
    --cord-turn: hsl(var(--pt-accent) 82% 56%);

    .qt-note {
        color: var(--tag-ink);
        filter: drop-shadow(0 2px 1px rgb(0 0 0 / 0.28)) drop-shadow(0 14px 22px rgb(0 0 0 / 0.42));
    }
    [data-hole='left'] { transform-origin: 21px 50%; transform: rotate(2.2deg); animation: qt-swing-l 1.1s ease-out; .qt-in { padding-left: 46px; } }
    [data-hole='right'] { transform-origin: calc(100% - 21px) 50%; transform: rotate(-2.2deg); animation: qt-swing-r 1.1s ease-out; .qt-in { padding-right: 46px; } }
    .qt-in { position: relative; padding: 15px 18px 14px; }
    .qt-title { color: var(--tag-ink); font-size: 20px; }
    .qt-paper {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
        .sheet { fill: var(--paper); }
        .line { fill: none; stroke: var(--paper-line); stroke-width: 1.2; opacity: 0.75; }
        .eye { fill: #d9b25c; stroke: #8d6c27; stroke-width: 1; }
        .through { fill: #4c3a1d; }
    }
    .qt-dots i { background: transparent; box-shadow: inset 0 0 0 1.5px rgb(43 37 65 / 0.35); }
    .qt-dots i.lit { background: #0b8a58; box-shadow: none; }
    .qt-dots i.now { box-shadow: inset 0 0 0 2.5px var(--tag-ink); }
    .qt-next { border: 0; background: var(--tag-ink); color: var(--paper); }
    .qt-next:hover { background: #40386080; background: #403860; }
    .qt-next:active { transform: translateY(1px); }
    .qt-skip:focus-visible, .qt-next:focus-visible { outline-color: var(--tag-ink); }

    .qt-string {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        path { fill: none; stroke-linecap: round; }
        .shade { stroke: rgb(0 0 0 / 0.42); stroke-width: 5.6; transform: translateY(2.5px); fill: none; }
        circle.shade { fill: rgb(0 0 0 / 0.42); stroke: none; }
        .cord { stroke: var(--cord); stroke-width: 5; }
        .turn { stroke: var(--cord-turn); stroke-width: 2.4; stroke-linecap: butt; }
        .knot { fill: var(--cord); stroke: var(--cord-turn); stroke-width: 2.8; }
        animation: qt-tie 0.35s ease-out;
    }
}
.qt-c.qt-phone .qt-string { .shade { stroke-width: 4.4; } .cord { stroke-width: 3.8; } .turn { stroke-width: 1.9; } .knot { stroke-width: 2.2; } }
.qt-glow {
    position: fixed;
    box-shadow: 0 0 20px 7px color-mix(in srgb, var(--cord-turn) 55%, transparent);
    animation: qt-glow 1.15s ease-in-out 3;
}
@keyframes qt-glow { 50% { box-shadow: 0 0 40px 18px color-mix(in srgb, var(--cord-turn) 70%, transparent); } }
@keyframes qt-tie { from { opacity: 0; } }
@keyframes qt-swing-l { 0% { opacity: 0; transform: rotate(-15deg); } 22% { opacity: 1; transform: rotate(8deg); } 45% { transform: rotate(-1.5deg); } 68% { transform: rotate(4.4deg); } 86% { transform: rotate(1.4deg); } }
@keyframes qt-swing-r { 0% { opacity: 0; transform: rotate(15deg); } 22% { opacity: 1; transform: rotate(-8deg); } 45% { transform: rotate(1.5deg); } 68% { transform: rotate(-4.4deg); } 86% { transform: rotate(-1.4deg); } }
.qt-c.qt-phone {
    .qt-in { padding: 9px 13px 8px; }
    [data-hole='left'] .qt-in { padding-left: 34px; }
    [data-hole='right'] .qt-in { padding-right: 34px; }
    .qt-title { font-size: 16.5px; }
}

.calm, .calm * { animation: none !important; transition: none !important; }
</style>
