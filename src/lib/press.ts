// src/lib/press.ts
// Every kind of press (item 86, "Works for everyone").
//
// isPlainClick(e): a click with no press before it. The pads, the drum steps, the rows under them
// and TAP act as the finger or the mouse button goes down (so a drag can paint and a tap lands in
// time), and leave out the click that follows. A screen reader, a switch or voice control often
// sends only that click: then the click is the press.
//
// lastPress: the control pressed last, and whether by a plain click (the keyboard's Enter, a screen
// reader's): where the focus goes back to when a sheet closes (useLayer.ts), as Safari gives a
// clicked button no focus.
//
// arrowTo(e, i, lo, hi): many keys, one Tab stop. Only the key last used is in the Tab order, and
// the arrow keys, Home and End go along the row: the pads (PR 127), the drum steps, the rows.

/** A press's own click comes this soon after the pointer lets go (an old iPad waits 350 ms) */
const CLICK_AFTER_MS = 700;

/** Does a click end a pointer's press? `detail` is its count of clicks (0 from the keyboard or a
 *  program), `since` how long ago a pointer went down or up without a click yet, in ms */
export const endsPress = (detail: number, since: number) => detail !== 0 && since < CLICK_AFTER_MS;

const pressClicks = new WeakSet<Event>();
export const isPlainClick = (e: Event) => !pressClicks.has(e);

export const lastPress: { on: HTMLElement | null; plain: boolean } = { on: null, plain: false };
const control = (e: Event) => (e.target as Element | null)?.closest?.<HTMLElement>('button, a[href], input, [role="button"], [tabindex]') ?? null;

if (typeof window !== 'undefined') {
	let at = -Infinity;
	const early = { capture: true, passive: true };
	window.addEventListener('pointerdown', (e) => {
		at = performance.now();
		lastPress.on = control(e);
		lastPress.plain = false;
	}, early);
	window.addEventListener('pointerup', () => { at = performance.now(); }, early);
	window.addEventListener('click', (e) => {
		if (endsPress(e.detail, performance.now() - at)) pressClicks.add(e);
		at = -Infinity;
		lastPress.on = control(e);
		lastPress.plain = isPlainClick(e);
	}, early);
}

/** Where an arrow key goes from `i`, between `lo` and `hi`; null for any other key */
export function arrowTo(e: Pick<KeyboardEvent, 'key' | 'altKey' | 'ctrlKey' | 'metaKey'>, i: number, lo: number, hi: number): number | null {
	if (e.altKey || e.ctrlKey || e.metaKey) return null;
	switch (e.key) {
		case 'ArrowRight': return Math.min(hi, i + 1);
		case 'ArrowLeft': return Math.max(lo, i - 1);
		case 'Home': return lo;
		case 'End': return hi;
		default: return null;
	}
}
