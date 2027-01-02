// src/audio/liveEngine.ts
// The live sound engine: the AudioContext, the effects graph, the shared LFO, per-note synth
// voices and the step sequencer clock. DrumSequencer.vue owns the settings (as refs) and
// passes them in; the engine only reads them, and follows changes with watchers.
//
// Graph: per-note synth voices → drive (dry + shaper → tone, optionally through the bit
// crusher, → driveSum). From driveSum two paths run in parallel: delay (dry + wet, feedback loop with
// tone filters; plain or ping-pong) and a reverb send (tone filter → pre-delay → convolver → wet gain). Both go to preMaster, and so do the
// noise layer, which bypasses drive, delay and reverb. From preMaster
// everything goes through the tape pedal (tape.ts), or round it while it's off, to masterGain
// → the master switch (master.ts) → the output limiter (limiter.ts) → destination. The views' analysers are tapped from masterGain through a 10 Hz high-pass.
//
// WAV export uses a separate offline engine (export/scheduleStepSequencer.ts). Both build
// their notes with note.ts (since PR 112); the effects graph is still built by each, so a
// change to the effects here must be mirrored there, or exports will sound different.
//
// Call useLiveEngine() once, from a component's setup: it registers watchers and
// mount/unmount hooks.

import { ref, computed, watch, onMounted, onBeforeUnmount, type Ref } from 'vue';
import { setAudioSession } from './audioSession';
import { prepareVoiceWave, type Wave, type PadWave } from './waves';
import { applySampleEnvelope, sampleBuffer, sampleNoteTimes, SAMPLE_ROOT_HZ, SAMPLE_WAVE, type SampleData } from './sample';
import { playNote } from './note';
import { rhythmVoice, type RhythmSettings } from '../lib/machines/rhythm';
import { bassVoice, type BassLane, type BassSettings } from '../lib/machines/bass';
import { bassBarPlan, bassNoteFromHit, playBassNote, type BassNote, type BassSounding } from './bass';
import type { DrummerPlayer } from './drummer';
import type { SweepSounding } from './sweep';
import type { SongSweep } from '../lib/machines/sweep';
import { drummerPart, type SoloBar } from '../lib/machines/drummer';
import { CRASH_KIT, CRASH_LEVEL, crashBuffer, backwardsSeconds, backwardsTimes, playBackwards, type SongCrash } from './crash';
import { DRUM_SLOTS, drumStepHits, everyPlays, playDrumHit, type DrumSounding } from './drums';
import { feelKind, feltBass, feltDrums, feltSynth, kickPlays, type Felt } from './feel';
import { loadDrumKit, drumKitNow, soundBuffer } from './drumKit';
import { DRUMS_LEVEL_DEFAULT, slotData, type Drums } from '../lib/machines/drums';
import { barChordKey, barPitches, clampCutoff, createDriftFilter, createParticleGate, driftHasNotes, FILTER_GLIDE_S, GRAIN_RATE, playDriftNote, struckBar, type DriftSounding } from './drift';
import { createWall, driftFades, isGuitarWave, isWall, RING_ALONE_S, type Wall } from './guitar';
import { spinBarEnvelopes, spinRun, spinStarts } from './driftSpin';
import { driftMotion, driftVoice, type Drift } from '../lib/machines/drift';
import { motionAt, motionParams, MOTION_POINTS_PER_STEP, padX, rampTo } from './driftMotion';
import { createPump, layPump, pumpEvents, pumpHits, pumps } from './pump';
import { applyPulse, duckHits, pulseStepEvents, releasePulse } from './driftPulse';
import { lfoWaveAt } from './lfo';
import { createTicker } from './ticker';
import { generateReverbIR } from './reverb/generateIr';
import { nextHitGaps, pedalHitSteps, revIrSeconds, revKey, reverseIrChannels, swellSeconds } from './reverb/reverse';
import { ratchetHits, ratchetPitches, stepSpan } from './ratchet';
import { createCrusher, loadCrusher, setCrusher } from './crusher';
import { createLimiter, loadLimiter, LOOKAHEAD_S } from './limiter';
import { createMaster, loadMaster, setMaster } from './master';
import { createPingPong } from './pingPong';
import { createTape, tapeSettings, type TapeMode } from './tape';
import { anySolo, dry, heard, type MachineId, type MachineMix } from '../lib/machines/mix';
import { chopActive, chopMoves, type Chop, type ChopSongBar } from '../lib/machines/chop';
import { AMBIENCE_STOP_S, ambienceGain, ambientNow, breatheStep, createAmbientBus, loadAmbient, startAmbient, stopAmbient, type AmbientLoop, type AmbientVoice, type BreathState } from './ambience';
import { ambientGain, type AmbientSound } from '../lib/machines/ambience';
import { chopBarPlan, createChopper, layChopPlan, restChopper, restingHeads, setChopperDepth, sleepChopper, wakeChopper } from './chop';
import { clampUnisonVoices, unisonPhase } from './unison';
import { wakeViews } from '../lib/viewClock';
import { createPerfStats, perfTry, perfWanted } from '../lib/perf';
import { createIdlePath, type IdlePath } from './idlePath';
import {
	divisionToHz,
	lfoAlignBars,
	generateDriveCurve,
	linearPassthroughCurve,
	generateNoiseBuffers,
	type NoiseKey,
} from './synthHelpers';

type R<T> = Readonly<Ref<T>>;

// The parts of a sequencer lane the engine reads
export type LiveLane = {
	type: 'synth' | 'sample';
	muted: boolean;
	channelVolume: number;
	steps: boolean[];
	velocities: number[];
	pitches?: number[];
	waveforms?: string[];
	ratchets?: number[]; // per step: 1 hit, or 2–4 quick hits (ratchet.ts)
	repeatNotes?: string[]; // per step: what the hits play, 'same' | 'up' | 'down' (ratchet.ts)
	accents?: boolean[]; // per step: a harder hit (accent.ts)
	slides?: boolean[]; // per step: the next hit glides from this step's note (accent.ts)
	every?: string[]; // per step: which bars it plays in, as a Drums step's Every (drums.ts; item 75)
};

export type LiveEngineSettings = {
	transport: { volume: R<number>; tempo: R<number>; swing: R<number>; feel?: R<number> };
	pattern: {
		lanes: R<LiveLane[]>;
		stepLength: R<number>;
		selectedWaveform: R<PadWave>;
		noiseMask: R<boolean[]>; // per step: may this step add noise?
		repeatChord: R<number[]>; // the key's chord, pitch classes: what Up/Down repeats step through
	};
	// The synth lane's sound: the Rhythm machine's settings (src/lib/machines/rhythm.ts)
	rhythm: RhythmSettings;
	// The Bass machine (src/lib/machines/bass.ts): its sound and its lane, with its Pedals
	// (missing: none)
	bass?: { sound: BassSettings; lane: BassLane };
	// The Drums machine (src/lib/machines/drums.ts): its slots, sounds, rows, mute, level and
	// Pedals (missing: none)
	drums?: Drums;
	// The Drift machine (src/lib/machines/drift.ts): its sound, mute, level, Pedals (its reverb
	// send), length and chords, and each plate's pitch in the key (missing: none)
	drift?: Drift;
	driftPlateHz?: R<number[]>;
	// Drift following the patterns (item 53): the bar of its chords a bar plays, asked at each bar
	// line after onBarStart (the slot showing: A its bar 1, B its bar 2...); null: counted from Play
	driftFollow?: () => number | null;
	// The Rhythm machine's Pedals (how much of it goes through the pedals; missing: all of it)
	rhythmPedals?: R<number>;
	// Each machine's FX and Solo (the rail's caps, src/lib/machines/mix.ts; missing: FX on, no solo)
	mix?: MachineMix;
	// Chop (the rail's row under the machines, the plan's item 65; src/lib/machines/chop.ts),
	// reactive (missing: off)
	chop?: Chop;
	// Chop in the song (item 75): asked at each bar line after onBarStart, the chain's bar (Chop
	// there or not, a change of pattern after it); null with the Chain off (missing: none)
	chopSong?: () => ChopSongBar | null;
	// Ambient sounds (item 82, src/audio/ambience.ts): their knobs, reactive, and which are on in the
	// pattern playing, asked at each bar line after onBarStart (missing: none)
	ambience?: { level: number; even: boolean; distance?: number; breathe?: number };
	ambientSounds?: () => readonly AmbientSound[];
	// The song's crash (item 79): asked at each bar line after onBarStart, whether the chain's bar
	// starts with it (slots.ts, crashSongBar; missing: never); and at each step, whether the next bar
	// will (item 104: Backwards sounds in the bar before); and which one it is (crash.ts)
	crashSong?: () => boolean;
	crashNext?: () => boolean;
	crash?: SongCrash;
	// The song's sweep (item 106, sweep.ts): at each bar line, how many bars the next cell marked for it is
	// away (0: none near) and whether this bar is one's first; and which one it is
	sweepSong?: () => { ahead: number; lands: boolean } | null;
	sweep?: SongSweep;
	// Which bar of its part this is (item 106: the drummer's fill leads out of it); null in a loop
	phrase?: () => number | null;
	// The drum solo's bar this is (item 113), where the pattern playing has one (missing, null: none)
	solo?: () => SoloBar | null;
	// The master switch (master.ts, the plan's item 68; missing: off)
	master?: { enabled: R<boolean> };
	delay: {
		enabled: R<boolean>;
		time: R<number>;
		feedback: R<number>;
		mix: R<number>;
		toneEnabled: R<boolean>;
		toneHz: R<number>;
		toneType: R<'lowpass' | 'highpass'>;
		pingPong: R<boolean>; // echoes alternate left and right (pingPong.ts)
	};
	drive: { enabled: R<boolean>; type: R<string>; amount: R<number>; tone: R<number>; mix: R<number>; crush: R<boolean> };
	reverb: { enabled: R<boolean>; mix: R<number>; decay: R<number>; tone: R<number>; reverse: R<boolean>; swell: R<string> };
	// The tape pedal, last in the chain (tape.ts): age and wobble 0..1
	tape: { enabled: R<boolean>; age: R<number>; wobble: R<number>; mode: R<TapeMode>; phone: R<boolean> };
	// Pump (pump.ts): everything but the drums dips on each kick, by amount 0..1 (missing: off)
	pump?: { enabled: R<boolean>; amount: R<number> };
	// Called just before a bar's first step is built (about 100 ms before it sounds), so a
	// change waiting for the bar (DrumSequencer's BAR QUEUE) is applied in time for it
	onBarStart?: (time: number) => void; // just before a bar's step 1 is built; `time` is when it sounds
};

export function useLiveEngine(s: LiveEngineSettings) {
	const { volume, tempo, swing } = s.transport;
	const { lanes, stepLength, selectedWaveform, noiseMask } = s.pattern;

	const synthDecay = computed(() => s.rhythm.envelope.decayMs.value / 1000);

	const isPlaying = ref(false);
	const currentStep = ref(-1);

	// Context + master START

	// Created suspended by the browser; resumed on the first Play (or by MIDI). First, on an
	// iPhone, the page says it plays music, so the silent switch doesn't mute it (audioSession.ts)
	setAudioSession('playback');
	const AC = window.AudioContext || (window as any).webkitAudioContext;
	// (?perf=32k and ?perf=plain: ways to try on a slow device, src/lib/perf.ts)
	const trying = typeof location !== 'undefined' ? perfTry(location.search) : null;
	const audioCtx: AudioContext = trying === '32k' ? new AC({ sampleRate: 32000 }) : new AC();
	if (trying === 'plain') Object.defineProperty(audioCtx, 'audioWorklet', { value: undefined });

	// When a change sounds (item 73): what a bar line brings (onBarStart: a pattern switched in,
	// with pedals and a mix of its own) at the bar's time, about 100 ms ahead; anything else, a
	// knob turned, now. `barChange` is the bar's time while its changes are applied (the watchers
	// run once onBarStart's tick is over), then 0.
	let barChange = 0;
	const atBar = () => barChange > audioCtx.currentTime;
	const when = () => (atBar() ? barChange : audioCtx.currentTime);
	// What can't be scheduled (a shaper's curve, a worklet's setting) at the bar's time, near enough
	const atTime = (t: number, run: () => void) => {
		const ms = (t - audioCtx.currentTime) * 1000;
		if (ms > 10) setTimeout(run, ms); else run();
	};

	const masterGain = audioCtx.createGain();
	masterGain.gain.value = volume.value;
	// The output limiter (limiter.ts), after the Volume knob, and the master switch before it
	// (master.ts, the plan's item 68: off, it passes the sound on as it is): they join once their
	// worklets have loaded, a moment after the page opens (until then, and where there's no
	// AudioWorklet, masterGain goes straight on). Below −1 dBFS the limiter changes nothing.
	// `output` is the one node connected to the speakers, so only what feeds it changes.
	const output = audioCtx.createGain();
	output.connect(audioCtx.destination);
	masterGain.connect(output);
	let limiterOn = false;
	let master: AudioWorkletNode | null = null;
	const masterOn = () => s.master?.enabled.value === true;
	Promise.all([loadLimiter(audioCtx), loadMaster(audioCtx)]).then(([hasLimiter, hasMaster]) => {
		const limiter = hasLimiter ? createLimiter(audioCtx) : null;
		master = hasMaster ? createMaster(audioCtx, masterOn()) : null;
		if (!limiter && !master) return;
		if (limiter) limiter.connect(output);
		if (master) master.connect(limiter ?? output);
		masterGain.connect((master ?? limiter)!);
		masterGain.disconnect(output);
		limiterOn = !!limiter;
	});
	// The switch crossfades in or out (MASTER_FADE_S)
	if (s.master) watch(s.master.enabled, (on) => setMaster(master, on === true));
	// How much later than scheduled the sound reaches `output`: the limiter's look-ahead (Record
	// a take starts its WAV on a bar's first step)
	const outputDelay = () => (limiterOn ? LOOKAHEAD_S : 0);

	// Wakes the context for a sound: 'suspended' (the browser starts it so, and the audio rests:
	// useAudioRest.ts) or 'interrupted' (Safari's, after a phone call or the screen locking,
	// item 74). A refusal (no tap yet) leaves it as it was.
	async function wake() {
		if (audioCtx.state !== 'running' && audioCtx.state !== 'closed') await audioCtx.resume().catch(() => { });
	}

	// The views' tap (PR 108): a 10 Hz high-pass first, so the drive's DC offset (see "Dropped
	// after PR 30" in docs/plan.md) doesn't show as a block at the bottom of the spectrum. Only the
	// views hear it; the speakers get masterGain as before.
	const viewTap = audioCtx.createBiquadFilter();
	viewTap.type = 'highpass';
	viewTap.frequency.value = 10;
	viewTap.Q.value = 0.707;
	masterGain.connect(viewTap);

	// The scope and spectrogram analyser (the rail's monitor; phone mode's tiny scope)
	const analyser = audioCtx.createAnalyser();
	analyser.fftSize = 2048;
	viewTap.connect(analyser);
	analyser.smoothingTimeConstant = 0.8;
	analyser.minDecibels = -90;
	analyser.maxDecibels = -10;

	// A finer one for the spectrum behind the Filter card's curve and the Melody Maker's tuner:
	// 8192 points, about 6 Hz a bin at 48 kHz, so the low end is drawn and not a wall of empty
	// columns (PR 108; the big screen's Spectrum read the 2048-point one, about 23 Hz a bin)
	// The XY scope's two channels (the plan's item 31): the tap split, an analyser per side
	// (the analysers above sum them to one)
	const scopeSplit = audioCtx.createChannelSplitter(2);
	viewTap.connect(scopeSplit);
	const scopeLeft = audioCtx.createAnalyser();
	const scopeRight = audioCtx.createAnalyser();
	scopeLeft.fftSize = scopeRight.fftSize = 2048;
	scopeSplit.connect(scopeLeft, 0);
	scopeSplit.connect(scopeRight, 1);
	const stereoScope = { left: scopeLeft, right: scopeRight };

	const fineAnalyser = audioCtx.createAnalyser();
	fineAnalyser.fftSize = 8192;
	viewTap.connect(fineAnalyser);
	fineAnalyser.smoothingTimeConstant = 0.6;
	fineAnalyser.minDecibels = -90;
	fineAnalyser.maxDecibels = -10;

	watch(volume, val => {
		masterGain.gain.setTargetAtTime(val, audioCtx.currentTime, 0.01);
	});

	// Context + master END

	// Tape START

	// Everything on its way to the master meets here, and goes through the tape pedal or,
	// while it's off, round it (tape.ts)
	const preMaster = audioCtx.createGain();
	const tapeAround = audioCtx.createGain();
	const tapeThrough = audioCtx.createGain();
	const tape = createTape(audioCtx);
	preMaster.connect(tapeAround).connect(masterGain);
	tape.output.connect(tapeThrough);
	// Off, the pedal is out of the graph (idlePath.ts), once the moment of sound in its delay is out
	const TAPE_TAIL_S = 0.5;
	const tapePath = createIdlePath(audioCtx, () => {
		preMaster.connect(tape.input);
		preMaster.connect(tape.sidechain);
		tapeThrough.connect(masterGain);
	}, () => {
		preMaster.disconnect(tape.input);
		preMaster.disconnect(tape.sidechain);
		tapeThrough.disconnect(masterGain);
	});

	// The tape's own noise (hiss, crackle) plays while something does: the sequencer, or a
	// note played by hand until a second after it ends. Its buffers are made when the pedal is
	// first turned on.
	const tapeNoiseGate = audioCtx.createGain();
	tapeNoiseGate.gain.value = 0;
	tape.noise.connect(tapeNoiseGate).connect(tapeThrough);
	let tapeNoiseStarted = false;
	const TAPE_NOISE_HOLD_S = 1;    // how long the noise stays after the sound
	const TAPE_NOISE_FADE_S = 0.25; // then it fades (a time constant),
	const TAPE_NOISE_GONE_S = 2;    // and is gone this long after the hold

	function applyTapeEnabled(now = false) {
		const on = s.tape.enabled.value;
		if (on && !tapeNoiseStarted) {
			tapeNoiseStarted = true;
			tape.startNoise(Math.random);
		}
		const t = when();
		if (on) tapePath.use(); else tapePath.rest(t, TAPE_TAIL_S);
		if (now) {
			tapeAround.gain.setValueAtTime(on ? 0 : 1, t);
			tapeThrough.gain.setValueAtTime(on ? 1 : 0, t);
		} else {
			tapeAround.gain.setTargetAtTime(on ? 0 : 1, t, 0.005);
			tapeThrough.gain.setTargetAtTime(on ? 1 : 0, t, 0.005);
		}
	}
	const currentTape = () => tapeSettings(s.tape.age.value, s.tape.wobble.value, s.tape.mode.value);
	tape.apply(currentTape());
	applyTapeEnabled(true);
	watch(s.tape.enabled, () => applyTapeEnabled());
	watch([s.tape.age, s.tape.wobble, s.tape.mode], () => tape.apply(currentTape(), true, when()));
	// PHONE (the plan's item 14): crossfaded in 5 ms, so a ringing tail doesn't click
	tape.setPhone(s.tape.phone.value);
	watch(s.tape.phone, (on) => tape.setPhone(on, true, when()));

	// The noise from `from` on; with `until`, it goes a moment after that
	function holdTapeNoise(from: number, until?: number) {
		const g = tapeNoiseGate.gain;
		g.cancelScheduledValues(from);
		g.setTargetAtTime(1, from, 0.02);
		if (until !== undefined) {
			g.setTargetAtTime(0, until + TAPE_NOISE_HOLD_S, TAPE_NOISE_FADE_S);
			g.setValueAtTime(0, until + TAPE_NOISE_HOLD_S + TAPE_NOISE_GONE_S);
		}
	}
	watch(isPlaying, (playing) => {
		const t = audioCtx.currentTime;
		if (playing) holdTapeNoise(t);
		else holdTapeNoise(t, t);
	});

	// Tape END

	// Delay START

	const { time: delayTime, feedback: delayFeedback, mix: delayMix, enabled: delayEnabled } = s.delay;

	// The delay's lines (item 73). Its echoes go round a line: a mono loop and a ping-pong pair
	// (pingPong.ts), each fed by a send whose gain is MIX, the echoes coming back at full. A knob
	// turned changes the line playing; a bar line whose pattern has another delay (its own
	// pedals) feeds a fresh line from that bar, and the echoes already going round the old one
	// finish as they were. The dry path is shared. Everything going into the delay meets at
	// delayIn (the drive's sum, in its section).
	type DelaySet = { on: boolean; time: number; feedback: number; mix: number; toneOn: boolean; toneHz: number; toneType: 'lowpass' | 'highpass'; pingPong: boolean };
	type DelayLine = { mono: GainNode; node: DelayNode; fb: GainNode; tones: BiquadFilterNode[]; pp: ReturnType<typeof createPingPong>; ret: GainNode; set: DelaySet; quietAt: number; path: IdlePath };
	const delayNow = (): DelaySet => ({
		on: delayEnabled.value, time: delayTime.value, feedback: delayFeedback.value, mix: delayMix.value,
		toneOn: s.delay.toneEnabled.value, toneHz: s.delay.toneHz.value, toneType: s.delay.toneType.value === 'highpass' ? 'highpass' : 'lowpass',
		pingPong: s.delay.pingPong.value,
	});
	const delayIn = audioCtx.createGain();
	const delayWet = audioCtx.createGain(); // the lines' echoes
	const delayDry = audioCtx.createGain();
	delayIn.connect(delayDry);
	const DELAY_LINES = 3;
	const delayLines: DelayLine[] = [];
	function newDelayLine(): DelayLine {
		const mono = audioCtx.createGain();
		mono.gain.value = 0;
		const node = audioCtx.createDelay(5.0);
		const fb = audioCtx.createGain();
		// the feedback's tone (colours the repeats) and the wet path's (colours the first echo)
		const fbTone = audioCtx.createBiquadFilter();
		const wetTone = audioCtx.createBiquadFilter();
		const pp = createPingPong(audioCtx);
		pp.input.gain.value = 0;
		const ret = audioCtx.createGain();
		mono.connect(node);
		node.connect(fbTone).connect(fb).connect(node);
		node.connect(wetTone).connect(ret);
		pp.output.connect(ret);
		// In the graph only while fed or echoing (idlePath.ts)
		const path = createIdlePath(audioCtx, () => {
			delayIn.connect(mono);
			delayIn.connect(pp.input);
			ret.connect(delayWet);
		}, () => {
			delayIn.disconnect(mono);
			delayIn.disconnect(pp.input);
			ret.disconnect(delayWet);
		});
		const line: DelayLine = { mono, node, fb, tones: [fbTone, wetTone, ...pp.tones], pp, ret, set: delayNow(), quietAt: 0, path };
		shapeLine(line, line.set, audioCtx.currentTime, false);
		delayLines.push(line);
		return line;
	}
	// A line's echoes: their time, feedback and tone (`smooth`: as a knob turns)
	function shapeLine(l: DelayLine, d: DelaySet, t: number, smooth: boolean) {
		l.set = { ...d };
		for (const n of [l.node, ...l.pp.delays]) {
			n.delayTime.cancelScheduledValues(t);
			if (smooth) {
				n.delayTime.setValueAtTime(n.delayTime.value, t);
				n.delayTime.linearRampToValueAtTime(d.time, t + 0.03);
			} else n.delayTime.setValueAtTime(d.time, t);
		}
		for (const g of [l.fb, ...l.pp.feedback]) {
			if (smooth) g.gain.setTargetAtTime(d.feedback, t, 0.01);
			else g.gain.setValueAtTime(d.feedback, t);
		}
		// Tone off: an allpass, a click-free bypass
		const type = d.toneOn ? d.toneType : 'allpass';
		const hz = d.toneOn ? d.toneHz : 20000;
		for (const f of l.tones) {
			f.type = type;
			if (smooth) f.frequency.setTargetAtTime(hz, t, 0.02);
			else f.frequency.setValueAtTime(hz, t);
		}
	}
	// What goes into a line (MIX, into the mono loop or the ping-pong pair), with time constant `tc`
	function feedLine(l: DelayLine, d: DelaySet, t: number, tc: number) {
		if (d.on) l.path.use(); else l.path.rest(t, echoesLast(l.set));
		l.mono.gain.setTargetAtTime(d.on && !d.pingPong ? d.mix : 0, t, tc);
		l.pp.input.gain.setTargetAtTime(d.on && d.pingPong ? d.mix : 0, t, tc);
		l.set = { ...l.set, on: d.on, mix: d.mix, pingPong: d.pingPong };
	}
	// How long a line's echoes last once nothing goes in: down 60 dB, at most 20 s
	const echoesLast = (d: DelaySet) => d.time * (d.feedback > 0.001 ? Math.min(200, Math.log(0.001) / Math.log(Math.min(d.feedback, 0.99))) : 1) + 0.3;
	const sameEchoes = (a: DelaySet, b: DelaySet) => a.time === b.time && a.feedback === b.feedback && a.toneOn === b.toneOn
		&& (!a.toneOn || (a.toneHz === b.toneHz && a.toneType === b.toneType));
	let delayLine = newDelayLine();
	feedLine(delayLine, delayLine.set, audioCtx.currentTime, 0.001);
	delayDry.gain.value = delayLine.set.on ? 1 - delayLine.set.mix : 1;

	function applyDelay() {
		const d = delayNow();
		if (atBar()) {
			// A bar line: a delay of another shape goes into a line of its own, from the bar
			const t = barChange;
			if (d.on && !sameEchoes(d, delayLine.set)) {
				const old = delayLine;
				feedLine(old, { ...old.set, on: false }, t, 0.002);
				old.quietAt = t + echoesLast(old.set);
				const free = delayLines.filter(l => l !== old).sort((x, y) => x.quietAt - y.quietAt)[0];
				delayLine = delayLines.length < DELAY_LINES && (!free || free.quietAt > t) ? newDelayLine() : free;
				shapeLine(delayLine, d, t, false);
				delayLine.ret.gain.setValueAtTime(1, t);
			}
			feedLine(delayLine, d, t, 0.002);
			// (a line a knob turned off keeps its echoes quiet, unless the bar turns it on)
			if (d.on) delayLine.ret.gain.setTargetAtTime(1, t, 0.002);
			delayDry.gain.setTargetAtTime(d.on ? 1 - d.mix : 1, t, 0.002);
			return;
		}
		// A knob or a switch: the line playing changes. Off cuts its echoes, as it always has
		const t = audioCtx.currentTime, was = delayLine.set;
		if (!sameEchoes(d, was)) shapeLine(delayLine, d, t, true);
		const turned = d.on !== was.on;
		feedLine(delayLine, d, t, turned ? 0.001 : d.pingPong !== was.pingPong ? 0.005 : 0.02);
		if (turned) delayLine.ret.gain.setTargetAtTime(d.on ? 1 : 0, t, 0.001);
		delayDry.gain.setTargetAtTime(d.on ? 1 - d.mix : 1, t, turned ? 0.001 : 0.02);
	}
	watch([delayEnabled, delayTime, delayFeedback, delayMix, s.delay.toneEnabled, s.delay.toneHz, s.delay.toneType, s.delay.pingPong], applyDelay);

	// Delay END

	// Drive START

	const { enabled: driveEnabled, type: driveType, amount: driveAmount, tone: driveTone, mix: driveMix, crush: driveCrush } = s.drive;

	// Drive node chain
	const driveShaper = audioCtx.createWaveShaper();
	const driveToneFilter = audioCtx.createBiquadFilter();
	driveToneFilter.type = 'lowpass';

	const driveDry = audioCtx.createGain();
	const driveWet = audioCtx.createGain();

	//  sum both drive paths before delay
	const driveSum = audioCtx.createGain();
	const driveMakeup = audioCtx.createGain();
	driveMakeup.gain.value = 1.0;

	// connections inside Drive. The CRUSH switch fades between the tone filter straight on and
	// through the bit crusher (crusher.ts), which joins once its worklet has loaded.
	const crushBypass = audioCtx.createGain();
	const crushWet = audioCtx.createGain();
	crushWet.gain.value = 0;
	driveShaper.connect(driveToneFilter);
	driveToneFilter.connect(crushBypass).connect(driveMakeup);
	crushWet.connect(driveMakeup);
	let crusher: AudioWorkletNode | null = null;
	const crushPath = createIdlePath(audioCtx, () => { driveToneFilter.connect(crusher!); }, () => { driveToneFilter.disconnect(crusher!); });
	function applyCrush() {
		const on = driveCrush.value && !!crusher;
		const t = when();
		if (on) crushPath.use(); else crushPath.rest(t, 0.1);
		crushBypass.gain.setTargetAtTime(on ? 0 : 1, t, 0.005);
		crushWet.gain.setTargetAtTime(on ? 1 : 0, t, 0.005);
	}
	loadCrusher(audioCtx).then(ok => {
		if (!ok) return;
		crusher = createCrusher(audioCtx, driveAmount.value);
		if (!crusher) return;
		crusher.connect(crushWet);
		applyCrush();
	});
	watch(driveCrush, applyCrush);
	watch(driveAmount, amount => {
		if (crusher) setCrusher(crusher, audioCtx, amount, when());
	});
	driveMakeup.connect(driveWet);

	// gains set by mix
	driveWet.gain.value = driveMix.value;
	driveDry.gain.value = 1 - driveMix.value;

	//  IMPORTANT: feed the sum, not the delay directly (drivePath, below, joins both to it)

	// Now feed delay chain **from the sum** (same for all cases)
	driveSum.connect(delayIn);

	watch([driveType, driveAmount], ([type, amount]) => {
		const t = when(), curve = generateDriveCurve(type, amount);
		atTime(t, () => { driveShaper.curve = curve; });
		driveMakeup.gain.setTargetAtTime(1 + amount * 0.1, t, 0.01);
	});

	watch(driveTone, hz => {
		driveToneFilter.frequency.setValueAtTime(hz, when());
	});

	watch(driveMix, val => {
		const t = when();
		driveWet.gain.setTargetAtTime(val, t, 0.01);
		driveDry.gain.setTargetAtTime(1 - val, t, 0.01);
	});

	function initDriveNow() {
		const t = audioCtx.currentTime;

		// Ensure the shaper actually has a curve before any audio hits it
		driveShaper.curve = generateDriveCurve(driveType.value, driveAmount.value);
		driveShaper.oversample = '2x';

		// Anchor params so setTargetAtTime works consistently in all browsers
		driveToneFilter.frequency.setValueAtTime(driveTone.value, t);

		// Make sure wet/dry reflect current mix
		driveWet.gain.setValueAtTime(driveMix.value, t);
		driveDry.gain.setValueAtTime(1 - driveMix.value, t);
	}

	watch(driveEnabled, on => {
		if (on) initDriveNow();
	});
	driveShaper.curve = linearPassthroughCurve();
	onMounted(initDriveNow);

	// Drive END

	// Machine buses START
	// Each machine's notes meet in a bus of its own (the rail's mixer, PR 116). From it,
	// Pedals of it goes through the pedals (the drive, then the delay and reverb) and the rest
	// straight to preMaster, round them; the lo-fi pedal, last in the chain, takes both. At
	// full Pedals a machine sounds as before. Each bus also feeds a small analyser, the rail's
	// LED meter (machineLevel()); Rhythm's noise layer, which always skips the pedals, is
	// metered with it.
	// driveIn: what goes into the pedals, through the drive while it's on, round it while off
	const driveIn = audioCtx.createGain();
	const driveVia = audioCtx.createGain();
	const driveRound = audioCtx.createGain();
	driveVia.connect(driveDry);
	driveVia.connect(driveShaper);
	// Off, the drive is out of the graph (idlePath.ts): its shaper, worked out at twice the sample
	// rate, costs most of what's left once the reverb is. driveOut fades it in and out: the shaper
	// gives a small constant offset even on silence, which would tick joining at once
	const driveOut = audioCtx.createGain();
	driveOut.gain.value = 0;
	driveWet.connect(driveOut);
	const drivePath = createIdlePath(audioCtx, () => {
		driveIn.connect(driveVia);
		driveDry.connect(driveSum);
		driveOut.connect(driveSum);
	}, () => {
		driveIn.disconnect(driveVia);
		driveDry.disconnect(driveSum);
		driveOut.disconnect(driveSum);
	});
	driveIn.connect(driveRound).connect(driveSum);
	// Chop (the plan's item 65, src/audio/chop.ts): what the machines send into the pedals goes
	// through it first (its heads made and fed only while it cuts, see "Chop")
	const chopMain = createChopper(audioCtx);
	chopMain.output.connect(driveIn);
	function applyDriveRoute(now = false) {
		const on = driveEnabled.value;
		// Switched on by hand, it has a moment to join before its fade (a bar line gives it 100 ms)
		const t = on && !atBar() ? audioCtx.currentTime + 0.012 : when();
		if (on) drivePath.use(); else drivePath.rest(t, 0.1);
		if (now) {
			driveVia.gain.value = driveOut.gain.value = on ? 1 : 0;
			driveRound.gain.value = on ? 0 : 1;
		} else {
			driveVia.gain.setTargetAtTime(on ? 1 : 0, t, 0.005);
			driveOut.gain.setTargetAtTime(on ? 1 : 0, t, 0.005);
			driveRound.gain.setTargetAtTime(on ? 0 : 1, t, 0.005);
		}
	}
	applyDriveRoute(true);
	watch(driveEnabled, () => applyDriveRoute());

	// FX off (the rail's FX cap, the plan's item 12): the machine plays dry, round every pedal,
	// the lo-fi one too: its bus goes straight to masterGain (`around`), crossfaded in 10 ms; its
	// Pedals keeps its value for when FX is back on
	const machineDry = (id: MachineId) => !!s.mix && dry(id, s.mix);
	type MachineBus = { bus: GainNode; out: AudioNode; send: GainNode; direct: GainNode; around: GainNode; meter: AnalyserNode; data: Float32Array<ArrayBuffer> };
	// Pump (the plan's item 105, pump.ts): a gate on what each machine but the drums plays, and on what
	// comes back from the delay and the reverb, moved together, step by step (pumpStep(), below)
	const pump = createPump(audioCtx);
	const pumped = (from: AudioNode): AudioNode => { const g = pump.gate(); from.connect(g); return g; };
	function machineBus(pedals: () => number, isDry: () => boolean, pumps = true): MachineBus {
		const bus = audioCtx.createGain();
		const send = audioCtx.createGain();
		const direct = audioCtx.createGain();
		const around = audioCtx.createGain();
		const meter = audioCtx.createAnalyser();
		meter.fftSize = 512;
		const out = pumps ? pumped(bus) : bus;
		out.connect(send).connect(chopMain.input);
		out.connect(direct).connect(preMaster);
		out.connect(around).connect(masterGain);
		out.connect(meter);
		const p = Math.max(0, Math.min(1, pedals())), d = isDry();
		send.gain.value = d ? 0 : p;
		direct.gain.value = d ? 0 : 1 - p;
		around.gain.value = d ? 1 : 0;
		return { bus, out, send, direct, around, meter, data: new Float32Array(meter.fftSize) };
	}
	function applyPedals(m: MachineBus, p: number, isDry: boolean) {
		const v = Math.max(0, Math.min(1, p)), t = when();
		m.send.gain.setTargetAtTime(isDry ? 0 : v, t, 0.01);
		m.direct.gain.setTargetAtTime(isDry ? 0 : 1 - v, t, 0.01);
		m.around.gain.setTargetAtTime(isDry ? 1 : 0, t, 0.01);
	}
	const rhythmPedals = () => s.rhythmPedals?.value ?? 1;
	const bassPedals = () => s.bass?.lane.pedals ?? 1;
	const drumsPedals = () => s.drums?.pedals ?? 1;
	const rhythmBus = machineBus(rhythmPedals, () => machineDry('rhythm'));
	const bassBus = machineBus(bassPedals, () => machineDry('bass'));
	const drumsBus = machineBus(drumsPedals, () => machineDry('drums'), false);
	// Rhythm's noise layer: straight to preMaster, as ever (round it with Rhythm's FX off), and
	// into Rhythm's meter; Chop cuts as much of it as Rhythm's Pedals says, in a chopper of its own
	// (the noise skips the other pedals)
	const rhythmNoise = audioCtx.createGain();
	const noiseDirect = audioCtx.createGain();
	const noiseChop = audioCtx.createGain();
	const noiseAround = audioCtx.createGain();
	const chopNoise = createChopper(audioCtx);
	const noisePumped = pumped(rhythmNoise);
	noisePumped.connect(noiseDirect).connect(preMaster);
	noisePumped.connect(noiseChop).connect(chopNoise.input);
	chopNoise.output.connect(preMaster);
	noisePumped.connect(noiseAround).connect(masterGain);
	const noiseGains = (p: number, d: boolean) => {
		const v = Math.max(0, Math.min(1, p));
		return { direct: d ? 0 : 1 - v, chop: d ? 0 : v, around: d ? 1 : 0 };
	};
	{
		const g = noiseGains(rhythmPedals(), machineDry('rhythm'));
		noiseDirect.gain.value = g.direct;
		noiseChop.gain.value = g.chop;
		noiseAround.gain.value = g.around;
	}
	noisePumped.connect(rhythmBus.meter);
	watch([rhythmPedals, () => machineDry('rhythm')], ([p, d]) => {
		applyPedals(rhythmBus, p as number, d as boolean);
		const t = when(), g = noiseGains(p as number, d as boolean);
		noiseDirect.gain.setTargetAtTime(g.direct, t, 0.01);
		noiseChop.gain.setTargetAtTime(g.chop, t, 0.01);
		noiseAround.gain.setTargetAtTime(g.around, t, 0.01);
	});
	watch([bassPedals, () => machineDry('bass')], ([p, d]) => applyPedals(bassBus, p as number, d as boolean));
	watch([drumsPedals, () => machineDry('drums')], ([p, d]) => applyPedals(drumsBus, p as number, d as boolean));
	// Solo (the rail's S cap): while any machine is soloed, only the soloed ones are heard
	const machineHeard = (id: MachineId) => {
		const muted = id === 'rhythm' ? !!lanes.value.find(l => l.type === 'synth')?.muted
			: id === 'bass' ? !!s.bass?.lane.muted : id === 'drums' ? !!s.drums?.muted : !!s.drift?.muted;
		return s.mix ? heard(id, muted, s.mix.solo) : !muted;
	};
	// Drift goes straight to the reverb (src/audio/drift.ts): all of it to preMaster, and Pedals of
	// it into the reverb's send (connected in its section, below), skipping the drive and delay.
	// Its notes meet in its one slow filter, then a gain for its level and mute.
	const driftFilter = createDriftFilter(audioCtx, s.drift?.cutoff ?? 1800);
	const driftGate = audioCtx.createGain();
	driftGate.gain.value = s.drift && machineHeard('drift') ? s.drift.level : 0;
	// Pulse (the plan's item 20, driftPulse.ts): a gain after the level, moved step by step
	const driftPulse = audioCtx.createGain();
	// Wave ↔ particle (the plan's item 36, drift.ts): the chord broken into grains, after the filter
	const driftParticle = createParticleGate(audioCtx);
	driftParticle.start(audioCtx.currentTime);
	driftParticle.set({ particle: s.drift?.particle ?? 0, grain: s.drift?.grain ?? 'fine' }, audioCtx.currentTime, false);
	driftFilter.connect(driftParticle.input);
	driftParticle.output.connect(driftGate).connect(driftPulse);
	const driftBus = machineBus(() => 0, () => machineDry('drift'));
	driftBus.direct.gain.value = machineDry('drift') ? 0 : 1;
	driftPulse.connect(driftBus.bus);
	// Chop: Drift's chords through a chopper of their own, into its direct path and its reverb
	// send (not round every pedal, with its FX off); its meter and `around` take them as they come
	const chopDrift = createChopper(audioCtx);
	driftBus.out.disconnect(driftBus.direct);
	driftBus.out.connect(chopDrift.input);
	chopDrift.output.connect(driftBus.direct);

	/** A machine's level now, its peak over the last ~10 ms (0..1 and over) */
	function machineLevel(id: 'rhythm' | 'bass' | 'drums' | 'drift'): number {
		const m = id === 'bass' ? bassBus : id === 'drums' ? drumsBus : id === 'drift' ? driftBus : rhythmBus;
		m.meter.getFloatTimeDomainData(m.data);
		let peak = 0;
		for (let i = 0; i < m.data.length; i++) peak = Math.max(peak, Math.abs(m.data[i]));
		return peak * masterGain.gain.value;
	}

	// Machine buses END

	// Reverb START

	const { enabled: reverbEnabled, mix: reverbMix, decay: reverbDecay, tone: reverbTone, reverse: reverbReverse, swell: reverbSwell } = s.reverb;
	// The plain reverb's level: none while REV plays the reverb backwards instead
	const plainWet = () => (reverbEnabled.value && !reverbReverse.value ? reverbMix.value : 0);

	// The reverb's return (the plain reverb's and REV's): Drift's Duck dips it too (item 39), so
	// the tail doesn't fill the dip; 1 otherwise
	const reverbReturn = audioCtx.createGain();
	pumped(reverbReturn).connect(preMaster);

	// The plain reverb's chains (item 73): the send (tone filter → its gain, which is MIX → a
	// convolver → its return, at full). A decay turned, or a bar line whose pattern has another,
	// opens a chain with that decay's impulse response (each made once: irFor) and shuts the old
	// one's send, so its tail rings on as it was; it's let go once the tail has died. Off at a bar
	// line shuts the send and the tail rings on; off with the switch cuts it, as it always has.
	const reverbToneFilter = audioCtx.createBiquadFilter();
	reverbToneFilter.type = 'lowpass';
	// A chain is in the graph only while it's fed or ringing (idlePath.ts): a convolver works as
	// hard on silence
	type PlainChain = { send: GainNode; conv: ConvolverNode; ret: GainNode; decay: number; path: IdlePath };
	function plainChain(decay: number, buffer: AudioBuffer | null): PlainChain {
		const send = audioCtx.createGain();
		send.gain.value = 0;
		const conv = audioCtx.createConvolver();
		if (buffer) conv.buffer = buffer;
		const ret = audioCtx.createGain();
		send.connect(conv).connect(ret);
		const path = createIdlePath(audioCtx, () => {
			reverbToneFilter.connect(send);
			ret.connect(reverbReturn);
		}, () => {
			reverbToneFilter.disconnect(send);
			ret.disconnect(reverbReturn);
		});
		return { send, conv, ret, decay, path };
	}
	// The impulse response for a decay (seconds), the last few kept
	const irs = new Map<number, AudioBuffer>();
	function irFor(decay: number): AudioBuffer {
		let buf = irs.get(decay);
		if (!buf) {
			buf = generateReverbIR(audioCtx as any, { decaySeconds: decay, sampleRate: audioCtx.sampleRate, stereo: true, seed: 1337 });
			if (irs.size >= 6) irs.delete(irs.keys().next().value!);
			irs.set(decay, buf);
		}
		return buf;
	}
	let plain = plainChain(reverbDecay.value, null);
	const REVERB_TAIL_S = 2; // past a decay, when its tail is surely gone

	// A chain for the decay now, from `t`; the old one's tail rings on, then it goes
	function switchPlain(t: number) {
		const old = plain;
		old.send.gain.setTargetAtTime(0, t, 0.004);
		old.path.rest(t, old.decay + REVERB_TAIL_S);
		plain = plainChain(reverbDecay.value, irFor(reverbDecay.value));
	}

	// The plain reverb at `t`: its decay, then its send (MIX, or none while it's off or REV plays)
	function applyPlain() {
		const bar = atBar(), t = when(), wet = plainWet();
		if (wet > 0) {
			if (!plain.conv.buffer) {
				// Its first impulse response: nothing rings yet
				plain.conv.buffer = irFor(reverbDecay.value);
				plain.decay = reverbDecay.value;
			} else if (plain.decay !== reverbDecay.value) switchPlain(t);
			plain.path.use();
		} else plain.path.rest(t, plain.decay + REVERB_TAIL_S);
		plain.send.gain.setTargetAtTime(wet, t, bar ? 0.002 : 0.03);
		if (bar) {
			if (wet > 0) plain.ret.gain.setTargetAtTime(1, t, 0.002);
		} else plain.ret.gain.setTargetAtTime(wet > 0 ? 1 : 0, t, 0.03);
	}

	// Drive sum → tone filter → a chain's send → its convolver → its return → the tape pedal,
	// then the master (PRE, a pre-delay between the filter and the convolver, PR 103–125, went in
	// PR 126)
	driveSum.connect(reverbToneFilter);

	// Debounce a decay turned, so the impulse response is made once the knob slows down; a bar
	// line's at once
	let reverbIrUpdateTimer: number | null = null;
	watch(reverbDecay, () => {
		if (reverbIrUpdateTimer != null) clearTimeout(reverbIrUpdateTimer);
		reverbIrUpdateTimer = null;
		if (atBar()) { applyPlain(); return; }
		reverbIrUpdateTimer = window.setTimeout(() => {
			reverbIrUpdateTimer = null;
			applyPlain();
		}, 120); // ~1–2 frames of pause before rebuilding
	});

	// Map 0..1 tone → lowpass frequency (dark → bright)
	function applyReverbTone() {
		const t = Math.max(0, Math.min(1, reverbTone.value));
		const minHz = 800;
		const maxHz = 12000;
		const freq = minHz * Math.pow(maxHz / minHz, t); // exponential-ish
		const now = audioCtx.currentTime;
		reverbToneFilter.frequency.setTargetAtTime(freq, when(), 0.05);
	}

	watch(reverbTone, applyReverbTone);
	onMounted(() => {
		applyReverbTone();
	});

	// Enable/disable reverb, its mix, and REV (which plays the reverb backwards instead)
	watch([reverbEnabled, reverbMix, reverbReverse], () => {
		applyPlain();
		applyRevLevel();
	});
	onMounted(applyPlain);

	// Reverb END

	// REV START
	// The reverb backwards (reverb/reverse.ts): the send goes into one reversed
	// impulse response per swell length in use, each behind a gate; a hit opens its own gate as
	// it reaches it, so its swell lasts until the next hit (Next hit) or SWELL's fixed length.
	// The gates switch with a 3 ms glide, and a convolver whose gate shuts plays on, so a swell
	// already rising finishes. While stopped (MIDI notes, previews) the gate for a beat's swell
	// is open (Next hit), or SWELL's own.
	const revWet = audioCtx.createGain();
	revWet.gain.value = 0;
	revWet.connect(reverbReturn);
	type RevChain = { gate: GainNode; conv: ConvolverNode; usedAt: number; path: IdlePath };
	const revChains = new Map<number, RevChain>();
	const REV_CHAINS_MAX = 10;

	function revBuffer(seconds: number): AudioBuffer {
		const chs = reverseIrChannels(seconds, audioCtx.sampleRate);
		const buf = audioCtx.createBuffer(2, chs[0].length, audioCtx.sampleRate);
		chs.forEach((d, i) => buf.copyToChannel(d as Float32Array<ArrayBuffer>, i));
		return buf;
	}

	function revChain(key: number): RevChain {
		let c = revChains.get(key);
		if (!c) {
			// Make room: drop the longest-unused chain whose swell has surely finished
			if (revChains.size >= REV_CHAINS_MAX) {
				const now = audioCtx.currentTime;
				const old = [...revChains.entries()].filter(([k, ch]) => ch.usedAt + k / 1000 + 1 < now)
					.sort((a, b) => a[1].usedAt - b[1].usedAt)[0];
				if (old) {
					old[1].path.rest(now, 0);
					revChains.delete(old[0]);
				}
			}
			const gate = audioCtx.createGain();
			gate.gain.value = 0;
			const conv = audioCtx.createConvolver();
			conv.normalize = false;
			conv.buffer = revBuffer(key / 1000);
			gate.connect(conv);
			// In the graph only while its gate is open or its swell rises (idlePath.ts)
			const path = createIdlePath(audioCtx, () => {
				reverbToneFilter.connect(gate);
				conv.connect(revWet);
			}, () => {
				reverbToneFilter.disconnect(gate);
				conv.disconnect(revWet);
			});
			c = { gate, conv, usedAt: audioCtx.currentTime, path };
			revChains.set(key, c);
		}
		return c;
	}

	// Open the gate for a swell this long (s) at `at`, and shut the others
	function openRev(irSeconds: number, at: number) {
		const key = revKey(irSeconds);
		const chain = revChain(key);
		chain.usedAt = Math.max(chain.usedAt, at);
		for (const [k, c] of revChains) {
			c.gate.gain.setTargetAtTime(k === key ? 1 : 0, at, 0.003);
			if (k === key) c.path.use(); else c.path.rest(at, k / 1000 + 1);
		}
	}

	const revStepS = () => 60 / tempo.value / 4;

	// What's open while nothing is scheduled: SWELL's fixed length, or a beat for Next hit
	function openRevAtRest() {
		if (!reverbReverse.value) return;
		const now = audioCtx.currentTime;
		for (const c of revChains.values()) c.gate.gain.cancelScheduledValues(now);
		openRev(revIrSeconds(swellSeconds(reverbSwell.value, revStepS(), null)), now);
	}

	// Each step, played at `t` (the swung step time): with Next hit, if any machine has a hit
	// there through the pedals (pedalHitSteps: Rhythm's steps, Bass's notes, Drums' hits, as the
	// patterns are now), its swell lasts until the next one and its gate opens as the hit
	// reaches it; a step's repeats share its one swell
	function revForStep(stepIdx: number, t: number) {
		if (!reverbReverse.value || reverbSwell.value !== 'next' || !reverbEnabled.value) return;
		const n = stepLength.value;
		const inst = lanes.value.find(l => l.type === 'synth');
		const bl = s.bass?.lane, dr = s.drums;
		const hits = pedalHitSteps({
			rhythm: inst ? { steps: inst.steps.slice(0, n).map(Boolean), velocities: inst.velocities, every: inst.every, muted: !machineHeard('rhythm'), pedals: machineDry('rhythm') ? 0 : rhythmPedals(), bar: Math.max(0, barCount - 1) } : undefined,
			bass: bl ? { pattern: bl, muted: !machineHeard('bass'), pedals: machineDry('bass') ? 0 : bassPedals(), bar: Math.max(0, barCount - 1) } : undefined,
			drums: dr ? { rows: dr.rows, slotMuted: dr.slots.map(sl => sl.muted), muted: !machineHeard('drums'), pedals: machineDry('drums') ? 0 : drumsPedals(), bar: Math.max(0, barCount - 1) } : undefined,
		}, n);
		if (!hits[stepIdx]) return;
		const gap = nextHitGaps(hits, revStepS(), swing.value)[stepIdx];
		openRev(revIrSeconds(swellSeconds('next', revStepS(), gap)), t);
	}

	function applyRevLevel() {
		const on = reverbEnabled.value && reverbReverse.value;
		revWet.gain.setTargetAtTime(on ? reverbMix.value : 0, when(), atBar() ? 0.002 : 0.03);
		if (on) openRevAtRest();
		else for (const [k, c] of revChains) c.path.rest(when(), k / 1000 + 1);
	}
	// A new length or tempo: the gate for it (the sequencer's next hits take over again)
	watch([reverbSwell, tempo], openRevAtRest);
	onMounted(applyRevLevel);
	// REV END

	// LFO START

	// The LFO's rate is always its division at the tempo (lfo.rate and lfo.sync are saved, but
	// the free rate in Hz went in PR 66)
	const { enabled: lfoEnabled, depth: lfoDepth, target: lfoTarget, waveform: lfoWaveform, division: lfoDivision, retrigger: lfoRetrigger } = s.rhythm.lfo;

	//  LFO source + core gain. One shared oscillator; each note taps lfoGain.
	let lfoOsc: OscillatorNode | null = null;
	const lfoGain = audioCtx.createGain();
	lfoGain.gain.value = 0;

	function currentLfoHz() {
		return divisionToHz(lfoDivision.value, tempo.value);
	}

	function stopLfo() {
		if (lfoOsc) { try { lfoOsc.stop(); } catch { } lfoOsc.disconnect(); lfoOsc = null; }
	}

	// Where the LFO is now (−1..1), for the LFO visualizer (DrumSequencer shows it on the
	// control the LFO moves): a tiny AnalyserNode on the LFO oscillator, read on demand. An
	// analyser is processed even though it isn't connected to the speakers.
	const lfoProbe = audioCtx.createAnalyser();
	lfoProbe.fftSize = 32;
	const lfoProbeBuf = new Float32Array(lfoProbe.fftSize);
	// With Retrigger, each note runs its own LFO from its start: show where the latest note's is
	const noteStarts: number[] = []; // audio times of the latest notes' starts (some ahead)
	function lfoNow(): number | null {
		if (!lfoOsc || audioCtx.state !== 'running') return null;
		if (lfoRetrigger.value) {
			const now = audioCtx.currentTime;
			const started = noteStarts.filter((t) => t <= now);
			if (!started.length) return null;
			return lfoWaveAt(lfoWaveform.value, currentLfoHz(), now - Math.max(...started));
		}
		lfoProbe.getFloatTimeDomainData(lfoProbeBuf);
		const v = lfoProbeBuf[lfoProbeBuf.length - 1];
		return Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : null;
	}

	// Is anything sounding? The sequencer is playing, or a note (MIDI) started in the last
	// `ms`. The LFO visualizer only moves then.
	let lastNoteAt = -Infinity;
	const soundingRecently = (ms = 1500) => isPlaying.value || performance.now() - lastNoteAt < ms;
	// A note starts: the views wake if they were at rest (src/lib/viewClock.ts)
	// (`longer`: one that rings on past the usual, ms)
	function noteStarted(longer = 0) {
		lastNoteAt = performance.now() + longer;
		wakeViews();
	}

	function ensureLfoSource() {
		stopLfo();

		const hz = currentLfoHz();
		lfoOsc = audioCtx.createOscillator();
		lfoOsc.type = lfoWaveform.value;
		lfoOsc.frequency.setValueAtTime(hz, audioCtx.currentTime);
		lfoOsc.connect(lfoGain);
		lfoOsc.connect(lfoProbe);
		lfoOsc.start();
	}

	// Start the LFO's cycle afresh at `when` (a bar's step 1, see schedule()): a new oscillator
	// takes over from the old one at that moment, so the wave begins at its start in step with
	// the pattern, as a hardware LFO synced to the clock does. With the tempo unchanged the
	// old one is just finishing a cycle there, so nothing jumps.
	function restartLfoAt(when: number) {
		if (!lfoEnabled.value) return;
		const old = lfoOsc;
		const osc = audioCtx.createOscillator();
		osc.type = lfoWaveform.value;
		osc.frequency.value = currentLfoHz();
		osc.connect(lfoGain);
		osc.connect(lfoProbe);
		osc.start(when);
		lfoOsc = osc;
		if (old) {
			try { old.stop(when); } catch { }
			old.onended = () => old.disconnect();
		}
	}

	function startLfoIfNeeded(): void {
		if (!lfoEnabled.value) return;
		if (lfoOsc) return;

		if (audioCtx.state === 'running') {
			ensureLfoSource();
			return;
		}
		const onStateChange = () => {
			if (audioCtx.state === 'running') {
				ensureLfoSource();
				audioCtx.removeEventListener?.('statechange', onStateChange);
			}
		};
		audioCtx.addEventListener?.('statechange', onStateChange);
	}

	watch(lfoEnabled, (on) => {
		if (on) startLfoIfNeeded();
		else stopLfo();
	});

	watch([lfoWaveform, lfoDivision, tempo], () => {
		if (!lfoEnabled.value) return;

		if (!lfoOsc) {
			startLfoIfNeeded();
			return;
		}

		lfoOsc.type = lfoWaveform.value;
		lfoOsc.frequency.setValueAtTime(currentLfoHz(), audioCtx.currentTime);
	});


	function applyDepthScale() {
		const t = audioCtx.currentTime;
		switch (lfoTarget.value) {
			case 'pitch':
				lfoGain.gain.setValueAtTime(lfoDepth.value, t);
				break;
			case 'filter':
			case 'pwm':
			case 'amp':
			case 'fm':
				lfoGain.gain.setValueAtTime(lfoDepth.value, t);
				break;

		}
	}
	watch([lfoDepth, lfoTarget], applyDepthScale);
	applyDepthScale();

	// Detach a note's LFO tap from the LFO once the note has finished. Without this, every
	// note ever played stays connected to the shared LFO and the nodes pile up. (A note's own
	// LFO, with Retrigger, goes when its oscillator stops.)
	function releaseLfoTap(tap: AudioNode, ...rest: AudioNode[]) {
		try { lfoGain.disconnect(tap); } catch { /* not connected to the shared LFO */ }
		tap.disconnect();
		rest.forEach(n => n.disconnect());
	}

	// LFO END

	// Noise buffers START

	let noiseBuffers: Record<NoiseKey, AudioBuffer | null> = {
		brown: null, pink: null, white: null, blue: null, violet: null
	};
	onMounted(() => { noiseBuffers = generateNoiseBuffers(audioCtx); });

	// Noise buffers END

	// Synth voice START

	// `velocity` is the note's loudness (its step's velocity × the lane's volume); `opts.vel` is
	// the step's (or MIDI note's) own velocity 0..1, for velocity routing (velocity.ts)
	// opts.maxDuration: a ratchet hit ends by then, where the next hit begins (ratchet.ts)
	// opts.accent, opts.slideFromHz: the step's Accent, and the note a slide into it starts from (accent.ts)
	// One of the guitar's long notes (guitar.ts) hangs until the lane's next note, whatever its wave
	let ringing: ((at: number) => void) | null = null;
	function endRing(at: number) {
		ringing?.(at);
		ringing = null;
	}
	function playSynthNote(freq: number, velocity: number, decayTime: number, startTime: number, waveType: Wave | string, opts: { addNoise?: boolean; vel?: number; maxDuration?: number; accent?: boolean; slideFromHz?: number | null; tone?: number } = {}) {

		// (with no next one to come, while stopped, it hangs a while by itself)
		const alone = isGuitarWave(waveType) && !isPlaying.value;
		noteStarted(alone ? RING_ALONE_S * 1000 : 0);
		noteStarts.push(startTime);
		if (noteStarts.length > 8) noteStarts.shift();

		// The note itself is built by note.ts, as in the export engine
		endRing(startTime);
		const { end, cut } = playNote(rhythmVoice(s.rhythm, tempo.value), {
			freq, amp: velocity, vel: opts.vel, time: startTime, wave: waveType,
			addNoise: opts.addNoise, maxDuration: opts.maxDuration ?? (alone ? RING_ALONE_S : undefined), decaySeconds: decayTime,
			accent: opts.accent, slideFromHz: opts.slideFromHz, tone: opts.tone,
		}, {
			ctx: audioCtx,
			toneOut: [rhythmBus.bus],
			noiseOut: rhythmNoise,
			noiseBuffers,
			sample: waveType === SAMPLE_WAVE ? sampleBuffer(s.rhythm.sample.value) : null,
			lfo: lfoGain,
			release: releaseLfoTap,
		});
		ringing = cut ?? null;

		// A note played by hand (MIDI, a preview) brings the tape's noise with it
		if (s.tape.enabled.value && !isPlaying.value) holdTapeNoise(startTime, end);
	}


	delayDry.connect(preMaster);
	pumped(delayWet).connect(preMaster);

	// Unison: build the waves its voices start with as soon as the setting changes, rather
	// than on the first note (a few ms each, too long for a MIDI note played 3 ms ahead)
	// (a pulse's wave is its Width's, unison or not; none while the LFO moves the width)
	const pulseWave = () => (selectedWaveform.value !== 'pulse' || (s.rhythm.lfo.enabled.value && s.rhythm.lfo.target.value === 'pwm') ? null : s.rhythm.pulse.width.value);
	watch([s.rhythm.unison.enabled, s.rhythm.unison.voices, s.rhythm.unison.stereoSpread, s.rhythm.unison.maxVoices, selectedWaveform, pulseWave], () => {
		const n = s.rhythm.unison.enabled.value ? Math.min(s.rhythm.unison.maxVoices.value, clampUnisonVoices(s.rhythm.unison.voices.value)) : 1;
		for (let i = 0; i < n; i++) prepareVoiceWave(audioCtx, selectedWaveform.value, unisonPhase(i, n, n > 1 ? s.rhythm.unison.stereoSpread.value : 0), pulseWave());
	}, { immediate: true });

	// Synth voice END

	// Bass voice START
	// One note at a time (src/audio/bass.ts): a new note cuts the one sounding, as a single-voice
	// synth retriggers. Through the drive, delay, reverb and tape, as the synth lane's notes.
	let bassSounding: BassSounding | null = null;

	function playBass(note: BassNote) {
		if (!s.bass) return;
		noteStarted();
		bassSounding?.cut(note.time);
		bassSounding = playBassNote(bassVoice(s.bass.sound), note, {
			ctx: audioCtx,
			out: [bassBus.bus],
		});
		if (s.tape.enabled.value && !isPlaying.value) holdTapeNoise(note.time, bassSounding.end);
	}

	// A Bass note now (a MIDI key, a preview): `amp` its loudness, before the machine's level
	function playBassNow(freq: number, amp: number, startTime = audioCtx.currentTime + 0.003) {
		if (!s.bass) return;
		playBass({ freq, amp: Math.min(1, amp * s.bass.lane.level), time: startTime });
	}

	// Bass voice END

	// Drums voice START
	// Each slot plays a recording (src/audio/drums.ts), one hit at a time: a new hit on a slot
	// cuts its last one. Through the machine's bus, as the other machines. The kit loads a
	// moment after the page opens (drumKit.ts); a kit sound before then is silent.
	loadDrumKit().catch((err) => console.warn('The drum kit could not be loaded:', err));
	const drumsSounding: (DrumSounding | null)[] = Array(DRUM_SLOTS).fill(null);

	/** One hit of `slot` at `time`, `vel` its velocity (the slot's and the machine's level apply);
	 * `felt`: its tune, length and tone as Feel has them */
	function playDrum(slot: number, time: number, vel: number, felt?: Partial<Felt>) {
		const d = s.drums;
		const sl = d?.slots[slot];
		if (!d || !sl) return;
		const buffer = soundBuffer(slotData(d, slot, drumKitNow()));
		if (!buffer) return;
		noteStarted();
		drumsSounding[slot]?.cut(time);
		drumsSounding[slot] = playDrumHit(audioCtx, buffer, {
			time, amp: Math.max(0, vel) * sl.level * d.level, tune: sl.tune, decay: sl.decay, snap: sl.snap === true,
			cents: felt?.cents, length: felt?.length, tone: felt?.tone,
		}, [drumsBus.bus]);
		if (s.tape.enabled.value && !isPlaying.value) holdTapeNoise(time, drumsSounding[slot]!.end);
	}

	/** A slot's hit now, at full velocity (a click on its picture) */
	// A slot's hit now, or a step's hits (`hits`: seconds from now and velocities; a Drums step's
	// pop-up plays its repeats, item 34)
	async function playDrumNow(slot: number, hits: { at: number; vel: number }[] = [{ at: 0, vel: 1 }]) {
		await loadDrumKit().catch(() => null);
		await wake();
		if (hits.length === 1 && hearDrummer(slot)) return;
		const now = audioCtx.currentTime + 0.003;
		for (const h of hits) playDrum(slot, now + h.at, h.vel);
	}

	/** Any recording now, as a slot would play it (the hit Keep as drum would save): full velocity, at the machine's level */
	async function playDrumSound(data: { data: string; sampleRate: number } | null) {
		if (data && data.data === '') return;
		await wake();
		const buffer = soundBuffer(data);
		if (!buffer) return;
		noteStarted();
		const t = audioCtx.currentTime + 0.003;
		const h = playDrumHit(audioCtx, buffer, { time: t, amp: (s.drums?.level ?? 0.6), tune: 0, decay: 1 }, [drumsBus.bus]);
		if (s.tape.enabled.value && !isPlaying.value) holdTapeNoise(t, h.end);
	}

	// The drummer (item 106, drummer.ts and its kit: chunks of their own, fetched once one is on): it
	// plays the kick's, the snare's and the hats' rows in the slots' place. Until its kit is here, or
	// without it (offline before its first time), the slots play them.
	let drummer: (DrummerPlayer & { takes: unknown }) | null = null;
	let drummerCode: typeof import('./drummer') | null = null, drummerHas = '';
	const drummerState = ref<'off' | 'loading' | 'waiting' | 'ready' | 'failed'>('off'), drummerHad = new Set<string>();
	async function loadDrummer() {
		const d = s.drums?.drummer;
		if (!d?.on) { drummerState.value = 'off'; return; }
		const kit = d.kit;
		if (drummer && drummerHas === kit) { drummerState.value = 'ready'; return; }
		drummerState.value = drummerHad.has(kit) ? 'waiting' : 'loading'; // (only one is kept, decoded: back to the first takes a moment)
		try {
			const [code, takes] = await Promise.all([import('./drummer'), import('./drummerKit').then((m) => m.loadDrummerKit(kit, audioCtx.sampleRate))]);
			if (!s.drums?.drummer.on || s.drums.drummer.kit !== kit) return; // (another asked for since)
			drummerCode = code;
			drummer ??= code.createDrummer(audioCtx, drumsBus.bus);
			drummer.takes = takes;
			drummer.reset();
			drummerHas = kit;
			drummerHad.add(kit);
			drummerState.value = 'ready';
		} catch (err) {
			console.warn('The drummer could not be loaded:', err);
			if (s.drums?.drummer.kit === kit) drummerState.value = 'failed';
		}
	}
	watch(() => [s.drums?.drummer.on, s.drums?.drummer.kit], () => { loadDrummer(); }, { immediate: true });
	/** The drummer, if it's who plays */
	const drummerNow = () => (s.drums?.drummer.on && drummer && drummerCode && drummerState.value === 'ready' ? { player: drummer, code: drummerCode } : null);
	const drummerLevel = () => (s.drums?.level ?? DRUMS_LEVEL_DEFAULT) / DRUMS_LEVEL_DEFAULT;
	/** A step's hits, as the bar it's in goes */
	function drummerStep(bar: number, step: number, stepTime: number, stepS: number): boolean {
		const d = s.drums, now = drummerNow();
		if (!d || !now) return false;
		now.player.set(d.drummer, drummerLevel(), stepTime);
		const hits = now.code.drummerBar(d.rows, d.slots.map((sl) => sl.muted), stepLength.value, stepTime - step * stepS, stepS, swing.value, bar, d.drummer, s.phrase?.() ?? null, s.solo?.() ?? null);
		for (const h of hits) if (Math.floor(h.step) === step) { noteStarted(); now.player.hit(h, bar, d.drummer); }
		return true;
	}
	/** One of the drummer's three now, at full velocity (a click on its picture) */
	let heardHits = 0;
	function hearDrummer(slot: number): boolean {
		const d = s.drums?.drummer, now = drummerNow();
		if (!d || !now || drummerPart(slot) == null) return false;
		const t = audioCtx.currentTime + 0.003;
		noteStarted();
		now.player.set(d, drummerLevel(), t);
		const end = now.player.hit({ drum: now.code.heardDrum(slot, d.style), step: 0, time: t, vel: 0.95 }, heardHits++, d);
		if (s.tape.enabled.value && !isPlaying.value) holdTapeNoise(t, end);
		return true;
	}

	// The song's crash (items 79 and 104, crash.ts): the Sizzle on a marked cell's first beat, or
	// Backwards into it from the bar before, through the Drums machine (heard or not, as its hits),
	// one sounding at a time, as the export
	let crashing: DrumSounding | null = null;
	let swelling = false; // Backwards sounds, into the next bar line
	function crashNow(play: (buffer: AudioBuffer, c: SongCrash, amp: number) => DrumSounding | null): DrumSounding | null {
		const c = s.crash, d = s.drums, sizzle = soundBuffer(drumKitNow()?.[CRASH_KIT] ?? null);
		if (!c || !d || !sizzle) return null;
		noteStarted();
		return play(crashBuffer(audioCtx, sizzle, c.sound), c, CRASH_LEVEL * c.level * d.level);
	}
	/** A bar starts at `time`: Backwards is over; the Sizzle, if the bar has the crash */
	function crashBar(time: number) {
		if (swelling) crashing?.cut(time);
		swelling = false;
		if (s.crash?.sound !== 'sizzle' || !s.crashSong?.() || !machineHeard('drums')) return;
		crashing?.cut(time);
		crashing = crashNow((buffer, c, amp) => playDrumHit(audioCtx, buffer, { time, amp, tune: c.tune, decay: 1 }, [drumsBus.bus]));
	}
	/** A step at `time`, the bar ending at `end`: Backwards starts in it, if the next bar has the crash.
	 * Asked at each step, so a mark, a jump or a new tempo in the middle of the bar still counts */
	function crashStep(time: number, stepS: number, end: number) {
		if (swelling || s.crash?.sound !== 'backwards') return;
		const at = backwardsTimes(end, time, s.crash.tune);
		if (!at || at.start >= time + stepS - 0.0005 || !s.crashNext?.() || !machineHeard('drums')) return;
		crashing?.cut(at.start);
		crashing = crashNow((buffer, c, amp) => playBackwards(audioCtx, buffer, { end, from: time, amp, tune: c.tune }, [drumsBus.bus]));
		swelling = !!crashing;
	}
	/** The song's crash now, whole (its key's window) */
	async function playCrashNow() {
		await loadDrumKit().catch(() => null);
		await wake();
		const t = audioCtx.currentTime + 0.003;
		crashing?.cut(t);
		crashing = crashNow((buffer, c, amp) => (c.sound === 'backwards'
			? playBackwards(audioCtx, buffer, { end: t + backwardsSeconds(c.tune), from: t, amp, tune: c.tune }, [drumsBus.bus])
			: playDrumHit(audioCtx, buffer, { time: t, amp, tune: c.tune, decay: 1 }, [drumsBus.bus])));
		if (crashing && s.tape.enabled.value && !isPlaying.value) holdTapeNoise(t, crashing.end);
	}

	// The song's sweep (item 106, sweep.ts, a chunk of its own, fetched with the page as the kit is): a
	// bar of the Wind, the Boom on a marked cell's first beat, heard or not as the drums are, straight
	// to the Volume round the pedals and Chop
	let sweeps: typeof import('./sweep') | null = null;
	const sweepCode = import('./sweep').then((m) => (sweeps = m)).catch((err) => { console.warn('The sweep could not be loaded:', err); return null; });
	let blowing: SweepSounding[] = [];
	function sweepBarNow(time: number, barS: number) {
		const at = s.sweepSong?.();
		if (!at || !sweeps || !s.sweep || !machineHeard('drums') || (!at.ahead && !at.lands)) return;
		const { wind, boom } = sweeps.sweepBar(audioCtx, s.sweep, { start: time, seconds: barS, ...at, level: drummerLevel() }, masterGain);
		blowing = [...blowing.filter((b) => b.end > audioCtx.currentTime), ...[wind, boom].filter((b) => !!b)];
		if (wind || boom) noteStarted();
	}
	const stopSweep = (at: number) => { for (const b of blowing) b.cut(at); blowing = []; };
	/** The song's sweep now, whole: its Wind's last bar at the song's tempo, then the Boom (its key's window) */
	async function playSweepNow(barS: number) {
		if (!(await sweepCode) || !sweeps || !s.sweep) return;
		await wake();
		stopSweep(audioCtx.currentTime);
		const t = audioCtx.currentTime + 0.01, { sound } = s.sweep, bars = sound === 'boom' ? 0 : Math.min(2, s.sweep.bars);
		for (let k = 0; k <= bars; k++) {
			const { wind, boom } = sweeps.sweepBar(audioCtx, { ...s.sweep, bars: bars || 1 }, { start: t + k * barS, seconds: barS, ahead: bars - k, lands: k === bars, level: drummerLevel() }, masterGain);
			blowing.push(...[wind, boom].filter((b) => !!b));
		}
		noteStarted();
	}

	// Drums voice END

	/** The recording itself now (a click on the Sample strip's picture, item 38): as the pads play
	 *  it on A3 (as recorded), Length's share and fade applied, at `amp`, dry: straight to the
	 *  Volume knob, round the Synth's voice and the pedals */
	async function playSampleNow(data: SampleData | null, length: number, amp: number) {
		await wake();
		const buffer = sampleBuffer(data);
		if (!buffer) return;
		noteStarted();
		const t = audioCtx.currentTime + 0.003;
		const times = sampleNoteTimes({ start: t, bufferSeconds: buffer.duration, freq: SAMPLE_ROOT_HZ, length, attack: 0 });
		const src = audioCtx.createBufferSource();
		src.buffer = buffer;
		const env = audioCtx.createGain();
		applySampleEnvelope(env.gain, t, Math.max(0.0001, amp), times);
		src.connect(env).connect(masterGain);
		src.start(t);
		src.stop(times.end + 0.01);
		src.onended = () => { try { env.disconnect(); } catch { /* gone */ } };
	}

	// Drift voice START
	// Held notes (src/audio/drift.ts), one per plate held, each a swarm of oscillators through
	// the machine's filter. A chord per bar: at each bar line the notes of the bar before that
	// it doesn't hold fade out over Release, and the ones it adds fade in over Attack; a note
	// both bars hold carries on. Kept by pitch, so a new key moves the notes too.
	const driftSounding = new Map<string, DriftSounding>();
	let driftPreviewNotes: DriftSounding[] = [];
	let driftBarCount = -1; // the bar (since Play) whose chord is playing, −1 while stopped
	// Following the patterns (item 53): the bar of its chords each bar (since Play) played, the
	// slot showing's. Not following, a chord a bar from Play. (Until item 53 the Song dice, rolled
	// while playing, started Drift's bar 1 again with the chain: restartDriftBars())
	const driftFollowed = new Map<number, number>();
	const driftBarOf = (bar: number) => driftFollowed.get(bar) ?? bar;
	const wrapBar = (bar: number, n: number) => ((bar % n) + n) % n;
	const driftBarNow = ref(-1); // the chord playing, 0..length−1 (the rail outlines it), −1 while stopped
	const barSeconds = () => (stepLength.value * 60) / tempo.value / 4;
	const driftKey = (hz: number) => hz.toFixed(2);
	// The send into the reverb (its tone filter, as the drive's sum goes into it), after Chop
	driftBus.out.disconnect(driftBus.send);
	chopDrift.output.connect(driftBus.send);
	driftBus.send.disconnect();
	driftBus.send.connect(reverbToneFilter);
	driftBus.send.gain.value = machineDry('drift') ? 0 : s.drift?.pedals ?? 0.6;
	watch([() => s.drift?.pedals ?? 0, () => machineDry('drift')], ([p, d]) => {
		const t = when();
		driftBus.send.gain.setTargetAtTime(d ? 0 : Math.max(0, Math.min(1, p as number)), t, 0.01);
		driftBus.direct.gain.setTargetAtTime(d ? 0 : 1, t, 0.01);
		driftBus.around.gain.setTargetAtTime(d ? 1 : 0, t, 0.01);
	});
	watch(() => [s.drift?.level ?? 0, machineHeard('drift')], () => {
		const d = s.drift;
		driftGate.gain.setTargetAtTime(d && machineHeard('drift') ? d.level : 0, when(), 0.02);
	});
	watch(() => [s.drift?.particle ?? 0, s.drift?.grain ?? 'fine'] as const, ([particle, grain], [p0, g0]) => {
		driftParticle.set({ particle, grain }, audioCtx.currentTime);
		// Drops turned on while playing: the bars laid so far get their drops now
		if (particle > 0 && grain === 'drops' && !(p0 > 0 && g0 === 'drops')) respin();
	});
	watch(() => [s.drift?.spinShape, s.drift?.spinLength], () => respin());
	watch(() => s.drift?.cutoff ?? 1800, (hz) => driftFilter.frequency.setTargetAtTime(clampCutoff(hz), audioCtx.currentTime, FILTER_GLIDE_S));
	watch(() => [s.drift?.spread ?? 0, s.drift?.drift ?? 0], () => {
		const d = s.drift;
		if (!d) return;
		const t = audioCtx.currentTime;
		for (const n of [...driftSounding.values(), ...driftPreviewNotes]) if (!n.released) n.update(d, t);
	});

	/** The pitches bar `bar` (since Play) holds: none while muted */
	function driftTargets(bar: number): number[] {
		const d = s.drift;
		if (!d || !machineHeard('drift')) return [];
		// Voiced (the plan's item 21): Octave and Voicing move or add notes, kept by pitch as ever;
		// a lifted bar an octave up (item 43)
		return barPitches(d.chords, d.length, bar, s.driftPlateHz?.value ?? [], d.voicing, d.octave, d);
	}

	// The guitar (the plan's item 95, guitar.ts), while Drift plays with one of its guitar sounds: its
	// two amps, which its strings go through. Made when it's first held (Play, or a preview), and put
	// down once it isn't: another sound picked, Stop, the preview over.
	let wall: Wall | null = null;
	/** The guitar to play on now, or null: the swarm */
	function wallNow(): Wall | null {
		const d = s.drift, kind = d && isWall(d.body) ? d.body : null;
		if (wall && wall.kind !== kind) putDown();
		if (kind && !wall) {
			wall = createWall(audioCtx, kind, d!, driftFilter, audioCtx.currentTime);
			if (spreadMoves) wall.follow(driftSpreadMod);
		}
		return wall;
	}
	function putDown() {
		wall?.close();
		wall = null;
	}
	/** One of Drift's notes, on whichever plays: a guitar's string is silent until it's strummed */
	const driftNote = (d: Drift, hz: number, time: number, attackS: number) => wallNow()?.string(hz, time, d, attackS)
		?? playDriftNote(audioCtx, driftVoice(d), { freq: hz, time, amp: 1, attackS }, driftFilter, Math.random, spreadMoves ? driftSpreadMod : undefined);

	/** From `time` on, the notes held are `pitches`: the others fade out, the new ones fade in.
	 * `restrike` (a struck bar, item 43): every note fades out and the bar's start again */
	function driftHold(time: number, pitches: number[], releaseS = s.drift ? driftFades(s.drift, barSeconds()).releaseS : 1, restrike = false): number {
		const d = s.drift;
		if (!d) return 0;
		let started = 0;
		const want = new Map(pitches.map((hz) => [driftKey(hz), hz]));
		for (const [k, n] of driftSounding) {
			if (want.has(k) && !restrike) continue;
			n.release(time, releaseS);
			driftSounding.delete(k);
		}
		const { attackS } = driftFades(d, barSeconds());
		for (const [k, hz] of want) {
			if (driftSounding.has(k)) continue;
			driftSounding.set(k, driftNote(d, hz, time, attackS));
			started++;
		}
		if (want.size) noteStarted();
		return started;
	}

	// A bar line while playing (from schedule(), about 100 ms ahead)
	function driftBar(bar: number, time: number) {
		const d = s.drift;
		if (!d) return;
		releaseDriftPreview(time);
		const followed = s.driftFollow?.();
		if (followed != null) driftFollowed.set(bar, followed);
		else driftFollowed.delete(bar);
		if (driftFollowed.size > 8) driftFollowed.delete(Math.min(...driftFollowed.keys()));
		driftBarCount = bar;
		driftBarNow.value = wrapBar(driftBarOf(bar), Math.max(1, d.length));
		// A bar that starts a note is a new chord: Motion's Swell closes the filter there (a
		// struck bar starts them all again, item 43)
		const struck = struckBar(d, d.length, driftBarOf(bar));
		if (driftHold(time, driftTargets(driftBarOf(bar)), undefined, struck) > 0) motionChordBar = bar;
		spinLaid = [...spinLaid.slice(-1), { bar, time }];
		spinFor(bar, time);
	}

	// Wave ↔ particle's Drops (item 39, src/audio/driftSpin.ts): at each bar line, the bar's
	// drops, its run counted from Drift's bar 1 (a run every 1, 2 or 4 bars, or at each new chord),
	// as the export lays them. The last two bars laid are kept, so a change while playing lays
	// them again from now.
	let spinLaid: { bar: number; time: number }[] = [];
	const spinOn = () => !!s.drift && (s.drift.particle ?? 0) > 0 && s.drift.grain === 'drops';
	function spinFor(bar: number, time: number, offset = 0) {
		const d = s.drift;
		if (!d || !spinOn()) return;
		const key = (b: number) => barChordKey(d.chords, d.length, b, d);
		const run = spinRun(driftBarOf(bar), (b) => spinStarts(d.spinLength, b, key, d.length, true));
		driftParticle.spinBar(time, spinBarEnvelopes(d.spinShape, run.bars, driftBarOf(bar) - run.start, barSeconds(), GRAIN_RATE), offset);
	}
	function respin() {
		if (!isPlaying.value || !spinLaid.length) return;
		const now = audioCtx.currentTime + 0.005;
		driftParticle.stopSpin(now);
		for (const { bar, time } of spinLaid) {
			if (time + barSeconds() > now) spinFor(bar, Math.max(time, now), Math.max(0, now - time));
		}
	}
	/** Drops for a preview, from `time` for `seconds`: runs from their start */
	function spinFrom(time: number, seconds: number) {
		const d = s.drift;
		if (!d || !spinOn()) return;
		const barS = barSeconds(), bars = d.spinLength === 'chord' ? 1 : d.spinLength;
		for (let k = 0; k * barS < seconds; k++) driftParticle.spinBar(time + k * barS, spinBarEnvelopes(d.spinShape, bars, k % bars, barS, GRAIN_RATE));
	}

	// An edit while playing (a plate, the length, the key, the mute): the bar playing follows it now
	watch(() => [s.drift?.chords, s.drift?.length, s.driftPlateHz?.value, machineHeard('drift'), s.drift?.voicing, s.drift?.octave, s.drift?.lifts], () => {
		if (!isPlaying.value || driftBarCount < 0 || !s.drift) return;
		driftBarNow.value = wrapBar(driftBarOf(driftBarCount), Math.max(1, s.drift.length));
		driftHold(audioCtx.currentTime + 0.01, driftTargets(driftBarOf(driftBarCount)));
	}, { deep: true });
	// The guitar picked up or put down while playing (another of Drift's sounds): the chord held goes
	// over to it at once
	watch(() => s.drift?.body, () => {
		if (!isPlaying.value || driftBarCount < 0 || !s.drift) return;
		driftHold(audioCtx.currentTime + 0.01, driftTargets(driftBarOf(driftBarCount)), 0.25, true);
	});

	function releaseDriftPreview(at: number, seconds = 0.3) {
		for (const n of driftPreviewNotes) n.release(at, seconds);
		driftPreviewNotes = [];
	}

	/** Stop: every note fades out, over Release but 1.5 s at most */
	function stopDrift() {
		const t = audioCtx.currentTime;
		const fade = Math.min(1.5, s.drift ? driftFades(s.drift, barSeconds()).releaseS : 1);
		driftHold(t, [], fade);
		putDown();
		endMotion(fade);
		resetPulse(t);
		// Drops go on through the fade: the bars after the last one laid, its run carried on
		const last = spinLaid[spinLaid.length - 1];
		if (last && spinOn()) {
			const barS = barSeconds(), d = s.drift!;
			const key = (b: number) => barChordKey(d.chords, d.length, b, d);
			for (let bar = last.bar + 1, at = last.time + barS; at < t + fade; bar++, at += barS) {
				const run = spinRun(driftBarOf(bar), (b) => spinStarts(d.spinLength, b, key, d.length, true));
				driftParticle.spinBar(at, spinBarEnvelopes(d.spinShape, run.bars, driftBarOf(bar) - run.start, barS, GRAIN_RATE));
			}
		}
		spinLaid = [];
		driftBarCount = -1;
		driftBarNow.value = -1;
	}

	/** A bar's chord now, while stopped (a plate or a bar clicked): it fades in quickly, holds a
	 * moment and fades out */
	async function previewDriftBar(bar: number) {
		const d = s.drift;
		if (!d || isPlaying.value) return;
		await wake();
		const t = audioCtx.currentTime + 0.01;
		releaseDriftPreview(t);
		const pitches = barPitches(d.chords, d.length, bar, s.driftPlateHz?.value ?? [], d.voicing, d.octave, d);
		if (!pitches.length || d.muted) return;
		const fades = driftFades(d, barSeconds());
		const attack = Math.min(0.4, fades.attackS);
		const hold = 1.2, release = Math.min(1.5, fades.releaseS);
		driftParticle.stopSpin(t);
		spinFrom(t, attack + hold + release);
		driftPreviewNotes = pitches.map((freq) => {
			const n = driftNote(d, freq, t, attack);
			n.release(t + attack + hold, release);
			return n;
		});
		// A guitar: strummed as it plays, for as long, then put down
		if (wall) {
			const stepS = barSeconds() / stepLength.value;
			for (let i = 0; i * stepS < attack + hold; i++) wall.step({ time: t + i * stepS, stepS, swing: swing.value, bar: Math.floor(i / stepLength.value), step: i % stepLength.value, steps: stepLength.value });
			putDown();
		}
		noteStarted();
		if (s.tape.enabled.value) holdTapeNoise(t, t + attack + hold + release);
	}

	// Drift's Motion (the plan's item 19, src/audio/driftMotion.ts): while playing, the X/Y pad's
	// point moves by itself. Two points a step, scheduled with the steps (about 100 ms ahead, so
	// a turn of the pad or the knobs is followed within that), joined by straight lines: the
	// filter's offset on its detune (the knob stays on its frequency), the spread's on a signal
	// every voice follows. From Play's bar 1, as the LFO; Swell from the last bar that started a
	// note. Stop: back to the pad's point over the notes' fade. At rest it doesn't move.
	const driftSpreadMod = audioCtx.createConstantSource();
	driftSpreadMod.offset.value = 0;
	driftSpreadMod.start();
	let motionChordBar: number | null = null;
	let motionFirst = true;
	let motionIdle = true; // the last point moved nothing
	let spreadMoves = false; // the notes follow driftSpreadMod only then (drift.ts, follow())
	// The points scheduled lately, for the pad's drawing (driftMotionNow())
	let motionPoints: { t: number; x: number; y: number }[] = [];
	let motionEnd = 0; // after Stop: when the dot is back at its point

	function motionPoint(t: number, bars: number) {
		const d = s.drift;
		if (!d) return;
		const base = { x: padX(d.cutoff), y: d.spread };
		const at = motionAt(base, driftMotion(d), bars, motionChordBar == null ? null : bars - motionChordBar, d.attack);
		const p = motionParams(base, at);
		// At rest (Depth 0, or nothing to move) nothing is scheduled; the next move starts afresh
		const still = p.cents === 0 && p.spread === 0;
		if (still && motionIdle) { motionFirst = true; return; }
		motionIdle = still;
		if (still) spreadMoves = false;
		else if (p.spread !== 0 && !spreadMoves) {
			spreadMoves = true;
			for (const n of driftSounding.values()) n.follow(driftSpreadMod);
		}
		rampTo(driftFilter.detune, t, p.cents, motionFirst);
		rampTo(driftSpreadMod.offset, t, p.spread, motionFirst);
		motionFirst = false;
		motionPoints.push({ t, x: at.x, y: at.y });
		if (motionPoints.length > 32) motionPoints.shift();
	}

	// A step's points (bars since Play: `bar`, the step `step` of `len`)
	function motionStep(bar: number, step: number, len: number, time: number, stepS: number) {
		for (let j = 0; j < MOTION_POINTS_PER_STEP; j++) {
			const k = step + j / MOTION_POINTS_PER_STEP;
			motionPoint(time + (j / MOTION_POINTS_PER_STEP) * stepS, bar + k / len);
		}
	}

	function startMotion(t: number) {
		// Still gliding home from the last Stop: from the pad's point now
		const gliding = motionEnd > t;
		for (const p of [driftFilter.detune, driftSpreadMod.offset]) {
			p.cancelScheduledValues(t);
			if (gliding) p.setValueAtTime(0, t);
		}
		motionChordBar = null;
		motionFirst = true;
		motionIdle = true;
		spreadMoves = false;
		motionPoints = [];
		motionEnd = 0;
	}

	function endMotion(fade: number) {
		const last = motionPoints.at(-1);
		if (!last || motionIdle) return;
		const t = Math.max(last.t, audioCtx.currentTime) + Math.max(0.05, fade);
		driftFilter.detune.linearRampToValueAtTime(0, t);
		driftSpreadMod.offset.linearRampToValueAtTime(0, t);
		const d = s.drift;
		motionPoints.push({ t, x: d ? padX(d.cutoff) : last.x, y: d ? d.spread : last.y });
		motionEnd = t;
		motionFirst = true;
		spreadMoves = false;
	}

	/** Where Motion has the pad's dot now (pad units, 0..1 across and up), or null at rest */
	function driftMotionNow(): { x: number; y: number } | null {
		const pts = motionPoints;
		if (!pts.length) return null;
		const now = audioCtx.currentTime;
		if (!isPlaying.value && now >= motionEnd) return null;
		if (now <= pts[0].t) return { x: pts[0].x, y: pts[0].y };
		for (let i = 1; i < pts.length; i++) {
			const a = pts[i - 1], b = pts[i];
			if (now <= b.t) {
				const f = b.t > a.t ? (now - a.t) / (b.t - a.t) : 1;
				return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
			}
		}
		const z = pts[pts.length - 1];
		return { x: z.x, y: z.y };
	}

	// Drift's Pulse (the plan's item 20, src/audio/driftPulse.ts): a gate on Drift's level, or
	// Duck at the Drums machine's slot 1 hits, its events added with each step as it's built,
	// as the notes are; Off (or Depth 0) back to full. Stop: back to full at once (the notes
	// are fading anyway). At rest it's at full, so previews are whole.
	// Duck dips the reverb's return too (item 39: every machine's reverb, so its tail doesn't fill
	// the dip), while Drift is heard and holds a chord, as exported.
	let pulseLast = { t: 0, v: 1 }, revDuckLast = { t: 0, v: 1 };
	function pulseStep(step: number, len: number, time: number, stepS: number) {
		const d = s.drift;
		if (!d) return;
		// Slot 1's steps, heard or not: a muted kick still pumps the pad (a "ghost kick"); with
		// none on, every beat
		const hits = d.pulseMode === 'duck' ? duckHits(s.drums?.rows[0], false, len, Math.max(0, barCount - 1)) : undefined;
		const events = pulseStepEvents(d.pulseMode, d.pulseDepth, step, len, stepS, swing.value, hits);
		if (events.length) pulseLast = applyPulse(driftPulse.gain, time, events, pulseLast);
		else if (d.pulseMode === 'off' || d.pulseDepth <= 0) pulseLast = releasePulse(driftPulse.gain, time, pulseLast);
		const duckRev = d.pulseMode === 'duck' && d.pulseDepth > 0 && machineHeard('drift') && driftHasNotes(d.chords, d.length);
		if (duckRev && events.length) revDuckLast = applyPulse(reverbReturn.gain, time, events, revDuckLast);
		else if (!duckRev) revDuckLast = releasePulse(reverbReturn.gain, time, revDuckLast);
	}
	// Pump: the dip of a kick on this step (Drums' slot 1, heard or not)
	let pumpLast = 0;
	function pumpStep(step: number, len: number, time: number, stepS: number) {
		const p = s.pump && { enabled: s.pump.enabled.value, amount: s.pump.amount.value };
		if (!p || !pumps(p)) return;
		pumpLast = layPump(pump.wake(), time, pumpEvents(p, step, len, stepS, swing.value,
			pumpHits(s.drums?.rows[0], len, Math.max(0, barCount - 1))), pumpLast);
	}
	function resetPump(t: number) {
		const move = pump.move;
		if (!move) return;
		if (typeof move.cancelAndHoldAtTime === 'function') move.cancelAndHoldAtTime(t);
		else { move.cancelScheduledValues(t); move.setValueAtTime(move.value, t); }
		move.linearRampToValueAtTime(0, t + 0.01);
		pumpLast = t + 0.01;
	}
	/** A gain a gate or dip may have down back to full from `t`, in 10 ms (no click) */
	function backToFull(g: AudioParam, last: { t: number; v: number }, t: number): { t: number; v: number } {
		if (last.v === 1 && last.t <= t) { g.cancelScheduledValues(t); g.setValueAtTime(1, t); return { t, v: 1 }; }
		if (typeof g.cancelAndHoldAtTime === 'function') g.cancelAndHoldAtTime(t);
		else { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); }
		g.linearRampToValueAtTime(1, t + 0.01);
		return { t: t + 0.01, v: 1 };
	}
	function resetPulse(t: number) {
		pulseLast = backToFull(driftPulse.gain, pulseLast, t);
		revDuckLast = backToFull(reverbReturn.gain, revDuckLast, t);
		resetPump(t);
	}

	// Drift voice END

	// Chop START
	// The rail's Chop row (the plan's item 65, src/audio/chop.ts): three choppers, one plan. It
	// cuts only while playing (it's in time with the bars): then each chopper's heads are fed and
	// its chopped sound (`wet`, Depth of it) comes up, and each bar's plan is laid as the bar's
	// first step is built (sequencer clock, below), its bars counted from Play. Stopped, or Chop
	// off, the wet goes down (the sound as it comes takes over) and a moment later the heads are
	// put back and no longer fed. A change to Cut, Fill or Every is heard from the next bar.
	const choppers = [chopMain, chopNoise, chopDrift];
	let chopping = false;
	let chopHeads = restingHeads();
	let chopRestTimer: ReturnType<typeof setTimeout> | null = null;
	const chopWanted = () => isPlaying.value && chopActive(s.chop);
	function applyChop() {
		const t = audioCtx.currentTime;
		if (chopWanted()) {
			if (!chopping) {
				if (chopRestTimer) { clearTimeout(chopRestTimer); chopRestTimer = null; }
				for (const c of choppers) { wakeChopper(c); restChopper(c, t); }
				chopHeads = restingHeads();
				chopping = true;
			}
			for (const c of choppers) setChopperDepth(c, s.chop!.depth, t, 0.005);
		} else if (chopping) {
			chopping = false;
			for (const c of choppers) setChopperDepth(c, 0, t, 0.005);
			chopRestTimer = setTimeout(() => {
				chopRestTimer = null;
				if (chopping) return;
				for (const c of choppers) { restChopper(c, audioCtx.currentTime); sleepChopper(c); }
			}, 80);
		}
	}
	watch(() => [chopActive(s.chop), s.chop?.depth], applyChop);
	/** A bar's plan, as its first step is built */
	function chopBar(bar: number, t0: number, stepS: number) {
		if (!chopping || !s.chop) return;
		const plan = chopBarPlan(chopMoves(s.chop, s.chopSong?.() ?? null), { t0, stepS, swing: swing.value, steps: stepLength.value, bar }, chopHeads);
		for (const c of choppers) layChopPlan(c, plan);
	}
	// Chop END

	// Ambient sounds START
	// Rain, waves, coyotes, a train... (the plan's items 82 and 118, src/audio/ambience.ts): those on
	// in the pattern playing, faded in and out at its bar lines, straight to masterGain: round every
	// pedal and Chop, silent while an instrument is soloed. One that's off isn't in the graph. They
	// start with Play and stop with it; switched on while stopped, one is heard for two seconds.
	const ambientOut = audioCtx.createGain();
	const ambientLevel = () => (s.mix && anySolo(s.mix.solo) ? 0 : ambienceGain(s.ambience?.level ?? 0));
	ambientOut.gain.value = ambientLevel();
	ambientOut.connect(masterGain);
	watch(ambientLevel, (g) => { ambientOut.gain.setTargetAtTime(g, audioCtx.currentTime, 0.02); });
	const ambient = new Map<AmbientSound, AmbientVoice>();
	// Near-Far and Breathe (item 94), before the Level
	const ambientDistance = () => s.ambience?.distance ?? 0;
	const ambientBus = createAmbientBus(audioCtx, ambientOut, ambientDistance());
	watch(ambientDistance, (d) => {
		ambientBus.spread(d, audioCtx.currentTime);
		for (const v of [...ambient.values(), ...(tasted ? [tasted.voice] : [])]) v.place(d, audioCtx.currentTime);
	});
	let breathed: BreathState = null;
	const ambientVoice = (id: AmbientSound, b: AmbientLoop, t: number, fade?: number) => startAmbient(audioCtx, id, b, ambientBus.breath, t,
		{ gain: ambientGain(id, s.ambience?.even !== false), fade, distance: ambientDistance() });
	/** From t, the pattern's sounds: those new to it come in, those it hasn't go out */
	function applyAmbient(t: number, fade?: number) {
		const want = isPlaying.value ? s.ambientSounds?.() ?? [] : [];
		for (const [id, v] of ambient) if (!want.includes(id)) { stopAmbient(v, t, fade); ambient.delete(id); }
		for (const id of want) {
			if (ambient.has(id)) continue;
			const b = ambientNow(id);
			if (b) ambient.set(id, ambientVoice(id, b, t));
			// not made yet (its first time): it joins as soon as it is, if it's still wanted
			else loadAmbient(id).then((made) => { if (made && isPlaying.value) applyAmbient(audioCtx.currentTime); });
		}
	}
	// A key pressed while playing: now (a slot switched at the bar line has been seen to by then)
	watch(() => (s.ambientSounds?.() ?? []).join(), () => { if (isPlaying.value) applyAmbient(when()); });
	// (a song from before the sounds were evened opened while playing, or the other way round)
	watch(() => s.ambience?.even !== false, () => {
		for (const v of ambient.values()) stopAmbient(v, audioCtx.currentTime);
		ambient.clear();
		applyAmbient(audioCtx.currentTime);
	});

	let tasted: { voice: AmbientVoice; timer: ReturnType<typeof setTimeout> } | null = null;
	function endTaste(fade: number) {
		if (!tasted) return;
		clearTimeout(tasted.timer);
		stopAmbient(tasted.voice, audioCtx.currentTime, fade);
		tasted = null;
	}
	/** Switched on while stopped: two seconds of it, so its key isn't silent; null: none, now */
	async function hearAmbient(id: AmbientSound | null) {
		endTaste(0.15);
		if (!id || isPlaying.value) return;
		const [b] = await Promise.all([loadAmbient(id), wake()]);
		if (!b || isPlaying.value || !s.ambientSounds?.().includes(id)) return;
		endTaste(0.15);
		// (as loud as it is: nothing breathes while stopped)
		ambientBus.breath.gain.cancelScheduledValues(audioCtx.currentTime);
		ambientBus.breath.gain.setValueAtTime(1, audioCtx.currentTime);
		const voice = ambientVoice(id, b, audioCtx.currentTime, 0.2), stepS = 60 / tempo.value / 4;
		tasted = { voice, timer: setTimeout(() => endTaste(0.8), 2000) };
		if (voice.wheel) for (let i = 0; i * stepS < 2.8; i++) voice.wheel(Math.floor(i / 16), i % 16, audioCtx.currentTime + i * stepS, tempo.value);
	}
	// Ambient sounds END

	// Sequencer clock START

	// Every tick schedules the steps that start within the next SCHEDULE_AHEAD_S seconds. The
	// ticker runs in a Web Worker (see ticker.ts) so playback keeps going in background tabs.
	const SCHEDULE_AHEAD_S = 0.1;
	// Play's first bar starts this far ahead of the audio clock: started at "now", its first
	// notes reached the audio thread a block or two after their time, so they sounded late
	// (5.3 ms, two 128-sample blocks at 48 kHz, now and then) with their attack partly gone, and
	// a take's first bar was that much shorter than the next (PR 158 found it)
	const PLAY_LEAD_S = 0.05;
	const sequencerTicker = createTicker(schedule, 25);

	let startTime = 0;
	let stepIndex = 0;
	let barCount = 0; // bars started since Play, for the LFO's restarts
	// A Synth step's Slide (accent.ts): the step it slides into (counted from Play) and the note
	// it slides from, its last hit's; the patterns as they are when each step is built, so a
	// slot switched at the bar line slides from the bar that played
	let slideInto: { at: number; hz: number } | null = null;

	// The hidden ?perf readout (src/lib/perf.ts, item 74): how the scheduler keeps up, on a slow device
	const perf = typeof location !== 'undefined' && perfWanted(location.search) ? createPerfStats() : null;

	function hardStopSequencer() {
		sequencerTicker.stop();
		perf?.stop();
		stopDrift();
		endRing(audioCtx.currentTime + 0.02);
		openRevAtRest(); // REV: the gate for a note with no next hit
		if (swelling) crashing?.cut(audioCtx.currentTime); // Backwards: it stops with the song
		stopSweep(audioCtx.currentTime);
		swelling = false;
		isPlaying.value = false;
		currentStep.value = -1;
		stepIndex = 0;
		startTime = audioCtx.currentTime;
		applyChop(); // Chop: the sound as it comes
		applyAmbient(startTime, AMBIENCE_STOP_S);
		breathed = null;
	}

	// Where the bar is now, in steps from its start (2.5: halfway through the third step), or
	// null while stopped: the Melody Maker's playhead. `leadS` looks that far ahead of the
	// audio clock; the pads light when their step is scheduled, up to SCHEDULE_AHEAD_S early.
	function barPosition(leadS = 0): number | null {
		if (!isPlaying.value) return null;
		const stepDuration = 60 / tempo.value / 4;
		const len = stepLength.value;
		const pos = stepIndex - (startTime - (audioCtx.currentTime + leadS)) / stepDuration;
		return ((pos % len) + len) % len;
	}

	function schedule() {
		const now = audioCtx.currentTime;
		const stepDuration = 60 / tempo.value / 4;
		perf?.tick(performance.now());

		// If the clock fell more than a step behind (computer asleep, page busy), don't play
		// every missed step at once: skip to the next step that is still ahead, keeping the
		// pattern position where it would have been.
		if (startTime < now - stepDuration) {
			const missed = Math.ceil((now - startTime) / stepDuration);
			perf?.skip(missed);
			startTime += missed * stepDuration;
			barCount += Math.floor((stepIndex + missed) / stepLength.value);
			stepIndex = (stepIndex + missed) % stepLength.value;
		}

		while (startTime < now + SCHEDULE_AHEAD_S) {
			perf?.step(startTime - now);
			if (stepIndex === 0) {
				// What the bar line brings sounds from the bar (item 73: `when()`), the watchers
				// it sets off running once this tick is over; then changes are now again
				const bar = startTime;
				barChange = bar;
				s.onBarStart?.(startTime);
				queueMicrotask(() => { if (barChange === bar) barChange = 0; });
				// The LFO starts its cycle on bar 1 and again on each bar line where a cycle
				// begins (every 4 bars for a 4-bar rate, every bar for 1/8), so it moves with
				// the pattern (and comes back into step after a tempo change)
				if (barCount % lfoAlignBars(lfoDivision.value) === 0) restartLfoAt(startTime);
				// Drift: this bar's chord (its bars counted from Play, across the chain)
				driftBar(barCount, startTime);
				// Chop: this bar's cuts and its fill
				chopBar(barCount, startTime, stepDuration);
				// The pattern's ambient sounds (item 82)
				applyAmbient(startTime);
				// The song's crash (item 79), where the chain's bar starts with it
				crashBar(startTime);
				sweepBarNow(startTime, stepLength.value * stepDuration);
				barCount++;
			}
			// The song's crash backwards, into the next bar (item 104)
			crashStep(startTime, stepDuration, startTime + (stepLength.value - stepIndex) * stepDuration);
			// Drift's guitar: this step's strum
			wall?.step({ time: startTime, stepS: stepDuration, swing: swing.value, bar: barCount - 1, step: stepIndex, steps: stepLength.value });
			// Drift's Motion: this step's points; its Pulse: this step's gate or dip
			motionStep(barCount - 1, stepIndex, stepLength.value, startTime, stepDuration);
			pulseStep(stepIndex, stepLength.value, startTime, stepDuration);
			pumpStep(stepIndex, stepLength.value, startTime, stepDuration);
			// The ambient sounds' Breathe (item 94), whether one is on or not, so one that comes in is in time
			breathed = breatheStep(ambientBus.breath.gain, s.ambience?.breathe ?? 0, stepIndex, stepLength.value, startTime, stepDuration, breathed);
			ambient.get('train')?.wheel?.(barCount - 1, stepIndex, startTime + (stepIndex % 2 === 1 ? stepDuration * swing.value : 0), tempo.value);
			// REV with Next hit: a hit on this step, any machine's, swells until the next one
			revForStep(stepIndex, startTime + (stepIndex % 2 === 1 ? stepDuration * swing.value : 0));

			// Feel (item 87, feel.ts): each step a touch late or early, louder or softer, as the export has it
			const feel = s.transport.feel?.value ?? 0;

			lanes.value.forEach(inst => {
				// A step's Every (item 75): the bars it plays in, counted from Play across the chain
				if (machineHeard('rhythm') && inst.steps[stepIndex] && everyPlays(inst.every?.[stepIndex], barCount - 1)) {
					const vel = inst.velocities[stepIndex] ?? 1;
					const chanVol = inst.channelVolume ?? 1;
					const amp = Math.min(1, chanVol * vel);

					const pitch = inst.pitches?.[stepIndex] || 220;
					const safeDecay = (isFinite(synthDecay.value) && synthDecay.value > 0) ? synthDecay.value : 0.1;

					// Swing delays every second step (2, 4, 6, ... counting from 1)
					const isEvenStep = stepIndex % 2 === 1;
					const swingOffset = isEvenStep ? stepDuration * swing.value : 0;
					const t = startTime + swingOffset;

					if (inst.type === 'synth') {
						const wf = (inst.waveforms?.[stepIndex] ?? selectedWaveform.value) as PadWave;
						const padNoiseOn = noiseMask.value?.[stepIndex] ?? true;

						// One note, or a ratchet's 2–4 quick hits within the step (ratchet.ts).
						// The noise mask makes noise per step.
						const span = stepSpan(stepIndex, stepLength.value, stepDuration, swing.value);
						// Up or Down repeats step through the key's chord (ratchetPitches)
						const hitHz = ratchetPitches(pitch, inst.ratchets?.[stepIndex], inst.repeatNotes?.[stepIndex], s.pattern.repeatChord.value);
						// Accent: every hit of the step; Slide: the first hit glides from the step before's last
						const at = (barCount - 1) * stepLength.value + stepIndex;
						const slideFromHz = slideInto && slideInto.at === at ? slideInto.hz : null;
						const accent = !!inst.accents?.[stepIndex];
						const felt = feltSynth(feel, barCount - 1, stepIndex, stepDuration);
						ratchetHits(t + felt.late, span, inst.ratchets?.[stepIndex]).forEach((hit, k) => {
							playSynthNote(hitHz[k] ?? pitch, amp * felt.gain, safeDecay, hit.time, wf, {
								addNoise: padNoiseOn, vel, maxDuration: hit.maxDuration, accent, slideFromHz: k === 0 ? slideFromHz : null, tone: felt.tone,
							});
						});
						slideInto = inst.slides?.[stepIndex] ? { at: at + 1, hz: hitHz[hitHz.length - 1] ?? pitch } : null;

					}
				}
			});

			// The Bass machine: the note that starts on this step, if any (a tied or slid step
			// is part of the note before it); a step's Every (item 75) leaves some bars out
			const bl = s.bass?.lane;
			if (bl && machineHeard('bass') && bl.steps[stepIndex]) {
				const hit = bassBarPlan(bl, stepLength.value, barCount - 1)[stepIndex];
				if (hit && hit.vel > 0) {
					const t = startTime + (stepIndex % 2 === 1 ? stepDuration * swing.value : 0);
					const kick = !!s.drums && machineHeard('drums') && !s.drums.slots[0]?.muted && kickPlays(s.drums.rows[0], stepIndex, barCount - 1);
					playBass(bassNoteFromHit(hit, t, stepDuration, swing.value, bl.level, feltBass(feel, barCount - 1, stepIndex, stepDuration, kick), (barCount - 1) * stepLength.value));
				}
			}

			// The Drums machine: each slot whose row has this step on and plays it this bar (its
			// Every, Chance and Ghost: item 34), its repeats spread over the step
			const dr = s.drums;
			if (dr && machineHeard('drums')) {
				const t = startTime + (stepIndex % 2 === 1 ? stepDuration * swing.value : 0);
				const span = stepSpan(stepIndex, stepLength.value, stepDuration, swing.value);
				const kinds = dr.slots.map((sl, k) => feelKind(sl.sound, k));
				const played = drummerStep(barCount - 1, stepIndex, startTime, stepDuration);
				dr.rows.forEach((row, slot) => {
					if (dr.slots[slot]?.muted || (played && drummerPart(slot) != null)) return;
					const hits = drumStepHits(row, stepIndex, slot, barCount - 1, t, span).map((h) => ({ ...h, slot, step: stepIndex }));
					for (const h of feltDrums(hits, dr.rows, { amount: feel, kinds }, { bar: barCount - 1, n: stepLength.value, stepS: stepDuration })) playDrum(slot, h.time, h.vel, h);
				});
			}

			currentStep.value = stepIndex;
			stepIndex = (stepIndex + 1) % stepLength.value;
			startTime += stepDuration;
		}
	}

	async function togglePlay() {
		if (isPlaying.value) {
			// STOP
			hardStopSequencer();
			return;
		} else {
			// START
			// 'suspended', or 'interrupted' (Safari, after a call or the screen locking)
			await wake();
			startLfoIfNeeded();
			startTime = audioCtx.currentTime + PLAY_LEAD_S;
			startMotion(startTime);
			resetPulse(startTime);
			driftParticle.start(startTime); // the grains from their start at bar 1, as exported
			driftParticle.stopSpin(startTime); // a preview's or the last Stop's drops
			spinLaid = [];
			stepIndex = 0;
			barCount = 0;
			slideInto = null;
			driftFollowed.clear();
			drummer?.reset();
			if (drummerState.value === 'failed') loadDrummer(); // (asked for again)
			isPlaying.value = true;
			applyChop(); // Chop: from bar 1
			endTaste(0.15);
			schedule();
			sequencerTicker.start();
		}
	}

	// Sequencer clock END

	// The screen off START
	// On a phone or tablet, a page left playing when the screen turns off (or the app is put away)
	// stops, and its audio rests (item 74, note 2: on a Pixel, the sound came back broken after the
	// screen slept mid-song). The browser slows a hidden page's timers and may take the audio
	// device away, so the scheduler falls behind and the context comes back garbled. So: Stop, as
	// the Play key does, and suspend the context; back on screen it runs again (a take that was
	// recording finishes its tail), and Play starts the song cleanly. On a computer (a mouse, a
	// fine pointer) a hidden tab plays on, as music does in the background.
	const touchScreen = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
	let slept = false; // suspended here, so woken when the page shows again
	function onVisibility() {
		if (document.visibilityState === 'hidden') {
			if (!touchScreen()) return;
			if (isPlaying.value) hardStopSequencer();
			if (audioCtx.state === 'running') {
				slept = true;
				audioCtx.suspend().catch(() => { });
			}
		} else if (slept) {
			slept = false;
			wake();
		}
	}
	document.addEventListener('visibilitychange', onVisibility);
	// The screen off END

	onBeforeUnmount(() => {
		document.removeEventListener('visibilitychange', onVisibility);
		hardStopSequencer();
		stopLfo();
		sequencerTicker.dispose();
	});

	return {
		audioCtx,
		analyser,
		fineAnalyser,
		stereoScope,
		output,
		outputDelay,
		isPlaying,
		currentStep,
		playSynthNote,
		playBassNow,
		playDrumNow,
		playDrumSound,
		playCrashNow,
		playSweepNow,
		drummerState,
		playSampleNow,
		previewDriftBar,
		hearAmbient,
		driftBarNow,
		driftMotionNow,
		machineLevel,
		startLfoIfNeeded,
		lfoNow,
		soundingRecently,
		barPosition,
		togglePlay,
		hardStopSequencer,
		perf,
	};
}
