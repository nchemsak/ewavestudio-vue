// src/lib/tour.ts
// The quick tour (the plan's item 57): five steps, one control lit at a time. What each step says,
// which control it lights in each view, and where its words go beside it. The rest is QuickTour.vue.

export type TourView = 'full' | 'simple' | 'phone';
export type TourStepId = 'play' | 'pad' | 'drums' | 'song' | 'keep';
export type Side = 'below' | 'above' | 'right' | 'left';
export interface Box { left: number; top: number; width: number; height: number }

export interface TourStep {
	id: TourStepId;
	title: string;
	words: string;
	fullWords?: string; // the Full view's, where they differ
	at: Record<TourView, string>; // the control it lights: the first of these in sight
	sides: Record<TourView, Side[]>; // where its words go, the best place first
	rest: number; // once it's done, ms before the next: what was done is heard first
}

export const TOUR_STEPS: TourStep[] = [
	{
		id: 'play', title: 'Press Play', words: 'A beat is ready for you.',
		at: { full: '.ds-transport .tk-play', simple: '.pv-play', phone: '.pl-go' },
		sides: { full: ['below'], simple: ['above'], phone: ['below'] }, rest: 4500,
	},
	{
		id: 'pad', title: 'Tap a pad', words: 'Lit pads play, 1 to 16, round and round.',
		at: { full: '.ds-steps', simple: '.pl-pages', phone: '.pl-pages' }, // (the pad itself: freePad())
		sides: { full: ['below'], simple: ['right', 'left', 'below'], phone: ['right', 'left'] }, rest: 2600,
	},
	{
		id: 'drums', title: 'Try the drums', words: 'Each instrument has its own pads.',
		at: { full: '.ik-key[data-machine="drums"], .mr-row[data-machine="drums"]', simple: '.pv-mcard[data-machine="drums"]', phone: '.pl-mkey[data-machine="drums"]' },
		sides: { full: ['right', 'below'], simple: ['right', 'below'], phone: ['below'] }, rest: 2200,
	},
	{
		id: 'song', title: 'Roll a song', words: 'One press makes a whole new song.',
		at: { full: '.ds-transport .tk-songs', simple: '.pv-songs', phone: '.pl-songs' },
		sides: { full: ['below'], simple: ['above'], phone: ['below'] }, rest: 8000,
	},
	{
		id: 'keep', title: 'Keep it', words: 'Save, share and export are in here.',
		fullWords: 'Save keeps it in this browser. Share and export are in File.',
		at: { full: '.pc-toolbar .pc-primary', simple: '.pl-menukey', phone: '.pl-menukey' },
		sides: { full: ['below'], simple: ['below', 'right'], phone: ['below'] }, rest: 0,
	},
];

/** Every pad there is, in the three views and the four instruments */
export const PADS = '.padTEST, .pl-pad, .dp-cell, .pl-dcell, .dr-plate, .pdr-plate';

const apart = (a: Box, b: Box, by = 0) =>
	a.left + a.width + by <= b.left || b.left + b.width + by <= a.left || a.top + a.height + by <= b.top || b.top + b.height + by <= a.top;

/** Where a note of `size` goes beside the lit control: the first of `sides` where it's all on the page and
 *  covers neither the control nor what's to `keep` in sight (Stop); if none is, the first, pushed onto the page. */
export function placeNote(lit: Box, size: { width: number; height: number }, page: { width: number; height: number },
	sides: Side[], { gap = 16, edge = 12, keep = [] as Box[] } = {}): Box & { side: Side } {
	const inside = (v: number, len: number, all: number) => Math.max(edge, Math.min(v, all - edge - len));
	const right = lit.left + lit.width / 2 > page.width / 2, low = lit.top + lit.height / 2 > page.height / 2;
	const at = (side: Side) => {
		const flat = side === 'below' || side === 'above';
		// Along the control: from its near end, so the note reaches into the page
		const left = flat ? (right ? lit.left + lit.width - size.width : lit.left) : side === 'right' ? lit.left + lit.width + gap : lit.left - gap - size.width;
		const top = !flat ? (low ? lit.top + lit.height - size.height : lit.top) : side === 'below' ? lit.top + lit.height + gap : lit.top - gap - size.height;
		return { left: inside(left, size.width, page.width), top: inside(top, size.height, page.height), width: size.width, height: size.height, side };
	};
	const order = [...sides, ...(['below', 'above', 'right', 'left'] as Side[]).filter((s) => !sides.includes(s))];
	return order.map(at).find((n) => apart(n, lit, 4) && keep.every((k) => apart(n, k))) ?? at(order[0]);
}
