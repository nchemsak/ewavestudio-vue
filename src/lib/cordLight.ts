// src/lib/cordLight.ts
// What a cord does as notes pass (item 109, the maintainer's note 4 after PR 229: "get rid of sand animation (and
// the sand itself) in the patch cables. If there is any animation, make it very subtle like a slight change in
// the color or hue of the cable"): it gets slightly lighter, and is its own colour again half a second on. Nothing
// moves along it. Drawn on one canvas over the cords, so that only the light is drawn again as it fades, not the
// cords and their shadows (docs/cables.md, "The backs and their cables"); useCords.ts says where the cords are
// and when something passes. A chunk of its own.
import { handles, type End, type Hang, type Sway } from './cord';

/** How fast it comes, how slowly it goes (the seconds to a third), and what's too little to see */
const COMES = .03, GOES = .2, DARK = .02;
/** How light a cord is now, 0 to 1 */
export function createGlow() {
    let to = 0, at = 0;
    return {
        get at() { return at; },
        hit() { to = 1; },
        /** Moves on by `dt` seconds; false once it's dark again */
        step(dt: number): boolean {
            if (!to && !at) return false;
            const t = Math.min(dt, .1);
            at += (to - at) * (1 - Math.exp(-t / COMES));
            to *= Math.exp(-t / GOES);
            if (to < DARK && at < DARK) to = at = 0;
            return at > 0;
        },
    };
}

/** The box a cord lies in: its curve's, looked at in places */
export function cordBox(a: End, b: End, h: Hang, sway: Sway) {
    const [c, d] = handles(a, b, h, sway), x: number[] = [], y: number[] = [];
    for (let i = 0; i <= 24; i++) {
        const t = i / 24, u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
        x.push(k[0] * a.x + k[1] * c.x + k[2] * d.x + k[3] * b.x);
        y.push(k[0] * a.y + k[1] * c.y + k[2] * d.y + k[3] * b.y);
    }
    return { x0: Math.min(...x), y0: Math.min(...y), x1: Math.max(...x), y1: Math.max(...y) };
}

// THE LAYER START
/** A cord as it lies now; `light`: its light's colour, for one that carries something; `d`: its path */
export type LitCord = { id: string; light?: string; width: number; a: End; b: End; hang: Hang; sway: Sway; d: string; plugs: readonly { x: number; y: number; kind: string; size?: number }[] };

/** How far past the cords the canvas goes, for one that sways */
const SPARE = 40;

/** The light in a page's cords, on a canvas */
export function createLight(canvas: HTMLCanvasElement) {
    const glows = new Map<string, ReturnType<typeof createGlow>>();
    let laid: (LitCord & { body: Path2D })[] = [], g: CanvasRenderingContext2D | null = null;
    let area = { x: 0, y: 0, w: 0, h: 0 };

    /** Makes the canvas cover the cords that can be lit, and no more of the page than that */
    function fit() {
        const lit = laid.filter((c) => c.light).map((c) => cordBox(c.a, c.b, c.hang, c.sway));
        const x0 = Math.min(...lit.map((c) => c.x0)), y0 = Math.min(...lit.map((c) => c.y0)), y1 = Math.max(...lit.map((c) => c.y1));
        // (never past the page's side, where the speakers' cable goes, not by part of a pixel either: a scroll
        // bar along the foot took its height from the window, one down the side came with it, the page was
        // narrower and the canvas made again, many times a second: the shaking screen, item 102)
        const side = Math.floor(document.documentElement.clientWidth - (canvas.offsetParent?.getBoundingClientRect().left ?? 0));
        const x1 = Math.min(side, Math.max(...lit.map((c) => c.x1)));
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
        lay(cords: LitCord[]) {
            laid = cords.map((c) => ({ ...c, body: new Path2D(c.d) }));
            for (const c of cords) if (!glows.has(c.id)) glows.set(c.id, createGlow());
            fit();
        },
        /** Something passes along a cord */
        hit(id: string) { glows.get(id)?.hit(); },
        /** Moves the light on by `dt` seconds; false once every cord is its own colour again */
        step(dt: number): boolean {
            let any = false;
            for (const glow of glows.values()) if (glow.step(dt)) any = true;
            return any;
        },
        draw() {
            if (!g) return;
            g.clearRect(area.x, area.y, area.w, area.h);
            let any = false;
            for (const c of laid) {
                const plugs = (ctx: CanvasRenderingContext2D) => { for (const p of c.plugs) if (p.kind === 'front') { ctx.beginPath(); ctx.arc(p.x, p.y, 11.6 * (p.size ?? 1), 0, 7); ctx.fill(); } };
                // Where one lies over another, the light of the one under it is hidden
                if (any) {
                    g.globalCompositeOperation = 'destination-out';
                    g.lineWidth = c.width;
                    g.stroke(c.body);
                    plugs(g);
                    g.globalCompositeOperation = 'source-over';
                }
                const at = c.light ? glows.get(c.id)!.at : 0;
                if (!at) continue;
                g.globalAlpha = at;
                g.strokeStyle = c.light!;
                g.lineWidth = c.width - 1;
                g.stroke(c.body);
                // (its plugs stay as they are)
                g.globalAlpha = 1;
                g.globalCompositeOperation = 'destination-out';
                plugs(g);
                g.globalCompositeOperation = 'source-over';
                any = true;
            }
        },
    };
}
// THE LAYER END
