import { describe, it, expect } from 'vitest';
import { specRowHz, specHzRow, risingZero, xyPoint, scopeGrid, SPEC_LOW_HZ, SPEC_HIGH_HZ, SPEC_GRID_HZ, GRID_ALPHA } from './monitorViews';

describe("the machine rail's monitor (PR 108)", () => {
	it('the spectrogram runs 40 Hz to 10 kHz, log, low at the bottom', () => {
		const rows = 100;
		expect(specRowHz(rows - 1, rows)).toBeGreaterThan(SPEC_LOW_HZ);
		expect(specRowHz(rows - 1, rows)).toBeLessThan(SPEC_LOW_HZ * 1.1);
		expect(specRowHz(0, rows)).toBeLessThan(SPEC_HIGH_HZ);
		expect(specRowHz(0, rows)).toBeGreaterThan(SPEC_HIGH_HZ * 0.9);
		// log: the middle row is the geometric middle (1 kHz... 632 Hz)
		expect(specRowHz(49.5, rows)).toBeCloseTo(Math.sqrt(SPEC_LOW_HZ * SPEC_HIGH_HZ), 0);
		// the pads' 100–2000 Hz fill the middle of the screen, not its bottom rows
		const rowOf = (hz: number) => rows * (1 - Math.log(hz / SPEC_LOW_HZ) / Math.log(SPEC_HIGH_HZ / SPEC_LOW_HZ));
		expect(rowOf(2000) - rowOf(100)).toBeLessThan(-50);
	});

	it('the scope starts at a rising zero crossing, so a steady note stands still', () => {
		const s = Float32Array.from({ length: 400 }, (_, i) => Math.sin((2 * Math.PI * (i + 37)) / 100));
		const z = risingZero(s);
		expect(s[z - 1]).toBeLessThan(0);
		expect(s[z]).toBeGreaterThanOrEqual(0);
		expect(risingZero(new Float32Array(100))).toBe(0);
	});
});

describe('the XY scope (item 31)', () => {
	const W = 300, H = 60;
	it('puts the left channel across and the right up, silence in the middle', () => {
		expect(xyPoint(0, 0, W, H)).toEqual([150, 30]);
		const [x, y] = xyPoint(0.3, 0, W, H);
		expect(x).toBeGreaterThan(150);
		expect(y).toBe(30);
		const [x2, y2] = xyPoint(0, 0.3, W, H);
		expect(x2).toBe(150);
		expect(y2).toBeLessThan(30);
	});

	it('draws a mono sound on the rising diagonal, one in opposite phase on the falling one', () => {
		for (const v of [-0.6, -0.2, 0.1, 0.4]) {
			const [x, y] = xyPoint(v, v, W, H);
			expect((x - W / 2) / (W / 2 - 3)).toBeCloseTo(-(y - H / 2) / (H / 2 - 3), 6);
			const [xo, yo] = xyPoint(v, -v, W, H);
			expect((xo - W / 2) / (W / 2 - 3)).toBeCloseTo((yo - H / 2) / (H / 2 - 3), 6);
		}
	});

	it('keeps a loud sound inside the screen', () => {
		const [x, y] = xyPoint(5, -5, W, H);
		expect(x).toBe(W - 3);
		expect(y).toBe(H - 3);
	});
});

describe("the rail's resting pictures (item 48)", () => {
	it("the scope's graticule divides it in eight across, with the half-height lines", () => {
		const W = 320, H = 60;
		const { xs, ys } = scopeGrid(W, H);
		expect(xs).toHaveLength(7);
		expect(xs[3]).toBe(160.5); // the middle line, on a pixel's centre
		for (const x of xs) expect(x % 1).toBe(0.5);
		// one above the centre, one below, the same distance away, inside the trace's reach
		expect(ys).toHaveLength(2);
		expect(ys[0]).toBeLessThan(H / 2);
		expect(ys[1]).toBeGreaterThan(H / 2);
		expect(Math.abs(H / 2 - ys[0] - (ys[1] - H / 2))).toBeLessThanOrEqual(1);
		expect(ys[0]).toBeGreaterThan(3);
	});

	it("the spectrogram's lines sit on the rows of 100 Hz and 1 kHz", () => {
		const rows = 120;
		expect(SPEC_GRID_HZ).toEqual([100, 1000]);
		for (const hz of SPEC_GRID_HZ) {
			const row = specHzRow(hz, rows);
			expect(row).toBeGreaterThanOrEqual(0);
			expect(row).toBeLessThan(rows);
			// the row's own frequency is within half a row of it
			expect(specRowHz(row - 0.5, rows)).toBeGreaterThan(hz);
			expect(specRowHz(row + 0.5, rows)).toBeLessThan(hz);
		}
		expect(specHzRow(1000, rows)).toBeLessThan(specHzRow(100, rows)); // higher is up
	});

	it('is faint: it never competes with the sound', () => {
		expect(GRID_ALPHA).toBeGreaterThan(0);
		expect(GRID_ALPHA).toBeLessThanOrEqual(0.2);
	});
});
