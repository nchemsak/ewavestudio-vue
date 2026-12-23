// Item 83's second round of mockups (no PR): the cords' life, for D, E and F. Each has a spring of
// its own (push it and it sways), and lights that run along it when something passes. Its own
// frames while anything moves; none at rest, and none with reduced motion.
import { onBeforeUnmount, ref, shallowRef, type Ref } from 'vue';
import type { CordPlug } from '../components/Mock83Cord.vue';
import { cordBack, cordPath, createSway, type End, type Hang } from '../lib/mock83Cord';

export type CordSpec = { id: string; colour: string; width: number; a: End; b: End; hang: Hang; plugs: CordPlug[] };
type Cord = CordSpec & { sway: ReturnType<typeof createSway>; from?: { a: End; b: End; at: number } };

const RUN_MS = 420, LONG = 9, MOVE_MS = 380;
const ease = (t: number) => 1 - (1 - t) ** 3;

export function useMock83Cords(root: Ref<SVGSVGElement | null>) {
    const cords = shallowRef<Cord[]>([]);
    const paths = ref<string[]>([]);
    const backs = ref<string[]>([]);
    const plugs = ref<CordPlug[][]>([]);
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const runs: Record<string, number[]> = {};
    let raf = 0, last = 0;

    /** Where a cord's end is now: on its way, a plug lifts out, crosses in an arc and goes in */
    function ends(c: Cord, now: number): { a: End; b: End; moving: boolean } {
        const t = c.from ? Math.min(1, (now - c.from.at) / MOVE_MS) : 1;
        if (!c.from || t >= 1) return { a: c.a, b: c.b, moving: false };
        const k = ease(t), lift = Math.sin(Math.PI * t) * 26;
        const go = (p: End, q: End): End => ({ ...q, x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k + (Math.hypot(p.x - q.x, p.y - q.y) > 4 ? lift : 0) });
        return { a: go(c.from.a, c.a), b: go(c.from.b, c.b), moving: true };
    }
    function drawAll(now = performance.now()) {
        const p: string[] = [], r: string[] = [], g: CordPlug[][] = [];
        for (const c of cords.value) {
            const e = ends(c, now);
            p.push(cordPath(e.a, e.b, c.hang, c.sway.at));
            r.push(cordBack(e.a, e.b, c.hang, c.sway.at));
            g.push(c.plugs.map((q, i) => {
                const to = i ? c.b : c.a, at = i ? e.b : e.a;
                return { ...q, x: q.x + at.x - to.x, y: q.y + at.y - to.y };
            }));
        }
        paths.value = p;
        backs.value = r;
        plugs.value = g;
    }
    function tick(now: number) {
        const dt = last ? (now - last) / 1000 : .016;
        last = now;
        let busy = false;
        for (const c of cords.value) {
            if (c.sway.step(dt)) busy = true;
            if (c.from) { if (now - c.from.at < MOVE_MS) busy = true; else c.from = undefined; }
        }
        drawAll(now);
        const svg = root.value;
        cords.value.forEach((c, i) => {
            const list = (runs[c.id] = (runs[c.id] ?? []).filter((t) => now - t < RUN_MS));
            if (list.length) busy = true;
            svg?.querySelectorAll<SVGPathElement>(`[data-light="${c.id}"]`).forEach((el, k) => {
                const t = list[list.length - 1 - k];
                if (t === undefined || now < t) { el.style.display = 'none'; return; }
                el.style.display = 'inline'; // (the stylesheet hides one at rest, so clearing this showed none)
                el.setAttribute('d', paths.value[i]);
                el.style.strokeDasharray = `${LONG} 400`;
                el.style.strokeDashoffset = String((LONG - (now - t) / RUN_MS * (100 + LONG)).toFixed(1));
            });
        });
        raf = busy ? requestAnimationFrame(tick) : 0;
        if (!raf) last = 0;
    }
    const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };

    return {
        cords, paths, backs, plugs,
        /** The cords as they should be. `move`: a cord whose end is elsewhere goes there, plug in hand */
        set(list: CordSpec[], move = false) {
            const old = new Map(cords.value.map((c) => [c.id, c]));
            const now = performance.now();
            cords.value = list.map((s) => {
                const was = old.get(s.id);
                const c: Cord = { ...s, sway: was?.sway ?? createSway() };
                if (was && move && !still && Math.hypot(was.b.x - s.b.x, was.b.y - s.b.y) + Math.hypot(was.a.x - s.a.x, was.a.y - s.a.y) > 4) {
                    c.from = { a: was.a, b: was.b, at: now };
                    c.sway.push(Math.sign(s.b.x - was.b.x) * -260, 60);
                }
                return c;
            });
            drawAll(now);
            wake();
        },
        /** A light along a cord, `after` ms from now */
        run(id: string, after = 0) { if (still) return; (runs[id] ??= []).push(performance.now() + after); wake(); },
        push(id: string, x: number, y: number) { if (still) return; cords.value.find((c) => c.id === id)?.sway.push(x, y); wake(); },
        stop: onBeforeUnmount(() => cancelAnimationFrame(raf)),
    };
}
