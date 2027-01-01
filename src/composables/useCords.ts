// src/composables/useCords.ts
// The cords on a page (the plan's item 83): PartBoxes' one, and the backs' (CableBacks.vue).
// Each has a spring of its own (push it and it sways), and gets slightly lighter when something
// passes (item 109, cordLight.ts). They take their own frames while anything moves, none at rest (docs/rail.md,
// "The views' clock", is for what moves with the sound), and none at all with reduced motion.
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import type { CordPlug } from '../components/CordShape.vue';
import { cordPath, createSway, shadowPath, type End, type Hang } from '../lib/cord';
import type { createLight } from '../lib/cordLight';

/** `off`: how far its shadow falls from it in its middle; `light`: its light's colour, for one that carries something */
export type CordSpec = { id: string; colour: string; light?: string; width: number; a: End; b: End; hang: Hang; off?: number; plugs: CordPlug[] };
type Cord = CordSpec & { sway: ReturnType<typeof createSway>; from?: { a: End; b: End; at: number } };

/** How long a plug takes from one socket to another (ms) */
const MOVE_MS = 380;
const OFF = 15;
const ease = (t: number) => 1 - (1 - t) ** 3;
const apart = (p: End, q: End) => Math.hypot(p.x - q.x, p.y - q.y);

export function useCords() {
    const cords = shallowRef<Cord[]>([]);
    // What CordShape draws: each cord's path, its shadow's, and its plugs
    const paths = shallowRef<string[]>([]);
    const shades = shallowRef<string[]>([]);
    const plugs = shallowRef<CordPlug[][]>([]);
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    /** The canvas the light is on, over the cords, and what's to pass along which cord, and when */
    const canvas = ref<HTMLCanvasElement | null>(null);
    let light: ReturnType<typeof createLight> | null = null;
    let due: { id: string; at: number }[] = [];
    let raf = 0, last = 0, moved = false, laid = false, lit = false;

    /** Where a cord's ends are now: on its way, a plug crosses in an arc */
    function ends(c: Cord, now: number): { a: End; b: End } {
        const t = c.from ? (now - c.from.at) / MOVE_MS : 1;
        if (!c.from || t >= 1) return c;
        const k = ease(Math.max(0, t)), lift = Math.sin(Math.PI * Math.max(0, t)) * 26;
        const go = (p: End, q: End): End => ({ ...q, x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k + (apart(p, q) > 4 ? lift : 0) });
        return { a: go(c.from.a, c.a), b: go(c.from.b, c.b) };
    }

    function draw(now = performance.now()) {
        const p: string[] = [], r: string[] = [], g: CordPlug[][] = [];
        for (const c of cords.value) {
            const e = ends(c, now);
            p.push(cordPath(e.a, e.b, c.hang, c.sway.at));
            r.push(shadowPath(e.a, e.b, c.hang, c.off ?? OFF, c.plugs[0]?.kind === 'loose' ? 'a' : c.plugs[1]?.kind === 'loose' ? 'b' : undefined, c.sway.at));
            g.push(c.plugs.map((q, i) => {
                const to = i ? c.b : c.a, at = i ? e.b : e.a, away = apart(at, to) > 4;
                // (on its way to a socket it's seen from the side, its tip first)
                const its = q.kind === 'front' && away ? { ...q, kind: 'loose' as const, turn: to.x < at.x ? 60 : -60 } : q;
                return { ...its, x: q.x + at.x - to.x, y: q.y + at.y - to.y };
            }));
        }
        paths.value = p;
        shades.value = r;
        plugs.value = g;
        light?.lay(cords.value.map((c, i) => ({ ...c, ...ends(c, now), sway: c.sway.at, d: p[i], plugs: g[i] })));
        laid = true;
    }

    function tick(now: number) {
        const dt = last ? (now - last) / 1000 : 0.016;
        last = now;
        let moving = false;
        for (const c of cords.value) {
            if (c.sway.step(dt)) moving = true;
            if (c.from) { if (now - c.from.at < MOVE_MS) moving = true; else c.from = undefined; }
        }
        // (once more as they come to rest; while only the light fades, the cords aren't drawn again)
        if (moving || moved) draw(now);
        moved = moving;
        if (due.length) due = due.filter((h) => { if (h.at <= now) light?.hit(h.id); return h.at > now; });
        const running = light?.step(dt);
        if (running || lit || laid) light?.draw();
        lit = !!running;
        laid = false;
        raf = running || moving || due.length ? requestAnimationFrame(tick) : 0;
        if (!raf) last = 0;
    }
    const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
    onMounted(async () => {
        if (still) return;
        const its = await import('../lib/cordLight').catch(() => null); // (offline before the app is kept: cords without it)
        if (!its || !canvas.value) return;
        light = its.createLight(canvas.value);
        draw();
        wake();
    });
    onBeforeUnmount(() => cancelAnimationFrame(raf));

    return {
        cords, paths, shades, plugs, canvas,
        /** The cords as they should be. `move`: one whose end is somewhere else now goes there, plug in hand */
        set(list: CordSpec[], move = false) {
            const old = new Map(cords.value.map((c) => [c.id, c]));
            const now = performance.now();
            cords.value = list.map((s) => {
                const was = old.get(s.id);
                const c: Cord = { ...s, sway: was?.sway ?? createSway() };
                if (was && move && !still && apart(was.a, s.a) + apart(was.b, s.b) > 4) {
                    c.from = { ...ends(was, now), at: now };
                    c.sway.push(Math.sign(s.b.x - was.b.x) * -260, 60);
                }
                return c;
            });
            draw(now);
            wake();
        },
        /** Something passes along a cord, `after` ms from now: it's slightly lighter */
        run(id: string, after = 0) {
            if (still) return;
            due.push({ id, at: performance.now() + after });
            wake();
        },
        push(id: string, x: number, y: number) {
            if (still) return;
            cords.value.find((c) => c.id === id)?.sway.push(x, y);
            wake();
        },
    };
}
