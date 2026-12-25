// src/lib/tour.ts
// The quick tour's five steps (item 57; docs/conventions.md, "The quick tour"): what each says, the control
// it lights in each view, and where its words go beside it. Pure: the page's part is QuickTour.vue's. The
// help lists the same five (AboutPanel.vue).

export type TourView = 'full' | 'simple' | 'phone';
export type TourStepId = 'play' | 'pad' | 'drums' | 'song' | 'keep';
export type Side = 'below' | 'above' | 'right' | 'left';
export interface Size { width: number; height: number }
export interface Box extends Size { left: number; top: number }

export interface TourStep {
	id: TourStepId;
	title: string;
	at: Record<TourView, string>; // the control it rings (the pads: the ones to pick from)
	light?: Partial<Record<TourView, string>>; // what else is lit round it
	sides: Record<TourView, Side[]>; // where its words go, the best place first
	rest: number; // once it's done, ms until the next: what was done is heard first
}

/** Every pad there is: the Synth's and Bass's, the Drums' steps and Drift's, in the three views */
const PADS = '.padTEST, .pl-pad, .dp-cell, .pl-dcell, .dr-plate, .pdr-plate';

export const TOUR_STEPS: TourStep[] = [
	{
		id: 'play', title: 'Press Play',
		at: { full: '.ds-transport .tk-play', simple: '.pv-play', phone: '.pl-go' },
		sides: { full: ['below'], simple: ['above'], phone: ['below'] }, rest: 4500,
	},
	{
		id: 'pad', title: 'Tap a pad',
		at: { full: PADS, simple: PADS, phone: PADS },
		sides: { full: ['below', 'above'], simple: ['right', 'below'], phone: ['right'] }, rest: 2600,
	},
	{
		id: 'drums', title: 'Try the drums',
		at: { full: '.ik-key[data-machine="drums"], .mr-row[data-machine="drums"]', simple: '.pv-mcard[data-machine="drums"]', phone: '.pl-mkey[data-machine="drums"]' },
		sides: { full: ['right', 'below'], simple: ['right', 'below'], phone: ['below'] }, rest: 2200,
	},
	{
		id: 'song', title: 'Roll a song',
		at: { full: '.ds-transport .tk-songs', simple: '.pv-songs', phone: '.pl-songs' },
		sides: { full: ['below'], simple: ['above'], phone: ['below'] }, rest: 8000,
	},
	{
		id: 'keep', title: 'Keep it',
		at: { full: '.pc-toolbar .pc-primary', simple: '.pl-menukey', phone: '.pl-menukey' },
		light: { full: '.pc-toolbar' }, // (File's in there too)
		sides: { full: ['below'], simple: ['below'], phone: ['below'] }, rest: 0,
	},
];

/** What a step says. `first`: on a first visit, with its beat (asked for again, the song may be the
 *  person's own); `empty`: nothing to play; `drift`: Drift's pads show, a chord's notes */
export function tourWords(id: TourStepId, { view, first, empty, drift }: { view: TourView; first: boolean; empty: boolean; drift: boolean }): string {
	switch (id) {
		case 'play': return first && !empty ? 'A beat is ready for you.' : 'Press it again to stop.';
		case 'pad': return drift ? 'Each one adds a note to the chord.' : 'Lit pads play, 1\u00a0to\u00a016, round and round.';
		case 'drums': return 'Each instrument has its own pads.';
		case 'song': return `One press makes a whole new song.${first ? '' : ' Undo brings yours back.'}`;
		case 'keep': return view === 'full' ? 'Save keeps it in this browser. Share and export are in File.' : 'Save, share and export are in here.';
	}
}

/** Everything in one box */
export function round(boxes: Box[]): Box {
	const left = Math.min(...boxes.map((b) => b.left)), top = Math.min(...boxes.map((b) => b.top));
	return { left, top, width: Math.max(...boxes.map((b) => b.left + b.width)) - left, height: Math.max(...boxes.map((b) => b.top + b.height)) - top };
}

const apart = (a: Box, b: Box, by = 0) =>
	a.left + a.width + by <= b.left || b.left + b.width + by <= a.left || a.top + a.height + by <= b.top || b.top + b.height + by <= a.top;

/** Which of `free` pads to ring: one at the edge the words are on, so nothing's between them; along a
 *  row of 16 the third (the first two are the beat's own), down a column the top one */
export function padToTap(free: Box[], side: Side): number {
	if (!free.length) return -1;
	const flat = side === 'below' || side === 'above';
	const edge = (b: Box) => (side === 'below' ? -(b.top + b.height) : side === 'above' ? b.top : side === 'right' ? -(b.left + b.width) : b.left);
	const best = Math.min(...free.map(edge));
	const near = free.map((b, i) => ({ b, i })).filter(({ b }) => edge(b) - best < 6)
		.sort((p, q) => (flat ? p.b.left - q.b.left : p.b.top - q.b.top));
	return near[flat ? Math.min(2, near.length - 1) : 0].i;
}

/** Where words of `size` go for a lit `area` with `ring` in it: the first of `sides` where they're all on
 *  the page, clear of the area and of what's to stay in sight (`keep`: Stop); lined up with the ring.
 *  `fits` is false where no side is: then it's the first, pushed onto the page. */
export function placeWords(area: Box, ring: Box, size: Size, page: Size, sides: Side[], { gap = 16, edge = 12, keep = [] as Box[] } = {}): Box & { side: Side; fits: boolean } {
	const inside = (v: number, len: number, all: number) => Math.max(edge, Math.min(v, all - edge - len));
	const toRight = ring.left + ring.width / 2 > page.width / 2, low = ring.top + ring.height / 2 > page.height / 2;
	const at = (side: Side) => {
		const flat = side === 'below' || side === 'above';
		// Along the ring: from its near end, so the words reach into the page
		const left = flat ? (toRight ? ring.left + ring.width - size.width : ring.left) : side === 'right' ? area.left + area.width + gap : area.left - gap - size.width;
		const top = !flat ? (low ? ring.top + ring.height - size.height : ring.top) : side === 'below' ? area.top + area.height + gap : area.top - gap - size.height;
		return { left: inside(left, size.width, page.width), top: inside(top, size.height, page.height), ...size, side };
	};
	const order = [...sides, ...(['below', 'above', 'right', 'left'] as Side[]).filter((s) => !sides.includes(s))].map(at);
	const good = order.find((n) => apart(n, area, 4) && keep.every((k) => apart(n, k)));
	return { ...(good ?? order[0]), fits: !!good };
}
