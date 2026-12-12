// The counter (item 56): each thing counted once a visit, what waits for the script, returns
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

type Mod = typeof import('./analytics');
let mod: Mod;
let got: { path: string; title?: string; event?: boolean }[];

beforeEach(async () => {
	vi.resetModules();
	got = [];
	(globalThis as any).window = { goatcounter: { count: (v: any) => got.push(v) } };
	mod = await import('./analytics');
});
afterEach(() => {
	delete (globalThis as any).window;
	delete (globalThis as any).document;
});

describe('count', () => {
	it('sends each path once a visit, as an event', () => {
		mod.count('play');
		mod.count('machine/synth');
		mod.count('play');
		expect(got).toEqual([
			{ path: 'play', title: 'play', event: true },
			{ path: 'machine/synth', title: 'machine/synth', event: true },
		]);
		expect(mod.counted()).toEqual(['play', 'machine/synth']);
	});

	it('waits for the script when it has not loaded yet, then sends what waited', () => {
		const listeners: Record<string, () => void> = {};
		(globalThis as any).window = {};
		(globalThis as any).document = { getElementById: (id: string) => (id === 'goatcounter' ? { addEventListener: (e: string, f: () => void) => { listeners[e] = f; } } : null) };
		mod.count('device/phone');
		mod.count('view/phone');
		expect(got).toEqual([]);
		(globalThis as any).window.goatcounter = { count: (v: any) => got.push(v) };
		listeners.load();
		expect(got.map((v) => v.path)).toEqual(['device/phone', 'view/phone']);
	});

	it('never throws: with no script (npm run dev), or when the counter fails', () => {
		(globalThis as any).window = {};
		(globalThis as any).document = { getElementById: () => null };
		expect(() => mod.count('play')).not.toThrow();
		(globalThis as any).window = { goatcounter: { count: () => { throw new Error('blocked'); } } };
		expect(() => mod.count('dice/song')).not.toThrow();
	});
});

describe('returns', () => {
	it('buckets the days since the last visit', () => {
		expect(mod.returnPath(null, 100)).toBeNull();
		expect(mod.returnPath(100, 100)).toBeNull();
		expect(mod.returnPath(99, 100)).toBe('visit/back_within_a_week');
		expect(mod.returnPath(93, 100)).toBe('visit/back_within_a_week');
		expect(mod.returnPath(92, 100)).toBe('visit/back_within_a_month');
		expect(mod.returnPath(70, 100)).toBe('visit/back_within_a_month');
		expect(mod.returnPath(69, 100)).toBe('visit/back_later');
		expect(mod.returnPath(NaN, 100)).toBeNull();
	});

	it('keeps the day on the device and counts only the bucket', () => {
		const store = new Map<string, string>();
		const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } };
		const DAY = 86_400_000;
		mod.countReturn(storage, 'last-visit', 500 * DAY);
		expect(store.get('last-visit')).toBe('500');
		expect(got).toEqual([]); // a first visit: nothing to come back from
		mod.countReturn(storage, 'last-visit', 520 * DAY + 5);
		expect(store.get('last-visit')).toBe('520');
		expect(got.map((v) => v.path)).toEqual(['visit/back_within_a_month']);
	});

	it('counts nothing where storage fails (private mode)', () => {
		const storage = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
		expect(() => mod.countReturn(storage, 'last-visit')).not.toThrow();
		expect(got).toEqual([]);
	});
});
