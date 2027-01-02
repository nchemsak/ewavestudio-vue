// The quick tour's steps, words and places (item 57)
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TOUR_MORE, TOUR_STEPS, padToTap, placeWords, round, tourTitle, tourWords, type Box, type Side, type TourView } from './tour';
import { oweTour, tourOwed, tourSeen } from '../composables/useTour';

const VIEWS: TourView[] = ['full', 'simple', 'phone'];
const box = (left: number, top: number, width: number, height: number): Box => ({ left, top, width, height });
const apart = (a: Box, b: Box) => a.left + a.width <= b.left || b.left + b.width <= a.left || a.top + a.height <= b.top || b.top + b.height <= a.top;

describe('the steps', () => {
	it('are the five agreed, then four more, in order, each with a control in every view', () => {
		expect(TOUR_STEPS.filter((s) => !s.more).map((s) => s.title)).toEqual(['Press Play', 'Tap a pad', 'Try the drums', 'Roll a song', 'Keep it']);
		expect(TOUR_STEPS.slice(5).map((s) => [s.title, !!s.more && !!s.did])).toEqual([['Change the sound', true], ['Step on a pedal', true], ['Write a tune', true], ['Try pattern B', true]]);
		for (const s of [...TOUR_STEPS, TOUR_MORE]) for (const v of VIEWS) {
			expect(s.at[v], `${s.id} in ${v}`).toBeTruthy();
			expect(s.sides[v].length, `${s.id} in ${v}`).toBeGreaterThan(0);
		}
	});
	it('wait to be heard once they are done, a song the longest', () => {
		const rest = Object.fromEntries(TOUR_STEPS.map((s) => [s.id, s.rest]));
		expect(rest.song).toBe(8000);
		for (const id of ['play', 'pad', 'drums', 'sound', 'pedal', 'tune', 'jump']) { expect(rest[id]).toBeGreaterThanOrEqual(2000); expect(rest[id]).toBeLessThan(rest.song); }
	});
	it('say what is true: the first visit has a beat; asked for again, the song may be your own', () => {
		const of = (id: Parameters<typeof tourWords>[0], o = {}) => tourWords(id, { view: 'full', first: true, empty: false, drift: false, ...o }).replace(/\u00a0/g, ' ');
		expect(of('play')).toBe('A beat is ready for you.');
		expect(of('play', { empty: true })).not.toContain('beat');
		expect(of('play', { first: false })).not.toContain('beat');
		expect(of('pad')).toBe('Lit pads play, 1 to 16, round and round.');
		expect(of('pad', { drift: true })).toContain('chord');
		expect(of('song')).toBe('One press makes a whole new song.');
		expect(of('song', { first: false })).toContain('Undo brings yours back');
		expect(of('keep')).toBe('Save, share and export are in File.');
		for (const view of ['simple', 'phone']) expect(of('keep', { view })).toBe('Save, share and export are in here.');
	});
	it('name the pedal and the pattern lit', () => {
		const of = (id: Parameters<typeof tourWords>[0], what: string, empty = false) => tourWords(id, { view: 'full', first: true, empty, drift: false, what });
		expect(of('pedal', 'reverb')).toContain('Reverb');
		expect(of('pedal', 'tape')).toContain('Lo-fi');
		expect(of('pedal', '')).toContain('all on');
		const jump = TOUR_STEPS.find((s) => s.id === 'jump')!;
		expect([tourTitle(jump), tourTitle(jump, 'A')]).toEqual(['Try pattern B', 'Try pattern A']);
		expect(of('jump', 'B')).toContain('at the next bar');
		expect(of('jump', 'B', true)).toContain('waits for yours');
	});
	it('count under paths the counter takes', () => {
		for (const s of TOUR_STEPS) expect(`tour/${s.id}`).toMatch(/^[a-z]+(\/[a-z_]+)?$/);
	});
});

describe('the pad to tap', () => {
	const row = Array.from({ length: 16 }, (_, i) => box(300 + i * 60, 300, 50, 80));
	const grid = Array.from({ length: 16 }, (_, i) => box(300 + (i % 4) * 100, 80 + Math.floor(i / 4) * 120, 90, 110));
	it('is one that is off, by the words: along a row the third of them, down a column the top one', () => {
		const free = row.filter((_, i) => ![0, 3, 6].includes(i)); // pads 1, 4 and 7 are on
		expect(free[padToTap(free, 'below')]).toBe(row[4]);
		expect(grid[padToTap(grid, 'right')]).toBe(grid[3]);
		expect(grid[padToTap(grid.filter((_, i) => i !== 3), 'right')]).toBeTruthy();
		expect(grid[padToTap(grid, 'below')].top).toBe(grid[12].top);
		expect(grid[padToTap(grid, 'above')].top).toBe(grid[0].top);
		expect(grid[padToTap(grid, 'left')]).toBe(grid[0]);
	});
	it('may be the only one, or none', () => {
		expect(padToTap([row[5]], 'below')).toBe(0);
		expect(padToTap([], 'below')).toBe(-1);
	});
	it('is found among boxes a hair apart', () => {
		expect(round([box(10, 20, 30, 40), box(100, 5, 10, 10)])).toEqual(box(10, 5, 100, 55));
	});
});

describe('where the words go', () => {
	const page = { width: 1440, height: 900 }, size = { width: 400, height: 150 };
	const on = (b: Box, p = page) => b.left >= 0 && b.top >= 0 && b.left + b.width <= p.width && b.top + b.height <= p.height;
	const put = (area: Box, sides: Side[], o: { ring?: Box; keep?: Box[]; page?: typeof page; gap?: number } = {}) => placeWords(area, o.ring ?? area, size, o.page ?? page, sides, { gap: o.gap ?? 54, edge: 14, keep: o.keep });

	it('below a key at the top, from its near end into the page', () => {
		const play = box(1220, 145, 128, 58), n = put(play, ['below']);
		expect(n).toMatchObject({ side: 'below', fits: true, top: 145 + 58 + 54 });
		expect(n.left + n.width).toBe(play.left + play.width);
		expect(put(box(28, 145, 128, 58), ['below']).left).toBe(28);
	});
	it('past Play, where it is right under the top bar of a small window (item 112)', () => {
		const bar = box(12, 16, 366, 62), play = box(170, 210, 150, 58), n = put(bar, ['below'], { ring: box(33, 32, 56, 30), keep: [play], page: { width: 390, height: 760 } });
		expect(n).toMatchObject({ side: 'below', fits: false, top: 210 + 58 + 14 });
		expect(apart(n, play) && apart(n, bar)).toBe(true);
	});
	it('above a key at the foot, beside one down the side', () => {
		expect(put(box(28, 820, 116, 56), ['above'])).toMatchObject({ side: 'above', left: 28, top: 820 - 54 - 150, fits: true });
		const card = box(16, 402, 210, 157), n = put(card, ['right', 'below']);
		expect(n).toMatchObject({ side: 'right', left: 16 + 210 + 54, fits: true });
		// (a low one's foot in line with the words')
		const low = put(box(16, 700, 210, 157), ['right']);
		expect(low.top + low.height).toBe(700 + 157);
	});
	it('another side where the first has no room, never over the lit part or Stop', () => {
		const stop = box(330, 482, 128, 58);
		for (const [area, sides, p] of [
			[box(20, 640, 985, 88), ['below', 'above'], { width: 1024, height: 768 }],
			[box(60, 80, 700, 600), ['right', 'below'], { width: 1100, height: 860 }],
			[box(560, 100, 300, 500), ['right', 'below'], { width: 900, height: 900 }],
		] as [Box, Side[], typeof page][]) {
			const n = put(area, sides, { page: p });
			expect(n.fits, JSON.stringify(area)).toBe(true);
			expect(on(n, p) && apart(n, area), JSON.stringify(area)).toBe(true);
		}
		// (Stop right where they'd go, over the pads: no room, so the page scrolls instead)
		expect(put(box(20, 640, 985, 88), ['below', 'above'], { page: { width: 1024, height: 768 }, ring: box(273, 640, 54, 88), keep: [stop] }).fits).toBe(false);
	});
	it('says so where nothing fits, and stays on the page', () => {
		const p = { width: 420, height: 400 }, n = put(box(10, 60, 400, 280), ['below'], { page: p });
		expect(n.fits).toBe(false);
		expect(on(n, p)).toBe(true);
	});
});

describe('who is owed the tour', () => {
	const kept = new Map<string, string>();
	beforeEach(() => {
		kept.clear();
		vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } });
	});
	afterEach(() => vi.unstubAllGlobals());

	it('a browser that never opened the app, until it has been on the screen', () => {
		expect(tourOwed()).toBe(false); // (one that had the app before the tour)
		oweTour();
		expect(tourOwed()).toBe(true);
		tourSeen();
		expect(tourOwed()).toBe(false);
		oweTour(); // (never twice)
		expect(tourOwed()).toBe(false);
	});
	it('not one that keeps nothing: it would show at every visit', () => {
		vi.stubGlobal('localStorage', { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } });
		oweTour();
		expect(tourOwed()).toBe(false);
	});
});
