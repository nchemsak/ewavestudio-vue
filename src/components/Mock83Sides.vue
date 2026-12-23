<!-- src/components/Mock83Sides.vue
     Item 83's mockup D (no PR): A's separate pieces, wired up at the sides, as gear on a desk is.
     Three cords make one path that never crosses itself or a control: Compose to the song (it writes
     the patterns) down the right side, the song to the pads (it plays them) hanging between the two,
     the pads to the sound down the left side. The room beside the pieces is the page's own margin;
     where the window has none, the pieces give up a little of theirs (_mock83.scss). They sway when
     Play is pressed or a pointer passes, and a light runs along one with what passes: the beat, each
     note of the instrument shown, what Compose writes. -->
<template>
    <svg ref="root" class="m83-cords" :width="size.w" :height="size.h" aria-hidden="true">
        <g v-for="(c, i) in cords" :key="c.id">
            <Mock83Cord :d="paths[i] ?? ''" :r="backs[i] ?? ''" :colour="c.colour" :width="c.width" :plugs="plugs[i]" />
            <path v-for="k in 3" :key="k" class="m83-run" :data-light="c.id" :style="{ '--k': c.colour }" pathLength="100" />
        </g>
    </svg>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import Mock83Cord, { type CordPlug } from './Mock83Cord.vue';
import { useMock83Cords, type CordSpec } from '../composables/useMock83Cords';
import type { End, Hang } from '../lib/mock83Cord';

const props = defineProps<{
    /** 0–15, the step playing */
    step: number;
    playing: boolean;
    /** Whether the instrument shown plays at a step */
    hits: (step: number) => boolean;
    /** Changes whenever the pieces may have moved */
    layout?: unknown;
}>();

const root = ref<SVGSVGElement | null>(null);
const size = ref({ w: 0, h: 0 });
const { cords, paths, backs, plugs, set, run, push } = useMock83Cords(root);

const BARREL = 30; // from a piece's edge to where the cord leaves its plug
function lay() {
    const grid = root.value?.parentElement;
    if (!grid) return;
    const o = grid.getBoundingClientRect();
    const box = (q: string) => { const r = grid.querySelector(q)?.getBoundingClientRect(); return r && r.width ? { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top } : null; };
    const pads = box('.ds-steps'), rail = box('.ds-rail'), sound = box('.ds-sound'), compose = box('.ds-compose');
    if (!pads || !rail || !sound || !compose || sound.t < pads.b || compose.t < rail.b) return set([]);
    size.value = { w: Math.round(o.width), h: Math.round(o.height) };
    const room = Math.min(o.left, innerWidth - o.right); // the page beside the pieces
    const s = room < 90 ? .72 : 1, out = BARREL * s;
    const reach = Math.max(6, Math.min(118, (room - out - (room < 90 ? 8 : 22)) * 1.28));
    const cord = (id: string, colour: string, a: CordPlug, b: CordPlug, [dx, dy]: [number, number], hang: Hang): CordSpec => {
        const end = (p: CordPlug): End => ({ x: p.x + dx * out, y: p.y + dy * out, dx, dy });
        return { id, colour, width: room < 90 ? 7.5 : 10, a: end(a), b: end(b), hang, plugs: [{ ...a, size: s }, { ...b, size: s }] };
    };
    const plug = (x: number, y: number, turn: number): CordPlug => ({ kind: 'side', x, y, turn });
    set([
        cord('notes', 'var(--mc)', plug(pads.l, pads.b - 92, 180), plug(sound.l, sound.t + 92, 180), [-1, 0], { reach, sagA: 26, sagB: 84 }),
        cord('beat', 'var(--hw-led)', plug(rail.l + 74, rail.b, 90), plug(pads.r - 74, pads.b, 90), [0, 1], { reach: 30, sagA: 4 }),
        cord('melody', 'hsl(var(--pt-accent) 82% 62%)', plug(compose.r, compose.t + 92, 0), plug(rail.r, rail.b - 92, 0), [1, 0], { reach, sagA: 84, sagB: 26 }),
    ]);
}

watch(() => (props.playing ? props.step : -1), (s, was) => {
    if (s < 0) return;
    if (was === -1) { push('beat', 0, 120); push('notes', -40, 60); }
    if (s % 4 === 0) { run('beat'); push('beat', 0, s === 0 ? 46 : 20); }
    if (props.hits(s)) { run('notes'); push('notes', -7, 9); }
});
function onCompose(e: Event) {
    if (!(e.target as Element | null)?.closest?.('.ds-compose button')) return;
    for (let i = 0; i < 3; i++) run('melody', i * 110);
    push('melody', 90, 40);
}
// A pointer passing a cord takes it along a little
let px = 0, py = 0, pt = 0;
function onMove(e: PointerEvent) {
    const o = root.value?.getBoundingClientRect();
    const now = performance.now(), dt = Math.max(8, now - pt), vx = (e.clientX - px) / dt, vy = (e.clientY - py) / dt;
    px = e.clientX; py = e.clientY; pt = now;
    if (!o || dt > 120) return;
    const to = (v: number) => Math.max(-60, Math.min(60, v * 40));
    for (const c of cords.value) {
        const x = (c.a.x + c.b.x) / 2 + c.a.dx * (c.hang.reach ?? 0) * .75, y = (c.a.y + c.b.y) / 2 + c.hang.sagA * .75;
        if (Math.hypot(e.clientX - o.left - x, e.clientY - o.top - y) < 46) push(c.id, to(vx), to(vy));
    }
}

let ro: ResizeObserver | null = null;
onMounted(() => {
    lay();
    const grid = root.value?.parentElement;
    if (!grid) return;
    ro = new ResizeObserver(lay);
    ro.observe(grid);
    for (const e of Array.from(grid.children)) if (e !== root.value) ro.observe(e);
    grid.addEventListener('click', onCompose);
    addEventListener('pointermove', onMove, { passive: true });
});
onBeforeUnmount(() => { ro?.disconnect(); root.value?.parentElement?.removeEventListener('click', onCompose); removeEventListener('pointermove', onMove); });
watch(() => props.layout, () => requestAnimationFrame(lay), { deep: true });
</script>
