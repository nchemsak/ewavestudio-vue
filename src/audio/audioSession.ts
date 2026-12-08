// src/audio/audioSession.ts
// The iPhone's silent switch (item 48). Safari treats a page's Web Audio as "ambient" sound by
// default, which the silent switch (the ring/silent switch, or the Action button set to it)
// mutes: with it on, the app played nothing at all, though a video on the same page would. The
// Audio Session API (Safari 16.4+, `navigator.audioSession`) lets the page say it plays music,
// as a music app does: 'playback' isn't muted by the switch. While the microphone records a
// sample (useSampleRecorder.ts) it asks for 'play-and-record', then 'playback' again.
// Browsers without the API (all but Safari, today) are left as they are.

export type AudioSessionType = 'auto' | 'playback' | 'transient' | 'transient-solo' | 'ambient' | 'play-and-record';

/** Sets the page's audio session type where the browser has one; true if it did */
export function setAudioSession(
	type: AudioSessionType,
	nav: { audioSession?: { type: string } } | undefined = typeof navigator !== 'undefined' ? (navigator as any) : undefined,
): boolean {
	const session = nav?.audioSession;
	if (!session || typeof session !== 'object' || !('type' in session)) return false;
	try {
		session.type = type;
		return session.type === type;
	} catch {
		return false;
	}
}
