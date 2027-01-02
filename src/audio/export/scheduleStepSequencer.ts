// src/audio/export/scheduleStepSequencer.ts
// Pure offline scheduler for the Step Sequencer synth.
// Rebuilds the live effects graph inside any BaseAudioContext; its notes are built by
// note.ts, as the live engine's are.
//
// For the Export audio dialog (src/audio/export/exportFiles.ts) it plays the pattern `bars`
// times, can render one part of the mix on its own (`part`: the dry sound, the delay's echoes,
// the reverb, the noise layer, or the tape pedal's own noise, which add up to the mix), and
// makes its random numbers (noise, the pitch envelope's random mode, the tape's hiss) from
// `seed`, so every part of one export plays the same noise and the same random sweeps.
//
// It builds the effects at once; the notes, and what moves the effects bar by bar, are for the caller
// to build a bar at a time, in order (`Playback`, item 86). A note that waits for its time costs the
// render something at every moment before it: a whole song's, all built first, took longer to render
// than the song lasts. And a gain with nothing still to come rests, at 0 as silence, so the pedals
// behind it (a reverb is most of what a render costs) rest too while no bar plays through them.

import { playNote, type NoteWiring, type VoiceSettings } from "../note";
import { generateReverbIR } from "../reverb/generateIr";
import { DEFAULT_SWELL, isSwell, nextHitGaps, pedalHitSteps, revIrSeconds, revKey, reverseIrChannels, stepTime, swellSeconds } from "../reverb/reverse";
import { ratchetHits, ratchetPitches, stepSpan } from "../ratchet";
import { slideFromHz } from "../accent";
import { LFO_SLOWEST_HZ } from "../synthHelpers";
import { createCrusher } from "../crusher";
import { createPingPong } from "../pingPong";
import { createTape, tapeSettings, type Tape, type TapeMode } from "../tape";
import { sampleBuffer, type SampleData } from "../sample";
import { bassNotesForBar, playBassNote, type BassPattern, type BassSounding, type BassVoice } from "../bass";
import { createDrummer, drummerBar, type DrummerPlay } from '../drummer';
import type { DrummerTakes } from '../drummerKit';
import { sweepBar } from '../sweep';
import type { SongSweep } from '../../lib/machines/sweep';
import { drummerPart, type SoloBar } from '../../lib/machines/drummer';
import { DRUMS_LEVEL_DEFAULT } from '../../lib/machines/drums';
import { crashBuffer, CRASH_LEVEL, playBackwards, type SongCrash } from '../crash';
import { DRUM_SLOTS, drumHitsForBar, everyPlays, everyUsed, playDrumHit, type DrumRow, type DrumSounding } from "../drums";
import { feltBass, feltDrums, feltSynth, kickPlays, type FeelKind } from "../feel";
import { soundBuffer } from "../drumKit";
import { barChordKey, createDriftFilter, createParticleGate, driftNoteRuns, GRAIN_RATE, playDriftNote, type DriftVoice } from "../drift";
import { createWall, driftFades, isWall, RING_ALONE_S } from "../guitar";
import { spinBarEnvelopes, spinRun, spinStarts } from "../driftSpin";
import { motionAt, motionOn, motionParams, MOTION_POINTS_PER_STEP, padX, rampTo, type DriftMotion } from "../driftMotion";
import { createPump, layPump, pumpEvents, pumpHits, pumps, type Pump } from "../pump";
import { applyPulse, duckHits, pulseOn, pulseStepEvents, releasePulse, type PulseMode } from "../driftPulse";
import { seededRandom } from "../../lib/random";
import { AMBIENCE_FADE_S, ambienceGain, ambientSpans, breatheStep, createAmbientBus, startAmbient, stopAmbient, type AmbientLoop, type BreathState } from "../ambience";
import { ambientGain, type AmbientSound } from "../../lib/machines/ambience";
import { chopBarPlan, createChopper, layChopPlan, restingHeads, setChopperDepth, wakeChopper } from "../chop";
import { chopMoves, type ChopCut, type ChopEvery, type ChopFill, type ChopSongBar } from "../../lib/machines/chop";
import type { MachineId } from "../../lib/machines/mix";
import type { SoundMix } from "../../lib/machines/ownSound";

export type StepPattern = {
	active: boolean[];
	velocities: number[];        // 0..1
	pitches: number[];           // Hz
	waveforms: string[]; // per-step wave (waves.ts)
	ratchets?: number[]; // per step: 1 hit, or 2–4 quick hits (ratchet.ts)
	repeatNotes?: string[]; // per step: what the hits play, 'same' | 'up' | 'down' (ratchet.ts)
	repeatChord?: number[]; // the key's chord, pitch classes, which Up/Down step through
	noise?: boolean[]; // per step: may it add noise? (a chain's bar, its slot's; missing: synth.noise.mask)
	accents?: boolean[]; // per step: a harder hit (accent.ts, the plan's item 42)
	slides?: boolean[]; // per step: the next hit glides from this step's note (accent.ts)
	every?: string[]; // per step: which bars it plays in, as a Drums step's Every (drums.ts; missing: every bar)
};

/** The pattern bar `bar` plays: the chain's, or the one pattern */
export function patternForBar(state: Pick<StepSequencerState, 'pattern' | 'barPatterns'>, bar: number): StepPattern {
	const list = state.barPatterns;
	return list && list.length ? list[bar % list.length] : state.pattern;
}

export type StepSequencerState = {
	bpm: number;
	stepsCount: 16 | 32;
	swing: number;                // 0..0.5
	feel?: number;                // 0 (Tight) to 1 (Loose): feel.ts, item 87 (missing: Tight)
	masterVolume: number;         // 0..1
	channelVolume: number;        // 0..1

	pattern: StepPattern;
	// A seamless loop (the Export dialog's Loop): bar 0 follows the last bar, so a Synth step's
	// Slide on the last step glides into bar 0's first (accent.ts)
	loop?: boolean;
	// The chain (PR 111): one pattern per bar, bar b playing barPatterns[b % length]; without
	// it every bar plays `pattern`
	barPatterns?: StepPattern[];

	// The synth's voice, as note.ts plays it (the Rhythm machine's: rhythmVoice() in
	// src/lib/machines/rhythm.ts), with the noise mask and the recording
	synth: VoiceSettings & {
		noise: VoiceSettings['noise'] & { mask: boolean[] }; // per step: may it add noise?
		sample?: SampleData | null; // the recorded sound, the 'sample' wave (sample.ts; missing: none)
	};

	// The Bass machine (src/audio/bass.ts; missing: none): its voice, level, and pattern, or one
	// per bar with the chain (as barPatterns). Not in a one-shot.
	// `pedals`: how much of it goes through the pedals (missing: all)
	bass?: { voice: BassVoice; level: number; pedals?: number; pattern: BassPattern; barPatterns?: BassPattern[] };
	// The Drums machine (src/audio/drums.ts; missing: none): each slot's recording and settings,
	// the machine's level and Pedals, and its rows, or one set per bar with the chain (as
	// barPatterns). Not in a one-shot.
	drums?: {
		// `note`: its sound's General MIDI note, for the MIDI file (drumNote()); `snap`: its Snap
		// (drums.ts, the plan's item 68; missing: off); `feel`: what its sound is to Feel (feelKind())
		slots: { data: SampleData | null; tune: number; decay: number; level: number; muted: boolean; note?: number; snap?: boolean; feel?: FeelKind }[];
		level: number; pedals?: number; rows: DrumRow[]; barRows?: DrumRow[][];
		// The song's crash (items 79 and 104, crash.ts): the kit's Sizzle, which crash it makes, and
		// each bar's mark (bar b: bars[b % length]), the bar that starts with it (missing: none)
		crash?: SongCrash & { data: SampleData | null; bars: boolean[] };
		// The drummer (item 106, drummer.ts), where it plays three of the rows in the slots' place: how, its
		// kit, and with the chain which bar of its part each bar is (missing: a loop); `solos`: each bar's of a
		// drum solo (item 113; bar b: solos[b % length]; missing: none)
		drummer?: DrummerPlay & { takes?: DrummerTakes | null; phrases?: number[]; solos?: (SoloBar | null)[] };
		// The song's sweep (item 106, sweep.ts), with the chain: each bar, how many bars off the next marked
		// cell is (0: none near) and whether it's one's first
		sweep?: SongSweep & { song: { ahead: number; lands: boolean }[] };
	};
	// The Drift machine (src/audio/drift.ts; missing: none): its voice, level, Pedals (its reverb
	// send), and chords (a bar's plates, repeating every `length` bars, counted from the first
	// bar across the chain), each plate's pitch. `loop`: the bars repeat (a seamless loop), so a
	// plate held at the end and at the start carries on round. Not in a one-shot.
	// `duck`: the Drums machine's slot 1 row, one per bar (bar b plays duck[b % length]; Pulse's
	// Duck follows it, heard or not). `pulses`: Pulse per bar, each pattern's own with the chain
	// (the plan's item 40; bar b plays pulses[b % length]; missing: the voice's, every bar)
	drift?: { voice: DriftVoice; level: number; pedals: number; length: number; chords: boolean[][]; plateHz: number[]; loop?: boolean;
		duck?: DrumRow[]; pulses?: { mode: PulseMode; depth: number }[];
		// Strike and Lift per bar (the plan's item 43; missing: none)
		strikes?: boolean[]; lifts?: boolean[] };
	// The Rhythm machine's Pedals (missing: all of it through the pedals)
	rhythmPedals?: number;
	// Pump's kicks (the plan's item 105, src/audio/pump.ts; the pedal itself is in `fx`): Drums' slot 1's row, or
	// one per bar with the chain, heard or not (missing: nothing pumps)
	kicks?: DrumRow[];
	// The machines whose FX is off (the rail's FX cap, the plan's item 12): dry, round every
	// pedal, the lo-fi one too (missing: none)
	dryMachines?: Partial<Record<'rhythm' | 'bass' | 'drums' | 'drift', boolean>>;
	// Chop (the plan's item 65, src/audio/chop.ts): only while it changes the sound (missing: off)
	chop?: { cut: ChopCut; fill: ChopFill; every: ChopEvery; depth: number };
	// Chop in the song (item 75): with the chain, each bar's (slots.ts, chopSongBars): Chop there or
	// not, a change after it; missing: Chop in every bar, and At change with no fill
	chopSong?: ChopSongBar[];
	// Ambient sounds (the plan's item 82, src/audio/ambience.ts): their knobs, those on in the pattern,
	// or each bar's with the chain (bar b: bars[b % length]), and their loops, made by exportFiles.ts
	// before it renders. Not in a one-shot, nor in a machine's stem: a part of the mix of their own
	// (missing: none)
	ambience?: { level: number; even: boolean; distance?: number; breathe?: number; sounds: AmbientSound[]; bars?: AmbientSound[][]; loops?: Map<AmbientSound, AmbientLoop> };
	// Each bar's pedals and mix (the plan's item 73, ownSound.ts): with the chain, each cell's
	// pattern's own or the song's; bar b plays barSounds[b % length], its tails ringing on in its
	// own pedals (missing: the song's, `fx` and the machines' levels, Pedals and FX, every bar)
	barSounds?: { fx: StepSequencerState['fx']; mix: SoundMix }[];
	// One machine only (a machine's stem, PR 116): the others' notes aren't played (missing: all)
	machine?: 'rhythm' | 'bass' | 'drums' | 'drift';

	fx: {
		delay: {
			enabled: boolean;
			sync: boolean;
			time: number;
			feedback: number;
			mix: number;
			toneEnabled: boolean;
			toneHz: number;
			toneType: "lowpass" | "highpass" | "allpass";
			pingPong?: boolean; // echoes alternate left and right (missing: off)
		};
		drive: {
			enabled: boolean;
			type: "overdrive" | string;
			amount: number;   // 0..1
			tone: number;     // Hz
			mix: number;      // 0..1
			crush?: boolean;  // bit crusher in the driven path (missing: off); load it first (loadCrusher)
		};
		reverb: {
			enabled: boolean;
			mix: number;      // 0..1
			decay: number;    // seconds
			tone: number;     // 0..1 (dark→bright)
			reverse?: boolean; // REV: the reverb backwards (reverb/reverse.ts; missing: off)
			swell?: string;    // REV's length: 'next' (until the next hit) or a fixed one
		};
		pump?: Pump; // everything but the drums dips on the kick (item 105, pump.ts; missing: off)
		// The tape pedal, last in the chain (tape.ts; missing: off)
		tape?: {
			enabled: boolean;
			age: number;      // 0..1
			wobble: number;   // 0..1
			mode: TapeMode;
			phone?: boolean;  // PHONE: 300 Hz–3.4 kHz in mono (missing: off)
		};
	};
	// The master switch (master.ts, the plan's item 68), on the rendered files before the output
	// limiter: exportFiles.ts applies it, not the graph (missing: off)
	master?: { enabled: boolean };

	sampleRate: number;
	tailSeconds: number;

	bars?: number;          // how many times the pattern plays (default 1)
	part?: ExportPart;      // which part of the mix to render (default 'mix')
	seed?: number;          // of its random numbers (random.ts), the same for an export's parts (missing: any)
	// The tape pedal's own noise (hiss, crackle) plays for `seconds` (default: the bars, so a
	// loop repeats without a doubled stretch of it), then fades for `fade` seconds (default 0)
	tapeNoise?: { seconds?: number; fade?: number };
	// One note with no next hit (the one-shot, the screen's hit at rest): REV's Next hit swells
	// for a beat, as for a MIDI note
	oneShot?: boolean;
};

// The mix, or one part of it: the parts add up to the mix. 'dry' is the sound with drive but
// without the delay's echoes or the reverb; the noise layer skips those effects, as live.
// With the tape pedal on, each of those is as it comes off the tape, and 'tape' is the
// tape's own noise.
// The ambient sounds ('ambience') skip the tape too.
export type ExportPart = 'mix' | 'dry' | 'delay' | 'reverb' | 'noise' | 'tape' | 'ambience';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// A Drift note held round a seamless loop's end fades out past the end, and in at the start, over this
const LOOP_SEAM_S = 0.05;
// A bar's own pedals and mix (item 73) come in over this, just before the bar
const BAR_FADE_S = 0.002;
// With its tail, an export's ambient sounds fade for this long after the bars, as the tape's noise does
const AMBIENCE_TAIL_S = 1.5;

function clamp01(x: number) {
	return Math.max(0, Math.min(1, x));
}

// Noise buffers, made from `random` (the colours and their loudness are in note.ts)

type NoiseKey = "brown" | "pink" | "white" | "blue" | "violet";

function generateNoiseBuffers(ctx: BaseAudioContext, random: () => number): Record<NoiseKey, AudioBuffer> {
	const length = ctx.sampleRate * 2; // 2 seconds
	const createBuffer = () => ctx.createBuffer(1, length, ctx.sampleRate);

	const white = createBuffer();
	const wd = white.getChannelData(0);
	for (let i = 0; i < length; i++) wd[i] = random() * 2 - 1;

	// Normalize helper
	const norm = (buf: Float32Array) => {
		let m = 0;
		for (let i = 0; i < buf.length; i++) m = Math.max(m, Math.abs(buf[i]));
		if (m > 0) for (let i = 0; i < buf.length; i++) buf[i] /= m;
	};

	// Pink
	const pink = createBuffer();
	const pd = pink.getChannelData(0);
	let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
	for (let i = 0; i < length; i++) {
		const w = wd[i];
		b0 = 0.99886 * b0 + w * 0.0555179;
		b1 = 0.99332 * b1 + w * 0.0750759;
		b2 = 0.96900 * b2 + w * 0.1538520;
		b3 = 0.86650 * b3 + w * 0.3104856;
		b4 = 0.55000 * b4 + w * 0.5329522;
		b5 = -0.7616 * b5 - w * 0.0168980;
		pd[i] = b0 + b1 + b2 + b3 + b4 + b5 + (w * 0.5362);
		b6 = w * 0.115926;
	}
	norm(pd);

	// Brown
	const brown = createBuffer();
	const bd = brown.getChannelData(0);
	let lastOut = 0;
	for (let i = 0; i < length; i++) {
		const w = wd[i];
		lastOut = (lastOut + (0.02 * w)) / 1.02;
		bd[i] = lastOut * 3.5;
	}
	norm(bd);

	// Blue (+3 dB/oct)
	const blue = createBuffer();
	const bud = blue.getChannelData(0);
	let prev = 0;
	for (let i = 0; i < length; i++) {
		const x = wd[i] - prev;
		prev = wd[i];
		bud[i] = x;
	}
	norm(bud);

	// Violet (~ +6 dB/oct)
	const violet = createBuffer();
	const vd = violet.getChannelData(0);
	let prev1 = 0, prev2 = 0;
	for (let i = 0; i < length; i++) {
		const d1 = wd[i] - prev1; prev1 = wd[i];
		const d2 = d1 - prev2; prev2 = d1;
		vd[i] = d2;
	}
	norm(vd);

	return { white, pink, brown, blue, violet };
}

// Drive curve (same behavior as live generateDriveCurve)
function generateDriveCurve(type: string, amount = 0.5) {
	const samples = 1024;
	const curve = new Float32Array(samples);
	for (let i = 0; i < samples; ++i) {
		const x = (i * 2) / samples - 1;
		curve[i] = Math.tanh(x * (1 + amount * 25));
	}
	return curve;
}

// ---------------------------------------------------------------------------
// Main scheduler
// ---------------------------------------------------------------------------

/** What a render plays: its effects, built, and its notes, to build a bar at a time */
export type Playback = {
	bars: number;
	/** When bar b starts, on the context's clock (also past the last: the tail) */
	barAt: (b: number) => number;
	/** Builds bar b's notes: every bar, in order, before the render comes to it */
	playBar: (b: number) => void;
	/** Lets go of the output, so whatever is left renders at once, as silence (a cancelled export) */
	cancel: () => void;
};

export function scheduleStepSequencer(
	ctx: BaseAudioContext,
	state: StepSequencerState,
	offsetSeconds = 0
): Playback {
	const sr = Math.max(3000, Math.min(192000, state.sampleRate || ctx.sampleRate || 48000));
	// The notes' random numbers, and the tape's noise's own: the noise is made before the notes are,
	// and they're the same with the pedal on or off
	const seed = state.seed ?? Math.floor(Math.random() * 2 ** 32);
	const random = seededRandom(seed), tapeRandom = seededRandom(seed + 1);
	const bars = Math.max(1, Math.round(state.bars ?? 1));
	const t0 = ctx.currentTime + offsetSeconds;

	// Master
	const masterGain = ctx.createGain();
	masterGain.gain.setValueAtTime(clamp01(state.masterVolume), t0);
	masterGain.connect(ctx.destination);

	// The parts of the mix, each through its own gate: all open for the mix, one for a part.
	// Everything is scheduled the same either way, so a part uses the same random numbers as
	// the mix. The gates meet in `partBus`; `fullBus` gets every part whatever is rendered,
	// because the tape pedal's saturation follows the level of the whole mix (tape.ts), which
	// is what lets the parts still add up to it.
	const part = state.part ?? 'mix';
	let tapePart: GainNode | null = null; // the tape's noise, a part of its own
	const partBus = ctx.createGain();
	const fullBus = ctx.createGain();
	const gate = (name: ExportPart, to: AudioNode) => {
		const g = ctx.createGain();
		g.gain.value = part === 'mix' || part === name ? 1 : 0;
		g.connect(to);
		return g;
	};
	const partOut = (name: ExportPart) => {
		const bus = ctx.createGain();
		bus.connect(gate(name, partBus));
		bus.connect(fullBus);
		return bus;
	};
	const dryOut = partOut('dry');
	const delayOut = partOut('delay');
	const reverbOut = partOut('reverb');
	// The reverb's return (the plain reverb's and REV's), which Drift's Duck dips too (item 39), as live
	const reverbReturn = ctx.createGain();
	// Pump, as live: a gate on what each machine but the drums plays, and on what comes back from the
	// delay and the reverb, every bar's kicks (every stem's the same, so they add up)
	const barPump = (b: number) => (state.barSounds?.length ? state.barSounds[b % state.barSounds.length].fx : state.fx).pump;
	const pump = !state.oneShot && state.kicks?.length && (state.barSounds ?? [state]).some((x) => pumps(x.fx.pump)) ? createPump(ctx) : null;
	const pumped = (from: AudioNode): AudioNode => { if (!pump) return from; const g = pump.gate(); from.connect(g); return g; };
	pumped(reverbReturn).connect(reverbOut);
	const noiseOut = partOut('noise');
	// A machine whose FX is off (dryMachines): its part goes round every pedal, the lo-fi one too,
	// straight to the master as live; not into fullBus (the tape's saturation doesn't hear it, as
	// live, where it skips preMaster)
	const dryAround = gate('dry', masterGain);
	const noiseAround = gate('noise', masterGain);

	// Each bar's pedals and mix (the plan's item 73): its pattern's own, else the song's (`fx`, and
	// the machines' levels, Pedals and FX caps). Bar b plays barSounds[b % length]; without them
	// every bar plays the song's, as before.
	const barS = state.stepsCount * (60 / state.bpm / 4);
	const barAt = (b: number) => t0 + b * barS;
	// What each bar has to build
	const players: ((bar: number) => void)[] = [];
	const playback: Playback = {
		bars, barAt,
		playBar: (b) => { for (const play of players) play(b); },
		cancel: () => masterGain.disconnect(),
	};

	// Ambient sounds (item 82), as live: each from the first bar whose pattern has it to the first
	// that hasn't, straight to the master. The last bar's fade out after it: in a seamless loop, that
	// is folded onto the start, where the first bar's come in. Their stem needs nothing else.
	const amb = state.ambience;
	if (amb && !state.oneShot && !state.machine && (part === 'mix' || part === 'ambience')) {
		const out = ctx.createGain();
		out.gain.value = ambienceGain(amb.level);
		out.connect(masterGain);
		// Near-Far and Breathe (item 94), as live
		const distance = amb.distance ?? 0, bus = createAmbientBus(ctx, out, distance);
		if (amb.breathe) {
			let breathed: BreathState = null;
			players.push((b) => {
				for (let i = 0; i < state.stepsCount; i++) breathed = breatheStep(bus.breath.gain, amb.breathe!, i, state.stepsCount, barAt(b) + (i * barS) / state.stepsCount, barS / state.stepsCount, breathed);
			});
		}
		const heard = Array.from({ length: bars }, (_, b) => (amb.bars?.length ? amb.bars[b % amb.bars.length] : amb.sounds));
		for (const { sound, from, to } of ambientSpans(heard)) {
			const loop = amb.loops?.get(sound);
			if (!loop) continue;
			const voice = startAmbient(ctx, sound, loop, bus.breath, barAt(from), { gain: ambientGain(sound, amb.even), distance });
			stopAmbient(voice, barAt(to), to === bars && !state.loop ? AMBIENCE_TAIL_S : AMBIENCE_FADE_S);
			// The train's wheels, as live; round a seamless loop's end they go on while it fades, as its rumble does
			if (voice.wheel) players.push((b) => {
				if (b < from || b >= to) return;
				const more = b === bars - 1 && state.loop ? Math.ceil((AMBIENCE_FADE_S / barS) * state.stepsCount) : 0;
				for (let i = 0; i < state.stepsCount + more; i++) {
					const step = i % state.stepsCount;
					voice.wheel!(b + Math.floor(i / state.stepsCount), step, barAt(b) + ((i + (step % 2 === 1 ? clamp01(state.swing) : 0)) * barS) / state.stepsCount, state.bpm);
				}
			});
		}
	}
	if (part === 'ambience') return playback;
	if (pump) {
		const rows = state.kicks!, stepS = 60 / state.bpm / 4;
		let last = -1;
		const lay = (b: number) => {
			const bar = b % bars, p = barPump(bar);
			if (!pumps(p)) return;
			const hits = pumpHits(rows[bar % rows.length], state.stepsCount, bar), move = pump.wake();
			for (let i = 0; i < state.stepsCount; i++) last = layPump(move, barAt(b) + i * stepS, pumpEvents(p!, i, state.stepsCount, stepS, clamp01(state.swing), hits), last);
		};
		// (a seamless loop's tail is folded onto its start: the kicks go on through it)
		const more = state.loop ? Math.ceil(state.tailSeconds / barS) : 0;
		players.push((b) => { lay(b); if (b === bars - 1) for (let k = 1; k <= more; k++) lay(b + k); });
	}
	const songMix: SoundMix = {
		rhythm: { level: clamp01(state.channelVolume), pedals: clamp01(state.rhythmPedals ?? 1), fx: !state.dryMachines?.rhythm },
		bass: { level: clamp01(state.bass?.level ?? 0), pedals: clamp01(state.bass?.pedals ?? 1), fx: !state.dryMachines?.bass },
		drums: { level: clamp01(state.drums?.level ?? 0), pedals: clamp01(state.drums?.pedals ?? 1), fx: !state.dryMachines?.drums },
		drift: { level: clamp01(state.drift?.level ?? 0), pedals: clamp01(state.drift?.pedals ?? 0), fx: !state.dryMachines?.drift },
	};
	const sounds = state.barSounds?.length && !state.oneShot ? state.barSounds : null;
	const barFx = (b: number) => (sounds ? sounds[b % sounds.length].fx : state.fx);
	const barMix = (b: number): SoundMix => (sounds ? sounds[b % sounds.length].mix : songMix);
	const isDry = (id: MachineId, b: number) => !barMix(b)[id].fx;
	const barList = Array.from({ length: bars }, (_, b) => b);
	const anyWet = (id: MachineId) => barList.some((b) => !isDry(id, b));
	// A gain that follows the bars: each bar's value from its start (a 2 ms ramp just before it,
	// so its first hit is all in its own and a held note doesn't click); a bar's tail, and the
	// render's after the last bar, keep the last
	const followBars = (param: AudioParam, value: (b: number) => number) => {
		let last = value(0);
		param.value = last;
		param.setValueAtTime(last, t0);
		players.push((b) => {
			const v = value(b);
			if (v === last) return;
			param.setValueAtTime(last, barAt(b) - BAR_FADE_S);
			param.linearRampToValueAtTime(v, barAt(b));
			last = v;
		});
	};

	// Keeps the effects running to the end of the render. Chrome stops processing a node once
	// every source feeding it has finished, at a moment that depends on how busy the browser is,
	// so a delay's echoes, the reverb's tail or the tape pedal's path could be cut short in one
	// render and not in another, and the stems then missed the mix (by 0.2 on a loaded machine).
	// A silent source into each board's driveSum and the parts' buses keeps everything after them going.
	const keepAlive = ctx.createConstantSource();
	keepAlive.offset.value = 0;
	for (const n of [dryOut, delayOut, reverbOut, noiseOut, dryAround, noiseAround]) keepAlive.connect(n);
	keepAlive.start(t0);

	// The tape pedal, last in the chain: everything goes through it, and its own noise is a
	// part of its own. Its sways are fitted to the bars, so a loop repeats without a jump. One per
	// setting the bars play (off: round it), each bar's open (item 73): it bends the whole mix, so
	// it switches at the bar line, tails and all.
	const barsSeconds = bars * barS;
	const tapeKey = (t: StepSequencerState['fx']['tape']) => (t?.enabled ? JSON.stringify([t.age, t.wobble, t.mode, t.phone === true]) : 'off');
	const tapes: { key: string; tape: Tape | null; out: GainNode; noise: GainNode | null }[] = [];
	const tapeOfBar = barList.map((b) => {
		const t = barFx(b).tape;
		const key = tapeKey(t);
		let i = tapes.findIndex((x) => x.key === key);
		if (i >= 0) return i;
		const out = ctx.createGain();
		out.connect(masterGain);
		let tape: Tape | null = null, noise: GainNode | null = null;
		if (t && key !== 'off') {
			tape = createTape(ctx);
			tape.apply(tapeSettings(t.age, t.wobble, t.mode, barsSeconds));
			tape.setPhone(t.phone === true);
			partBus.connect(tape.input);
			fullBus.connect(tape.sidechain);
			tape.output.connect(out);
			noise = ctx.createGain();
			tape.noise.connect(noise).connect(tapePart ??= gate('tape', masterGain));
		} else {
			partBus.connect(out);
		}
		tapes.push({ key, tape, out, noise });
		return tapes.length - 1;
	});
	tapes.forEach((x, i) => {
		followBars(x.out.gain, (b) => (tapeOfBar[b] === i ? 1 : 0));
		if (x.noise) followBars(x.noise.gain, (b) => (tapeOfBar[b] === i ? 1 : 0));
	});

	// Noise buffers (shared by all notes)
	const noiseBuffers = generateNoiseBuffers(ctx, random);

	// The pedalboard: the overdrive, then the delay and the reverb (and REV), as live. One per set
	// of pedals the bars play (item 73: a pattern's own, the song's), each bar's sound into its
	// own; the echoes and the reverb of the bars before ring on in theirs, so the tails carry on.
	// What goes in comes through `gate` (the machines' Pedals, after Chop) and Drift's reverb send
	// through `driftGate` (Drift skips the overdrive and the delay); both open in the board's bars.
	type Board = { key: string; gate: GainNode; driftGate: GainNode; revOn: boolean; revSwell: string; openRev: (irSeconds: number, at: number) => void };
	const buildBoard = (fx: StepSequencerState['fx'], key: string): Board => {
		// -------------------------------------------------------------------------
		// FX: Drive
		// -------------------------------------------------------------------------
		const drive = fx.drive;
		const driveEnabled = !!drive.enabled;
		const driveShaper = ctx.createWaveShaper();
		const driveToneFilter = ctx.createBiquadFilter();
		driveToneFilter.type = "lowpass";

		const driveDry = ctx.createGain();
		const driveWet = ctx.createGain();
		const driveMakeup = ctx.createGain();
		const driveSum = ctx.createGain();
		keepAlive.connect(driveSum);

		// CRUSH: shaper → tone → bit crusher → makeup (crusher.ts). The caller loads the crusher's
		// worklet into ctx first (loadCrusher); without it the tone filter goes straight on.
		driveShaper.connect(driveToneFilter);
		const crusher = driveEnabled && drive.crush ? createCrusher(ctx, clamp01(drive.amount)) : null;
		if (crusher) driveToneFilter.connect(crusher).connect(driveMakeup);
		else driveToneFilter.connect(driveMakeup);
		driveMakeup.connect(driveWet);

		driveDry.connect(driveSum);
		driveWet.connect(driveSum);

		if (driveEnabled) {
			driveShaper.curve = generateDriveCurve(drive.type, clamp01(drive.amount));
			driveMakeup.gain.value = 1 + clamp01(drive.amount) * 0.1;
		} else {
			// passthrough curve
			const n = 1024;
			const c = new Float32Array(n);
			for (let i = 0; i < n; i++) c[i] = (i * 2) / n - 1;
			driveShaper.curve = c;
			driveMakeup.gain.value = 1;
		}

		driveToneFilter.frequency.value = drive.tone || 5000;

		const driveMix = clamp01(drive.mix);
		driveWet.gain.value = driveEnabled ? driveMix : 0;
		driveDry.gain.value = driveEnabled ? 1 - driveMix : 1;

		// What the machines send into the pedals: through the drive while it's on, round it while off
		const gateIn = ctx.createGain();
		const driveIn = ctx.createGain();
		gateIn.connect(driveIn);
		if (driveEnabled) { driveIn.connect(driveDry); driveIn.connect(driveShaper); } else driveIn.connect(driveSum);

		// -------------------------------------------------------------------------
		// FX: Delay
		// -------------------------------------------------------------------------
		const delay = fx.delay;
		const delayEnabled = !!delay.enabled && delay.mix > 0;

		const delayDry = ctx.createGain();
		const delayWet = ctx.createGain();
		const delayNode = ctx.createDelay(5.0);
		const feedbackGain = ctx.createGain();
		const fbTone = ctx.createBiquadFilter();
		const wetTone = ctx.createBiquadFilter();

		delayNode.connect(fbTone);
		fbTone.connect(feedbackGain);
		feedbackGain.connect(delayNode);

		delayNode.connect(wetTone);
		wetTone.connect(delayWet);

		const delayTime = Math.max(0.001, Math.min(5, delay.time || 0));
		delayNode.delayTime.value = delayTime;

		feedbackGain.gain.value = Math.max(0, Math.min(0.95, delay.feedback));

		const delayMixClamped = clamp01(delay.mix);
		delayWet.gain.value = delayEnabled ? delayMixClamped : 0;
		delayDry.gain.value = delayEnabled ? 1 - delayMixClamped : 1;

		const delayToneType = delay.toneEnabled
			? (delay.toneType === "highpass" ? "highpass" : "lowpass")
			: "allpass";

		fbTone.type = delayToneType;
		wetTone.type = delayToneType;

		const toneHz = delay.toneEnabled ? delay.toneHz : 20000;
		fbTone.frequency.value = toneHz;
		wetTone.frequency.value = toneHz;

		// drive → delay: the plain one, or the ping-pong (pingPong.ts)
		driveSum.connect(delayDry);
		if (delay.pingPong) {
			const pp = createPingPong(ctx);
			for (const d of pp.delays) d.delayTime.value = delayTime;
			for (const g of pp.feedback) g.gain.value = feedbackGain.gain.value;
			for (const f of pp.tones) {
				f.type = delayToneType;
				f.frequency.value = toneHz;
			}
			pp.output.connect(delayWet);
			driveSum.connect(pp.input);
		} else {
			driveSum.connect(delayNode);
		}

		// -------------------------------------------------------------------------
		// FX: Reverb
		// -------------------------------------------------------------------------
		const rev = fx.reverb;
		const reverbEnabled = !!rev.enabled && rev.mix > 0 && rev.decay > 0.05;
		const revOn = reverbEnabled && rev.reverse === true; // (below: the plain one is off then)

		const reverbToneFilter = ctx.createBiquadFilter();
		reverbToneFilter.type = "lowpass";
		const reverbConvolver = ctx.createConvolver();
		const reverbWet = ctx.createGain();
		driveSum.connect(reverbToneFilter);
		if (!revOn) reverbToneFilter.connect(reverbConvolver);
		reverbConvolver.connect(reverbWet);
		// Drift's send, into the reverb alone
		const driftGate = ctx.createGain();
		driftGate.connect(reverbToneFilter);

		if (reverbEnabled) {
			if (!revOn) reverbConvolver.buffer = generateReverbIR(ctx as any, {
				decaySeconds: Math.max(0.1, rev.decay),
				sampleRate: sr,
				stereo: true,
				seed: 1337,
			});

			const t = clamp01(rev.tone);
			const minHz = 800;
			const maxHz = 12000;
			const freq = minHz * Math.pow(maxHz / minHz, t);
			reverbToneFilter.frequency.value = freq;

			reverbWet.gain.value = clamp01(rev.mix);
		} else {
			reverbWet.gain.value = 0;
			reverbToneFilter.frequency.value = 20000;
		}

		// REV (reverb/reverse.ts): the reverb backwards instead, as live: one reversed
		// impulse response per swell length behind a gate, each hit opening its own as it reaches
		// it. Inside the reverb's stem.
		const revSwell = isSwell(rev.swell) ? rev.swell : DEFAULT_SWELL;
		const revGates = new Map<number, GainNode>();
		const revWet = ctx.createGain(); // MIX, as the plain reverb's
		revWet.gain.value = clamp01(rev.mix);
		revWet.connect(reverbReturn);
		const revGate = (irSeconds: number) => {
			const key = revKey(irSeconds);
			let gate = revGates.get(key);
			if (!gate) {
				gate = ctx.createGain();
				gate.gain.value = 0;
				const conv = ctx.createConvolver();
				conv.normalize = false;
				const chs = reverseIrChannels(key / 1000, sr);
				const buf = ctx.createBuffer(2, chs[0].length, sr);
				chs.forEach((d, i) => buf.copyToChannel(d as Float32Array<ArrayBuffer>, i));
				conv.buffer = buf;
				reverbToneFilter.connect(gate).connect(conv).connect(revWet);
				revGates.set(key, gate);
			}
			return { key, gate };
		};
		let opened: number | null = null;
		const openRev = (irSeconds: number, at: number) => {
			const { key, gate } = revGate(irSeconds);
			if (key === opened) return;
			const last = opened == null ? null : revGates.get(opened)!;
			opened = key;
			gate.gain.cancelScheduledValues(at); // (still closing)
			gate.gain.setTargetAtTime(1, at, 0.003);
			last?.gain.setTargetAtTime(0, at, 0.003);
			last?.gain.setValueAtTime(0, at + 0.06);
		};
		if (revOn) {
			reverbWet.gain.value = 0; // the plain reverb is off while REV plays it backwards
			const stepS = 60 / state.bpm / 4;
			// SWELL's fixed length, or a beat (for one note, and with Next hit until the first hit, as
			// live, where that gate is open at rest): open from the start (Next hit: per hit, below)
			openRev(revIrSeconds(swellSeconds(revSwell, stepS, null)), t0);
		}

		// -------------------------------------------------------------------------
		// Connect FX to master
		// -------------------------------------------------------------------------
		delayDry.connect(dryOut);
		pumped(delayWet).connect(delayOut);
		reverbWet.connect(reverbReturn);
		return { key, gate: gateIn, driftGate, revOn, revSwell, openRev };
	};
	const boardKey = (fx: StepSequencerState['fx']) => JSON.stringify([fx.drive, fx.delay, fx.reverb]);
	const boards: Board[] = [];
	const boardOfBar = barList.map((b) => {
		const fx = barFx(b), key = boardKey(fx);
		const i = boards.findIndex((x) => x.key === key);
		if (i >= 0) return i;
		boards.push(buildBoard(fx, key));
		return boards.length - 1;
	});
	// Into the boards: the machines' Pedals (after Chop), and Drift's reverb send
	const boardsIn = ctx.createGain();
	const driftIn = ctx.createGain();
	boards.forEach((bd, i) => {
		boardsIn.connect(bd.gate);
		driftIn.connect(bd.driftGate);
		followBars(bd.gate.gain, (b) => (boardOfBar[b] === i ? 1 : 0));
		followBars(bd.driftGate.gain, (b) => (boardOfBar[b] === i ? 1 : 0));
	});

	// -------------------------------------------------------------------------
	// Global LFO (audio-rate) – optional, minimal parity
	// -------------------------------------------------------------------------
	const lfoState = state.synth.lfo;
	let lfoGainNode: GainNode | null = null;

	if (lfoState.enabled && lfoState.depth !== 0 && lfoState.rateHz > 0) {
		const lfoOsc = ctx.createOscillator();
		const lfoGain = ctx.createGain();
		lfoOsc.type = lfoState.waveform;
		lfoOsc.frequency.value = Math.max(LFO_SLOWEST_HZ, lfoState.rateHz);
		lfoGain.gain.value = lfoState.depth;

		lfoOsc.connect(lfoGain);

		const beatsPerStep = 0.25; // 16th notes
		const secondsPerBeat = 60 / state.bpm;
		const stepDur = secondsPerBeat * beatsPerStep;
		const patternDuration = bars * state.stepsCount * stepDur + state.tailSeconds;

		lfoOsc.start(t0);
		lfoOsc.stop(t0 + patternDuration);

		lfoGainNode = lfoGain;
	}

	// -------------------------------------------------------------------------
	// Note scheduling (synth voice only)
	// -------------------------------------------------------------------------

	const noiseState = state.synth.noise;

	const secondsPerBeat = 60 / state.bpm;
	const stepDuration = secondsPerBeat / 4; // 16th notes

	// The machines' buses, as live (liveEngine.ts, "Machine buses"): Pedals of each goes into
	// the pedals (the boards, after Chop), the rest straight to the dry part; its FX off, all of it
	// round every pedal. Each bar's (item 73).

	// Chop (the plan's item 65, src/audio/chop.ts), as live: what the machines send into the
	// pedals goes through it first; the Synth's noise layer, which skips the pedals, as much of it
	// as the Synth's Pedals says, through one of its own; Drift's chords through a third (Drift
	// skips the overdrive). Every bar's plan, counted from the export's start, as live from Play
	// (with the chain, its marks and changes: item 75); one plan for all three, and for every
	// stem, so the stems still add up. Not in a one-shot.
	const chopSet = state.chop && !state.oneShot && state.chop.depth > 0 && (state.chop.cut !== 'off' || state.chop.fill !== 'off') ? state.chop : null;
	const chopper = () => {
		const c = createChopper(ctx);
		wakeChopper(c);
		setChopperDepth(c, chopSet!.depth, 0);
		return c;
	};
	const chopMain = chopSet ? chopper() : null;
	const chopNoise = chopSet && anyWet('rhythm') ? chopper() : null;
	const chopDrift = chopSet && anyWet('drift') ? chopper() : null;
	if (chopMain) chopMain.output.connect(boardsIn);
	if (chopSet) {
		const heads = restingHeads();
		players.push((b) => {
			// The song's marks and changes (item 75), as live: the chain's bar b
			const song = state.chopSong?.length ? state.chopSong[b % state.chopSong.length] : null;
			const plan = chopBarPlan(chopMoves(chopSet, song), { t0: t0 + b * barS, stepS: stepDuration, swing: clamp01(state.swing), steps: state.stepsCount, bar: b }, heads);
			for (const c of [chopMain, chopNoise, chopDrift]) if (c) layChopPlan(c, plan);
		});
	}
	// The noise layer into the dry part (Pedals of it through its chopper), or round every pedal
	// while the Synth's FX is off, bar by bar
	const noiseIn = ctx.createGain();
	{
		const m = (b: number) => barMix(b).rhythm;
		const around = ctx.createGain(), direct = ctx.createGain();
		followBars(around.gain, (b) => (isDry('rhythm', b) ? 1 : 0));
		followBars(direct.gain, (b) => (isDry('rhythm', b) ? 0 : chopNoise ? 1 - m(b).pedals : 1));
		const noise = pumped(noiseIn);
		noise.connect(around).connect(noiseAround);
		noise.connect(direct).connect(noiseOut);
		if (chopNoise) {
			const send = ctx.createGain();
			followBars(send.gain, (b) => (isDry('rhythm', b) ? 0 : m(b).pedals));
			noise.connect(send).connect(chopNoise.input);
			chopNoise.output.connect(noiseOut);
		}
	}
	const pedalsIn = chopMain ? chopMain.input : boardsIn;
	const machineBus = (id: MachineId) => {
		const m = (b: number) => barMix(b)[id];
		const bus = ctx.createGain();
		const send = ctx.createGain(), direct = ctx.createGain(), around = ctx.createGain();
		followBars(send.gain, (b) => (isDry(id, b) ? 0 : m(b).pedals));
		followBars(direct.gain, (b) => (isDry(id, b) ? 0 : 1 - m(b).pedals));
		followBars(around.gain, (b) => (isDry(id, b) ? 1 : 0));
		const out = id === 'drums' ? bus : pumped(bus);
		out.connect(send).connect(pedalsIn);
		out.connect(direct).connect(dryOut);
		out.connect(around).connect(dryAround);
		return bus;
	};
	const rhythmBus = machineBus('rhythm');
	const bassBus = machineBus('bass');
	const drumsBus = machineBus('drums');
	const playRhythm = !state.machine || state.machine === 'rhythm';
	const playBass = !state.machine || state.machine === 'bass';
	const playDrums = !state.machine || state.machine === 'drums';

	// Where every note goes (note.ts builds it, as in the live engine)
	const noteWiring: NoteWiring = {
		ctx,
		toneOut: [rhythmBus],
		noiseOut: noiseIn,
		noiseBuffers,
		sample: sampleBuffer(state.synth.sample ?? null),
		lfo: lfoGainNode,
		random,
	};

	// The Bass machine, as live: one note at a time, each cutting the one before
	if (state.bass && !state.oneShot && playBass) {
		const b = state.bass;
		let sounding: BassSounding | null = null;
		players.push((bar) => {
			const pat = b.barPatterns?.length ? b.barPatterns[bar % b.barPatterns.length] : b.pattern;
			const barStart = t0 + bar * state.stepsCount * stepDuration;
			const d = state.drums, kickRow = d && !d.slots[0]?.muted ? (d.barRows?.length ? d.barRows[bar % d.barRows.length] : d.rows)[0] : undefined;
			for (const note of bassNotesForBar(pat, state.stepsCount, barStart, stepDuration, clamp01(state.swing), barMix(bar).bass.level, bar,
				(step) => feltBass(state.feel ?? 0, bar, step, stepDuration, kickPlays(kickRow, step, bar)))) {
				sounding?.cut(note.time);
				sounding = playBassNote(b.voice, note, { ctx, out: [bassBus] });
			}
		});
	}

	// The Drums machine, as live: each slot one hit at a time, a new hit cutting its last
	if (state.drums && !state.oneShot && playDrums) {
		const d = state.drums;
		const buffers = d.slots.map((sl) => soundBuffer(sl.data));
		const muted = d.slots.map((sl) => sl.muted);
		const sounding: (DrumSounding | null)[] = Array(DRUM_SLOTS).fill(null);
		const hand = d.drummer, drummer = hand?.takes ? createDrummer(ctx, drumsBus) : null;
		if (drummer) drummer.takes = hand!.takes!;
		players.push((bar) => {
			const rows = d.barRows?.length ? d.barRows[bar % d.barRows.length] : d.rows;
			const barStart = t0 + bar * state.stepsCount * stepDuration;
			if (drummer && hand) {
				drummer.set(hand, barMix(bar).drums.level / DRUMS_LEVEL_DEFAULT, barStart);
				const place = hand.phrases?.length ? hand.phrases[bar % hand.phrases.length] : null, solo = hand.solos?.length ? hand.solos[bar % hand.solos.length] : null;
				for (const h of drummerBar(rows, muted, state.stepsCount, barStart, stepDuration, clamp01(state.swing), bar, hand, place, solo)) drummer.hit(h, bar, hand);
			}
			for (const hit of feltDrums(drumHitsForBar(rows, muted, state.stepsCount, barStart, stepDuration, clamp01(state.swing), bar), rows,
				{ amount: state.feel ?? 0, kinds: d.slots.map((x) => x.feel ?? 'hat') }, { bar, n: state.stepsCount, stepS: stepDuration })) {
				const sl = d.slots[hit.slot], buffer = buffers[hit.slot];
				if (!sl || !buffer || (drummer && drummerPart(hit.slot) != null)) continue;
				sounding[hit.slot]?.cut(hit.time);
				sounding[hit.slot] = playDrumHit(ctx, buffer, {
					time: hit.time, amp: hit.vel * clamp01(sl.level) * barMix(bar).drums.level, tune: sl.tune, decay: sl.decay, snap: sl.snap === true,
					cents: hit.cents, length: hit.length, tone: hit.tone,
				}, [drumsBus]);
			}
		});
		// The song's sweep: a bar of its Wind, its Boom on a marked cell's first beat, straight to the
		// master round the pedals, as live
		const sweep = d.sweep?.song.length ? d.sweep : undefined;
		if (sweep) {
			players.push((bar) => sweepBar(ctx, sweep, { start: barAt(bar), seconds: barS, ...sweep.song[bar % sweep.song.length]!, level: barMix(bar).drums.level / DRUMS_LEVEL_DEFAULT }, dryAround));
		}
		// The song's crash: a marked cell's first bar starts with it, or (Backwards) the bar before ends in
		// it, the last bar too where the song goes round; one sounding at a time, as live
		const c = d.crash?.bars.length ? d.crash : undefined, sizzle = c ? soundBuffer(c.data) : null;
		let crashing: DrumSounding | null = null;
		if (c && sizzle) {
			const buffer = crashBuffer(ctx, sizzle, c.sound), barS = state.stepsCount * stepDuration;
			players.push((bar) => {
				const back = c.sound === 'backwards', on = !back ? bar : bar + 1 < bars ? bar + 1 : state.loop ? 0 : -1;
				if (on < 0 || !c.bars[on % c.bars.length]) return;
				const barStart = t0 + bar * barS, amp = CRASH_LEVEL * c.level * barMix(bar).drums.level;
				if (!back) crashing?.cut(barStart);
				crashing = back ? playBackwards(ctx, buffer, { end: barStart + barS, from: barStart, amp, tune: c.tune }, [drumsBus])
					: playDrumHit(ctx, buffer, { time: barStart, amp, tune: c.tune, decay: 1 }, [drumsBus]);
			});
		}
	}

	// Drift's Pulse (the plan's item 20), as live: each bar's steps on a gain, a seamless loop's
	// going on through the tail (its bars come round again), With tail's stopping at the end, back
	// to full. Each bar plays its own pattern's (the chain's, the plan's item 40): a bar with Off
	// (or Depth 0) brings it back to full, as live. Duck dips the reverb's return too (item 39:
	// every machine's reverb, so its tail doesn't fill the dip; `duckOnly`: the bars with Duck),
	// whichever machine is rendered, so the machine stems still add up.
	const barPulse = (d: NonNullable<StepSequencerState['drift']>, b: number) => {
		const p = d.pulses?.length ? d.pulses[b % d.pulses.length] : null;
		return p ? { mode: p.mode, depth: p.depth } : { mode: d.voice.pulseMode ?? 'off', depth: d.voice.pulseDepth ?? 0 };
	};
	const layPulse = (d: NonNullable<StepSequencerState['drift']>, param: AudioParam, duckOnly = false) => {
		const n = state.stepsCount, swingNow = clamp01(state.swing), barS = n * stepDuration;
		const total = d.loop ? Math.ceil((bars * barS + state.tailSeconds) / barS) : bars;
		const on = (p: { mode: PulseMode; depth: number }) => pulseOn(p.mode, p.depth) && (!duckOnly || p.mode === 'duck');
		if (!Array.from({ length: bars }, (_, b) => barPulse(d, b)).some(on)) return;
		let last = { t: -1, v: 1 };
		param.setValueAtTime(1, t0);
		for (let b = 0; b < total; b++) {
			const p = barPulse(d, b % bars), bar0 = t0 + b * barS;
			if (!on(p)) { last = releasePulse(param, bar0, last); continue; }
			const duck = d.duck?.length ? d.duck[(b % bars) % d.duck.length] : undefined;
			const hits = p.mode === 'duck' ? duckHits(duck, false, n, b % bars) : undefined;
			for (let i = 0; i < n; i++) last = applyPulse(param, bar0 + i * stepDuration, pulseStepEvents(p.mode, p.depth, i, n, stepDuration, swingNow, hits), last);
		}
		if (!d.loop) releasePulse(param, t0 + bars * barS, last);
	};
	if (state.drift && !state.oneShot) layPulse(state.drift, reverbReturn.gain, true);

	// The Drift machine, as live: its notes through its filter, all of it to the dry part and
	// Pedals of it into the reverb (skipping the overdrive and the delay). A plate held through
	// several bars is one note; each fades in over Attack and out over Release. In a seamless
	// loop a note held round the loop's end starts at full level and, past the end, fades out
	// quickly over the start it folds onto. Its random numbers are its own (a fixed seed), so the
	// other machines' are the same with Drift or without it.
	if (state.drift && !state.oneShot && (!state.machine || state.machine === 'drift')) {
		const d = state.drift;
		const filter = createDriftFilter(ctx, d.voice.cutoff);
		// Its level, Pedals (the reverb send) and FX, each bar's (item 73)
		const level = ctx.createGain();
		followBars(level.gain, (b) => barMix(b).drift.level);
		const send = ctx.createGain();
		followBars(send.gain, (b) => (isDry('drift', b) ? 0 : barMix(b).drift.pedals));
		// Pulse (the plan's item 20), after the level, as live
		const pulse = ctx.createGain();
		// Wave ↔ particle (the plan's item 36), after the filter, from the render's start, as live from Play
		const particle = createParticleGate(ctx);
		particle.start(t0);
		particle.set({ particle: d.voice.particle ?? 0, grain: d.voice.grain ?? 'fine' }, t0, false);
		// Drops (item 39): each bar's drops, its run from spinStarts() (every 1, 2 or 4 bars, or each
		// new chord), through the tail too; a seamless loop's bars come round again (its bar 0
		// follows its last), With tail's go on counting from the first
		if ((d.voice.particle ?? 0) > 0 && d.voice.grain === 'drops') {
			const total = Math.ceil((bars * barS + state.tailSeconds) / barS);
			const loopBar = (x: number) => (d.loop ? ((x % bars) + bars) % bars : x);
			const chordKey = (x: number) => barChordKey(d.chords, d.length, loopBar(x), d);
			const starts = (x: number) => spinStarts(d.voice.spinLength ?? 2, d.loop ? loopBar(x) : x, chordKey, d.length, !d.loop);
			for (let b = 0; b < total; b++) {
				const run = spinRun(b, starts);
				particle.spinBar(t0 + b * barS, spinBarEnvelopes(d.voice.spinShape ?? 'spin', run.bars, b - run.start, barS, GRAIN_RATE));
			}
		}
		filter.connect(particle.input);
		particle.output.connect(level).connect(pulse);
		const played = pumped(pulse);
		// Its FX off: round every pedal; on: Chop's chopper of its own, then all of it to the dry
		// part and Pedals of it into the reverb (its bar's board)
		const around = ctx.createGain(), wet = ctx.createGain();
		followBars(around.gain, (b) => (isDry('drift', b) ? 1 : 0));
		followBars(wet.gain, (b) => (isDry('drift', b) ? 0 : 1));
		played.connect(around).connect(dryAround);
		const out = chopDrift ? chopDrift.output : played;
		if (chopDrift) played.connect(chopDrift.input);
		out.connect(wet).connect(dryOut);
		out.connect(send).connect(driftIn);
		layPulse(d, pulse.gain);
		const driftRandom = seededRandom(6);
		const { attackS, releaseS } = driftFades(d.voice, barS);
		// Motion (the plan's item 19), as live: two points a step from bar 1, through the tail too;
		// Swell at each bar that starts a note (a loop's bars come round in the tail)
		const spreadMod = ctx.createConstantSource();
		spreadMod.offset.value = 0;
		spreadMod.start(t0);
		// Voiced (Octave and Voicing, the plan's item 21): runs of pitches, as live keeps its notes;
		// cut at a struck bar, a lifted bar an octave up (item 43)
		const runs = driftNoteRuns(d.chords, d.length, bars, !!d.loop, d.plateHz, d.voice.voicing, d.voice.octave, d);
		const motion: DriftMotion = { shape: d.voice.motionShape, rate: d.voice.motionRate, depth: d.voice.motionDepth ?? 0 };
		let spreadMoves = false; // as live: the notes follow it only if it moves
		if (motionOn(motion)) {
			const chordBars = new Set(runs.filter((r) => !r.carriedIn).map((r) => r.start));
			const base = { x: padX(d.voice.cutoff), y: d.voice.spread };
			const total = Math.ceil((bars * barS + state.tailSeconds) / barS);
			let chordBar: number | null = null;
			let first = true;
			for (let b = 0; b < total; b++) {
				if (b < bars ? chordBars.has(b) : !!d.loop && chordBars.has(b % bars)) chordBar = b;
				for (let i = 0; i < state.stepsCount; i++) {
					for (let j = 0; j < MOTION_POINTS_PER_STEP; j++) {
						const k = i + j / MOTION_POINTS_PER_STEP;
						const pos = b + k / state.stepsCount;
						const at = motionAt(base, motion, pos, chordBar == null ? null : pos - chordBar, d.voice.attack);
						const p = motionParams(base, at);
						const t = t0 + b * barS + k * stepDuration;
						rampTo(filter.detune, t, p.cents, first);
						rampTo(spreadMod.offset, t, p.spread, first);
						if (p.spread !== 0) spreadMoves = true;
						first = false;
					}
				}
			}
		}
		// Each note in the bar it starts; its random numbers (one a voice) drawn here, all in one order
		const wander = runs.map(() => Array.from({ length: Math.round(d.voice.voices) }, driftRandom));
		// A guitar (the plan's item 95, guitar.ts): its strings where the swarm's notes would be, strummed
		// step by step, as live
		const wall = isWall(d.voice.body) ? createWall(ctx, d.voice.body, d.voice, filter, t0) : null;
		if (wall && spreadMoves) wall.follow(spreadMod);
		players.push((bar) => {
			runs.forEach((run, i) => {
				if (run.start !== bar) return;
				const time = t0 + run.start * barS;
				const note = wall ? wall.string(run.hz, time, d.voice, run.carriedIn ? 0 : attackS) : playDriftNote(ctx, d.voice, {
					freq: run.hz,
					time,
					amp: 1,
					attackS: run.carriedIn ? LOOP_SEAM_S : attackS,
				}, filter, () => wander[i].shift() ?? 0.5, spreadMoves ? spreadMod : undefined);
				note.release(t0 + run.end * barS, run.carriedOut ? LOOP_SEAM_S : releaseS);
			});
			if (wall) for (let step = 0; step < state.stepsCount; step++) wall.step({ time: t0 + bar * barS + step * stepDuration, stepS: stepDuration, swing: clamp01(state.swing), bar, step, steps: state.stepsCount });
		});
	}

	// REV with Next hit, as live: each bar's hits through the pedals, every machine's
	// (pedalHitSteps; with the chain, each bar's own patterns, so a swell at a bar's end comes
	// round to its own first hit, not the next bar's). Whatever is rendered (one machine's stem
	// too), the gates open as in the mix, so the stems still add up.
	// With pedals per pattern (item 73), each bar's board's REV, and each bar's Pedals.
	if (!state.oneShot) {
		const n = state.stepsCount, swingNow = clamp01(state.swing);
		players.push((bar) => {
			const board = boards[boardOfBar[bar]];
			if (!board.revOn || board.revSwell !== 'next') return;
			const pat = patternForBar(state, bar);
			const b = state.bass, d = state.drums, mix = barMix(bar);
			const hits = pedalHitSteps({
				rhythm: { steps: pat.active.slice(0, n).map(Boolean), velocities: pat.velocities, every: pat.every, pedals: isDry('rhythm', bar) ? 0 : mix.rhythm.pedals, bar },
				bass: b ? { pattern: b.barPatterns?.length ? b.barPatterns[bar % b.barPatterns.length] : b.pattern, pedals: isDry('bass', bar) ? 0 : mix.bass.pedals, bar } : undefined,
				drums: d ? { rows: d.barRows?.length ? d.barRows[bar % d.barRows.length] : d.rows, slotMuted: d.slots.map((sl) => sl.muted), pedals: isDry('drums', bar) ? 0 : mix.drums.pedals, bar } : undefined,
			}, n);
			const gaps = nextHitGaps(hits, stepDuration, swingNow);
			const barStart = t0 + bar * n * stepDuration;
			gaps.forEach((gap, i) => {
				if (gap == null) return;
				board.openRev(revIrSeconds(swellSeconds('next', stepDuration, gap)), barStart + stepTime(i, stepDuration, swingNow));
			});
		});
	}

	// The pattern, `bars` times over (with the chain, each bar its own pattern); a step plays
	// only in the bars its Every names (item 75), counted from the export's first bar
	const heardPattern = (b: number): StepPattern => {
		const p = patternForBar(state, b);
		return everyUsed(p.every) ? { ...p, active: p.active.map((on, i) => !!on && everyPlays(p.every![i], b)) } : p;
	};
	// One of the guitar's long notes (guitar.ts) hangs until the next note, whatever its wave, as live;
	// the last one until Stop, at the bars' end, or round a seamless loop until the note it comes back to
	let ringing: ((at: number) => void) | null = null;
	const lastRingEnds = () => {
		const over = t0 + bars * barS;
		if (!state.loop) return over;
		for (let b = 0; b < bars; b++) {
			const step = heardPattern(b).active.findIndex(Boolean);
			if (step >= 0) return over + b * barS + stepTime(step, stepDuration, clamp01(state.swing));
		}
		return over;
	};
	// (another machine's stem alone: the Synth doesn't play)
	if (playRhythm) players.push((bar) => {
		const pat = heardPattern(bar);
		for (let stepIndex = 0; stepIndex < state.stepsCount; stepIndex++) {
			if (!pat.active[stepIndex]) continue;

			const baseVel = clamp01(pat.velocities[stepIndex] ?? 1);
			if (baseVel <= 0) continue;

			const freq = pat.pitches[stepIndex] || 220;
			const wave = pat.waveforms[stepIndex] ?? "sine";

			// Swing: same as live schedule()
			const isEvenStep = stepIndex % 2 === 1;
			const swingOffset = isEvenStep ? stepDuration * clamp01(state.swing) : 0;
			const t = t0 + bar * state.stepsCount * stepDuration + stepIndex * stepDuration + swingOffset;

			// One note, or a ratchet's 2–4 quick hits within the step, as in the live engine
			const span = stepSpan(stepIndex, state.stepsCount, stepDuration, clamp01(state.swing));
			const hitHz = ratchetPitches(freq, pat.ratchets?.[stepIndex], pat.repeatNotes?.[stepIndex], pat.repeatChord ?? []);
			// Slide: the first hit glides from the step before's last, as live (the bar before's, round
			// the chain; bar 0's first from the last bar's in a loop)
			const slideFrom = slideFromHz(heardPattern, bar, stepIndex, state.stepsCount, bars, !!state.loop);
			const felt = feltSynth(state.feel ?? 0, bar, stepIndex, stepDuration); // Feel (item 87), as live
			ratchetHits(t + felt.late, span, pat.ratchets?.[stepIndex]).forEach((hit, k) => {
				ringing?.(hit.time);
				ringing = playNote(state.synth, {
					freq: hitHz[k] ?? freq,
					amp: baseVel * barMix(bar).rhythm.level * felt.gain,
					vel: baseVel,
					time: hit.time,
					wave,
					addNoise: (pat.noise ?? noiseState.mask)?.[stepIndex] ?? true,
					maxDuration: hit.maxDuration ?? (state.oneShot ? RING_ALONE_S : undefined),
					accent: !!pat.accents?.[stepIndex], // every hit of the step
					slideFromHz: k === 0 ? slideFrom : null,
					tone: felt.tone,
				}, noteWiring).cut ?? null;
			});
		}
		if (bar === bars - 1 && !state.oneShot) ringing?.(lastRingEnds());
	});

	for (const { tape } of tapes) {
		if (tape) tape.startNoise(tapeRandom, t0, t0 + (state.tapeNoise?.seconds ?? barsSeconds), state.tapeNoise?.fade ?? 0);
	}
	return playback;
}
