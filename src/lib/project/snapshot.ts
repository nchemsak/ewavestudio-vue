// src/lib/project/snapshot.ts
// A project's settings as a plain object (a "snapshot"), and back. DrumSequencer.vue owns the
// settings as refs and passes them in grouped like the snapshot (ProjectState). These
// functions only read and write those refs: no store, no storage, no page, so they can be
// unit-tested in Node. useProjectSync.ts connects them to the project store.
//
// Snapshot shape: { meta, ui, transport, synth, fx, instruments[], melody, selectedWaveform }.
// Saved projects must keep loading: applySnapshot() treats a missing or wrongly typed field as
// "keep the current value". A new parameter goes into buildSnapshot, applySnapshot and the
// factory defaults below (a sound setting into resetSoundToFactoryDefaults, which presets use
// too), and, if it affects sound, into the live and export engines; see "If you add a parameter" in CLAUDE.md.

import { isLfoTarget, isLfoDivision, lfoDepthsFrom } from '../../audio/lfo';
import type { Ref } from 'vue';
import { resetRhythmSound, RHYTHM_DEFAULTS, type RhythmSettings } from '../machines/rhythm';
import { clampUnisonVoices, UNISON_VOICES_DEFAULT, UNISON_VOICES_MIN } from '../../audio/unison';
import { DEFAULT_DELAY_DIVISION, DEFAULT_TEMPO, divisionForTime, isDelayDivision, syncedDelaySeconds } from '../delaySync';

type R<T> = Readonly<Ref<T>>;

export type KeyRoot = 'C' | 'C#' | 'D' | 'Eb' | 'E' | 'F' | 'F#' | 'G' | 'Ab' | 'A' | 'Bb' | 'B';

// The synth's waveforms (src/audio/waves.ts): the oscillator's own four, the pulse and three
// harmonic shapes. Saved projects may hold any name; an unknown one plays as a sine.
import type { Wave } from '../../audio/waves';
import { PAD_WAVE_IDS, PULSE_WIDTH_DEFAULT, RANDOM_WAVE_IDS, foldPulseWidth, type PadWave } from '../../audio/waves';
import { VELOCITY_DESTINATIONS, VELOCITY_SWITCHED } from '../../audio/velocity';
import { clampRatchet, clampRepeatNotes } from '../../audio/ratchet';
import { arpRateFrom, type ArpRate } from '../melody/arp';
import { NOTE_TO_SEMITONE } from '../melody/theory';
import type { KeyAt } from '../melody/keyPlace';
import { clampTapeMode, TAPE_DEFAULTS, type TapeMode } from '../../audio/tape';
import { PUMP_DEFAULTS, type Pump } from '../../audio/pump';
import { clampSampleLength, sampleFrom, SAMPLE_LENGTH_DEFAULT } from '../../audio/sample';
import { DEFAULT_SWELL, isSwell } from '../../audio/reverb/reverse';
import { sweepChanged, sweepDefaults, sweepFrom, type SongSweep } from '../machines/sweep';
import { crashChanged, crashDefaults, crashFrom, type SongCrash } from '../../audio/crash';
import { BASS_FIELDS, chainChopFrom, chainCrashFrom, chainSweepFrom, chainFrom, emptyChain, emptyChainChop, emptyChainCrash, emptyChainSweep, emptyRepeats, emptySlots, repeatsFrom, slotFromLane, slotIndexFrom, slotsFrom, type Chain, type Slots } from '../patterns/slots';
import { applyBassSound, bassSoundSnapshot, BASS_LEVEL_DEFAULT, resetBassSound, type BassLane, type BassSettings } from '../machines/bass';
import { BASS_MAX_HZ, BASS_MIN_HZ } from '../../audio/bass';
import { applyDrums, drumsSnapshot, resetDrums, type Drums } from '../machines/drums';
import { everyUsed, fitDrumRow, fitEvery, type DrumEvery } from '../../audio/drums';
import { applyDrift, driftSnapshot, resetDrift, type Drift } from '../machines/drift';
import { applyMix, mixSnapshot, resetMix, type MachineMix } from '../machines/mix';
import { noSolos, solosFrom, type PatternSolos } from '../machines/drummer';
import { AMBIENCE_LEVEL_DEFAULT, ambienceFrom, ambienceLevelFrom, ambienceSideFrom, anyAmbience, evenFrom, noAmbience, type SlotAmbience } from '../machines/ambience';
import { applyChop, chopSnapshot, resetChop, type Chop } from '../machines/chop';
import { ANY_STYLE, flavorIdFrom, styleIdFrom } from '../styles/styles';
import { rolledFrom } from '../styles/rolled';
import { slotPartsFrom, slotPartsSaved, type SlotPart } from '../patterns/songParts';
import { PEDAL_LIMITS, anyOwn, ownSoundsSnapshot, type OwnSounds } from '../machines/ownSound';
import { clearOwnSounds, loadOwnSounds, ownNow, showsOwn, songMix, songMixIntoSnapshot, songPedals, type SongSound } from './ownSoundState';
export type { Wave };

// The synth lane, 'synth-voice' (the Rhythm machine's pattern as it's being edited). Saved as
// the snapshot's `instruments` list, which held the hidden sample lanes too until PR 120.
export type Instrument = {
	name: string;
	label: string;
	type: 'synth' | 'sample';
	isCustom: boolean;
	isEditingName?: boolean;
	muted: boolean;
	channelVolume: number;
	steps: boolean[];
	velocities: number[];
	pitches?: number[];
	waveforms?: string[];
	ratchets?: number[]; // per step: 1 hit, or 2–4 quick hits (src/audio/ratchet.ts); synth lane only
	repeatNotes?: string[]; // per step: what the repeats play, 'same' | 'up' | 'down' (ratchet.ts); synth lane only
	accents?: boolean[]; // per step: a harder hit (src/audio/accent.ts, the plan's item 42); synth lane only
	slides?: boolean[]; // per step: the next hit starts on this step's note and glides to its own; synth lane only
	every?: DrumEvery[]; // per step: the bars it plays in (item 75, as a drum step's); synth lane only
};

// Melody Maker settings (MelodyMaker.vue reports each change; see docs/projects.md)
export type MelodyUi = {
	keyRoot: KeyRoot;
	keyScale: 'none' | 'major' | 'naturalMinor' | 'pentMajor' | 'pentMinor' | 'dorian' | 'lydian' | 'mixolydian' | 'harmonicMinor' | 'phrygian';
	rangePreset: 'low' | 'mid' | 'high' | 'wide';
	arpPattern: 'up' | 'down' | 'updown' | 'random';
	arpRate: ArpRate;
	arpOctaves: 1 | 2 | 3;
	arpTones: 'chord' | 'seventh' | 'scale';
	arpSkip: boolean;    // the arpeggio's Skip (every other tone), on the card since PR 68
	mode: 'random' | 'arp'; // what Generate makes: random notes or an arpeggio
	keyAt: KeyAt | null; // where the key is on the piano, once it's picked there (item 102, melody/keyPlace.ts)
};

// Every setting a project saves, as the component's refs, grouped like the snapshot. The live
// engine (liveEngine.ts) is given the same groups. Read-only refs are derived values that
// applying or resetting needs.
export type ProjectState = {
	ui: {
		currentTheme: Ref<string>;
		stepLength: Ref<number>;
		collapsibleState: Record<string, boolean | undefined>; // reactive
		seqOpen: Ref<boolean>;
	};
	transport: { volume: Ref<number>; tempo: Ref<number>; swing: Ref<number>; feel: Ref<number> };
	// The Rhythm machine's settings (src/lib/machines/rhythm.ts), and the project's key
	synth: RhythmSettings & {
		tuning: {
			selectedKeyRoot: Ref<KeyRoot>;
			globalOctaveOffset: Ref<number>;
			currentDefaultHz: R<number>; // an untouched pad's pitch, from the two above
		};
	};
	fx: {
		delay: {
			enabled: Ref<boolean>;
			sync: Ref<boolean>;
			division: Ref<string>; // TIME knob's note division (delaySync.ts)
			time: Ref<number>; // seconds; with sync on, the division at the tempo
			feedback: Ref<number>;
			mix: Ref<number>;
			toneEnabled: Ref<boolean>;
			toneHz: Ref<number>;
			toneType: Ref<'lowpass' | 'highpass'>;
			pingPong: Ref<boolean>; // echoes alternate left and right
		};
		drive: { enabled: Ref<boolean>; type: Ref<string>; amount: Ref<number>; tone: Ref<number>; mix: Ref<number>; crush: Ref<boolean> };
		// (PRE, PR 103–125, went in PR 126: a project's fx.reverb.preDivision and preDelay are ignored)
		reverb: { enabled: Ref<boolean>; mix: Ref<number>; decay: Ref<number>; tone: Ref<number>;
			// REV (src/audio/reverb/reverse.ts): the reverb backwards, each swell SWELL long
			reverse: Ref<boolean>; swell: Ref<string> };
		// The tape pedal, last in the chain (src/audio/tape.ts): age and wobble 0..1
		tape: { enabled: Ref<boolean>; age: Ref<number>; wobble: Ref<number>; mode: Ref<TapeMode>; phone: Ref<boolean> };
		// Pump (item 105, src/audio/pump.ts): amount 0..1
		pump: { enabled: Ref<boolean>; amount: Ref<number> };
	};
	instruments: Ref<Instrument[]>;
	// Patterns A–F (src/lib/patterns/slots.ts): the six slots and which one plays (0–5). The
	// synth lane is the current slot as it's being edited; its entry in `slots` is filled in
	// from the lane when another slot is picked and when a snapshot is built.
	// The chain (PR 110): eight cells, each a slot or null, and whether playing follows it; since
	// item 53 sixteen, each repeated ×1, ×2, ×4 or ×8 (`repeats`)
	// The style (item 64, src/lib/styles/styles.ts): its id ('any' for none) and the flavour last
	// rolled in it ('' for none), which the machines' dice keep to
	// Each slot's place in the song (item 69, src/lib/patterns/song.ts's SlotPart): the part the
	// Song dice made it as, or null, for the pattern die
	// Chop in the song (item 75): which of the chain's cells Chop plays in (none marked: all)
	// A pattern's own pedals and mix (item 73, ownSoundState.ts): each slot's (null: the song's),
	// the one showing's in the settings; and the song's, kept aside while one with its own shows
	patterns: { slots: Ref<Slots>; current: Ref<number>; chain: Ref<Chain>; chainOn: Ref<boolean>; repeats: Ref<number[]>;
		rolled: Ref<string>; // what Roll a song or the Song dice made, in words (item 92; styles/rolled.ts)
		style: Ref<string>; styleFlavor: Ref<string>; songParts: Ref<(SlotPart | null)[]>; chainChop: Ref<boolean[]>; chainCrash: Ref<boolean[]>;
		chainSweep: Ref<boolean[]>; sweep: SongSweep; // the sweep's marks, and which one (item 106; src/lib/machines/sweep.ts)
		crash: SongCrash; // which crash those cells play, its Level and Tune (item 104; src/audio/crash.ts)
		own: Ref<OwnSounds>; songSound: SongSound;
		ownAside: Ref<OwnSounds>; // a pattern's own while it plays the song's (item 102)
		// The ambient sounds on in each pattern (item 82; src/lib/machines/ambience.ts)
		ambience: Ref<SlotAmbience>;
		solos: Ref<PatternSolos> }; // each pattern's drum solo (item 113; src/lib/machines/drummer.ts)
	// The Bass machine (src/lib/machines/bass.ts): its sound, and its lane (the current slot's
	// Bass track as it's being edited, with the machine's mute and level), reactive
	bass: { sound: BassSettings; lane: BassLane };
	// The Drums machine (src/lib/machines/drums.ts): its slots, kept sounds, mute, level and
	// Pedals, and its rows (the current slot's Drums track as it's being edited), reactive
	drums: Drums;
	// The Drift machine (src/lib/machines/drift.ts): its sound, mute, level, Pedals (its reverb
	// send) and chords (the project's, not a pattern slot's), reactive
	drift: Drift;
	// The rail's mixer (PR 116): Rhythm's Pedals, how much of it goes through the pedals 0..1
	// (Bass's is its lane's `pedals`); FX and Solo per machine (the plan's item 12, reactive)
	mixer: { rhythmPedals: Ref<number>; mix: MachineMix };
	// Chop (the rail's row under the machines, the plan's item 65; src/lib/machines/chop.ts), reactive
	chop: Chop;
	// The ambient sounds' knobs (item 82; Near-Far and Breathe, item 94), reactive
	ambience: { level: number; even: boolean; distance: number; breathe: number };
	// The master switch (src/audio/master.ts, the plan's item 68): on the output, before the
	// limiter. Not part of a sound (a preset leaves it), so a group of its own, not in `fx`
	master: { enabled: Ref<boolean> };
	melody: MelodyUi; // reactive
	selectedWaveform: Ref<PadWave>;
	// Resizes every lane's step arrays (and the noise mask) to the step count
	setStepLength: () => void;
};

// The settings under the names they have in DrumSequencer.vue, so the functions below read
// the same as they did there
function byName(st: ProjectState) {
	const { synth: sy, fx } = st;
	return {
		currentTheme: st.ui.currentTheme,
		stepLength: st.ui.stepLength,
		collapsibleState: st.ui.collapsibleState,
		seqOpen: st.ui.seqOpen,
		setStepLength: st.setStepLength,
		volume: st.transport.volume,
		tempo: st.transport.tempo,
		swing: st.transport.swing,
		feel: st.transport.feel,
		envelopeEnabled: sy.envelope.enabled,
		ampEnvAttackMs: sy.envelope.attackMs,
		ampEnvDecayMs: sy.envelope.decayMs,
		filterEnabled: sy.filter.enabled,
		filterCutoff: sy.filter.cutoff,
		filterResonance: sy.filter.resonance,
		filterEnvAmount: sy.filter.envAmount,
		filterEnvDecayMs: sy.filter.envDecayMs,
		noiseEnabled: sy.noise.enabled,
		noiseColor: sy.noise.color,
		noiseAmount: sy.noise.amount,
		noiseMask: sy.noise.mask,
		noiseAttackBurst: sy.noise.attackBurst,
		noiseBurstMs: sy.noise.burstMs,
		unisonEnabled: sy.unison.enabled,
		unisonVoices: sy.unison.voices,
		detuneCents: sy.unison.detuneCents,
		stereoSpread: sy.unison.stereoSpread,
		unisonMaxVoices: sy.unison.maxVoices,
		lfoEnabled: sy.lfo.enabled,
		lfoRate: sy.lfo.rate,
		lfoDepth: sy.lfo.depth,
		lfoDepths: sy.lfo.depths,
		lfoTarget: sy.lfo.target,
		lfoWaveform: sy.lfo.waveform,
		lfoSync: sy.lfo.sync,
		lfoDivision: sy.lfo.division,
		lfoRetrigger: sy.lfo.retrigger,
		lfoBipolar: sy.lfo.bipolar,
		fmEnabled: sy.fm.enabled,
		fmModFreq: sy.fm.modFreq,
		fmIndex: sy.fm.index,
		fmRatio: sy.fm.ratio,
		pitchEnvEnabled: sy.pitchEnv.enabled,
		pitchEnvSemitones: sy.pitchEnv.semitones,
		pitchEnvDecayMs: sy.pitchEnv.decayMs,
		pitchMode: sy.pitchEnv.mode,
		pulseWidth: sy.pulse.width,
		sample: sy.sample,
		sampleLength: sy.sampleLength,
		randomWaves: sy.randomWaves,
		velocityRouting: sy.velocity,
		selectedKeyRoot: sy.tuning.selectedKeyRoot,
		globalOctaveOffset: sy.tuning.globalOctaveOffset,
		currentDefaultHz: sy.tuning.currentDefaultHz,
		delayEnabled: fx.delay.enabled,
		delaySync: fx.delay.sync,
		delayDivision: fx.delay.division,
		delayTime: fx.delay.time,
		delayFeedback: fx.delay.feedback,
		delayMix: fx.delay.mix,
		delayToneEnabled: fx.delay.toneEnabled,
		delayToneHz: fx.delay.toneHz,
		delayToneType: fx.delay.toneType,
		delayPingPong: fx.delay.pingPong,
		driveEnabled: fx.drive.enabled,
		driveType: fx.drive.type,
		driveAmount: fx.drive.amount,
		driveTone: fx.drive.tone,
		driveMix: fx.drive.mix,
		driveCrush: fx.drive.crush,
		reverbEnabled: fx.reverb.enabled,
		reverbMix: fx.reverb.mix,
		reverbDecay: fx.reverb.decay,
		reverbTone: fx.reverb.tone,
		reverbReverse: fx.reverb.reverse,
		reverbSwell: fx.reverb.swell,
		tapeEnabled: fx.tape.enabled,
		tapeAge: fx.tape.age,
		tapeWobble: fx.tape.wobble,
		tapeMode: fx.tape.mode,
		tapePhone: fx.tape.phone,
		pumpEnabled: fx.pump.enabled,
		pumpAmount: fx.pump.amount,
		instruments: st.instruments,
		patternSlots: st.patterns.slots,
		currentSlot: st.patterns.current,
		chain: st.patterns.chain,
		chainOn: st.patterns.chainOn,
		chainRepeats: st.patterns.repeats,
		chainChop: st.patterns.chainChop,
		chainCrash: st.patterns.chainCrash,
		style: st.patterns.style,
		styleFlavor: st.patterns.styleFlavor,
		songParts: st.patterns.songParts,
		melodyUi: st.melody,
		selectedWaveform: st.selectedWaveform,
	};
}

// Build START

const pumpSaved = (p: Pump): { pump?: Pump } => (p.enabled || p.amount !== PUMP_DEFAULTS.amount ? { pump: { ...p } } : {});

// All saved settings as a plain, serializable object
export function buildSnapshot(st: ProjectState) {
	const {
		currentTheme, stepLength, collapsibleState, seqOpen, setStepLength,
		volume, tempo, swing, feel,
		envelopeEnabled, ampEnvAttackMs, ampEnvDecayMs,
		filterEnabled, filterCutoff, filterResonance, filterEnvAmount, filterEnvDecayMs,
		noiseEnabled, noiseColor, noiseAmount, noiseMask, noiseAttackBurst, noiseBurstMs,
		unisonEnabled, unisonVoices, detuneCents, stereoSpread, unisonMaxVoices,
		lfoEnabled, lfoRate, lfoDepth, lfoDepths, lfoTarget, lfoWaveform, lfoSync, lfoDivision, lfoRetrigger, lfoBipolar,
		fmEnabled, fmModFreq, fmIndex, fmRatio,
		pitchEnvEnabled, pitchEnvSemitones, pitchEnvDecayMs, pitchMode, pulseWidth, sample, sampleLength, randomWaves, velocityRouting,
		selectedKeyRoot, globalOctaveOffset, currentDefaultHz,
		delayEnabled, delaySync, delayDivision, delayTime, delayFeedback, delayMix, delayToneEnabled, delayToneHz, delayToneType, delayPingPong,
		driveEnabled, driveType, driveAmount, driveTone, driveMix, driveCrush,
		reverbEnabled, reverbMix, reverbDecay, reverbTone, reverbReverse, reverbSwell,
		tapeEnabled, tapeAge, tapeWobble, tapeMode, tapePhone, pumpEnabled, pumpAmount,
		instruments, patternSlots, currentSlot, chain, chainOn, chainRepeats, chainChop, chainCrash, style, styleFlavor, songParts, melodyUi, selectedWaveform,
	} = byName(st);

	const snap = {
		meta: {

		},
		ui: {
			currentTheme: currentTheme.value,
			stepLength: stepLength.value,
			collapsibleState: JSON.parse(JSON.stringify(collapsibleState)),
			seqOpen: seqOpen.value,
		},
		transport: {
			volume: volume.value,
			tempo: tempo.value,
			swing: swing.value,
			...(feel.value ? { feel: feel.value } : {}), // (Tight: none, as in a project from before item 87)
		},
		synth: {
			envelope: {
				enabled: envelopeEnabled.value,
				attackMs: ampEnvAttackMs.value,
				decayMs: ampEnvDecayMs.value,
			},
			filter: {
				enabled: filterEnabled.value,
				cutoff: filterCutoff.value,
				resonance: filterResonance.value,
				envAmount: filterEnvAmount.value,
				envDecayMs: filterEnvDecayMs.value,
			},
			noise: {
				enabled: noiseEnabled.value,
				type: 'legacy',
				color: noiseColor.value,
				amount: noiseAmount.value,
				mask: [...noiseMask.value],
				attackBurst: noiseAttackBurst.value,
				burstMs: noiseBurstMs.value,
			},
			unison: {
				enabled: unisonEnabled.value,
				voices: unisonVoices.value,
				detuneCents: detuneCents.value,
				stereoSpread: stereoSpread.value,
			},
			lfo: {
				enabled: lfoEnabled.value,
				rate: lfoRate.value,
				depth: lfoDepth.value,
				// The current target's entry is always the knob's own depth
				depths: { ...lfoDepths.value, [lfoTarget.value]: lfoDepth.value },
				target: lfoTarget.value,
				waveform: lfoWaveform.value,
				sync: lfoSync.value,
				division: lfoDivision.value,
				retrigger: lfoRetrigger.value,
				bipolar: lfoBipolar.value,
			},
			fm: {
				enabled: fmEnabled.value,
				modFreq: fmModFreq.value,
				index: fmIndex.value,
				ratio: fmRatio.value,
			},
			pitchEnv: {
				enabled: pitchEnvEnabled.value,
				semitones: pitchEnvSemitones.value,
				decayMs: pitchEnvDecayMs.value,
				mode: pitchMode.value
			},
			pulse: { width: pulseWidth.value },
			sample: sample.value,
			sampleLength: sampleLength.value,
			randomWaves: [...randomWaves.value],
			velocity: {
				decay: velocityRouting.decay.value,
				cutoff: velocityRouting.cutoff.value,
				pitchEnv: velocityRouting.pitchEnv.value,
				noise: velocityRouting.noise.value,
			},
			tuning: {
				selectedKeyRoot: selectedKeyRoot.value,
				globalOctaveOffset: globalOctaveOffset.value,
			}
		},
		fx: {
			delay: {
				enabled: delayEnabled.value,
				sync: delaySync.value,
				division: delayDivision.value,
				time: delayTime.value,
				feedback: delayFeedback.value,
				mix: delayMix.value,
				toneEnabled: delayToneEnabled.value,
				toneHz: delayToneHz.value,
				toneType: delayToneType.value,
				pingPong: delayPingPong.value,
			},
			drive: {
				enabled: driveEnabled.value,
				type: driveType.value,
				amount: driveAmount.value,
				tone: driveTone.value,
				mix: driveMix.value,
				crush: driveCrush.value,
			},
			reverb: {
				enabled: reverbEnabled.value,
				mix: reverbMix.value,
				decay: reverbDecay.value,
				tone: reverbTone.value,
				reverse: reverbReverse.value,
				swell: reverbSwell.value,
			},
			tape: {
				enabled: tapeEnabled.value,
				age: tapeAge.value,
				wobble: tapeWobble.value,
				mode: tapeMode.value,
				phone: tapePhone.value,
			},
			// Pump, once it's used (so a project without it is saved, and shared, as it was before it)
			...pumpSaved({ enabled: pumpEnabled.value, amount: pumpAmount.value }),

		},
		instruments: instruments.value.map(i => ({
			name: i.name,
			label: i.label,
			type: i.type,
			isCustom: i.isCustom,
			muted: i.muted,
			channelVolume: i.channelVolume,
			steps: [...i.steps],
			velocities: [...i.velocities],
			pitches: i.pitches ? [...i.pitches] : null,
			waveforms: (i as any).waveforms ? [...(i as any).waveforms] : null,
			ratchets: i.ratchets ? [...i.ratchets] : null,
			repeatNotes: i.repeatNotes ? [...i.repeatNotes] : null,
			accents: i.accents ? [...i.accents] : null,
			slides: i.slides ? [...i.slides] : null,
			// Every (item 75): only when a step has one, so a project stays as small as before
			...(everyUsed(i.every) ? { every: [...i.every!] } : {}),
		})),

		// Patterns A–F: the current slot is the synth lane as it is now
		patterns: {
			current: currentSlot.value,
			slots: patternSlots.value.map((slot, idx) => {
				if (idx !== currentSlot.value) return slot ? JSON.parse(JSON.stringify(slot)) : null;
				const lane = instruments.value.find(i => i.name === 'synth-voice');
				return lane ? slotFromLane(lane, currentDefaultHz.value, st.bass.lane, st.drums.rows, noiseMask.value,
					{ pulseMode: st.drift.pulseMode, pulseDepth: st.drift.pulseDepth }) : null;
			}),
			chain: [...chain.value],
			chainOn: chainOn.value,
			// Each cell's repeats (item 53): ×1, ×2, ×4 or ×8
			chainRepeats: [...chainRepeats.value],
			// Chop in the song (item 75): the cells marked, only once one is
			...(chainChop.value.some(Boolean) ? { chainChop: [...chainChop.value] } : {}),
			// The crash marks (item 79), where any is marked
			...(chainCrash.value.some(Boolean) ? { chainCrash: [...chainCrash.value] } : {}),
			// The sweep's marks (item 106), and which one, once it isn't the Boom as it's meant
			...(st.patterns.chainSweep.value.some(Boolean) ? { chainSweep: [...st.patterns.chainSweep.value] } : {}),
			...(sweepChanged(st.patterns.sweep) ? { sweep: { ...st.patterns.sweep } } : {}),
			// Which crash, its Level and its Tune (item 104), once it isn't the Sizzle as it was
			...(crashChanged(st.patterns.crash) ? { crash: { ...st.patterns.crash } } : {}),
			// The ambient sounds on in each pattern (item 82), where any is
			...(st.patterns.solos.value.some(Boolean) ? { solos: [...st.patterns.solos.value] } : {}),
			...(anyAmbience(st.patterns.ambience.value) ? { ambience: st.patterns.ambience.value.map((l) => (l.length ? [...l] : null)) } : {}),
			// The style the dice roll in (item 64), and its flavour last rolled
			style: style.value,
			styleFlavor: styleFlavor.value,
			// Each slot's place in the song (item 69): the part the Song dice made it as, or null;
			// only once a song is rolled (a factory project's share link stays as short)
			...(songParts.value.some(Boolean) ? { songParts: slotPartsSaved(songParts.value) } : {}),
			// What was rolled, in words (item 92), once something was
			...(st.patterns.rolled.value ? { rolled: st.patterns.rolled.value } : {}),
		},

		// The Bass machine: its sound, mute and level, and its lane (the current slot's Bass track)
		bass: {
			sound: bassSoundSnapshot(st.bass.sound),
			muted: st.bass.lane.muted,
			level: st.bass.lane.level,
			pedals: st.bass.lane.pedals,
			lane: {
				...Object.fromEntries(BASS_FIELDS.map((f) => [f, [...st.bass.lane[f]]])) as Record<(typeof BASS_FIELDS)[number], any[]>,
				// Every (item 75): only when a step has one
				...(everyUsed(st.bass.lane.every) ? { every: [...st.bass.lane.every] } : {}),
			},
		},

		// The Drums machine: its slots, kept sounds, mute, level, Pedals and rows
		drums: drumsSnapshot(st.drums),

		// The Drift machine: its sound, mute, level, Pedals, length and chords
		drift: driftSnapshot(st.drift),

		// The rail's mixer: Rhythm's Pedals (Bass's is in `bass`), and each machine's FX and Solo
		mixer: { rhythm: { pedals: st.mixer.rhythmPedals.value }, ...mixSnapshot(st.mixer.mix) },

		// Chop (item 65): on or off, its Cut, Fill, Every and Depth
		chop: chopSnapshot(st.chop),
		// The ambient sounds' knobs (item 82): only with one on, or once one is turned; Near-Far and Breathe
		// (item 94) only away from the middle
		...(anyAmbience(st.patterns.ambience.value) || st.ambience.level !== AMBIENCE_LEVEL_DEFAULT || st.ambience.distance || st.ambience.breathe ? { ambience: { level: st.ambience.level, ...(st.ambience.even ? { even: true } : {}),
			...(st.ambience.distance ? { distance: st.ambience.distance } : {}), ...(st.ambience.breathe ? { breathe: st.ambience.breathe } : {}) } } : {}),
		master: { enabled: st.master.enabled.value },

		// melodyUi mirrors the Melody Maker panel, which reports every change through events
		melody: {
			keyRoot: melodyUi.keyRoot,
			keyScale: melodyUi.keyScale,
			rangePreset: melodyUi.rangePreset,
			arpPattern: melodyUi.arpPattern,
			arpRate: melodyUi.arpRate,
			arpOctaves: melodyUi.arpOctaves,
			arpTones: melodyUi.arpTones,
			arpSkip: melodyUi.arpSkip,
			mode: melodyUi.mode,
			...(melodyUi.keyAt ? { keyAt: { ...melodyUi.keyAt } } : {}), // (only once a key has been picked)
		},

		selectedWaveform: selectedWaveform.value,
	};
	// A pattern's own pedals and mix (item 73): `fx` and the mix's fields are the song's (kept
	// aside while the pattern showing has its own), and each pattern's own is `patterns.own`, only
	// once one has (an older project, or one without, stays as it was)
	if (showsOwn(st, 'pedals')) {
		const { pump, ...fx } = songPedals(st);
		snap.fx = { ...fx, ...pumpSaved(pump) };
	}
	if (showsOwn(st, 'mix')) songMixIntoSnapshot(snap, songMix(st));
	const own = ownNow(st);
	const aside = st.patterns.ownAside.value;
	return { ...snap, patterns: { ...snap.patterns, ...(anyOwn(own) ? { own: ownSoundsSnapshot(own) } : {}), ...(anyOwn(aside) ? { ownAside: ownSoundsSnapshot(aside) } : {}) } };
}

export type ProjectSnapshot = ReturnType<typeof buildSnapshot>;

// Build END

// Apply START

// What a saved number may be (item 86): a file or a link can be damaged, and the app opens it all the
// same. Each is held to what the app can play: its knob's range or a little more, so whatever a
// version of the app could save opens as it was. Anything but a number leaves the setting as it is.
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
function hold(r: Ref<number>, v: unknown, lo: number, hi: number) {
	if (isNumber(v)) r.value = Math.min(hi, Math.max(lo, v));
}
/** A saved word, if the app knows it */
function word<T extends string>(r: Ref<T>, v: unknown, known: readonly T[]) {
	if ((known as readonly unknown[]).includes(v)) r.value = v as T;
}
const oneOf = <T,>(v: unknown, known: readonly T[]): v is T => (known as readonly unknown[]).includes(v);
/** A saved list fitted to n steps */
function fit<T>(a: unknown, n: number, fill: T, each: (x: unknown) => T): T[] {
	const arr = Array.isArray(a) ? a : [];
	return Array.from({ length: n }, (_, i) => (i < arr.length ? each(arr[i]) : fill));
}
const within = (d: number, lo: number, hi: number) => (x: unknown) => (isNumber(x) ? Math.min(hi, Math.max(lo, x)) : d);

const KEYS = Object.keys(NOTE_TO_SEMITONE) as KeyRoot[]; // every spelling the app reads (Db, G#...)
const SCALES: readonly MelodyUi['keyScale'][] = ['none', 'major', 'naturalMinor', 'pentMajor', 'pentMinor', 'dorian', 'lydian', 'mixolydian', 'harmonicMinor', 'phrygian'];
const ARP_PATTERNS: readonly MelodyUi['arpPattern'][] = ['up', 'down', 'updown', 'random'];

// Restore settings from a snapshot (a saved or imported project). Missing parts are left as
// they are, so older projects still load.
export function applySnapshot(st: ProjectState, s: any) {
	const {
		currentTheme, stepLength, collapsibleState, seqOpen, setStepLength,
		volume, tempo, swing, feel,
		envelopeEnabled, ampEnvAttackMs, ampEnvDecayMs,
		filterEnabled, filterCutoff, filterResonance, filterEnvAmount, filterEnvDecayMs,
		noiseEnabled, noiseColor, noiseAmount, noiseMask, noiseAttackBurst, noiseBurstMs,
		unisonEnabled, unisonVoices, detuneCents, stereoSpread, unisonMaxVoices,
		lfoEnabled, lfoRate, lfoDepth, lfoDepths, lfoTarget, lfoWaveform, lfoSync, lfoDivision, lfoRetrigger, lfoBipolar,
		fmEnabled, fmModFreq, fmIndex, fmRatio,
		pitchEnvEnabled, pitchEnvSemitones, pitchEnvDecayMs, pitchMode, pulseWidth, sample, sampleLength, randomWaves, velocityRouting,
		selectedKeyRoot, globalOctaveOffset, currentDefaultHz,
		delayEnabled, delaySync, delayDivision, delayTime, delayFeedback, delayMix, delayToneEnabled, delayToneHz, delayToneType, delayPingPong,
		driveEnabled, driveType, driveAmount, driveTone, driveMix, driveCrush,
		reverbEnabled, reverbMix, reverbDecay, reverbTone, reverbReverse, reverbSwell,
		tapeEnabled, tapeAge, tapeWobble, tapeMode, tapePhone, pumpEnabled, pumpAmount,
		instruments, patternSlots, currentSlot, chain, chainOn, chainRepeats, chainChop, chainCrash, style, styleFlavor, songParts, melodyUi, selectedWaveform,
	} = byName(st);

	if (!s || typeof s !== 'object') return;
	// Each pattern's own pedals and mix (item 73): a whole project (one that has its patterns)
	// puts them away first, so the settings are the song's and a field it lacks keeps the song's
	// value, and loads its own at the end (loadOwnSounds). A part of one (a preset's pedals, a
	// share link's settings) changes what the pattern showing plays, as the screen shows it.
	const whole = (s.patterns && typeof s.patterns === 'object') || (Array.isArray(s.instruments) && s.instruments.length > 0);
	if (whole) clearOwnSounds(st);

	// UI
	if (s.ui) {
		if (typeof s.ui.currentTheme === 'string') currentTheme.value = s.ui.currentTheme;
		setStepLength();
		if (s.ui.seqOpen != null) seqOpen.value = !!s.ui.seqOpen;
		if (s.ui.collapsibleState) {
			Object.keys(collapsibleState).forEach((k) => {
				if (k in s.ui.collapsibleState) (collapsibleState as any)[k] = !!s.ui.collapsibleState[k];
			});
		}
	}

	// Transport
	if (s.transport) {
		hold(volume, s.transport.volume, 0, 1);
		hold(tempo, s.transport.tempo, 20, 300);
		hold(swing, s.transport.swing, 0, 0.5);
		// Feel (item 87): Tight in a project that says nothing of it, as every one saved before it played
		if (whole || s.transport.feel != null) feel.value = within(0, 0, 1)(s.transport.feel);
	}

	// Synth core
	const syn = s.synth || {};
	if (syn.envelope) {
		envelopeEnabled.value = !!syn.envelope.enabled;
		hold(ampEnvAttackMs, syn.envelope.attackMs, 0, 2000);
		hold(ampEnvDecayMs, syn.envelope.decayMs, 1, 10000);
	}
	if (syn.filter) {
		filterEnabled.value = !!syn.filter.enabled;
		hold(filterCutoff, syn.filter.cutoff, 20, 20000);
		hold(filterResonance, syn.filter.resonance, 0, 20);
		// Projects saved before the filter envelope: none (0 octaves), default decay
		filterEnvAmount.value = typeof syn.filter.envAmount === 'number' ? Math.max(-5, Math.min(5, syn.filter.envAmount)) : 0;
		filterEnvDecayMs.value = within(200, 1, 10000)(syn.filter.envDecayMs);
	}

	if (syn.noise) {
		noiseEnabled.value = !!syn.noise.enabled;

		if (typeof syn.noise.color === 'number') {
			noiseColor.value = Math.max(0, Math.min(1, syn.noise.color));
		} else {
			const legacy = String(syn.noise.type ?? '').toLowerCase();
			const map: Record<string, number> = { brown: 0.0, pink: 0.25, white: 0.5, blue: 0.75, violet: 1.0 };
			noiseColor.value = map[legacy] ?? 0.5;
		}

		hold(noiseAmount, syn.noise.amount, 0, 1);

		if (Array.isArray(syn.noise.mask)) {
			noiseMask.value = fit(syn.noise.mask, stepLength.value, true, (x) => !!x);
		} else if (!noiseMask.value?.length) {
			noiseMask.value = Array(stepLength.value).fill(true);
		}
		if (typeof syn.noise.attackBurst === 'boolean') noiseAttackBurst.value = syn.noise.attackBurst;
		hold(noiseBurstMs, syn.noise.burstMs, 1, 2000);
	}

	if (syn.unison) {
		unisonEnabled.value = !!syn.unison.enabled;
		if (typeof syn.unison.voices === 'number') {
			// 2–4 voices (unison.ts), and no more than this device plays. One voice with unison
			// on sounded the same as off (before PR 52 the knob went down to 1), so it opens off,
			// with the default count for when it's turned on; 5 or 6 open as 4.
			if (syn.unison.voices < UNISON_VOICES_MIN) {
				unisonEnabled.value = false;
				unisonVoices.value = Math.min(unisonMaxVoices.value, UNISON_VOICES_DEFAULT);
			} else {
				unisonVoices.value = Math.min(unisonMaxVoices.value, clampUnisonVoices(syn.unison.voices));
			}
		}
		hold(detuneCents, syn.unison.detuneCents, 0, 100);
		hold(stereoSpread, syn.unison.stereoSpread, 0, 100);
	}
	if (syn.lfo) {
		lfoEnabled.value = !!syn.lfo.enabled;
		hold(lfoRate, syn.lfo.rate, 0.01, 100);
		hold(lfoDepth, syn.lfo.depth, 0, 5000);

		if (syn.lfo.target) {
			lfoTarget.value = isLfoTarget(syn.lfo.target) ? syn.lfo.target : RHYTHM_DEFAULTS.lfo.target;
		}

		// Saved since PR 65; a project from before gets the defaults for the other targets
		lfoDepths.value = lfoDepthsFrom(syn.lfo.depths);

		word(lfoWaveform as Ref<string>, syn.lfo.waveform, ['sine', 'square', 'triangle', 'sawtooth']);
		if (typeof syn.lfo.sync === 'boolean') lfoSync.value = syn.lfo.sync;
		// Only a division the Rate knob has (an unknown one would play, but the knob couldn't show it)
		if (isLfoDivision(syn.lfo.division)) lfoDivision.value = syn.lfo.division;
		if (typeof syn.lfo.retrigger === 'boolean') lfoRetrigger.value = syn.lfo.retrigger;
		if (typeof syn.lfo.bipolar === 'boolean') lfoBipolar.value = syn.lfo.bipolar;
	}
	if (syn.fm) {
		fmEnabled.value = !!syn.fm.enabled;
		hold(fmModFreq, syn.fm.modFreq, 0, 20000);
		hold(fmIndex, syn.fm.index, 0, 100);
		// null is Free, the knob's own frequency (until item 86 it was left out, so a project saved on
		// Free opened on the ratio there was, a fresh page's Lock)
		if (syn.fm.ratio === null) fmRatio.value = null;
		else hold(fmRatio as Ref<number>, syn.fm.ratio, 0.01, 32);
	}
	if (syn.pitchEnv) {
		pitchEnvEnabled.value = !!syn.pitchEnv.enabled;
		hold(pitchEnvSemitones, syn.pitchEnv.semitones, -48, 48);
		hold(pitchEnvDecayMs, syn.pitchEnv.decayMs, 1, 10000);
		word(pitchMode as Ref<string>, syn.pitchEnv.mode, ['up', 'down', 'random']);
	}
	if (typeof syn.pulse?.width === 'number') {
		// 5–50%; a width above 50% (older projects) becomes its mirror, which sounds the same
		pulseWidth.value = foldPulseWidth(syn.pulse.width);
	} else if (!syn.pulse && syn.envelope) {
		// A whole project saved before the pulse wave: the default width (a square)
		pulseWidth.value = PULSE_WIDTH_DEFAULT;
	}
	if ('sample' in syn) {
		// The recording (a damaged one is dropped); a preset keeps it (applyPreset passes it on)
		sample.value = sampleFrom(syn.sample);
	} else if (syn.envelope) {
		// A whole project saved without one
		sample.value = null;
	}
	if (typeof syn.sampleLength === 'number') {
		sampleLength.value = clampSampleLength(syn.sampleLength);
	} else if (syn.envelope) {
		// A whole project saved before Length (PR 100): the whole recording, as before
		sampleLength.value = SAMPLE_LENGTH_DEFAULT;
	}
	if (Array.isArray(syn.randomWaves)) {
		// Known waves only, in the tiles' order; none lit is allowed (Random then picks from all).
		// A project saved before the recording could be in it (PR 100) keeps it out.
		randomWaves.value = RANDOM_WAVE_IDS.filter((w) => syn.randomWaves.includes(w));
	} else if (syn.envelope) {
		// A whole project saved before the pool was saved (PR 85): every wave, as a fresh page
		randomWaves.value = [...RANDOM_WAVE_IDS];
	}
	if (syn.velocity && typeof syn.velocity === 'object') {
		for (const k of VELOCITY_DESTINATIONS) {
			const v = syn.velocity[k];
			if (typeof v === 'number') velocityRouting[k].value = Math.max(-100, Math.min(100, v));
		}
		// Only Filter has a VEL switch since PR 67: an amount for Decay, the pitch sweep or the
		// noise (an older project's, a preset's) would play with no switch to show or undo it
		for (const k of VELOCITY_DESTINATIONS) if (!VELOCITY_SWITCHED.includes(k)) velocityRouting[k].value = 0;
	} else if (syn.envelope) {
		// A whole project saved before velocity routing: none
		for (const k of VELOCITY_DESTINATIONS) velocityRouting[k].value = 0;
	}
	if (syn.tuning) {
		word(selectedKeyRoot, syn.tuning.selectedKeyRoot, KEYS);
		hold(globalOctaveOffset, syn.tuning.globalOctaveOffset, -12, 12);
	}

	// FX
	if (s.fx?.delay) {
		delayEnabled.value = !!s.fx.delay.enabled;
		delaySync.value = !!s.fx.delay.sync;
		hold(delayTime, s.fx.delay.time, ...PEDAL_LIMITS.delay.time);
		// Projects saved before the division was saved: the division that matches the saved
		// time at the project's tempo, else the default (as the TIME knob showed)
		const d = s.fx.delay.division;
		delayDivision.value = isDelayDivision(d) ? d : (divisionForTime(delayTime.value, tempo.value) ?? DEFAULT_DELAY_DIVISION);
		// With sync on, the time is the division's at the tempo (older projects could hold a
		// time that didn't match the knob)
		if (delaySync.value) delayTime.value = syncedDelaySeconds(tempo.value, delayDivision.value);
		hold(delayFeedback, s.fx.delay.feedback, ...PEDAL_LIMITS.delay.feedback);
		hold(delayMix, s.fx.delay.mix, ...PEDAL_LIMITS.delay.mix);
		delayToneEnabled.value = !!s.fx.delay.toneEnabled;
		hold(delayToneHz, s.fx.delay.toneHz, ...PEDAL_LIMITS.delay.toneHz);
		word(delayToneType, s.fx.delay.toneType, ['lowpass', 'highpass']);
		delayPingPong.value = s.fx.delay.pingPong === true; // older projects: off
	}
	if (s.fx?.drive) {
		driveEnabled.value = !!s.fx.drive.enabled;
		if (s.fx.drive.type && typeof s.fx.drive.type === 'string') driveType.value = s.fx.drive.type;
		hold(driveAmount, s.fx.drive.amount, ...PEDAL_LIMITS.drive.amount);
		hold(driveTone, s.fx.drive.tone, ...PEDAL_LIMITS.drive.tone);
		hold(driveMix, s.fx.drive.mix, ...PEDAL_LIMITS.drive.mix);
		driveCrush.value = s.fx.drive.crush === true; // older projects: off
	}
	if (s.fx?.reverb) {
		reverbEnabled.value = !!s.fx.reverb.enabled;
		hold(reverbMix, s.fx.reverb.mix, ...PEDAL_LIMITS.reverb.mix);
		hold(reverbDecay, s.fx.reverb.decay, ...PEDAL_LIMITS.reverb.decay);
		hold(reverbTone, s.fx.reverb.tone, ...PEDAL_LIMITS.reverb.tone);
		// REV: off in a project saved before it; an unknown length is Next hit
		reverbReverse.value = s.fx.reverb.reverse === true;
		reverbSwell.value = isSwell(s.fx.reverb.swell) ? s.fx.reverb.swell : DEFAULT_SWELL;
	}
	if (s.fx?.tape || s.fx?.pump || s.fx?.delay || s.fx?.drive || s.fx?.reverb) {
		// The tape pedal: a project saved before it (it has the other pedals, not this one)
		// gets it off, at its starting values
		const t = s.fx.tape;
		const knob = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : fallback);
		tapeEnabled.value = t?.enabled === true;
		tapeAge.value = knob(t?.age, TAPE_DEFAULTS.age);
		tapeWobble.value = knob(t?.wobble, TAPE_DEFAULTS.wobble);
		tapeMode.value = clampTapeMode(t?.mode);
		tapePhone.value = t?.phone === true; // PHONE (the plan's item 14): older projects off
		pumpEnabled.value = s.fx.pump?.enabled === true; // Pump (item 105): the same
		pumpAmount.value = knob(s.fx.pump?.amount, PUMP_DEFAULTS.amount);
	}

	if (s.melody) {
		if (oneOf(s.melody.keyRoot, KEYS)) melodyUi.keyRoot = s.melody.keyRoot;
		if (oneOf(s.melody.keyScale, SCALES)) melodyUi.keyScale = s.melody.keyScale;
		// Range is Narrow or Wide since PR 76: Low, Mid and High (the same two octaves, an octave
		// apart; Pattern Tools' Octave arrows do that) open as Narrow, saved as 'mid'
		if (s.melody.rangePreset) melodyUi.rangePreset = s.melody.rangePreset === 'wide' ? 'wide' : 'mid';

		// Also keep arp aligned if present
		if (oneOf(s.melody.arpPattern, ARP_PATTERNS)) melodyUi.arpPattern = s.melody.arpPattern;
		{ const r = arpRateFrom(s.melody.arpRate); if (r) melodyUi.arpRate = r; }
		if (oneOf(s.melody.arpOctaves, [1, 2, 3] as const)) melodyUi.arpOctaves = s.melody.arpOctaves;
		if (['chord', 'seventh', 'scale'].includes(s.melody.arpTones)) melodyUi.arpTones = s.melody.arpTones;
		// Saved since PR 68 (the ⋯ menu's toggles weren't): a project from before gets the defaults
		melodyUi.arpSkip = typeof s.melody.arpSkip === 'boolean' ? s.melody.arpSkip : false;
		// Projects saved before PR 39 have no mode: Generate keeps what it was
		if (s.melody.mode === 'random' || s.melody.mode === 'arp') melodyUi.mode = s.melody.mode;
		// The key's place on the piano (item 102): the key's own note, or it's worked out from the song's
		const k = s.melody.keyAt, pc = NOTE_TO_SEMITONE[melodyUi.keyRoot], place = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 128 && (v as number) % 12 === pc;
		melodyUi.keyAt = place(k?.rhythm) && place(k?.bass) ? { rhythm: k.rhythm, bass: k.bass } : null;
		// The Melody Maker panel follows these through its initial-* props
	}

	// Instruments
	if (Array.isArray(s.instruments) && s.instruments.length) {
		// keep buffers on existing sample instruments; only copy serializable fields
		const mapByName = new Map<string, any>(s.instruments.map((i: any) => [i.name, i]));
		instruments.value.forEach((inst) => {
			const from = mapByName.get(inst.name);
			if (!from) return;
			inst.label = from.label ?? inst.label;
			inst.isCustom = !!from.isCustom;
			inst.muted = !!from.muted;
			inst.channelVolume = within(inst.channelVolume, 0, 1)(from.channelVolume);

			const n = stepLength.value, hz = currentDefaultHz.value;
			if (Array.isArray(from.steps)) inst.steps = fit(from.steps, n, false, (x) => !!x);
			if (Array.isArray(from.velocities)) inst.velocities = fit(from.velocities, n, 1, within(1, 0, 1));
			if (Array.isArray(from.pitches)) inst.pitches = fit(from.pitches, n, hz, within(hz, 1, 20000));
			// (a pad with no wave of its own plays the main one: an unknown name plays as a sine)
			if (Array.isArray(from.waveforms)) (inst as any).waveforms = fit(from.waveforms, n, null, (x) => (typeof x === 'string' ? x : null));
			// Ratchets (the synth lane): projects saved before them play one hit per step
			if (inst.ratchets) inst.ratchets = fit(from.ratchets, n, 1, clampRatchet);
			// What the repeats play (PR 58): projects saved before it play the pad's note each hit
			if (inst.repeatNotes) inst.repeatNotes = fit(from.repeatNotes, n, 'same', clampRepeatNotes);
			// Accent and Slide (the plan's item 42): projects saved before have none
			for (const f of ['accents', 'slides'] as const) if (inst[f]) inst[f] = fit(from[f], n, false, (x) => x === true);
			// Every (item 75): a project saved before, or with none, plays every step every bar
			if (inst.every) inst.every = fitEvery(from.every, n);
		});
		// The old sample lanes (kick, snare, hihat and user-loaded ones, hidden since long before
		// PR 120 removed them) aren't loaded: their steps go into the Drums rows below
	}


	// The Bass machine (the plan's item 4): a project saved before it has none (an empty lane,
	// the factory sound)
	const bassHz = bassDefaultHz(currentDefaultHz.value);
	if (s.bass && typeof s.bass === 'object') {
		applyBassSound(st.bass.sound, s.bass.sound);
		if (typeof s.bass.muted === 'boolean') st.bass.lane.muted = s.bass.muted;
		if (typeof s.bass.level === 'number' && Number.isFinite(s.bass.level)) st.bass.lane.level = Math.min(1, Math.max(0, s.bass.level));
		// Pedals (PR 116): a project from PR 115 has none, all through them as it played
		st.bass.lane.pedals = typeof s.bass.pedals === 'number' && Number.isFinite(s.bass.pedals) ? Math.min(1, Math.max(0, s.bass.pedals)) : 1;
		applyBassLane(st.bass.lane, s.bass.lane, stepLength.value, bassHz);
	} else if (Array.isArray(s.instruments) && s.instruments.length) {
		resetBass(st, stepLength.value, bassHz);
	}

	// The Drums machine (the plan's item 5): a project saved before it has none (the kit in its
	// slots, empty rows)
	if (s.drums && typeof s.drums === 'object') applyDrums(st.drums, s.drums, stepLength.value);
	else if (Array.isArray(s.instruments) && s.instruments.length) {
		resetDrums(st.drums, stepLength.value);
		drumsFromOldLanes(st.drums, s.instruments, stepLength.value);
	}

	// The Drift machine (the plan's item 6): a project saved before it has none (nothing held)
	if (s.drift && typeof s.drift === 'object') applyDrift(st.drift, s.drift);
	else if (Array.isArray(s.instruments) && s.instruments.length) resetDrift(st.drift);

	// The rail's mixer (PR 116): a project from before plays Rhythm all through the pedals
	const rp = s.mixer?.rhythm?.pedals;
	if (typeof rp === 'number' && Number.isFinite(rp)) st.mixer.rhythmPedals.value = Math.min(1, Math.max(0, rp));
	else if (Array.isArray(s.instruments) && s.instruments.length) st.mixer.rhythmPedals.value = 1;
	// FX and Solo (the plan's item 12): a project from before has every machine's FX on, no solo
	if (s.mixer && (s.mixer.fx || s.mixer.solo)) applyMix(st.mixer.mix, s.mixer);
	else if (Array.isArray(s.instruments) && s.instruments.length) resetMix(st.mixer.mix);
	// Chop (item 65): a project from before has it off (as File → New)
	if (s.chop && typeof s.chop === 'object') applyChop(st.chop, s.chop);
	else if (Array.isArray(s.instruments) && s.instruments.length) resetChop(st.chop);
	// The ambient sounds' knobs (item 82): a whole project without them has the defaults. Evened (item
	// 87) but in a project saved with one on before that
	if (whole || s.ambience) {
		st.ambience.level = ambienceLevelFrom(s.ambience?.level);
		st.ambience.even = evenFrom(s.ambience, s.patterns?.ambience);
		st.ambience.distance = ambienceSideFrom(s.ambience?.distance);
		st.ambience.breathe = ambienceSideFrom(s.ambience?.breathe);
	}
	// The master switch (item 68): off in a project saved before it, as Chop is
	if (s.master && typeof s.master === 'object') st.master.enabled.value = s.master.enabled === true;
	else if (Array.isArray(s.instruments) && s.instruments.length) st.master.enabled.value = false;

	// Patterns (PR 109): a project saved before them has its pattern in A, B–F empty; one saved
	// with four (A–D, before item 70) has E and F empty. The
	// current slot's pattern is the lane's (above), as it always was. A slot saved before slots
	// kept their own waves and noise (the plan's item 13) gets the project's, which were shared;
	// likewise Drift's Pulse (item 40), the current slot's being Drift's own (above).
	if (s.patterns && typeof s.patterns === 'object') {
		const synthLane = instruments.value.find((i: any) => i.name === 'synth-voice') as any;
		patternSlots.value = slotsFrom(s.patterns.slots, stepLength.value, currentDefaultHz.value, bassHz,
			{ waveforms: synthLane?.waveforms ?? null, noise: noiseMask.value ?? null,
				pulse: { pulseMode: st.drift.pulseMode, pulseDepth: st.drift.pulseDepth } });
		currentSlot.value = slotIndexFrom(s.patterns.current);
		// The chain (PR 110): a project from PR 109 has none
		chain.value = chainFrom(s.patterns.chain);
		chainOn.value = s.patterns.chainOn === true;
		// Its repeats (item 53): a project from before them, every cell ×1 (its 8 cells the first 8)
		chainRepeats.value = repeatsFrom(s.patterns.chainRepeats);
		// Chop's marks (item 75): a project from before them, none (Chop plays in every cell)
		chainChop.value = chainChopFrom(s.patterns.chainChop);
		// The crash marks (item 79): a project from before them, none
		chainCrash.value = chainCrashFrom(s.patterns.chainCrash);
		st.patterns.chainSweep.value = chainSweepFrom(s.patterns.chainSweep); // (item 106: a project from before it, none)
		Object.assign(st.patterns.sweep, sweepFrom(s.patterns.sweep));
		Object.assign(st.patterns.crash, crashFrom(s.patterns.crash)); // (item 104: a project from before it, the Sizzle as it was)
		// The style (item 64): a project from before styles, or with one no longer offered, Any
		style.value = styleIdFrom(s.patterns.style, s.patterns.styleFlavor);
		styleFlavor.value = flavorIdFrom(s.patterns.styleFlavor, style.value);
		// Each slot's place (item 69): a project from before, none
		songParts.value = slotPartsFrom(s.patterns.songParts);
		// What was rolled, in words (item 92): a project from before, none
		st.patterns.rolled.value = rolledFrom(s.patterns.rolled);
		// The ambient sounds (item 82): a project from before, none
		st.patterns.ambience.value = ambienceFrom(s.patterns.ambience, patternSlots.value.length);
		// The drum solos (item 113): a project from before, none
		st.patterns.solos.value = solosFrom(s.patterns.solos, patternSlots.value.length);
	} else if (Array.isArray(s.instruments) && s.instruments.length) {
		patternSlots.value = emptySlots();
		currentSlot.value = 0;
		chain.value = emptyChain();
		chainOn.value = false;
		chainRepeats.value = emptyRepeats();
		chainChop.value = emptyChainChop();
		st.patterns.chainSweep.value = emptyChainSweep();
		Object.assign(st.patterns.sweep, sweepDefaults());
		chainCrash.value = emptyChainCrash();
		Object.assign(st.patterns.crash, crashDefaults());
		style.value = ANY_STYLE;
		styleFlavor.value = '';
		songParts.value = slotPartsFrom(null);
		st.patterns.rolled.value = '';
		st.patterns.ambience.value = noAmbience(patternSlots.value.length);
		st.patterns.solos.value = noSolos(patternSlots.value.length);
	}

	word(selectedWaveform, s.selectedWaveform, PAD_WAVE_IDS);

	// A pattern's own pedals and mix (item 73), each read onto the song's; the pattern showing's
	// into the settings. A project from before, or without: none
	if (whole) loadOwnSounds(st, s.patterns?.own, s.patterns?.ownAside);
}

// The Bass lane's default note: the key's root two octaves under the pads' (A1, 55 Hz), in its range
export function bassDefaultHz(padHz: number) {
	let hz = padHz > 0 && Number.isFinite(padHz) ? padHz / 4 : BASS_MIN_HZ;
	while (hz > BASS_MAX_HZ) hz /= 2;
	while (hz < BASS_MIN_HZ) hz *= 2;
	return hz;
}

// A saved Bass lane into the lane, its lists fitted to n steps
function applyBassLane(lane: BassLane, from: any, n: number, hz: number) {
	if (!from || typeof from !== 'object') return;
	const yes = (x: unknown) => x === true;
	lane.steps = fit(from.steps, n, false, yes);
	lane.velocities = fit(from.velocities, n, 1, within(1, 0, 1));
	lane.pitches = fit(from.pitches, n, hz, within(hz, BASS_MIN_HZ / 2, BASS_MAX_HZ * 2));
	lane.accents = fit(from.accents, n, false, yes);
	lane.slides = fit(from.slides, n, false, yes);
	lane.ties = fit(from.ties, n, false, yes);
	lane.every = fitEvery(from.every, n);
}

// The Bass machine back to File → New's: its sound, an empty lane, unmuted at its level
function resetBass(st: ProjectState, n: number, hz: number) {
	resetBassSound(st.bass.sound);
	const lane = st.bass.lane;
	lane.muted = false;
	lane.level = BASS_LEVEL_DEFAULT;
	lane.pedals = 1;
	lane.steps = Array(n).fill(false);
	lane.velocities = Array(n).fill(1);
	lane.pitches = Array(n).fill(hz);
	lane.accents = Array(n).fill(false);
	lane.slides = Array(n).fill(false);
	lane.ties = Array(n).fill(false);
	lane.every = Array(n).fill('all');
}

// Apply END

// Factory defaults START

// Every saved setting back to its default, as for File → New. These values must match the
// refs' starting values in DrumSequencer.vue (a browser test checks that they do).
export function resetToFactoryDefaults(st: ProjectState) {
	const {
		currentTheme, stepLength, collapsibleState, seqOpen, setStepLength,
		volume, tempo, swing, feel,
		noiseMask, sample, sampleLength,
		selectedKeyRoot, globalOctaveOffset, currentDefaultHz,
		instruments, patternSlots, currentSlot, chain, chainOn, chainRepeats, chainChop, chainCrash, style, styleFlavor, songParts, melodyUi, selectedWaveform,
	} = byName(st);

	// Every pattern the song's pedals and mix again (item 73), before they reset
	clearOwnSounds(st);
	currentTheme.value = '';
	seqOpen.value = false;
	(Object.keys(collapsibleState) as Array<keyof typeof collapsibleState>)
		.forEach((k) => { collapsibleState[k] = undefined; });

	// grid length
	setStepLength();

	// transport (first: the synced delay time below follows the tempo)
	volume.value = 0.75;
	tempo.value = DEFAULT_TEMPO;
	swing.value = 0;
	feel.value = 0;

	// synth and effects
	resetSoundToFactoryDefaults(st);
	noiseMask.value = Array(stepLength.value).fill(true);
	// The recording goes with the project (a sound preset keeps it, so it isn't in the above),
	// and so does how much of it plays
	sample.value = null;
	sampleLength.value = SAMPLE_LENGTH_DEFAULT;
	// Pump too: the song's, whatever the Synth's sound (item 105)
	st.fx.pump.enabled.value = PUMP_DEFAULTS.enabled;
	st.fx.pump.amount.value = PUMP_DEFAULTS.amount;

	selectedKeyRoot.value = 'A';
	globalOctaveOffset.value = 0;

	melodyUi.keyRoot = 'A';
	melodyUi.keyScale = 'naturalMinor';
	melodyUi.rangePreset = 'mid';
	melodyUi.arpPattern = 'up';
	melodyUi.arpRate = '1/16';
	melodyUi.arpOctaves = 1;
	melodyUi.arpTones = 'chord';
	melodyUi.arpSkip = false;
	melodyUi.mode = 'random';
	melodyUi.keyAt = null;

	// instruments
	instruments.value.forEach((i: any) => {
		i.muted = false;
		i.channelVolume = 0.5;
		i.steps = Array(stepLength.value).fill(false);
		i.velocities = Array(stepLength.value).fill(1);
		if (i.pitches) i.pitches = Array(stepLength.value).fill(currentDefaultHz.value);
		if (i.waveforms) i.waveforms = Array(stepLength.value).fill('sine');
		if (i.ratchets) i.ratchets = Array(stepLength.value).fill(1);
		if (i.repeatNotes) i.repeatNotes = Array(stepLength.value).fill('same');
		if (i.accents) i.accents = Array(stepLength.value).fill(false);
		if (i.slides) i.slides = Array(stepLength.value).fill(false);
		if (i.every) i.every = Array(stepLength.value).fill('all');
	});
	patternSlots.value = emptySlots();
	currentSlot.value = 0;
	chain.value = emptyChain();
	chainOn.value = false;
	chainRepeats.value = emptyRepeats();
	chainChop.value = emptyChainChop();
	st.patterns.chainSweep.value = emptyChainSweep();
	Object.assign(st.patterns.sweep, sweepDefaults());
	chainCrash.value = emptyChainCrash();
	Object.assign(st.patterns.crash, crashDefaults());
	style.value = ANY_STYLE;
	styleFlavor.value = '';
	songParts.value = slotPartsFrom(null);
	st.patterns.rolled.value = '';
	resetBass(st, stepLength.value, bassDefaultHz(currentDefaultHz.value));
	resetDrums(st.drums, stepLength.value);
	resetDrift(st.drift);
	st.mixer.rhythmPedals.value = 1;
	resetMix(st.mixer.mix);
	resetChop(st.chop);
	st.patterns.ambience.value = noAmbience(patternSlots.value.length);
	st.patterns.solos.value = noSolos(patternSlots.value.length);
	st.ambience.level = AMBIENCE_LEVEL_DEFAULT;
	st.ambience.even = true;
	st.ambience.distance = 0;
	st.ambience.breathe = 0;
	st.master.enabled.value = false;

	selectedWaveform.value = 'sine';
}

// The old hidden sample lanes (removed in PR 120): a project from before the Drums machine whose
// kick, snare or hihat lane has steps on gets them in the Drums rows (Kick, Snare, Hat), with
// their velocities and mutes; the custom lanes' samples were never saved, so they're dropped
const OLD_LANE_ROWS: Record<string, number> = { kick: 0, snare: 1, hihat: 3 };
export function drumsFromOldLanes(drums: Drums, lanes: any[], n: number) {
	for (const lane of lanes) {
		const row = OLD_LANE_ROWS[lane?.name];
		if (row === undefined || !Array.isArray(lane.steps) || !lane.steps.some(Boolean)) continue;
		drums.rows[row] = fitDrumRow({ steps: lane.steps, velocities: lane.velocities }, n);
		if (lane.muted === true) drums.slots[row].muted = true;
	}
}

// The sound back to its defaults: every synth and effect setting, except what belongs to the
// pattern (the key and octave, which tune the pads, and which steps get noise) and the wave
// (the main wave and each pad's). File → New uses it, and a preset (src/lib/presets/) starts
// from it. The synced delay time follows the current tempo.
export function resetSoundToFactoryDefaults(st: ProjectState) {
	const {
		tempo,
		delayEnabled, delaySync, delayDivision, delayTime, delayFeedback, delayMix, delayToneEnabled, delayToneHz, delayToneType, delayPingPong,
		driveEnabled, driveType, driveAmount, driveTone, driveMix, driveCrush,
		reverbEnabled, reverbMix, reverbDecay, reverbTone, reverbReverse, reverbSwell,
		tapeEnabled, tapeAge, tapeWobble, tapeMode, tapePhone,
	} = byName(st);

	// The synth: the Rhythm machine's factory sound (src/lib/machines/rhythm.ts)
	resetRhythmSound(st.synth);

	// FX: Delay
	delayEnabled.value = false;
	delaySync.value = true;
	delayDivision.value = DEFAULT_DELAY_DIVISION;
	delayTime.value = syncedDelaySeconds(tempo.value, DEFAULT_DELAY_DIVISION); // 0.5 s at 90 BPM
	delayFeedback.value = 0.3;
	delayMix.value = 0.3;
	delayToneEnabled.value = true;
	delayToneHz.value = 5000;
	delayToneType.value = 'lowpass';
	delayPingPong.value = false;

	// FX: Drive
	driveEnabled.value = false;
	driveType.value = 'overdrive';
	driveAmount.value = 0.4;
	driveTone.value = 5000;
	driveMix.value = 0.5;
	driveCrush.value = false;

	// FX: Reverb
	reverbEnabled.value = false;
	reverbMix.value = 0.18;
	reverbDecay.value = 1.4;
	reverbTone.value = 0.6;
	reverbReverse.value = false;
	reverbSwell.value = DEFAULT_SWELL;

	// FX: Tape
	tapeEnabled.value = false;
	tapeAge.value = TAPE_DEFAULTS.age;
	tapeWobble.value = TAPE_DEFAULTS.wobble;
	tapeMode.value = TAPE_DEFAULTS.mode;
	tapePhone.value = TAPE_DEFAULTS.phone;
}

// Factory defaults END
