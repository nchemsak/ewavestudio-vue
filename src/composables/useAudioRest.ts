// src/composables/useAudioRest.ts
// The audio rests after a minute of silence (item 54). The browser's audio thread runs all the
// time an AudioContext is running, silent or not: on a tablet or phone, the battery. So once
// nothing has played for a minute (the sequencer stopped, no take or microphone recording, no
// note started and the output silent), the context is suspended and the thread stops.
//
// Any sound wakes it: every way to make one already resumes a suspended context first (Play, a
// pad, a preview, a MIDI note, REC, the microphone), because the browser starts the context
// suspended until the page is clicked. Waking takes a moment (tens of milliseconds), the first
// sound after a rest that much late; nothing is lost.

import { onScopeDispose } from 'vue';

export const AUDIO_REST_MS = 60_000;
// How often it checks (a check is a glance at the output's last 2048 samples)
export const AUDIO_REST_CHECK_MS = 2_000;
// Quieter than this at the output (−80 dBFS) is silence
export const SILENT_PEAK = 1e-4;

type RestingContext = Pick<AudioContext, 'state' | 'suspend'>;

export function useAudioRest(audioCtx: RestingContext, opts: {
	busy: () => boolean;   // playing, recording, or a note started since the last check
	peak: () => number;    // the output's peak now (0..1)
	now?: () => number;
}) {
	const now = opts.now ?? (() => performance.now());
	let quietSince = now();

	/** One check: suspends the context once it has been quiet for AUDIO_REST_MS */
	function check() {
		const t = now();
		// Suspended (resting, or not yet woken by a click): the count starts again once it runs
		if (audioCtx.state !== 'running' || opts.busy() || opts.peak() > SILENT_PEAK) {
			quietSince = t;
			return;
		}
		if (t - quietSince < AUDIO_REST_MS) return;
		quietSince = t;
		audioCtx.suspend().catch(() => { });
	}

	const timer = setInterval(check, AUDIO_REST_CHECK_MS);
	onScopeDispose(() => clearInterval(timer));
	return { check };
}

/** The loudest sample in an analyser's last frame (`buf` as long as its fftSize) */
export function analyserPeak(an: AnalyserNode, buf: Float32Array<ArrayBuffer>): number {
	an.getFloatTimeDomainData(buf);
	let p = 0;
	for (let i = 0; i < buf.length; i++) {
		const v = Math.abs(buf[i]);
		if (v > p) p = v;
	}
	return p;
}
