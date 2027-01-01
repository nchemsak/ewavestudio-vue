// src/lib/floatingWindow.ts
// A small window over the page (item 116: the guitar helper's): where it is and how large, dragged by its
// top edge, pulled by its corner, or moved with the arrows, and never out of sight. What's remembered is
// where it was put; a smaller window shows it as near to that as it fits. Pure; GuitarHelper.vue has the rest.

export type Box = { x: number; y: number; w: number; h: number };
export type Size = { w: number; h: number };

/** The space it keeps to the window's edges */
export const EDGE = 8;

const within = (v: number, lo: number, hi: number) => Math.round(Math.max(lo, Math.min(Math.max(lo, hi), v)));

/** `box` in a window of `room`: no smaller than `min` (unless the window is), no larger than the window, all of it in sight */
export function fitBox(box: Box, room: Size, min: Size): Box {
	const w = within(box.w, Math.min(min.w, room.w - 2 * EDGE), room.w - 2 * EDGE), h = within(box.h, Math.min(min.h, room.h - 2 * EDGE), room.h - 2 * EDGE);
	return { x: within(box.x, EDGE, room.w - EDGE - w), y: within(box.y, EDGE, room.h - EDGE - h), w, h };
}

/** Moved by, or its corner pulled by (`size`), so much. The corner stops at the window's edge: it doesn't push the window back */
export function dragBox(from: Box, dx: number, dy: number, size: boolean, room: Size, min: Size): Box {
	if (!size) return fitBox({ ...from, x: from.x + dx, y: from.y + dy }, room, min);
	return fitBox({ ...from, w: Math.min(from.w + dx, room.w - EDGE - from.x), h: Math.min(from.h + dy, room.h - EDGE - from.y) }, room, min);
}

/** What was remembered, if it still is a box */
export function readBox(text: string | null): Box | null {
	try {
		const b = JSON.parse(text ?? 'null');
		return b && ['x', 'y', 'w', 'h'].every((k) => Number.isFinite(b[k])) ? { x: b.x, y: b.y, w: b.w, h: b.h } : null;
	} catch { return null; }
}
