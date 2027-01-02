// src/lib/tour.ts
// The quick tour's steps (item 57; docs/conventions.md, "The quick tour"): what each says, the control it
// lights in each view, and where its words go beside it. Five for a first visit, and four more (item 88) for
// who wants them. Pure: the page's part is QuickTour.vue's. The help lists the same nine (AboutPanel.vue).

export type TourView = 'full' | 'simple' | 'phone';
export type TourStepId = 'play' | 'pad' | 'drums' | 'song' | 'keep' | 'sound' | 'pedal' | 'tune' | 'jump' | 'more';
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
	more?: { page: 'play' | 'fx' | 'key'; part: 'song' | 'compose' | 'sound' | 'fx' }; // one of the four more: where it is, the small views' page and the Full view's part
	did?: string; // ...and what's pressed when it's done
}

/** Every pad there is: the Synth's and Bass's, the Drums' steps and Drift's, in the three views */
const PADS = '.padTEST, .pl-pad, .dp-cell, .pl-dcell, .dr-plate, .pdr-plate';

export const TOUR_STEPS: TourStep[] = [
	{
		id: 'play', title: 'Press Play',
		at: { full: '.ds-transport .tk-play, .ds-foot .tk-play', simple: '.pv-play', phone: '.pl-go' }, // (a small window's is at its foot)
		sides: { full: ['below', 'above'], simple: ['above'], phone: ['below'] }, rest: 4500,
	},
	{
		id: 'pad', title: 'Tap a pad',
		at: { full: PADS, simple: PADS, phone: PADS },
		sides: { full: ['below', 'above'], simple: ['right', 'below'], phone: ['right'] }, rest: 2600,
	},
	{
		id: 'drums', title: 'Try the drums',
		at: { full: '.ik-key[data-machine="drums"], :root:not(.foot-on) .mr-row[data-machine="drums"]', simple: '.pv-mcard[data-machine="drums"]', phone: '.pl-mkey[data-machine="drums"]' },
		sides: { full: ['right', 'below'], simple: ['right', 'below'], phone: ['below'] }, rest: 2200,
	},
	{
		id: 'song', title: 'Roll a song',
		at: { full: '.ds-transport .tk-songs', simple: '.pv-songs', phone: '.pl-songs' },
		sides: { full: ['below'], simple: ['above'], phone: ['below'] }, rest: 8000,
	},
	{
		id: 'keep', title: 'Keep it',
		at: { full: '.pc-file > .pc-btn', simple: '.pl-menukey', phone: '.pl-menukey' },
		light: { full: '.pc-toolbar' }, // (the song's name and whether it's saved are in there too)
		sides: { full: ['below'], simple: ['below'], phone: ['below'] }, rest: 0,
	},
	{
		id: 'sound', title: 'Change the sound', more: { page: 'play', part: 'sound' },
		at: { full: '.ds-sound-head .head-presets', simple: '.pl-p-sound', phone: '.pl-preset[data-kind="sound"]' },
		did: '.ds-sound-head :is(.ps-arr, .ps-dice, .ps-item), .pl-p-sound.pl-pick :is(.pl-arr, .pl-dice), .pl-preset[data-kind="sound"] .pl-dice, .pl-list[aria-label="Sounds"] .pt-btn',
		sides: { full: ['below', 'above'], simple: ['left', 'below'], phone: ['left', 'below'] }, rest: 3500,
	},
	{
		id: 'pedal', title: 'Step on a pedal', more: { page: 'fx', part: 'fx' },
		at: { full: '.module.fx .footswitch', simple: '.pv-fx .footswitch', phone: '.pl-fx .footswitch' },
		did: '.footswitch',
		sides: { full: ['right', 'left', 'above'], simple: ['right', 'left', 'below'], phone: ['right', 'left'] }, rest: 4500,
	},
	{
		id: 'tune', title: 'Write a tune', more: { page: 'key', part: 'compose' },
		at: { full: '.ds-compose .mm-gen-bar', simple: '.pl-melody .mm-gen-bar', phone: '.pl-melody .mm-gen-bar' },
		light: { full: '.ds-compose :is(.mm-kb-wrap, .mm-gen-bar)', simple: '.pl-melody :is(.mm-kb-wrap, .mm-gen-bar)' },
		did: '.mm-gen-bar',
		sides: { full: ['right', 'above', 'left'], simple: ['above', 'right', 'left'], phone: ['above', 'left'] }, rest: 5000,
	},
	{
		id: 'jump', title: 'Try pattern B', more: { page: 'play', part: 'song' },
		at: { full: '.mr-slots .mr-slot', simple: '.pv-slots .pv-slot', phone: '.pl-slots .pl-slot' },
		did: '.mr-slot, .pv-slots .pv-slot, .pl-slots .pl-slot',
		sides: { full: ['above', 'below', 'left'], simple: ['above'], phone: ['left', 'below'] }, rest: 5000,
	},
];

/** After the five, on a first visit: whether to see the four more. It lights where the tour is again */
export const TOUR_MORE: TourStep = {
	id: 'more', title: 'Four more?',
	at: { full: '.pc-toolbar :is(.about-key, .sm-btn)', simple: '.pl-menukey', phone: '.pl-menukey' },
	light: { full: '.pc-toolbar' },
	sides: { full: ['below'], simple: ['below'], phone: ['below'] }, rest: 0,
};

/** The pedals, the one to step on first: what you'd hear at once first */
export const PEDALS = ['reverb', 'delay', 'tape', 'drive'];

/** Its name: the jump's says which pattern (`what`) */
export const tourTitle = (s: TourStep, what = '') => (s.id === 'jump' && what ? `Try pattern ${what}` : s.title);

/** What a step says. `first`: on a first visit, with its beat (asked for again, the song may be the
 *  person's own); `empty`: nothing to play, or in the pattern to jump to; `drift`: Drift's pads show, a
 *  chord's notes; `what`: the pedal lit, unless it's on already */
export function tourWords(id: TourStepId, { view, first, empty, drift, what = '' }: { view: TourView; first: boolean; empty: boolean; drift: boolean; what?: string }): string {
	switch (id) {
		case 'more': return 'A new sound, a pedal, a tune, another pattern. Or later: the tour is in here.';
		case 'sound': return view === 'phone' ? 'Its name opens the list. The die makes a new one.' : 'The arrows go through the presets. The die makes a new one.';
		case 'pedal': return what === 'reverb' ? 'Reverb puts it in a big room.' : what === 'delay' ? 'Delay brings it back as echoes.' : what === 'tape' ? 'Lo-fi makes it old and worn.'
			: what === 'drive' ? 'Overdrive makes it rough.' : 'They’re all on. Step on one to turn it off.';
		case 'tune': return 'Pick a key and press Generate.';
		case 'jump': return empty ? 'Six patterns, six beats. This one waits for yours.' : 'Tap it as the music plays: it comes in at the next bar.';
		case 'play': return first && !empty ? 'A beat is ready for you.' : 'Press it again to stop.';
		case 'pad': return drift ? 'Each one adds a note to the chord.' : 'Lit pads play, 1\u00a0to\u00a016, round and round.';
		case 'drums': return 'Each instrument has its own pads.';
		case 'song': return `One press makes a whole new song.${first ? '' : ' Undo brings yours back.'}`;
		case 'keep': return view === 'full' ? 'Save, share and export are in File.' : 'Save, share and export are in here.';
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
 *  `fits` is false where no side is: then it's past what it would cover, or the first, pushed onto the page. */
export function placeWords(area: Box, ring: Box, size: Size, page: Size, sides: Side[], { gap = 16, edge = 12, keep = [] as Box[] } = {}): Box & { side: Side; fits: boolean } {
	const inside = (v: number, len: number, all: number) => Math.max(edge, Math.min(v, all - edge - len));
	const toRight = ring.left + ring.width / 2 > page.width / 2, low = ring.top + ring.height / 2 > page.height / 2;
	const at = (side: Side) => {
		const flat = side === 'below' || side === 'above';
		// Along the ring: from its near end, so the words reach into the page
		const left = flat ? (toRight ? ring.left + ring.width - size.width : ring.left) : side === 'right' ? area.left + area.width + gap : area.left - gap - size.width;
		const top = !flat ? (low ? ring.top + ring.height - size.height : ring.top) : side === 'below' ? area.top + area.height + gap : area.top - gap - size.height;
		const n = { left: inside(left, size.width, page.width), top: inside(top, size.height, page.height), ...size, side };
		// Over one of `keep`: along to its near side, if that's still by the ring
		const over = flat && keep.find((k) => !apart(n, k));
		if (over) {
			const by = toRight ? over.left - 8 - size.width : over.left + over.width + 8;
			const middle = ring.left + ring.width / 2;
			if (by === inside(by, size.width, page.width) && Math.abs(middle - (toRight ? by + size.width : by)) < 100) n.left = by;
		}
		return n;
	};
	const order = [...sides, ...(['below', 'above', 'right', 'left'] as Side[]).filter((s) => !sides.includes(s))].map(at);
	const clear = (n: Box) => apart(n, area, 4) && keep.every((k) => apart(n, k));
	// With no room beside it, past what's to stay in sight (the top bar of a small window, Play right under it):
	// what's left where the page can't scroll it clear
	const past = (n: (typeof order)[0]) => {
		const over = keep.find((k) => !apart(n, k));
		return over && (n.side === 'below' || n.side === 'above')
			? { ...n, top: inside(n.side === 'below' ? over.top + over.height + 14 : over.top - 14 - size.height, size.height, page.height) } : n;
	};
	const good = order.find(clear);
	return { ...(good ?? order.map(past).find(clear) ?? order[0]), fits: !!good };
}
