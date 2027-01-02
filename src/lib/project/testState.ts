// src/lib/project/testState.ts
// For unit tests only (snapshot.test.ts, presets.test.ts): settings shaped like
// DrumSequencer's ProjectState, with helpers to reset, change and read them. Not used by the app.

import { crashDefaults } from '../../audio/crash';
import { sweepDefaults } from '../machines/sweep';
import { encodeSample } from '../../audio/sample';
import { SLOT_COUNT, emptyChain, emptyChainChop, emptyRepeats, emptyRhythm, emptySlots, type Chain, type Slots } from '../patterns/slots';
import { ref, reactive, computed } from 'vue';
import { createBass } from '../machines/bass';
import { createDrums } from '../machines/drums';
import { createDrift, DRIFT_FOLLOW_LENGTH } from '../machines/drift';
import { createMix } from '../machines/mix';
import { noAmbience, type SlotAmbience } from '../machines/ambience';
import { noSolos, type PatternSolos } from '../machines/drummer';
import { createChop } from '../machines/chop';
import type { SlotPart } from '../patterns/songParts';
import { noOwnSounds, type OwnSounds } from '../machines/ownSound';
import { putOwnSound, readMix, readPedals, setOwn } from './ownSoundState';
import {
	buildSnapshot,
	resetToFactoryDefaults,
	type ProjectState,
	type Instrument,
	type KeyRoot,
} from './snapshot';
import type { PadWave } from '../../audio/waves';

export const STEPS = 16;
const EVERY_ALL = ['all', '1/2', '2/2', '1/4', '4/4', '1-3/4', '3-4/4'] as const;
const lane = (name: string, type: Instrument['type'], extra: Partial<Instrument> = {}): Instrument => ({
	name, label: name, type, isCustom: false, muted: true, channelVolume: 0.9,
	steps: Array(STEPS).fill(true), velocities: Array(STEPS).fill(0.3), ...extra,
});

// Settings like DrumSequencer's, filled with arbitrary values. fresh() resets them to the
// factory defaults, as File → New does.
export function makeState(maxVoices = 4): ProjectState { // 4 on a computer, 3 on a phone
	const stepLength = ref(STEPS);
	const selectedKeyRoot = ref<KeyRoot>('C');
	const globalOctaveOffset = ref(2);
	const instruments = ref<Instrument[]>([
		lane('synth-voice', 'synth', { pitches: Array(STEPS).fill(1), waveforms: Array(STEPS).fill('square'), ratchets: Array(STEPS).fill(2), repeatNotes: Array(STEPS).fill('same'), accents: Array(STEPS).fill(false), slides: Array(STEPS).fill(false), every: Array(STEPS).fill('all') }),
	]);
	const noiseMask = ref<boolean[]>(Array(STEPS).fill(false));
	const resize = <T,>(arr: T[], fill: T) =>
		(arr.length < STEPS ? [...arr, ...Array(STEPS - arr.length).fill(fill)] : arr.slice(0, STEPS));
	return {
		ui: {
			currentTheme: ref('x'),
			stepLength,
			collapsibleState: reactive<Record<string, boolean | undefined>>({ melody: true, fx: false }),
			seqOpen: ref(true),
		},
		transport: { volume: ref(0.1), tempo: ref(140), swing: ref(0.5), feel: ref(0.9) },
		synth: {
			envelope: { enabled: ref(false), attackMs: ref(1), decayMs: ref(2) },
			filter: { enabled: ref(false), cutoff: ref(1), resonance: ref(2), envAmount: ref(3), envDecayMs: ref(9) },
			noise: {
				enabled: ref(true), color: ref(0.9), amount: ref(0.9), mask: noiseMask,
				attackBurst: ref(true), burstMs: ref(5),
			},
			unison: {
				enabled: ref(true), voices: ref(2), detuneCents: ref(1), stereoSpread: ref(1),
				maxVoices: computed(() => maxVoices),
			},
			lfo: {
				enabled: ref(false), rate: ref(1), depth: ref(1), depths: ref({ pitch: 1, filter: 1, pwm: 1, amp: 1, fm: 1 }),
				target: ref('filter'), waveform: ref('square'),
				sync: ref(false), division: ref('1/4'), retrigger: ref(true), bipolar: ref(true),
			},
			fm: { enabled: ref(true), modFreq: ref(1), index: ref(1), ratio: ref(null) },
			pitchEnv: { enabled: ref(false), semitones: ref(5), decayMs: ref(1), mode: ref('down') },
			pulse: { width: ref(7) },
			sample: ref(null),
			sampleLength: ref(0.3),
			randomWaves: ref(['glass']),
			velocity: { decay: ref(1), cutoff: ref(2), pitchEnv: ref(3), noise: ref(4) },
			tuning: {
				selectedKeyRoot,
				globalOctaveOffset,
				// Like the app's: an untouched pad's pitch follows the key and octave
				currentDefaultHz: computed(() => (selectedKeyRoot.value === 'A' ? 220 : 999) * 2 ** globalOctaveOffset.value),
			},
		},
		fx: {
			delay: {
				enabled: ref(true), sync: ref(false), division: ref('1/64'), time: ref(1), feedback: ref(0.9), mix: ref(0.9),
				toneEnabled: ref(false), toneHz: ref(1), toneType: ref('highpass'),
				pingPong: ref(true),
			},
			drive: { enabled: ref(true), type: ref('fuzz'), amount: ref(0.9), tone: ref(1), mix: ref(0.9), crush: ref(true) },
			reverb: { enabled: ref(true), mix: ref(0.9), decay: ref(5), tone: ref(0.1), reverse: ref(true), swell: ref('1/2') },
			tape: { enabled: ref(true), age: ref(0.9), wobble: ref(0.9), mode: ref<'tape' | 'vinyl'>('vinyl'), phone: ref(true) },
			pump: { enabled: ref(true), amount: ref(0.9) },
		},
		instruments,
		bass: {
			sound: (() => { const b = createBass(); b.cutoff.value = 41; b.wave.value = 'square'; return b; })(),
			lane: reactive({
				muted: true, level: 0.1, pedals: 0.3, steps: Array(STEPS).fill(true), velocities: Array(STEPS).fill(0.2),
				pitches: Array(STEPS).fill(40), accents: Array(STEPS).fill(true), slides: Array(STEPS).fill(true), ties: Array(STEPS).fill(true),
				every: Array(STEPS).fill('all'),
			}),
		},
		drums: (() => { const d = createDrums(STEPS); d.level = 0.15; return d; })(),
		drift: (() => { const d = createDrift(); d.level = 0.12; d.voices = 7; return d; })(),
		mixer: { rhythmPedals: ref(0.2), mix: createMix() },
		chop: (() => { const c = createChop(); c.enabled = true; c.cut = 'scatter'; c.depth = 0.2; return c; })(),
		master: { enabled: ref(false) },
		patterns: { slots: ref<Slots>(emptySlots()), current: ref(0), chain: ref<Chain>(emptyChain()), chainOn: ref(false), repeats: ref<number[]>(emptyRepeats()),
			style: ref('any'), styleFlavor: ref(''), rolled: ref(''), songParts: ref<(SlotPart | null)[]>(Array(SLOT_COUNT).fill(null)),
			chainChop: ref<boolean[]>(emptyChainChop().map((_, i) => i === 0)), chainCrash: ref<boolean[]>(emptyChainChop()), crash: reactive(crashDefaults()), chainSweep: ref<boolean[]>(emptyChainChop()), sweep: reactive(sweepDefaults()), own: ref<OwnSounds>(noOwnSounds()), songSound: {}, ownAside: ref<OwnSounds>(noOwnSounds()),
			ambience: ref<SlotAmbience>(noAmbience(SLOT_COUNT).map((l, i) => (i === 1 ? ['wind'] : l))),
			solos: ref<PatternSolos>(noSolos(SLOT_COUNT).map((w, i) => (i === 4 ? 'open' : w))) },
		ambience: { level: 0.9, even: true, distance: 0.5, breathe: -0.5 },
		melody: reactive({
			keyRoot: 'C', keyScale: 'major', rangePreset: 'wide', arpPattern: 'down', arpRate: '1/16',
			arpOctaves: 3, arpTones: 'scale', arpSkip: false, mode: 'random', keyAt: { rhythm: 48, bass: 36 },
		}),
		selectedWaveform: ref<PadWave>('square'),
		setStepLength: () => {
			instruments.value.forEach(inst => {
				inst.steps = resize(inst.steps, false);
				inst.velocities = resize(inst.velocities, 1);
			});
			noiseMask.value = resize(noiseMask.value, true);
			stepLength.value = STEPS;
		},
	};
}

export function fresh(maxVoices = 4) {
	const st = makeState(maxVoices);
	resetToFactoryDefaults(st);
	return st;
}

// What a project file would hold: plain JSON
export const asSaved = (st: ProjectState) => JSON.parse(JSON.stringify(buildSnapshot(st)));

// Every saved setting, changed away from its default
export function changeEverything(st: ProjectState) {
	const { transport: t, synth: s, fx } = st;
	t.volume.value = 0.5; t.tempo.value = 123; t.swing.value = 0.25; t.feel.value = 0.4;
	s.envelope.enabled.value = false; s.envelope.attackMs.value = 7; s.envelope.decayMs.value = 900;
	s.filter.enabled.value = false; s.filter.cutoff.value = 1200; s.filter.resonance.value = 3;
	s.filter.envAmount.value = -2.5; s.filter.envDecayMs.value = 80;
	s.noise.enabled.value = true; s.noise.color.value = 0.8; s.noise.amount.value = 0.6;
	s.noise.mask.value = s.noise.mask.value.map((_, i) => i % 2 === 0);
	s.noise.attackBurst.value = true; s.noise.burstMs.value = 40;
	s.unison.enabled.value = true; s.unison.voices.value = 4; s.unison.detuneCents.value = 30; s.unison.stereoSpread.value = 80;
	s.lfo.enabled.value = false; s.lfo.rate.value = 2; s.lfo.depth.value = 30; s.lfo.target.value = 'amp';
	s.lfo.depths.value = { pitch: 60, filter: 300, pwm: 30, amp: 30, fm: 20 };
	s.lfo.waveform.value = 'square'; s.lfo.sync.value = false; s.lfo.division.value = '1/16';
	s.lfo.retrigger.value = true; s.lfo.bipolar.value = true;
	s.fm.enabled.value = true; s.fm.modFreq.value = 440; s.fm.index.value = 9; s.fm.ratio.value = 2;
	s.pitchEnv.enabled.value = false; s.pitchEnv.semitones.value = 12; s.pitchEnv.decayMs.value = 50; s.pitchEnv.mode.value = 'random';
	s.pulse.width.value = 25;
	s.sample.value = { data: encodeSample(Float32Array.from([0, 0.5, -0.5, 0.25, -1])), sampleRate: 44100 };
	s.sampleLength.value = 0.4;
	s.randomWaves.value = ['triangle', 'pulse', 'sample'];
	// Only the cutoff has a VEL switch (PR 67): the others load as 0 whatever is saved
	s.velocity.cutoff.value = -40;
	s.tuning.selectedKeyRoot.value = 'Eb'; s.tuning.globalOctaveOffset.value = -1;
	fx.delay.enabled.value = true; fx.delay.sync.value = false; fx.delay.division.value = '1/4'; fx.delay.time.value = 0.45; fx.delay.feedback.value = 0.6;
	fx.delay.mix.value = 0.4; fx.delay.toneEnabled.value = false; fx.delay.toneHz.value = 2000; fx.delay.toneType.value = 'highpass';
	fx.delay.pingPong.value = true;
	fx.drive.enabled.value = true; fx.drive.type.value = 'fuzz'; fx.drive.amount.value = 0.8; fx.drive.tone.value = 3000; fx.drive.mix.value = 0.7; fx.drive.crush.value = true;
	fx.reverb.enabled.value = true; fx.reverb.mix.value = 0.5; fx.reverb.decay.value = 3; fx.reverb.tone.value = 0.2; fx.reverb.reverse.value = true; fx.reverb.swell.value = '1/4';
	fx.tape.enabled.value = true; fx.tape.age.value = 0.7; fx.tape.wobble.value = 0.6; fx.tape.mode.value = 'vinyl'; fx.tape.phone.value = true;
	fx.pump.enabled.value = true; fx.pump.amount.value = 0.35;
	Object.assign(st.melody, {
		keyRoot: 'D', keyScale: 'dorian', rangePreset: 'wide', arpPattern: 'updown', arpRate: '1/8', arpOctaves: 2, arpTones: 'seventh',
		arpSkip: true, mode: 'arp', keyAt: { rhythm: 62, bass: 38 },
	});
	st.selectedWaveform.value = 'gtr-howl';
	const synth = st.instruments.value.find(i => i.name === 'synth-voice')!;
	synth.muted = true; synth.channelVolume = 0.8;
	synth.steps = synth.steps.map((_, i) => i % 4 === 0);
	synth.velocities = synth.velocities.map((_, i) => i / 20);
	synth.pitches = synth.pitches!.map((_, i) => 300 + i);
	synth.waveforms = synth.waveforms!.map((_, i) => (i % 2 ? 'triangle' : 'square'));
	synth.ratchets = synth.ratchets!.map((_, i) => (i % 4) + 1);
	synth.repeatNotes = synth.repeatNotes!.map((_, i) => ['same', 'up', 'down'][i % 3]);
	// Accent and Slide (the plan's item 42)
	synth.accents = synth.accents!.map((_, i) => i % 3 === 0);
	synth.slides = synth.slides!.map((_, i) => i % 5 === 1);
	// Every, as a drum step's (item 75)
	synth.every = synth.every!.map((_, i) => EVERY_ALL[(i + 1) % 7]);
	// The Bass machine
	const bs = st.bass.sound;
	bs.wave.value = 'square'; bs.sub.value = 0.2; bs.cutoff.value = 900; bs.resonance.value = 0.9; bs.envAmount.value = 1.5;
	bs.decayMs.value = 700; bs.accent.value = 0.3; bs.slideMs.value = 150;
	bs.move.value = 'growl'; bs.moveSpeed.value = 'mix'; bs.moveDepth.value = 0.65; // (item 105)
	const bl = st.bass.lane;
	bl.muted = true; bl.level = 0.35; bl.pedals = 0.45;
	st.mixer.rhythmPedals.value = 0.7;
	st.mixer.mix.fx.drums = false; st.mixer.mix.solo.bass = true;
	// Chop (item 65)
	Object.assign(st.chop, { enabled: true, cut: 'trance', fill: 'spin', every: 8, depth: 0.6 });
	// The ambient sounds (item 82)
	st.patterns.ambience.value = [['rain', 'thunder'], [], ['waves'], [], ['crickets', 'wind'], []];
	st.patterns.solos.value = [null, 'round', null, 'open', null, null];
	st.ambience.level = 0.25;
	st.ambience.even = false;
	st.ambience.distance = -0.4;
	st.ambience.breathe = 0.7;
	// The master switch (item 68)
	st.master.enabled.value = true;
	bl.steps = bl.steps.map((_, i) => i % 3 === 0);
	bl.velocities = bl.velocities.map((_, i) => 0.4 + i / 50);
	bl.pitches = bl.pitches.map((_, i) => 50 + i);
	bl.accents = bl.accents.map((_, i) => i % 5 === 0);
	bl.slides = bl.slides.map((_, i) => i % 7 === 0);
	bl.ties = bl.ties.map((_, i) => i === 9);
	bl.every = bl.every.map((_, i) => EVERY_ALL[(i + 3) % 7]);
	// The Drums machine: every slot changed, two kept sounds (one in slot 4), every row
	const dr = st.drums;
	// The drummer (item 106)
	dr.drummer = { on: true, kit: 'made', style: 'dusty', busy: 0.35, room: 0.45, grit: 0.55, behind: -4, parts: [{ tune: 2.5, decay: 0.6, level: 0.5 }, { tune: -3, decay: 0.7, level: 0.4 }, { tune: 1, decay: 0.8, level: 0.3 }] };
	dr.kept = [{ id: 'kept:2', name: 'Kept 2', data: 'AAAAAAEAAgADAA==', sampleRate: 22050 }, { id: 'kept:5', name: 'Boom', data: 'AQACAAMA', sampleRate: 48000, file: true }];
	// and a hit made of the Synth, in slot 2 (item 90)
	dr.made = [{ id: 'made:2', name: 'Tonk', hz: 210, wave: 'pulse', synth: { envelope: { attackMs: 2, decayMs: 120 }, filter: { cutoff: 900, resonance: 2, envAmount: 2, envDecayMs: 90 },
		pitchEnv: { semitones: 12, decayMs: 40 }, noise: { amount: 0.3, color: 0.6, burstMs: 40 }, fm: { ratio: 2.5, index: 3 }, pulse: { width: 30 } } }];
	dr.slots = dr.slots.map((sl, i) => ({ sound: i === 3 ? 'kept:5' : i === 1 ? 'made:2' : i === 0 ? 'kit:hat' : sl.sound, tune: i - 3, decay: 0.3 + i / 10, level: 0.2 + i / 10, muted: i === 1, snap: i === 2 }));
	dr.muted = true; dr.level = 0.33; dr.pedals = 0.4;
	// Every row's steps and velocities, and its steps' variations (item 34)
	dr.rows = dr.rows.map((r, k) => ({
		steps: r.steps.map((_, i) => (i + k) % 3 === 0), velocities: r.velocities.map((_, i) => 0.3 + (i + k) / 40),
		repeats: r.repeats.map((_, i) => 1 + ((i + k) % 4)), chances: r.chances.map((_, i) => [100, 75, 50, 25][(i + 2 * k) % 4]),
		every: r.every.map((_, i) => EVERY_ALL[(i + k) % 7]), ghosts: r.ghosts.map((_, i) => (i + k) % 7 === 2),
	}));
	// The Drift machine: every setting, and chords in all 8 bars
	const df = st.drift;
	df.voices = 3; df.drift = 0.9; df.wave = 0.1; df.spread = 0.2; df.cutoff = 600; df.attack = 2.5; df.release = 0.5;
	df.motionShape = 'wander'; df.motionRate = 16; df.motionDepth = 0.35;
	df.pulseMode = '1/8'; df.pulseDepth = 0.45;
	df.octave = -1; df.voicing = 'lowroot';
	df.particle = 0.45; df.grain = 'drops'; df.spinShape = 'bounce'; df.spinLength = 'chord'; df.body = 'reverse';
	df.muted = true; df.level = 0.4; df.pedals = 0.25;
	// following the patterns (below): a bar for each, A–F (item 70)
	df.length = DRIFT_FOLLOW_LENGTH;
	df.chords = df.chords.map((r, b) => r.map((_, k) => (b + k) % 2 === 0));
	// Strike and Lift (item 43): bars 3 and 6 struck, 4 and 8 lifted
	df.strikes = df.strikes.map((_, b) => b === 2 || b === 5);
	df.lifts = df.lifts.map((_, b) => b === 3 || b === 7);
	// following the patterns (item 53)
	df.follow = true;
	// Patterns A–F: C is playing (the lane above), B and E hold other patterns
	st.patterns.current.value = 2;
	const b = emptyRhythm(STEPS, 330);
	b.steps = b.steps.map((_, i) => i % 3 === 0);
	b.velocities = b.velocities.map((_, i) => 0.5 + i / 40);
	b.pitches = b.pitches.map((_, i) => 200 + 10 * i);
	b.ratchets = b.ratchets.map((_, i) => (i % 2) + 1);
	b.repeatNotes = b.repeatNotes.map((_, i) => (i % 2 ? 'up' : 'same'));
	b.accents = b.accents.map((_, i) => i % 4 === 2);
	b.slides = b.slides.map((_, i) => i === 7);
	b.every = b.steps.map((_, i) => EVERY_ALL[(i + 2) % 7]);
	// Its own waves and noise (the plan's item 13)
	b.waveforms = b.steps.map((_, i) => (i % 2 ? 'square' : 'glass'));
	b.noise = b.steps.map((_, i) => i % 4 !== 1);
	// and Drift's Pulse (the plan's item 40)
	// E (item 70): B's turned over
	const e = { ...b, steps: b.steps.map((x) => !x) };
	// and a bass line of its own, with Every (item 75)
	const eBass = { machine: 'bass' as const, steps: b.steps.map((_, i) => i % 4 === 1), velocities: b.steps.map(() => 0.7),
		pitches: b.steps.map((_, i) => 55 + i), accents: b.steps.map((_, i) => i === 5), slides: b.steps.map(() => false),
		ties: b.steps.map(() => false), every: b.steps.map((_, i) => EVERY_ALL[i % 7]) };
	st.patterns.slots.value = [null, { tracks: [b, { machine: 'drift', pulseMode: 'duck', pulseDepth: 0.3 }] }, null, null, { tracks: [e, eBass] }, null];
	st.patterns.chain.value = [4, 2, 1, 2, null, 3, null, null, null, 5, 0, null, null, null, null, 1];
	st.patterns.chainOn.value = true;
	// and its repeats (item 53)
	st.patterns.repeats.value = [1, 2, 1, 4, 1, 8, 1, 1, 1, 1, 2, 1, 1, 1, 1, 4];
	// Chop in the song (item 75): two cells marked
	st.patterns.chainChop.value = st.patterns.chainChop.value.map((_, i) => i === 1 || i === 9);
	st.patterns.chainCrash.value = st.patterns.chainCrash.value.map((_, i) => i === 4 || i === 12);
	Object.assign(st.patterns.crash, { sound: 'backwards', level: 1.4, tune: -5 });
	st.patterns.chainSweep.value = st.patterns.chainSweep.value.map((_, i) => i === 3);
	Object.assign(st.patterns.sweep, { sound: 'both', level: 0.8, bars: 2 });
	// The style and its flavour last rolled (item 64)
	st.patterns.style.value = 'club';
	st.patterns.styleFlavor.value = 'house-acid';
	// and what was rolled, in words (item 92)
	st.patterns.rolled.value = 'Club · Acid: Minor loop';
	// and each slot's place in the song (item 69)
	st.patterns.songParts.value = [
		{ degree: 0, energy: 'main', fill: 'none', openHats: false, drumsOut: 'kick', bassHold: false, answerStep: 1, main: true },
		{ degree: 3, energy: 'answer', fill: 'snare', openHats: true, drumsOut: 'kick', bassHold: false, answerStep: -1, push: true,
			vary: 'backwards', seed: 12345, bassLine: 'walk', groove: 'half', color: 'seventh', shift: 8, quality: [0, 4, 7] },
		null,
		{ degree: 4, energy: 'breakdown', fill: 'toms', openHats: false, drumsOut: 'all', bassHold: true, answerStep: 1 },
		// E an intro (item 70)
		{ degree: 0, energy: 'intro', fill: 'none', openHats: false, drumsOut: 'kick', bassHold: false, answerStep: 1, keep: ['bass', 'drums'] },
		// F as item 90 makes one: in a key of its own, what it is in the song, Phase's and Marbles' marks
		{ degree: 0, energy: 'break', fill: 'none', openHats: false, drumsOut: 'kick', bassHold: false, answerStep: 1, key: 2, how: 3, role: 'break', offset: 5, flip: true, seed: 7 },
	];
	// A pattern's own pedals and mix (item 73): E both, B a mix, and C, showing, pedals (so the
	// settings, as above, are C's, the song's kept aside, a little different)
	const pedals = readPedals(st), mix = readMix(st);
	putOwnSound(st, 4, {
		pedals: { ...pedals, tape: { ...pedals.tape, enabled: !pedals.tape.enabled, phone: !pedals.tape.phone }, pump: { enabled: !pedals.pump.enabled, amount: 0.8 }, reverb: { ...pedals.reverb, decay: 6.5, mix: 0.61 } },
		mix: { ...mix, drums: { level: 0.25, pedals: 0.9, fx: !mix.drums.fx }, drift: { ...mix.drift, level: 0.95 } },
	});
	putOwnSound(st, 1, { mix: { ...mix, rhythm: { level: 0.15, pedals: 0.35, fx: true }, bass: { ...mix.bass, pedals: 0.05 } } });
	setOwn(st, 'pedals', true);
	const song = st.patterns.songSound.pedals!;
	song.delay.feedback = 0.66;
	song.drive.amount = 0.83;
	song.reverb.swell = '1/2';
}

// Leaf values of an object, by path ("synth.lfo.rate", "instruments.3.steps", ...)
export function leaves(o: any, path = ''): Record<string, unknown> {
	if (o === null || typeof o !== 'object' || Array.isArray(o)) return { [path]: JSON.stringify(o) };
	return Object.assign({}, ...Object.keys(o).map(k => leaves(o[k], path ? `${path}.${k}` : k)));
}
