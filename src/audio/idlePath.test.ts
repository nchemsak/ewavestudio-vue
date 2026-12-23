import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createIdlePath } from './idlePath';

describe('idlePath: a part of the graph joined only while used', () => {
	beforeEach(() => { vi.useFakeTimers(); });
	afterEach(() => { vi.useRealTimers(); });
	const make = (joined = false) => {
		const ctx = { currentTime: 10 }, log: string[] = [];
		const p = createIdlePath(ctx, () => log.push('join'), () => log.push('leave'), joined);
		// Both clocks on, or the page's alone (the context suspended)
		const pass = (s: number, audio = true) => { for (let i = 0; i < s * 100; i++) { if (audio) ctx.currentTime += 0.01; vi.advanceTimersByTime(10); } };
		return { p, log, pass };
	};
	it('joins once, and leaves after its tail', () => {
		const { p, log, pass } = make();
		expect(p.joined()).toBe(false);
		p.use(); p.use();
		expect(log).toEqual(['join']);
		p.rest(10.1, 2);
		pass(2);
		expect(p.joined()).toBe(true);
		pass(0.3);
		expect(log).toEqual(['join', 'leave']);
	});
	it('used again before the tail is over: it stays', () => {
		const { p, log, pass } = make(true);
		p.rest(10, 1);
		pass(0.5);
		p.use();
		pass(5);
		expect(log).toEqual(['join']);
	});
	it('told again on the way (REV tells its other swells at every step): the first time counts', () => {
		const { p, log, pass } = make(true);
		for (let i = 0; i < 6; i++) { p.rest(10 + i * 0.25, 1); pass(0.25); }
		expect(log).toEqual(['join', 'leave']);
	});
	it('with the audio suspended the tail waits', () => {
		const { p, log, pass } = make(true);
		p.rest(10, 1);
		pass(5, false);
		expect(p.joined()).toBe(true);
		pass(1.2);
		expect(log).toEqual(['join', 'leave']);
	});
	it('at rest, rest does nothing', () => {
		const { p, log, pass } = make();
		p.rest(10, 0);
		pass(1);
		expect(log).toEqual([]);
	});
});
