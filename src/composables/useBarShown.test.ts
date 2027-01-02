import { nextTick, shallowReactive } from 'vue';
import { describe, expect, it } from 'vitest';
import { useBarShown, type Bars } from './useBarShown';

const seg = (name: string) => [{ name }] as unknown as Bars['now'];
const A = seg('A'), B = seg('B');

describe('the bar at the keys (falling notes)', () => {
	/** A song A ×2 B: what each bar is given with, and what's over the keys as it plays */
	const song = () => {
		const s = shallowReactive({ pos: null as number | null, bars: { at: '0:0', now: A, next: null } as Bars });
		const shown = useBarShown(() => s.bars as Bars, () => s.pos);
		return { at: async (pos: number | null, bars?: Bars) => { s.pos = pos; if (bars) s.bars = bars; await nextTick(); return [shown.value.now, shown.value.next].map((b) => (b === A ? 'A' : b === B ? 'B' : '-')).join(''); } };
	};
	const first: Bars = { at: '0:0', now: A, next: null }, second: Bars = { at: '0:1', now: A, next: B }, third: Bars = { at: '1:0', now: B, next: A };

	it('a pattern\'s last repeat, built a little early, doesn\'t show the pattern after it before its own bar is at the keys (item 119)', async () => {
		const s = song();
		expect(await s.at(0.2, first)).toBe('A-');
		expect(await s.at(8)).toBe('A-');
		expect(await s.at(15)).toBe('A-');
		// (the engine is on the next bar: B is after it, but this one still has A after it)
		expect(await s.at(15.4, second)).toBe('A-');
		expect(await s.at(0.1)).toBe('AB');
		expect(await s.at(8)).toBe('AB');
		expect(await s.at(15.4, third)).toBe('AB');
		expect(await s.at(0.1)).toBe('BA');
	});

	it('the next bar given late: what came down goes on', async () => {
		const s = song();
		await s.at(8, second);
		expect(await s.at(15.9)).toBe('AB');
		expect(await s.at(0.3)).toBe('B-'); // (still the second bar's: its next is at the keys)
		expect(await s.at(0.6, third)).toBe('BA');
	});

	it('stopped, as it\'s given; an edit in the bar shows at once', async () => {
		const s = song();
		expect(await s.at(null, second)).toBe('AB');
		await s.at(8);
		expect(await s.at(9, { at: '0:1', now: B, next: null })).toBe('B-');
	});
});
