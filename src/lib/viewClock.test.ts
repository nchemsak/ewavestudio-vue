import { describe, it, expect, vi, afterEach } from 'vitest';

// A fake screen: requestAnimationFrame's callbacks run when the test calls frames(), at the
// times it gives (a 60 Hz screen: 16.7 ms apart)
function fakeScreen() {
	let queued: FrameRequestCallback[] = [];
	vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { queued.push(cb); return queued.length; });
	return {
		frames(times: number[]) {
			for (const t of times) { const q = queued; queued = []; q.forEach((cb) => cb(t)); }
		},
		pending: () => queued.length,
	};
}
const at60Hz = (from: number, n: number) => Array.from({ length: n }, (_, i) => from + (i * 1000) / 60);

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe('the views clock', () => {
	it('ticks 30 times a second on a 60 Hz screen (every other frame), and on faster screens', async () => {
		const { isViewTick, VIEW_FRAME_MS } = await import('./viewClock');
		expect(VIEW_FRAME_MS).toBeCloseTo(33.3, 1);
		// 60 Hz: every second frame; 120 Hz: every fourth; 90 Hz: every third; 144 Hz: every fifth
		for (const [hz, every] of [[60, 2], [120, 4], [90, 3], [144, 5]]) {
			let last = 0, ticks = 0;
			for (let i = 1; i <= hz; i++) { const t = (i * 1000) / hz; if (isViewTick(t, last)) { ticks++; last = t; expect(i % every, `${hz} Hz`).toBe(0); } }
			expect(ticks, `${hz} Hz`).toBeGreaterThanOrEqual(28);
			expect(ticks, `${hz} Hz`).toBeLessThanOrEqual(30);
		}
	});

	it('calls each view on its ticks with the time since the last, and stops once none listens', async () => {
		const screen = fakeScreen();
		const { everyViewFrame } = await import('./viewClock');
		const a: number[] = [], b: number[] = [];
		const stopA = everyViewFrame((_t, dt) => { a.push(Math.round(dt)); });
		const stopB = everyViewFrame((_t, dt) => { b.push(Math.round(dt)); });
		screen.frames(at60Hz(1000, 61));
		expect(a.length).toBe(31);
		expect(b).toEqual(a);
		expect(a[0]).toBe(250); // the first: as after a pause, at most VIEW_MAX_DT_MS
		expect(a.slice(1).every((dt) => dt === 33)).toBe(true);
		stopA();
		screen.frames(at60Hz(2100, 4));
		expect(a.length).toBe(31);
		expect(b.length).toBe(33);
		stopB();
		screen.frames([2200]);
		expect(screen.pending(), 'no frame asked for').toBe(0);
	});

	it('a view stopping inside its draw leaves the others drawn that tick', async () => {
		const screen = fakeScreen();
		const { everyViewFrame } = await import('./viewClock');
		let n = 0;
		const stop = everyViewFrame(() => stop());
		everyViewFrame(() => { n++; });
		screen.frames([1000]);
		expect(n).toBe(1);
	});

	it('rests once every view is at rest, and a wake (a note, a view coming on screen) starts it again', async () => {
		const screen = fakeScreen();
		const { everyViewFrame, wakeViews } = await import('./viewClock');
		let meterLit = 3, scopeFlat = false;
		const meter: number[] = [], scope: number[] = [];
		everyViewFrame((t) => { meter.push(t); if (meterLit) meterLit--; return meterLit > 0; });
		everyViewFrame((t) => { scope.push(t); const was = scopeFlat; scopeFlat = true; return !was; });
		screen.frames(at60Hz(1000, 20));
		expect(meter.length, 'the meter falls for three ticks, the clock stops after').toBe(3);
		expect(scope.length).toBe(3);
		expect(screen.pending(), 'no frame asked for at rest').toBe(0);
		wakeViews();
		wakeViews(); // one frame asked for, however many wakes
		expect(screen.pending()).toBe(1);
		screen.frames([2000]);
		expect(meter.length, 'each view draws once more').toBe(4);
		expect(scope.length).toBe(4);
		expect(screen.pending(), 'and the clock rests again').toBe(0);
		// A view that says nothing (undefined) keeps it going, as before
		const stop = everyViewFrame(() => { });
		expect(screen.pending()).toBe(1);
		screen.frames(at60Hz(3000, 3));
		expect(meter.length).toBe(6);
		stop();
		screen.frames(at60Hz(3100, 3));
		expect(meter.length).toBe(7);
		expect(screen.pending()).toBe(0);
	});

	it('on screen until an IntersectionObserver says otherwise, and always where there is none', async () => {
		const { watchOnScreen } = await import('./viewClock');
		expect(watchOnScreen({} as Element).on()).toBe(true);
		let report: ((e: any[]) => void) | null = null;
		vi.stubGlobal('IntersectionObserver', class { constructor(cb: any) { report = cb; } observe() { } unobserve() { } });
		vi.resetModules();
		const fresh = await import('./viewClock');
		const el = {} as Element;
		const w = fresh.watchOnScreen(el);
		expect(w.on()).toBe(true);
		report!([{ target: el, isIntersecting: false }]);
		expect(w.on()).toBe(false);
		report!([{ target: el, isIntersecting: true }]);
		expect(w.on()).toBe(true);
		// Told when it changes; coming on screen wakes the clock
		const screen = fakeScreen();
		const changes: boolean[] = [];
		const el2 = {} as Element;
		fresh.watchOnScreen(el2, (on) => changes.push(on));
		fresh.everyViewFrame(() => false);
		screen.frames([1000]);
		expect(screen.pending(), 'at rest').toBe(0);
		report!([{ target: el2, isIntersecting: true }]);
		expect(changes, 'on screen already: no change').toEqual([]);
		expect(screen.pending(), 'woken').toBe(1);
		screen.frames([1100]);
		report!([{ target: el2, isIntersecting: false }]);
		expect(changes).toEqual([false]);
		expect(screen.pending(), 'going away wakes nothing').toBe(0);
		report!([{ target: el2, isIntersecting: true }]);
		expect(changes).toEqual([false, true]);
		expect(screen.pending()).toBe(1);
	});

	it("fallAfter: the meters fall as they did drawn every frame of a 60 Hz screen", async () => {
		const { fallAfter } = await import('./viewClock');
		expect(fallAfter(0.88, 1000 / 60)).toBeCloseTo(0.88);
		expect(fallAfter(0.88, 2000 / 60)).toBeCloseTo(0.88 * 0.88);
	});

	// "Smooth playback": an older iPad's screen was far behind while its sound crackled
	it('a screen that keeps coming late gets half the ticks, for a minute, then two', async () => {
		const { createPace, SLOW_FRAME_MS, VIEW_FRAME_MS } = await import('./viewClock');
		const pace = createPace();
		let now = 1000, len = 0;
		const run = (gap: number, seconds: number) => { for (let t = 0; t < seconds * 1000; t += gap) { now += gap; len = pace.frame(now); } return len; };
		expect(run(1000 / 60, 5), '60 Hz').toBe(VIEW_FRAME_MS);
		expect(run(1000 / 30, 5), 'saving power, 30 a second').toBe(VIEW_FRAME_MS);
		run(120, 1); // one busy moment
		expect(run(1000 / 60, 3)).toBe(VIEW_FRAME_MS);
		expect(run(80, 4), 'late, second after second').toBe(SLOW_FRAME_MS);
		expect(run(1000 / 60, 50), 'and for a while').toBe(SLOW_FRAME_MS);
		expect(run(1000 / 60, 15), 'then the full rate again').toBe(VIEW_FRAME_MS);
		expect(run(80, 4)).toBe(SLOW_FRAME_MS);
		expect(run(1000 / 60, 100), 'twice as long the second time').toBe(SLOW_FRAME_MS);
		expect(run(1000 / 60, 25)).toBe(VIEW_FRAME_MS);
	});

	it('a clock starting again after a rest is not a late screen', async () => {
		const { createPace, VIEW_FRAME_MS } = await import('./viewClock');
		const pace = createPace();
		let now = 0;
		for (let i = 0; i < 60; i++) {
			for (let k = 0; k < 4; k++) { now += 17; expect(pace.frame(now)).toBe(VIEW_FRAME_MS); }
			pace.pause();
			now += 200;
		}
	});
});
