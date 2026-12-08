import { describe, expect, it } from 'vitest';
import { setAudioSession } from './audioSession';

describe('the audio session (the iPhone\'s silent switch, item 48)', () => {
	it('sets the type where the browser has an audio session', () => {
		const nav = { audioSession: { type: 'auto' } };
		expect(setAudioSession('playback', nav)).toBe(true);
		expect(nav.audioSession.type).toBe('playback');
		expect(setAudioSession('play-and-record', nav)).toBe(true);
		expect(nav.audioSession.type).toBe('play-and-record');
	});

	it('leaves a browser without one alone', () => {
		expect(setAudioSession('playback', {})).toBe(false);
		expect(setAudioSession('playback', undefined)).toBe(false);
	});

	it("doesn't fail where setting it throws, or the browser keeps its own value", () => {
		const throws = { audioSession: { get type() { return 'auto'; }, set type(_v: string) { throw new Error('no'); } } };
		expect(setAudioSession('playback', throws)).toBe(false);
		const ignores = { audioSession: { get type() { return 'auto'; }, set type(_v: string) { /* kept */ } } };
		expect(setAudioSession('playback', ignores)).toBe(false);
	});
});
