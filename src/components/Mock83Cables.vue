<!-- src/components/Mock83Cables.vue
     Item 83's mockups B and C (no PR): patch cables between the pieces, in the gaps only, so never
     over a control. They're fixed (no sockets, nothing to grab: the LFO's cable is the one you
     move), and what they carry is real: the beat from the song's piece to the pads, the pads' hits
     to the sound, the sound back to the mixer (as bright as it's loud), and what Compose writes to
     the pads. On the views' clock; nothing moves at rest or with reduced motion. -->
<template>
    <div ref="root" class="m83-cables" aria-hidden="true">
        <!-- The cords and their plugs, drawn once -->
        <svg :width="size.w" :height="size.h">
            <g v-for="c in cables" :key="c.id" :class="`m83-c m83-${c.id}`">
                <path class="m83-shadow" :d="c.d" />
                <path class="m83-jacket" :d="c.d" />
                <path class="m83-sheen" :d="c.d" />
                <g v-for="(p, i) in c.plugs" :key="i" :transform="`translate(${p.x} ${p.y}) rotate(${p.turn}) scale(1 ${p.flip})`">
                    <rect class="m83-boot" x="8" y="-4.5" width="6" height="9" rx="1.5" />
                    <rect class="m83-boot" x="14" y="-4" width="4" height="8" rx="1.5" />
                    <rect class="m83-plug" x="-12" y="-6.5" width="21" height="13" rx="4" />
                    <rect class="m83-plug-hi" x="-9.5" y="-4.6" width="16" height="2.6" rx="1.3" />
                </g>
            </g>
        </svg>
        <!-- What passes along them, over the cords and under the plugs' caps -->
        <svg ref="lights" :width="size.w" :height="size.h">
            <g v-for="c in cables" :key="c.id" :class="`m83-c m83-${c.id}`" :data-lights="c.id">
                <g v-for="i in (c.id === 'audio' ? 1 : 4)" :key="i" class="m83-l">
                    <path class="m83-glow" :d="c.d" pathLength="100" />
                    <path class="m83-halo" :d="c.d" pathLength="100" />
                    <path class="m83-light" :d="c.d" pathLength="100" />
                </g>
            </g>
        </svg>
    </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { everyViewFrame, wakeViews } from '../lib/viewClock';
import { meterLeds } from '../lib/meter';

const props = defineProps<{
    /** 0–15, the step playing */
    step: number;
    playing: boolean;
    /** Whether the instrument shown plays at a step (its lane, not muted) */
    hits: (step: number) => boolean;
    /** The instrument shown's level, 0–1 */
    level: () => number;
    /** Changes whenever the pieces may have moved (a lid, a tab, the instrument) */
    layout?: unknown;
}>();

type Plug = { x: number; y: number; turn: number; flip: number };
type Cable = { id: string; d: string; plugs: Plug[] };
type Side = 'left' | 'right' | 'top' | 'bottom';
type Way = 'up' | 'down' | 'left' | 'right';
const root = ref<HTMLElement | null>(null);
const lights = ref<SVGSVGElement | null>(null);
const size = ref({ w: 0, h: 0 });
const cables = ref<Cable[]>([]);

// THE CABLES START
// A plug sits flat on a piece's side (as a right-angle plug on a pedal), and its cable leaves along
// the gap: `side` is the piece's, `at` how far along it, `way` where the cable goes
const OUT = 7;
const WAYS: Record<Way, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
type End = { box: DOMRect; side: Side; at: number; way: Way };
function plugAt(e: End, o: DOMRect): Plug & { sx: number; sy: number; tx: number; ty: number } {
    const b = e.box;
    const x = (e.side === 'left' ? b.left - OUT : e.side === 'right' ? b.right + OUT : e.at) - o.left;
    const y = (e.side === 'top' ? b.top - OUT : e.side === 'bottom' ? b.bottom + OUT : e.at) - o.top;
    const [tx, ty] = WAYS[e.way];
    const turn = { right: 0, down: 90, left: 180, up: 270 }[e.way];
    return { x, y, turn, flip: e.way === 'left' || e.way === 'down' ? -1 : 1, sx: x + tx * 16, sy: y + ty * 16, tx, ty };
}
function cable(id: string, from: End, to: End, o: DOMRect, slack = 0.72): Cable {
    const a = plugAt(from, o), b = plugAt(to, o);
    const k = Math.hypot(b.sx - a.sx, b.sy - a.sy) * slack;
    const n = (v: number) => Math.round(v * 10) / 10;
    const d = `M${n(a.sx)} ${n(a.sy)} C${n(a.sx + a.tx * k)} ${n(a.sy + a.ty * k)}, ${n(b.sx + b.tx * k)} ${n(b.sy + b.ty * k)}, ${n(b.sx)} ${n(b.sy)}`;
    return { id, d, plugs: [a, b].map(({ x, y, turn, flip }) => ({ x, y, turn, flip })) };
}

function lay() {
    const grid = root.value?.parentElement;
    if (!grid) return;
    const o = grid.getBoundingClientRect();
    if (!o.width) return;
    size.value = { w: Math.round(o.width), h: Math.round(o.height) };
    const box = (q: string) => { const e = grid.querySelector(q); const r = e?.getBoundingClientRect(); return r && r.width ? r : null; };
    const top = box('.ds-transport'), pads = box('.ds-steps'), rail = box('.ds-rail'), sound = box('.ds-sound'), compose = box('.ds-compose'), tabs = box('.ds-tabs');
    if (!pads || !rail || !top) { cables.value = []; return; }
    const out: Cable[] = [];
    if (sound && compose && !tabs) {
        // From 1200 px: the pads and the song's piece on top, Sound and Compose under them
        const y = (f: number) => rail.top + rail.height * f;
        out.push(cable('clock', { box: rail, side: 'left', at: y(.2), way: 'down' }, { box: pads, side: 'right', at: y(.48), way: 'up' }, o));
        const x = pads.left + pads.width * .3;
        out.push(cable('notes', { box: pads, side: 'bottom', at: x, way: 'right' }, { box: sound, side: 'top', at: x + 150, way: 'left' }, o));
        out.push(cable('melody', { box: compose, side: 'top', at: compose.left + 96, way: 'left' }, { box: pads, side: 'bottom', at: pads.right - 96, way: 'right' }, o));
        out.push(cable('audio', { box: sound, side: 'right', at: sound.top + 62, way: 'up' }, { box: rail, side: 'left', at: rail.bottom - 78, way: 'down' }, o));
    } else {
        const panel = tabs ?? sound ?? compose;
        const wide = rail.left > top.left + 100; // the rail beside the knobs (720–1199 px)
        const mid = (b: DOMRect, f: number) => b.left + b.width * f;
        if (wide) {
            out.push(cable('clock', { box: top, side: 'right', at: rail.top + rail.height * .3, way: 'down' }, { box: rail, side: 'left', at: rail.top + rail.height * .56, way: 'up' }, o));
            out.push(cable('beat', { box: rail, side: 'bottom', at: mid(rail, .62), way: 'left' }, { box: pads, side: 'top', at: mid(rail, .62) - 150, way: 'right' }, o));
        } else {
            out.push(cable('clock', { box: rail, side: 'bottom', at: mid(rail, .34), way: 'right' }, { box: top, side: 'top', at: mid(rail, .34) + 100, way: 'left' }, o));
            out.push(cable('beat', { box: top, side: 'bottom', at: mid(rail, .34), way: 'right' }, { box: pads, side: 'top', at: mid(rail, .34) + 100, way: 'left' }, o));
        }
        if (panel) {
            const x = mid(pads, wide ? .3 : .34), w = wide ? 150 : 100;
            // The panel under the tabs: Compose writes to the pads, the others play what they send
            if (compose) out.push(cable('melody', { box: panel, side: 'top', at: x + w, way: 'left' }, { box: pads, side: 'bottom', at: x, way: 'right' }, o));
            else out.push(cable('notes', { box: pads, side: 'bottom', at: x, way: 'right' }, { box: panel, side: 'top', at: x + w, way: 'left' }, o));
        }
    }
    cables.value = out;
    wakeViews();
}
// THE CABLES END

// WHAT PASSES ALONG THEM START
const TRAVEL_MS = 340, LENGTH = 14; // a light's way along, and its length (of 100)
const pulses: Record<string, number[]> = {};
const send = (id: string, after = 0) => { (pulses[id] ??= []).push(performance.now() + after); wakeViews(); };
let glow = 0;
const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

watch(() => (props.playing ? props.step : -1), (s) => {
    if (s < 0 || still) return;
    if (s % 4 === 0) { send('clock'); send('beat'); }
    if (props.hits(s)) send('notes');
});
// What Compose's keys write
function onCompose(e: Event) {
    if (still || !(e.target as Element | null)?.closest?.('.ds-compose button')) return;
    for (let i = 0; i < 3; i++) send('melody', i * 110);
}

function draw(now: number): boolean {
    const svg = lights.value;
    if (!svg) return false;
    let busy = props.playing;
    for (const c of cables.value) {
        const els = svg.querySelectorAll<SVGGElement>(`[data-lights="${c.id}"] .m83-l`);
        if (c.id === 'audio') {
            // The sound: the whole cord, as bright as the instrument is loud
            glow = Math.max(meterLeds(props.level()) / 8, glow * .88);
            if (glow > .01) busy = true;
            const on = glow > .01 && !still;
            els.forEach((el) => { el.style.display = on ? '' : 'none'; el.style.opacity = String(Math.min(1, glow * 1.25)); });
            continue;
        }
        // A light per note (or beat), from one end to the other
        const list = (pulses[c.id] = (pulses[c.id] ?? []).filter((t) => now - t < TRAVEL_MS));
        if (list.length) busy = true;
        els.forEach((el, i) => {
            const t = list[list.length - 1 - i];
            const at = t === undefined ? -1 : (now - t) / TRAVEL_MS;
            el.style.display = at < 0 ? 'none' : '';
            if (at < 0) return;
            const head = at * (100 + LENGTH);
            el.style.strokeDasharray = `${LENGTH} 400`;
            el.style.strokeDashoffset = String((LENGTH - head).toFixed(1));
        });
    }
    return busy;
}
// WHAT PASSES ALONG THEM END

let stop = () => { };
let ro: ResizeObserver | null = null;
onMounted(() => {
    lay();
    stop = everyViewFrame(draw);
    const grid = root.value?.parentElement;
    if (grid) {
        ro = new ResizeObserver(lay);
        ro.observe(grid);
        for (const e of Array.from(grid.children)) if (e !== root.value) ro.observe(e);
        grid.addEventListener('click', onCompose);
    }
});
onBeforeUnmount(() => { stop(); ro?.disconnect(); root.value?.parentElement?.removeEventListener('click', onCompose); });
watch(() => props.layout, () => requestAnimationFrame(lay), { deep: true });
</script>

<style scoped>
.m83-cables {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 3;
}

.m83-cables svg {
    position: absolute;
    top: 0;
    left: 0;
    overflow: visible;
}

/* What each carries, by colour: the beat in the LEDs' mint (as Play), the notes and the sound in the
   instrument's own, what Compose makes in the accent (as Generate). Never amber: that's the LFO's */
.m83-c { --sig: var(--mc); }
.m83-clock, .m83-beat { --sig: var(--hw-led); }
.m83-melody { --sig: hsl(var(--pt-accent) 85% 64%); }

.m83-c path { fill: none; stroke-linecap: round; }
.m83-shadow { stroke: rgb(0 0 0 / .5); stroke-width: 7; transform: translate(1px, 5px); filter: blur(2px); }
.m83-jacket { stroke: color-mix(in oklab, var(--sig) 52%, #120e1c); stroke-width: 7; }
.m83-sheen { stroke: rgb(255 255 255 / .26); stroke-width: 1.5; transform: translate(-1.2px, -1.8px); }
.m83-glow { stroke: var(--sig); stroke-width: 17; stroke-opacity: .16; }
.m83-halo { stroke: var(--sig); stroke-width: 11; stroke-opacity: .42; }
.m83-light { stroke: color-mix(in oklab, var(--sig), white 55%); stroke-width: 5; }

.m83-boot { fill: #2b2d36; stroke: rgb(255 255 255 / .16); stroke-width: .8; }
.m83-plug { fill: #aeb4c2; stroke: #181a21; stroke-width: 1; }
.m83-plug-hi { fill: rgb(255 255 255 / .65); }
</style>
