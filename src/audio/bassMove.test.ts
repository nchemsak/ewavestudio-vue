import { describe, expect, it } from 'vitest';
import { BASS_MOVES, MIX_SWINGS, MOVE_SPEEDS, clampBassMove, clampMoveSpeed, moveAt, moveShape, moveSwings } from './bassMove';
import { BASS_TILES, SPEED_NAMES, SPEED_TIPS, bassTile, tileSets } from '../lib/bassTiles';
import { moveView, moveViewSteps } from '../lib/bassView';
import { BASS_DEFAULTS } from '../lib/machines/bass';

describe('a bass that moves (item 105)', () => {
	it('each speed swings as often as it says', () => {
		const inFourBars = (s: (typeof MOVE_SPEEDS)[number]) => moveSwings(s, 64);
		expect((['2/1', '1/1', '1/2', '1/4', '1/4T', '1/8', '1/8T', '1/16'] as const).map((s) => Math.round(inFourBars(s) * 100) / 100)).toEqual([2, 4, 8, 16, 24, 32, 48, 64]);
	});

	it('Mixed: whole swings in each half bar, so each starts shut, four bars round', () => {
		MIX_SWINGS.forEach((n, half) => {
			expect(moveSwings('mix', half * 8)).toBe(0);
			expect(moveSwings('mix', half * 8 + 4)).toBeCloseTo(n / 2);
		});
		expect(moveSwings('mix', 64 + 3)).toBeCloseTo(moveSwings('mix', 3));
		expect(new Set(MIX_SWINGS).size).toBeGreaterThan(3);
	});

	it('shut at a swing\'s start, open halfway; Depth brings both in to the middle', () => {
		expect([0, 0.25, 0.5, 1].map((x) => Math.round(moveShape(x) * 1000) / 1000)).toEqual([0, 0.5, 1, 0]);
		const grid = { at: 0, stepS: 0.125 };
		const at = (depth: number, steps: number) => moveAt({ speed: '1/4', depth }, steps * 0.125, 1, grid);
		expect([at(1, 0), at(1, 2), at(1, 4)].map((x) => Math.round(x * 1000) / 1000)).toEqual([0, 1, 0]);
		expect([at(0.5, 0), at(0.5, 2)].map((x) => Math.round(x * 1000) / 1000)).toEqual([0.25, 0.75]);
		expect(at(0, 1)).toBe(0.5);
	});

	it('a note that starts halfway through a swing starts there; By note: once over each note', () => {
		expect(moveAt({ speed: '1/2', depth: 1 }, 0, 1, { at: 4, stepS: 0.125 })).toBeCloseTo(1);
		for (const lasts of [0.2, 1.7]) {
			expect(moveAt({ speed: 'note', depth: 1 }, lasts / 2, lasts, { at: 5, stepS: 0.125 })).toBeCloseTo(1);
			expect(moveAt({ speed: 'note', depth: 1 }, lasts * 3, lasts, { at: 5, stepS: 0.125 })).toBeCloseTo(0);
		}
	});

	it('what isn\'t one is off, and a quarter', () => {
		expect([clampBassMove('churn'), clampBassMove('talk'), clampBassMove(3)]).toEqual(['churn', 'off', 'off']);
		expect([clampMoveSpeed('mix'), clampMoveSpeed('1/32')]).toEqual(['mix', '1/4']);
	});

	it('the tiles: each sets what lights it; one that moves is a saw', () => {
		expect(BASS_TILES.map((t) => t.name)).toEqual(['Saw', 'Square', 'Churn', 'Growl', 'Wobble']);
		for (const t of BASS_TILES) expect(bassTile(tileSets(t.id))).toBe(t.id);
		for (const m of BASS_MOVES) if (m !== 'off') expect(tileSets(m)).toEqual({ wave: 'saw', move: m });
		for (const s of MOVE_SPEEDS) { expect(SPEED_NAMES[s]).toBeTruthy(); expect(SPEED_TIPS[s]).toBeTruthy(); }
	});

	it('the screen: a bar of it (two for "2 bars"), finite, its line from shut to open', () => {
		for (const move of ['churn', 'growl', 'wobble'] as const) {
			const v = { ...BASS_DEFAULTS, move, moveSpeed: '1/2' as const, moveDepth: 1 };
			const { wave, open } = moveView(v, 300);
			expect(wave).toHaveLength(300);
			expect(wave.every((y) => Number.isFinite(y) && Math.abs(y) <= 1)).toBe(true);
			expect(Math.min(...open)).toBeCloseTo(0, 1);
			expect(Math.max(...open)).toBeCloseTo(1, 1);
		}
		expect([moveViewSteps({ ...BASS_DEFAULTS, moveSpeed: '2/1' }), moveViewSteps(BASS_DEFAULTS)]).toEqual([32, 16]);
	});
});
