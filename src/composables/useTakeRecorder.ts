// src/composables/useTakeRecorder.ts
// Record a take (the plan's item 32; src/audio/take.ts has the worklet and the pure parts).
// REC arms it; the take starts on the next bar's first step: at Play (whose first bar starts at
// once) or, while playing, at the next bar line (DrumSequencer's onBarStart calls barStart()).
// Stop ends it once the tail has faded (after the last sound, 0.4 s under −80 dBFS, at most
// 12 s); REC while recording ends it at once, playing on. About 20 minutes at most. The take is
// the output after the limiter, both channels, as a 32-bit float WAV, handed to `onTake`.

import { ref, computed, watch, type Ref } from 'vue';
import {
	TAKE_PROCESSOR, TAKE_MAX_S, TAKE_CHUNK_FRAMES, TAIL_HOLD_S, TAIL_MAX_S, TAKE_FADE_S,
	loadTakeRecorder, tailEnd, takeTime, fadeOutChunks,
} from '../audio/take';
import { wavHeaderFloat32 } from '../audio/export/encodeWav';

export type TakeState = 'off' | 'armed' | 'recording' | 'finishing';

export function useTakeRecorder(o: {
	audioCtx: AudioContext;
	output: AudioNode;                 // what the speakers get (after the limiter)
	outputDelay: () => number;         // how much later than scheduled it gets there (the limiter's look-ahead)
	isPlaying: Ref<boolean>;
	onTake: (wav: Blob, seconds: number) => void;
}) {
	const { audioCtx } = o;
	const supported = typeof AudioWorkletNode !== 'undefined' && !!audioCtx.audioWorklet;
	const state = ref<TakeState>('off');
	const frames = ref(0);
	const seconds = computed(() => frames.value / audioCtx.sampleRate);
	const text = computed(() => state.value === 'off' ? 'REC' : state.value === 'armed' ? 'ARMED' : takeTime(seconds.value));

	let node: AudioWorkletNode | null = null;
	let mute: GainNode | null = null;
	let chunks: Float32Array[] = [];
	let tailSwings: number[] = [];      // the chunks' swings since Stop
	let tailFrom = 0;                   // the first chunk after Stop
	let tailTimer = 0;
	let ending: Promise<void> | null = null;

	async function ensureNode() {
		if (node) return node;
		await loadTakeRecorder(audioCtx);
		node = new AudioWorkletNode(audioCtx, TAKE_PROCESSOR, {
			numberOfInputs: 1, numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers',
		});
		// Its output is silent; connected only so the worklet is pulled every block
		mute = audioCtx.createGain();
		mute.gain.value = 0;
		o.output.connect(node);
		node.connect(mute).connect(audioCtx.destination);
		node.port.onmessage = (e) => onChunk(e.data);
		return node;
	}

	function onChunk(m: { data?: Float32Array; swing?: number; done?: boolean }) {
		if (!m.data || (state.value !== 'recording' && state.value !== 'finishing')) return;
		chunks.push(m.data);
		frames.value += m.data.length / 2;
		if (state.value === 'finishing') {
			tailSwings.push(m.swing ?? 0);
			const hold = Math.ceil((TAIL_HOLD_S * audioCtx.sampleRate) / TAKE_CHUNK_FRAMES);
			const keep = tailEnd(tailSwings, hold);
			if (keep != null) { end(tailFrom + keep); return; }
		}
		if (frames.value >= TAKE_MAX_S * audioCtx.sampleRate) end();
	}

	/** REC: arm, disarm, or end the take now */
	async function toggle() {
		if (!supported) return;
		if (state.value === 'off') {
			state.value = 'armed';
			audioCtx.resume().catch(() => { });
			try { await ensureNode(); } catch (err) { console.warn('Record a take: no AudioWorklet', err); state.value = 'off'; }
		} else if (state.value === 'armed') {
			state.value = 'off';
		} else {
			end();
		}
	}

	/** A bar starts at `time` (the engine's clock): an armed take starts on it */
	function barStart(time: number) {
		if (state.value !== 'armed' || !node || !o.isPlaying.value) return;
		chunks = [];
		frames.value = 0;
		state.value = 'recording';
		node.port.postMessage({ cmd: 'start', frame: Math.max(0, Math.round((time + o.outputDelay()) * audioCtx.sampleRate)) });
	}

	// Stop: the tail rings out, then the take ends; Play again before it has: it ends at once
	watch(o.isPlaying, (on) => {
		if (!on && state.value === 'recording') {
			state.value = 'finishing';
			tailSwings = [];
			tailFrom = chunks.length;
			clearTimeout(tailTimer);
			tailTimer = window.setTimeout(() => { if (state.value === 'finishing') end(); }, TAIL_MAX_S * 1000);
		} else if (on && state.value === 'finishing') {
			end();
		}
	}, { flush: 'sync' });

	/** Ends the take: the worklet sends what it has left, then the WAV is made (`keepChunks`: cut there) */
	function end(keepChunks?: number) {
		if (ending || (state.value !== 'recording' && state.value !== 'finishing')) return;
		clearTimeout(tailTimer);
		const n = node!;
		ending = new Promise<void>((resolve) => {
			const prev = n.port.onmessage;
			n.port.onmessage = (e) => {
				if (e.data?.done) {
					n.port.onmessage = prev;
					resolve();
				} else if (keepChunks == null && e.data?.data) {
					chunks.push(e.data.data);
					frames.value += e.data.data.length / 2;
				}
			};
			n.port.postMessage({ cmd: 'stop' });
		}).then(() => {
			const kept = keepChunks == null ? chunks : chunks.slice(0, keepChunks);
			const total = kept.reduce((s, c) => s + c.length / 2, 0);
			chunks = [];
			state.value = 'off';
			frames.value = 0;
			ending = null;
			if (!total) return;
			fadeOutChunks(kept, Math.min(total, Math.round(TAKE_FADE_S * audioCtx.sampleRate)));
			const wav = new Blob([wavHeaderFloat32(total, 2, audioCtx.sampleRate), ...kept as BlobPart[]], { type: 'audio/wav' });
			o.onTake(wav, total / audioCtx.sampleRate);
		});
	}

	return { supported, state, seconds, text, toggle, barStart };
}
