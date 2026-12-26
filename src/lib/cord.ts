// src/lib/cord.ts
// A patch cord that hangs (the plan's item 83): two ends, each leaving its own way (out of a
// plug's side, or straight out of a panel), gravity on what's between them, a shadow that falls further
// off where the cord stands off the metal, and a spring, so a cord sways when it's moved and comes to
// rest. useCords.ts draws them, CordShape.vue is their look.

/** An end: where the cord starts, and the way it leaves (a unit step; 0, 0 out of a socket seen from the front) */
export type End = { x: number; y: number; dx: number; dy: number };
/** How a cord hangs: how far it runs out before it turns, how far it sags at each end, and how far it
    leans to a side there, as a share of its sag (no two real ones hang alike: item 89) */
export type Hang = { reach?: number; sagA: number; sagB?: number; leanA?: number; leanB?: number };
export type Sway = { x: number; y: number };

const n = (v: number) => Math.round(v * 10) / 10;
type Point = { x: number; y: number };
const curve = (a: Point, c1: Point, c2: Point, b: Point) => `M${n(a.x)} ${n(a.y)} C${n(c1.x)} ${n(c1.y)}, ${n(c2.x)} ${n(c2.y)}, ${n(b.x)} ${n(b.y)}`;

/** The two handles a cord's cubic bends to */
function handles(a: End, b: End, h: Hang, sway: Sway) {
    const reach = h.reach ?? 0, sagB = h.sagB ?? h.sagA;
    return [
        { x: a.x + a.dx * reach + h.sagA * (h.leanA ?? 0) + sway.x, y: a.y + a.dy * reach + h.sagA + sway.y },
        { x: b.x + b.dx * reach + sagB * (h.leanB ?? 0) + sway.x, y: b.y + b.dy * reach + sagB + sway.y },
    ];
}
const REST = { x: 0, y: 0 };

export function cordPath(a: End, b: End, h: Hang, sway: Sway = REST): string {
    const [c1, c2] = handles(a, b, h, sway);
    return curve(a, c1, c2, b);
}

/** Where its shadow falls: just beside it at its plugs, and further off the more the cord stands off the
    metal, by `off` in its middle. `loose`: the end that hangs free, so it's off the metal as well */
export function shadowPath(a: End, b: End, h: Hang, off: number, loose?: 'a' | 'b', sway: Sway = REST): string {
    const [c1, c2] = handles(a, b, h, sway);
    const by = (p: Point, share: number) => ({ x: p.x + 2.2 + off * share * .6, y: p.y + 3.2 + off * share });
    return curve(by(a, loose === 'a' ? .4 : 0), by(c1, loose === 'a' ? .5 : 1), by(c2, loose === 'b' ? .5 : 1), by(b, loose === 'b' ? .4 : 0));
}

/** A damped spring in two directions: push it, then step it until it's still */
export function createSway(stiffness = 95, damping = 5.2) {
    const s = { x: 0, y: 0, vx: 0, vy: 0 };
    return {
        at: s as Sway,
        push(x: number, y: number) { s.vx += x; s.vy += y; },
        /** Moves on by `dt` seconds; false once it's at rest */
        step(dt: number): boolean {
            const t = Math.min(dt, 0.05);
            s.vx += (-stiffness * s.x - damping * s.vx) * t;
            s.vy += (-stiffness * s.y - damping * s.vy) * t;
            s.x += s.vx * t;
            s.y += s.vy * t;
            if (Math.abs(s.x) + Math.abs(s.y) >= 0.05 || Math.abs(s.vx) + Math.abs(s.vy) >= 0.6) return true;
            s.x = s.y = s.vx = s.vy = 0;
            return false;
        },
    };
}

const LIGHT = 9;
/** A light on its way along a cord whose length counts as 100: `t` from 0 (just in) to 1 (gone).
    What the dash is set to, so a short bright piece of the cord moves from its first end to its last */
export const lightDash = (t: number) => ({ array: `${LIGHT} 400`, offset: String((LIGHT - t * (100 + LIGHT)).toFixed(1)) });
