// Item 83's second round of mockups (no PR): a cord that hangs. Two ends, each leaving its own way
// (out of a socket's side, or straight out of the panel), and gravity on what's between them; and a
// spring, so a cord sways when it's moved and comes to rest.

/** An end: where the cord starts, and the way it leaves (a unit step; 0,0 from a socket seen from the front) */
export type End = { x: number; y: number; dx: number; dy: number };
/** How a cord hangs: how far it runs out before it turns, and how far it sags at each end */
export type Hang = { reach?: number; sagA: number; sagB?: number };

const n = (v: number) => Math.round(v * 10) / 10;

export function cordPath(a: End, b: End, h: Hang, sway: { x: number; y: number } = { x: 0, y: 0 }): string {
    const reach = h.reach ?? 0;
    const c1 = { x: a.x + a.dx * reach + sway.x, y: a.y + a.dy * reach + h.sagA + sway.y };
    const c2 = { x: b.x + b.dx * reach + sway.x, y: b.y + b.dy * reach + (h.sagB ?? h.sagA) + sway.y };
    return `M${n(a.x)} ${n(a.y)} C${n(c1.x)} ${n(c1.y)}, ${n(c2.x)} ${n(c2.y)}, ${n(b.x)} ${n(b.y)}`;
}

/** The same cord from its other end */
export const cordBack = (a: End, b: End, h: Hang, sway?: { x: number; y: number }) => cordPath(b, a, { reach: h.reach, sagA: h.sagB ?? h.sagA, sagB: h.sagA }, sway);

/** A damped spring in two directions: push it, then step it until it's still */
export function createSway(stiffness = 95, damping = 5.2) {
    const s = { x: 0, y: 0, vx: 0, vy: 0 };
    return {
        at: s,
        push(x: number, y: number) { s.vx += x; s.vy += y; },
        /** Moves on by `dt` seconds; false once it's at rest */
        step(dt: number): boolean {
            const t = Math.min(dt, .05);
            s.vx += (-stiffness * s.x - damping * s.vx) * t;
            s.vy += (-stiffness * s.y - damping * s.vy) * t;
            s.x += s.vx * t;
            s.y += s.vy * t;
            if (Math.abs(s.x) + Math.abs(s.y) < .05 && Math.abs(s.vx) + Math.abs(s.vy) < .6) { s.x = s.y = s.vx = s.vy = 0; return false; }
            return true;
        },
    };
}
