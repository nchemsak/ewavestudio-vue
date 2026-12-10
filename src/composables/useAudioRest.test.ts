import { describe, it, expect, vi, afterEach } from 'vitest';
import { effectScope } from 'vue';
import { useAudioRest, analyserPeak, AUDIO_REST_MS, AUDIO_REST_CHECK_MS, SILENT_PEAK } from './useAudioRest';

// A fake AudioContext (its state and suspend()) and a clock the test moves with the timers
function setup(o: { busy?: () => boolean; peak?: () => number } = {}) {
	vi.useFakeTimers();
	let t = 0;
	const ctx = { state: 'running' as AudioContextState, suspend: vi.fn(async () => { ctx.state = 'suspended'; }) };
	const scope = effectScope();
	scope.run(() => useAudioRest(ctx as any, { busy: o.busy ?? (() => false), peak: o.peak ?? (() => 0), now: () => t }));
	const wait = (ms: number) => { t += ms; vi.advanceTimersByTime(ms); };
	return { ctx, scope, wait };
}

afterEach(() => { vi.useRealTimers(); });

describe('useAudioRest', () => {
	it('suspends the audio after a minute of silence, not before', () => {
		const { ctx, wait } = setup();
		wait(AUDIO_REST_MS - AUDIO_REST_CHECK_MS);
		expect(ctx.suspend).not.toHaveBeenCalled();
		wait(AUDIO_REST_CHECK_MS);
		expect(ctx.suspend).toHaveBeenCalledTimes(1);
		expect(ctx.state).toBe('suspended');
		// Resting, it doesn't ask again
		wait(AUDIO_REST_MS * 2);
		expect(ctx.suspend).toHaveBeenCalledTimes(1);
	});

	it('never while busy (playing, recording, a note in the last minute), and counts the minute from its end', () => {
		let busy = true;
		const { ctx, wait } = setup({ busy: () => busy });
		wait(AUDIO_REST_MS * 3);
		expect(ctx.suspend).not.toHaveBeenCalled();
		busy = false;
		wait(AUDIO_REST_MS - AUDIO_REST_CHECK_MS);
		expect(ctx.suspend).not.toHaveBeenCalled();
		wait(AUDIO_REST_CHECK_MS);
		expect(ctx.suspend).toHaveBeenCalledTimes(1);
	});

	it('never while the output sounds (a drone, a long tail), however long ago its note began', () => {
		let peak = 0.2;
		const { ctx, wait } = setup({ peak: () => peak });
		wait(AUDIO_REST_MS * 2);
		expect(ctx.suspend).not.toHaveBeenCalled();
		peak = SILENT_PEAK / 2; // fallen below −80 dBFS: silence
		wait(AUDIO_REST_MS);
		expect(ctx.suspend).toHaveBeenCalledTimes(1);
	});

	it('woken by a sound (the context running again), rests again only after another minute', () => {
		const { ctx, wait } = setup();
		wait(AUDIO_REST_MS);
		expect(ctx.suspend).toHaveBeenCalledTimes(1);
		wait(10_000);
		ctx.state = 'running'; // a pad resumed it
		wait(AUDIO_REST_MS - AUDIO_REST_CHECK_MS);
		expect(ctx.suspend).toHaveBeenCalledTimes(1);
		wait(AUDIO_REST_CHECK_MS);
		expect(ctx.suspend).toHaveBeenCalledTimes(2);
	});

	it('stops checking when its scope ends', () => {
		const { ctx, scope, wait } = setup();
		scope.stop();
		wait(AUDIO_REST_MS * 2);
		expect(ctx.suspend).not.toHaveBeenCalled();
	});
});

describe('analyserPeak', () => {
	it("is the loudest sample's size, either way up", () => {
		const an = { getFloatTimeDomainData: (b: Float32Array) => b.set([0, 0.25, -0.5, 0.1]) } as any;
		expect(analyserPeak(an, new Float32Array(4))).toBe(0.5);
	});
});
