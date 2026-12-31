// src/lib/sand.ts
// What runs in a cord as notes pass (item 100, the maintainer's note 10 after PR 220: "sand or tons of tiny
// black dots"; a ball of light until then): fine grains, still at rest. A hit pushes them on, and they slow
// down again, so the beat is seen. Drawn on one canvas over the cords, so that only the grains are drawn again
// as they move, not the cords and their shadows (measured: docs/cables.md, "The backs and their cables");
// useCords.ts says where the cords are and when something passes. A chunk of its own.
import { handles, REST, type End, type Hang, type Sway } from './cord';

/** A cord as points `step` px apart, four numbers each: where it is, and the way across it */
export type Line = { at: Float32Array; step: number; length: number };
const FINE = 96;
export function cordLine(a: End, b: End, h: Hang, sway: Sway = REST, step = 3): Line {
    const [c1, c2] = handles(a, b, h, sway), x = new Float32Array(FINE + 1), y = new Float32Array(FINE + 1), far = new Float32Array(FINE + 1);
    for (let i = 0; i <= FINE; i++) {
        const t = i / FINE, u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
        x[i] = k[0] * a.x + k[1] * c1.x + k[2] * c2.x + k[3] * b.x;
        y[i] = k[0] * a.y + k[1] * c1.y + k[2] * c2.y + k[3] * b.y;
        if (i) far[i] = far[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
    }
    const length = far[FINE], many = Math.max(1, Math.ceil(length / step)), at = new Float32Array((many + 1) * 4);
    for (let i = 0, j = 0; i <= many; i++) {
        const to = Math.min(length, (i / many) * length);
        while (j < FINE - 1 && far[j + 1] < to) j++;
        const dx = x[j + 1] - x[j], dy = y[j + 1] - y[j], one = Math.hypot(dx, dy) || 1, f = Math.min(1, (to - far[j]) / one);
        at.set([x[j] + dx * f, y[j] + dy * f, -dy / one, dx / one], i * 4);
    }
    return { at, step: length / many || 1, length };
}

/** How fast a hit sends the grains (px a second), the fastest they go, and how soon they slow down */
const PUSH = 372, FASTEST = 560, SLOWS = 6, STILL = 4;
/** How far a cord's grains have gone, counted in its lengths, so they stay where they are in it as it sways */
export function createFlow(at = 0) {
    const f = { at, speed: 0 };
    return {
        get at() { return f.at; },
        hit() { f.speed = Math.min(FASTEST, f.speed + PUSH); },
        /** Moves on by `dt` seconds in a cord this long; false once they lie still */
        step(dt: number, length: number): boolean {
            if (!f.speed) return false;
            const left = Math.exp(-SLOWS * Math.min(dt, 0.1));
            f.at += (f.speed * (1 - left)) / SLOWS / Math.max(1, length);
            f.speed *= left;
            if (f.speed < STILL) f.speed = 0;
            return f.speed > 0;
        },
    };
}

/** The grains, the same for every cord: how far along, how far across (a share of its width), how fast
    beside the others, and how large */
const MOST = 2600, ACROSS = .78;
const grains = (() => {
    const roll = (k: number) => { const v = Math.sin(k * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
    const g = new Float32Array(MOST * 4);
    for (let k = 0; k < MOST; k++) g.set([roll(k), (roll(k + 1000.5) - .5) * ACROSS, .975 + roll(k + 2000.5) * .05, .8 + roll(k + 3000.5) * .64], k * 4);
    return g;
})();
/** How many a cord has: hundreds, as close together in a thin one as in a thick one */
export const grainsIn = (length: number, width: number) => Math.min(MOST, Math.round(length * width * .236));

/** A cord's grains, drawn where they are now; none within `clear` px of its ends (its plugs) */
export function drawSand(g: Pick<CanvasRenderingContext2D, 'fillRect'>, line: Line, width: number, gone: number, clear: number) {
    const { at, step, length } = line, many = grainsIn(length, width), last = at.length / 4 - 2;
    for (let k = 0; k < many * 4; k += 4) {
        const u = grains[k] + gone * grains[k + 2], along = (u - Math.floor(u)) * length;
        if (along < clear || along > length - clear) continue;
        const i = Math.min(last, Math.floor(along / step)), f = along / step - i, j = i * 4, off = grains[k + 1] * (width - 1), size = grains[k + 3];
        g.fillRect(at[j] + (at[j + 4] - at[j]) * f + at[j + 2] * off - size / 2, at[j + 1] + (at[j + 5] - at[j + 1]) * f + at[j + 3] * off - size / 2, size, size);
    }
}

// THE LAYER START
/** A cord as it lies now; `sand`: its grains' colour, for one that carries something; `d`: its path */
export type Sandy = { id: string; sand?: string; width: number; a: End; b: End; hang: Hang; sway: Sway; d: string; plugs: readonly { x: number; y: number; kind: string; size?: number }[] };
type Laid = Sandy & { line: Line; body: Path2D };

/** How far past the cords the canvas goes, for one that sways */
const SPARE = 40;

/** The grains of a page's cords, on a canvas */
export function createSand(canvas: HTMLCanvasElement) {
    const flows = new Map<string, ReturnType<typeof createFlow>>();
    let laid: Laid[] = [], g: CanvasRenderingContext2D | null = null;
    let area = { x: 0, y: 0, w: 0, h: 0 };

    /** Makes the canvas cover the cords that have sand, and no more of the page than that */
    function fit() {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const { line, sand } of laid) if (sand) for (let i = 0; i < line.at.length; i += 4) {
            x0 = Math.min(x0, line.at[i]); x1 = Math.max(x1, line.at[i]);
            y0 = Math.min(y0, line.at[i + 1]); y1 = Math.max(y1, line.at[i + 1]);
        }
        // (never past the page's side, where the speakers' cable goes, not by part of a pixel either: a scroll
        // bar along the foot took its height from the window, one down the side came with it, the page was
        // narrower and the canvas made again, many times a second: the shaking screen, item 102)
        const side = Math.floor(document.documentElement.clientWidth - (canvas.offsetParent?.getBoundingClientRect().left ?? 0));
        x1 = Math.min(x1, side);
        const some = x1 > x0, sharp = Math.min(2, devicePixelRatio || 1);
        const covers = some && x0 >= area.x && y0 >= area.y && x1 <= area.x + area.w && y1 <= area.y + area.h && area.x + area.w <= side;
        // (kept while it does and isn't far too large: a new size empties it, and a plug in hand moves many times a second)
        if (!covers || area.w * area.h > 2 * (x1 - x0 + 2 * SPARE) * (y1 - y0 + 2 * SPARE) || canvas.width !== Math.round(area.w * sharp)) {
            const x = Math.floor(x0 - SPARE), y = Math.floor(y0 - SPARE);
            area = some ? { x, y, w: Math.min(Math.ceil(x1 + SPARE), side) - x, h: Math.ceil(y1 + SPARE - y) } : { x: 0, y: 0, w: 0, h: 0 };
            canvas.width = Math.round(area.w * sharp);
            canvas.height = Math.round(area.h * sharp);
            Object.assign(canvas.style, { left: `${area.x}px`, top: `${area.y}px`, width: `${area.w}px`, height: `${area.h}px` });
        }
        g = area.w ? canvas.getContext('2d') : null;
        g?.setTransform(sharp, 0, 0, sharp, -area.x * sharp, -area.y * sharp);
    }

    return {
        /** The cords as they lie now, the one on top last */
        lay(cords: Sandy[]) {
            laid = cords.map((c) => ({ ...c, line: cordLine(c.a, c.b, c.hang, c.sway), body: new Path2D(c.d) }));
            cords.forEach((c, i) => { if (!flows.has(c.id)) flows.set(c.id, createFlow(i * .37)); });
            fit();
        },
        /** Something passes along a cord */
        hit(id: string) { flows.get(id)?.hit(); },
        /** Moves the grains on by `dt` seconds; false once they all lie still */
        step(dt: number): boolean {
            let any = false;
            for (const c of laid) if (flows.get(c.id)!.step(dt, c.line.length)) any = true;
            return any;
        },
        draw() {
            if (!g) return;
            g.clearRect(area.x, area.y, area.w, area.h);
            g.lineCap = 'round';
            let any = false;
            for (const c of laid) {
                // Where one lies over another, the grains of the one under it are hidden
                if (any) {
                    g.globalCompositeOperation = 'destination-out';
                    g.lineWidth = c.width;
                    g.fillStyle = '#000';
                    g.stroke(c.body);
                    for (const p of c.plugs) if (p.kind === 'front') { g.beginPath(); g.arc(p.x, p.y, 11.6 * (p.size ?? 1), 0, 7); g.fill(); }
                    g.globalCompositeOperation = 'source-over';
                }
                if (!c.sand) continue;
                g.fillStyle = c.sand;
                drawSand(g, c.line, c.width, flows.get(c.id)!.at, c.width / 2 + 1);
                any = true;
            }
        },
    };
}
// THE LAYER END
