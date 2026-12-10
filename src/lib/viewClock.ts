// src/lib/viewClock.ts
// One clock for everything on screen that moves with the sound (item 54): the rail's scope and
// spectrogram, the meters, the spectrum behind the Filter card, the Melody Maker's playhead, the
// LFO's marks, Drift's Motion and the phone's tiny scope. It ticks 30 times a second, half a
// 60 Hz screen's rate, on the screen's frames (requestAnimationFrame: it stops in a hidden tab),
// and only while a view is listening. Measured with the CPU slowed 4× (as a tablet's or phone's),
// drawing every frame kept the page 98 % busy while playing; see docs/rail.md, "The views' clock".
//
// Each view also asks whether its element is on screen (watchOnScreen) and draws nothing while
// it isn't: a card scrolled out of sight, a page of the Play view not showing.
//
// At rest it stops: a view's draw returns false when it has nothing to draw until something
// sounds (its resting picture is up), and once every view's has, no frame is asked for. A note
// starting (the engine), a view coming on screen or changing size, the theme and the window's
// size start it again (wakeViews), and each view draws once more.

export const VIEW_FPS = 30;
export const VIEW_FRAME_MS = 1000 / VIEW_FPS;
// A frame this much early still counts: the screen's frames don't come exactly on time, and a
// 60 Hz screen's second frame is 33.3 ms on, give or take a millisecond or two
const EARLY_MS = 4;
// The longest step `dt` reports (after a pause, the first tick isn't a long fall)
export const VIEW_MAX_DT_MS = 250;

/** A view's drawing: false when it's at rest (nothing to draw until something sounds) */
export type ViewDraw = (now: number, dt: number) => void | boolean;

const draws = new Set<ViewDraw>();
let raf = 0;
let last = -Infinity;

/** Whether a frame at `now` is a tick, the last tick having been at `last` */
export function isViewTick(now: number, lastTick: number): boolean {
	return now - lastTick >= VIEW_FRAME_MS - EARLY_MS;
}

function frame(now: number) {
	raf = 0;
	if (!draws.size) return;
	if (!isViewTick(now, last)) { wakeViews(); return; }
	const dt = Math.min(VIEW_MAX_DT_MS, now - last);
	last = now;
	let busy = false;
	for (const draw of Array.from(draws)) if (draw(now, dt) !== false) busy = true;
	if (busy) wakeViews();
}

/** Starts the clock if it stopped at rest: every view draws on its next tick */
export function wakeViews(): void {
	if (!raf && draws.size && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(frame);
}

let listening = false;
/** Calls `draw(now, dt)` on each of the clock's ticks (`dt`: ms since the last, at most
 *  VIEW_MAX_DT_MS) until the function it returns is called; `draw` returns false at rest */
export function everyViewFrame(draw: ViewDraw): () => void {
	draws.add(draw);
	if (!listening && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
		listening = true;
		window.addEventListener('resize', wakeViews);
	}
	wakeViews();
	return () => { draws.delete(draw); };
}

// On screen: one IntersectionObserver for every view. An element is on screen until the observer
// first says otherwise (and always where there's none), so nothing waits for it to start. One
// coming on screen, or changing size (a ResizeObserver), wakes the clock, so its picture is
// drawn again even at rest.
const seen = new WeakMap<Element, boolean>();
const told = new WeakMap<Element, (on: boolean) => void>();
let io: IntersectionObserver | null = null;
let ro: ResizeObserver | null = null;

export type OnScreen = { on: () => boolean; stop: () => void };

/** Whether `el` is in the window and showing (not display: none, not clipped away); `onChange`
 *  hears when that changes */
export function watchOnScreen(el: Element, onChange?: (on: boolean) => void): OnScreen {
	if (typeof IntersectionObserver === 'undefined') return { on: () => true, stop: () => { } };
	io ??= new IntersectionObserver((entries) => {
		for (const e of entries) {
			const was = seen.get(e.target) ?? true;
			seen.set(e.target, e.isIntersecting);
			if (e.isIntersecting) wakeViews();
			if (was !== e.isIntersecting) told.get(e.target)?.(e.isIntersecting);
		}
	});
	io.observe(el);
	if (onChange) told.set(el, onChange);
	if (typeof ResizeObserver !== 'undefined') {
		ro ??= new ResizeObserver(() => wakeViews());
		ro.observe(el);
	}
	return {
		on: () => seen.get(el) ?? true,
		stop: () => { io?.unobserve(el); ro?.unobserve(el); seen.delete(el); told.delete(el); },
	};
}

// The theme's colours, read again only when they may have changed: the views read CSS variables
// (getComputedStyle, which can make the browser work out the page's style there and then) once
// per change of <html>'s class (the theme, useTheme.ts) rather than on every frame.
let themeStamp = 0;
let mo: MutationObserver | null = null;

/** A number that changes whenever <html>'s class or style does (and the clock wakes) */
export function themeVersion(): number {
	if (!mo && typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
		mo = new MutationObserver(() => { themeStamp++; wakeViews(); });
		mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
	}
	return themeStamp;
}

/** How much of a level is left after `dt` ms, falling by `perFrame` every 1/60 s (the meters'
 *  fall, set when they were drawn every frame of a 60 Hz screen) */
export function fallAfter(perFrame: number, dt: number): number {
	return Math.pow(perFrame, dt / (1000 / 60));
}
