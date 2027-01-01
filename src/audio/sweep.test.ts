import { describe, expect, it } from 'vitest';
import { windAt, windFlutter, windGain } from './sweep';
import { sweepChanged, sweepDefaults, sweepFrom, sweepLength, sweepPct } from '../lib/machines/sweep';
import { barsToMark, chainFrom, chainSweepFrom, repeatsFrom, songPhrases, sweepSongBars } from '../lib/patterns/slots';
import { sweepCells } from '../lib/patterns/song';

// The song's sweep (item 106)
describe("The song's sweep: its sound", () => {
	it('starts as a Boom at 100% and is saved only once it isn\'t; a saved one is checked', () => {
		expect(sweepDefaults()).toEqual({ sound: 'boom', level: 1, bars: 4 });
		expect(sweepChanged(sweepDefaults())).toBe(false);
		for (const v of [{ sound: 'wind' as const }, { level: .5 }, { bars: 2 }]) expect(sweepChanged({ ...sweepDefaults(), ...v })).toBe(true);
		for (const none of [undefined, null, 'x', {}, { sound: 'climb', level: 'loud', bars: 3 }]) expect(sweepFrom(none)).toEqual(sweepDefaults());
		expect(sweepFrom({ sound: 'both', level: 9, bars: 8 })).toEqual({ sound: 'both', level: 2, bars: 8 });
		expect([sweepPct({ ...sweepDefaults(), level: 1.25 }), sweepLength(sweepDefaults()), sweepLength({ ...sweepDefaults(), bars: 1 })]).toEqual(['125%', '4 bars', '1 bar']);
	});
	it('the Wind rises all the way, whatever its length, and stops a sixteenth before the beat', () => {
		for (const bars of [1, 2, 4, 8]) {
			expect(windAt(bars * 4, bars)).toBe(0);
			expect(windAt(.25, bars)).toBe(1);
			let was = -1;
			for (let left = bars * 4; left >= .25; left -= .25) { const g = windGain(windAt(left, bars)); expect(g).toBeGreaterThan(was); was = g; }
		}
		expect(windGain(1)).toBe(1);
		for (let left = 16; left > 0; left -= .05) { const f = windFlutter(left, windAt(left, 4)); expect(f).toBeGreaterThan(.1); expect(f).toBeLessThanOrEqual(1); }
	});
});

describe("The song's sweep: where it plays", () => {
	// A ×2, B ×1, C ×4, C ×2, and C's first cell marked
	const chain = chainFrom([0, 1, 2, 2]), repeats = repeatsFrom([2, 1, 4, 2]), marks = chainSweepFrom([false, false, true]);
	it('counts the bars to the next marked cell', () => {
		const at = (cell: number, rep: number, most = 4, jump: number | null = null) => barsToMark(chain, repeats, marks, { cell, rep }, most, jump);
		expect([at(0, 0), at(0, 1), at(1, 0), at(2, 0), at(3, 1)]).toEqual([3, 2, 1, 0, 4]);
		expect(at(0, 0, 2)).toBe(0); // (further off than it's long)
		expect(at(0, 0, 4, 2)).toBe(1); // a jump to the marked cell at the next bar
		expect(barsToMark(chain, repeats, chainSweepFrom(null), { cell: 0, rep: 0 }, 8)).toBe(0);
	});
	it("gives the export's bars the same, round the end only in a loop", () => {
		const bars = (loop: boolean) => sweepSongBars(chain, repeats, marks, 4, loop);
		expect(bars(true).map((b) => b.ahead)).toEqual([3, 2, 1, 0, 0, 0, 0, 0, 4]);
		expect(bars(false).map((b) => b.ahead)).toEqual([3, 2, 1, 0, 0, 0, 0, 0, 0]);
		expect(bars(true).map((b) => b.lands)).toEqual([false, false, false, true, false, false, false, false, false]);
	});
	it("a bar's place in the drummer's eight: a fill out of a part, at least eight bars after the last", () => {
		const of = (cells: number[], bars: number[]) => songPhrases(chainFrom(cells), repeatsFrom(bars)).join('');
		expect(of([0, 1, 0, 1], [4, 4, 4, 4])).toBe('0123456701234567');
		expect(of([0, 1, 2, 3, 0, 1], [2, 2, 2, 2, 2, 2])).toBe('012345670127'); // (and the song's last bar)
		expect(of([0, 0, 1], [8, 8, 4])).toBe('01234567012345670127'); // every eighth of a long part
		expect(of([0, 1, 2], [4, 1, 8])).toBe('0123456301237'); // not in the middle of one
		expect(of([0], [2])).toBe('01');
	});
	it("a rolled song's leads into its drop; with none, back into the main part; with neither, in from the intro", () => {
		const of = (...e: string[]) => sweepCells(e.map((_, i) => i), e.map((energy) => ({ energy: energy as any }))).map((m, i) => (m ? i : -1)).filter((i) => i >= 0);
		expect(of('intro', 'main', 'build', 'drop', 'drop', 'breakdown', 'build', 'drop')).toEqual([3, 7]);
		expect(of('intro', 'main', 'breakdown', 'main', 'answer', 'build', 'lift')).toEqual([3, 6]);
		expect(of('intro', 'main', 'answer', 'main')).toEqual([1]);
		expect(of('main', 'answer')).toEqual([]);
	});
});
