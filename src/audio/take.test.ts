import { describe, it, expect } from 'vitest';
import { takeProcessorSource, tailEnd, takeTime, fadeOutChunks, TAKE_PROCESSOR } from './take';
import { wavHeaderFloat32, encodeWavFloat32 } from './export/encodeWav';
import { takeName } from '../lib/export/names';

// Runs the worklet's source in a fake AudioWorkletGlobalScope: returns the processor and what
// it posted
function fakeWorklet(chunkFrames: number) {
	const posted: any[] = [];
	let Proc: any = null;
	const scope = {
		currentFrame: 0,
		AudioWorkletProcessor: class { port = { postMessage: (m: any) => posted.push(m), onmessage: null as any }; },
		registerProcessor: (name: string, cls: any) => { expect(name).toBe(TAKE_PROCESSOR); Proc = cls; },
	};
	// eslint-disable-next-line no-new-func
	new Function('AudioWorkletProcessor', 'registerProcessor', 'scope',
		`with (scope) { ${takeProcessorSource(chunkFrames)} }`)(scope.AudioWorkletProcessor, scope.registerProcessor, scope);
	const p = new Proc();
	return {
		posted,
		send: (m: any) => p.port.onmessage({ data: m }),
		// one 128-frame block from `frame`, left = frame index, right = −frame index
		block: (frame: number) => {
			scope.currentFrame = frame;
			const l = Float32Array.from({ length: 128 }, (_, i) => (frame + i) / 1e4);
			const r = Float32Array.from({ length: 128 }, (_, i) => -(frame + i) / 1e4);
			p.process([[l, r]]);
		},
	};
}

describe('Record a take (item 32)', () => {
	it('the worklet records from the frame it is given, interleaved, in chunks with their swing', () => {
		const w = fakeWorklet(256);
		w.block(0);
		w.send({ cmd: 'start', frame: 200 });
		w.block(128);   // frames 128–255: from 200
		w.block(256);
		w.block(384);
		w.block(512);
		const chunks = w.posted.filter((m) => m.data);
		expect(chunks).toHaveLength(1);
		const d: Float32Array = chunks[0].data;
		expect(d.length).toBe(512);
		expect(d[0]).toBeCloseTo(200 / 1e4, 6);       // the first frame is 200, left
		expect(d[1]).toBeCloseTo(-200 / 1e4, 6);      // ... and right
		expect(d[510]).toBeCloseTo(455 / 1e4, 6);
		expect(chunks[0].swing).toBeCloseTo((455 - 200) / 2 / 1e4, 6);
		// Stop: what's left, then done
		w.send({ cmd: 'stop' });
		const after = w.posted.slice(w.posted.indexOf(chunks[0]) + 1);
		expect(after[0].data.length).toBe((640 - 456) * 2);
		expect(after[1]).toEqual({ done: true });
		// Nothing more once stopped
		const n = w.posted.length;
		w.block(640);
		expect(w.posted.length).toBe(n);
	});

	it('a steady offset is silence: the swing is half the peak to peak', () => {
		const w = fakeWorklet(128);
		w.send({ cmd: 'start', frame: 0 });
		w.block(0);
		expect(w.posted[0].swing).toBeCloseTo(127 / 2 / 1e4, 6);
	});

	it('after Stop, the take ends once the tail has been quiet for `hold` chunks, keeping one quiet chunk', () => {
		const q = 1e-5, loud = 0.1;
		expect(tailEnd([loud, loud, q], 2)).toBeNull();
		expect(tailEnd([loud, loud, q, q], 2)).toBe(3);
		expect(tailEnd([loud, q, loud, q, q, q], 3)).toBe(4);
		// Already quiet when Stop came: one chunk kept
		expect(tailEnd([q, q], 2)).toBe(1);
	});

	it('the time reads m:ss', () => {
		expect(takeTime(0)).toBe('0:00');
		expect(takeTime(42.9)).toBe('0:42');
		expect(takeTime(725)).toBe('12:05');
	});

	it('the last frames fade to silence across chunks', () => {
		const a = new Float32Array(8).fill(1), b = new Float32Array(4).fill(1); // 4 + 2 frames
		fadeOutChunks([a, b], 4);
		expect([...b]).toEqual([0.25, 0.25, 0, 0]);
		expect([...a.slice(4)]).toEqual([0.75, 0.75, 0.5, 0.5]);
		expect([...a.slice(0, 4)]).toEqual([1, 1, 1, 1]);
	});

	it('the WAV header is the one encodeWavFloat32 writes', () => {
		const wav = encodeWavFloat32([new Float32Array(10), new Float32Array(10)], 48000);
		expect([...new Uint8Array(wavHeaderFloat32(10, 2, 48000))]).toEqual([...new Uint8Array(wav.slice(0, 44))]);
	});

	it('names the take after the project, tempo and key, numbered', () => {
		expect(takeName({ project: 'My Beat', bpm: 120, key: 'Amin' }, 3)).toBe('My Beat_120bpm_Amin_take3.wav');
		expect(takeName({ project: '', bpm: 99.6, key: '' }, 1)).toBe('Untitled_100bpm_take1.wav');
	});
});
