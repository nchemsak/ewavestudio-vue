// src/lib/cord.ts
// A patch cord that hangs (the plan's item 83): two ends, each leaving its own way (out of a
// plug's side, or straight out of a panel), gravity on what's between them, and a spring, so a
// cord sways when it's moved and comes to rest. useCords.ts draws them, CordShape.vue is their look.

/** An end: where the cord starts, and the way it leaves (a unit step; 0, 0 out of a socket seen from the front) */
export type End = { x: number; y: number; dx: number; dy: number };
/** How a cord hangs: how far it runs out before it turns, and how far it sags at each end */
export type Hang = { reach?: number; sagA: number; sagB?: number };
export type Sway = { x: number; y: number };

const n = (v: number) => Math.round(v * 10) / 10;

export function cordPath(a: End, b: End, h: Hang, sway: Sway = { x: 0, y: 0 }): string {
    const reach = h.reach ?? 0;
    const c1 = { x: a.x + a.dx * reach + sway.x, y: a.y + a.dy * reach + h.sagA + sway.y };
    const c2 = { x: b.x + b.dx * reach + sway.x, y: b.y + b.dy * reach + (h.sagB ?? h.sagA) + sway.y };
    return `M${n(a.x)} ${n(a.y)} C${n(c1.x)} ${n(c1.y)}, ${n(c2.x)} ${n(c2.y)}, ${n(b.x)} ${n(b.y)}`;
}

/** The same cord from its other end */
export const cordBack = (a: End, b: End, h: Hang, sway?: Sway) =>
    cordPath(b, a, { reach: h.reach, sagA: h.sagB ?? h.sagA, sagB: h.sagA }, sway);

/** The lowest a cord hangs under its lower end, as a share of its sag: a cubic's middle is three
    quarters of the way to its two handles */
export const BELLY = 0.75;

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
