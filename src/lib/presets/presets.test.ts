import { describe, it, expect } from 'vitest';
import { applyPreset, soundKey, soundKeys } from './presets';
import { PRESETS } from './library';
import { randomPreset, OPEN_FROM_HZ, SWEEP_REF_HZ, SWEEP_SHARE } from './random';
import { buildSnapshot, resetSoundToFactoryDefaults } from '../project/snapshot';
import { STEPS, fresh, asSaved, changeEverything, leaves } from '../project/testState';
import { WAVE_IDS } from '../../audio/waves';
import { isDelayDivision } from '../delaySync';
import { isSwell } from '../../audio/reverb/reverse';
import { showingPedals } from '../machines/ownSound';
import { driftPulseOf, emptyRhythm, loadIntoLane, slotFromLane, slotHasSteps } from '../patterns/slots';
import { makeSong, rollSong } from '../patterns/song';
import { DRIFT_SOUNDS, driftSoundKeys } from '../machines/driftPresets';
import { bassVoice } from '../machines/bass';
import { driftVoice } from '../machines/drift';
import { seededRandom } from '../random';
import { VELOCITY_SWITCH_AMOUNT } from '../../audio/velocity';
import { LFO_DEPTH_MAX } from '../../audio/lfo';

// Each knob's range (the panels in src/components/modules/), by snapshot path
const RANGES: Record<string, [number, number]> = {
	'synth.envelope.attackMs': [1, 100],
	'synth.envelope.decayMs': [50, 2000],
	'synth.filter.cutoff': [100, 10000],
	'synth.filter.resonance': [0.1, 20],
	'synth.filter.envAmount': [-5, 5],
	'synth.filter.envDecayMs': [5, 2000],
	'synth.noise.color': [0, 1],
	'synth.noise.amount': [0, 1],
	'synth.noise.burstMs': [5, 250],
	'synth.unison.voices': [1, 3], // phones have three
	'synth.unison.detuneCents': [0, 100],
	'synth.unison.stereoSpread': [0, 100],
	'synth.lfo.rate': [0.1, 20],
	'synth.fm.modFreq': [1, 5000],
	'synth.fm.index': [0, 50],
	'synth.pitchEnv.semitones': [0, 48],
	'synth.pitchEnv.decayMs': [5, 2000],
	'synth.pulse.width': [5, 50],
	'synth.velocity.decay': [-100, 100],
	'synth.velocity.cutoff': [-100, 100],
	'synth.velocity.pitchEnv': [-100, 100],
	'synth.velocity.noise': [-100, 100],
	'fx.delay.mix': [0, 1],
	'fx.drive.amount': [0, 1],
	'fx.drive.tone': [100, 10000],
	'fx.drive.mix': [0, 1],
	'fx.reverb.mix': [0, 1],
	'fx.reverb.decay': [0.2, 4],
	'fx.reverb.tone': [0, 1],
	'fx.tape.age': [0, 1],
	'fx.tape.wobble': [0, 1],
};
const LFO_DIVISIONS = ['1/1', '1/2', '1/4', '1/8.', '1/8', '1/8T', '1/16', '1/32'];

// Knobs whose panel rounds what it's given to its step: a value off the step would be changed
const KNOB_STEPS: Record<string, number> = {
	'synth.envelope.attackMs': 1,
	'synth.envelope.decayMs': 1,
	'synth.filter.cutoff': 1,
	'synth.filter.envAmount': 0.1,
	'synth.filter.envDecayMs': 1,
	'synth.noise.burstMs': 1,
	'synth.unison.voices': 1,
	'synth.unison.detuneCents': 1,
	'synth.unison.stereoSpread': 1,
	'synth.pitchEnv.semitones': 1,
	'synth.pitchEnv.decayMs': 1,
	'synth.pulse.width': 1,
	'synth.velocity.decay': 1,
	'synth.velocity.cutoff': 1,
	'synth.velocity.pitchEnv': 1,
	'synth.velocity.noise': 1,
};

// Every setting a preset sets exists, within its knob's range, and on its step
function expectValid(p: (typeof PRESETS)[number], where: string) {
	const known = Object.keys(soundLeaves(asSaved(fresh())));
	const lfoTarget = p.synth?.lfo?.target ?? 'pitch';
	expect(WAVE_IDS, `${where}: wave`).toContain(p.wave);
	for (const [path, json] of Object.entries(presetLeaves(p))) {
		const at = `${where}: ${path}`;
		expect(known, at).toContain(path);
		const v = JSON.parse(json as string);
		if (RANGES[path]) {
			expect(v, at).toBeGreaterThanOrEqual(RANGES[path][0]);
			expect(v, at).toBeLessThanOrEqual(RANGES[path][1]);
		}
		const step = KNOB_STEPS[path];
		if (step) expect(Math.abs(v / step - Math.round(v / step)), at).toBeLessThan(1e-9);
		if (path === 'synth.lfo.depth') expect(v, at).toBeLessThanOrEqual(LFO_DEPTH_MAX[lfoTarget]);
		if (path === 'synth.lfo.division') expect(LFO_DIVISIONS, at).toContain(v);
		if (path === 'synth.fm.ratio') expect([1, 1.5, 2, null], at).toContain(v);
		if (path === 'synth.pitchEnv.mode') expect(['up', 'down', 'random'], at).toContain(v);
		if (path === 'fx.delay.division') expect(isDelayDivision(v), at).toBe(true);
		if (path === 'fx.reverb.swell') expect(isSwell(v), at).toBe(true);
	}
}

// The same "random" numbers every run (mulberry32)
function seeded(seed: number) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
const ROLLS = Array.from({ length: 500 }, (_, i) => randomPreset(seeded(i + 1)));

// The preset's own settings, by snapshot path. Its LFO depth is also its target's remembered
// depth (synth.lfo.depths), which the snapshot always shows as the knob's own.
const presetLeaves = (p: (typeof PRESETS)[number]) => {
	const own = leaves({ synth: p.synth ?? {}, fx: p.fx ?? {} });
	const lfo = (p.synth as any)?.lfo;
	if (typeof lfo?.depth === 'number') own[`synth.lfo.depths.${lfo.target ?? 'pitch'}`] = JSON.stringify(lfo.depth);
	return own;
};

// Every sound setting of a snapshot (what soundKey compares: the pedals the pattern showing
// plays, item 73, but Pump, the song's: item 105), by path
const soundLeaves = (snap: any) => {
	const all = leaves({ synth: snap.synth, fx: showingPedals(snap) });
	return Object.fromEntries(Object.entries(all).filter(([path]) =>
		!/^fx\.pump\.|^synth\.tuning\.|^synth\.sample(Length)?\b|^synth\.noise\.(mask|type)$|^fx\.delay\.time$/.test(path)));
};

describe('the preset library', () => {
	it('has six presets with short, distinct names and known waves', () => {
		expect(PRESETS.map(p => p.label)).toEqual(['Keys', 'Pizz', 'Metal', 'Pluck', 'Acid', 'Bell']);
		expect(new Set(PRESETS.map(p => p.id)).size).toBe(PRESETS.length);
		for (const p of PRESETS) {
			expect(p.label.length).toBeLessThanOrEqual(5);
			expect(p.description.length).toBeGreaterThan(10);
			expect(WAVE_IDS).toContain(p.wave);
		}
	});

	it('only sets settings that exist, within their knobs\' ranges and on their steps', () => {
		for (const p of PRESETS) expectValid(p, p.id);
	});

	it('sets velocity amounts a VEL switch can turn off and on again', () => {
		const amounts = PRESETS.flatMap(p => Object.values(p.synth?.velocity ?? {}));
		expect(amounts.length).toBeGreaterThan(0);
		for (const a of amounts) expect(a).toBe(VELOCITY_SWITCH_AMOUNT);
	});
});

describe('applying a preset', () => {
	it('sets its own settings, and every other sound setting to its default', () => {
		const defaults = soundLeaves(asSaved(fresh()));
		for (const p of PRESETS) {
			const st = fresh();
			changeEverything(st);
			applyPreset(st, p);
			const own = presetLeaves(p);
			const sound = soundLeaves(asSaved(st));
			for (const [path, v] of Object.entries(sound)) {
				expect(v, `${p.id}: ${path}`).toBe(path in own ? own[path] : defaults[path]);
			}
		}
	});

	it('puts its wave on every pad and as the main wave', () => {
		for (const p of PRESETS) {
			const st = fresh();
			changeEverything(st); // mixed pad waves
			applyPreset(st, p);
			expect(st.selectedWaveform.value).toBe(p.wave);
			const lane = st.instruments.value.find(i => i.name === 'synth-voice')!;
			expect(lane.waveforms).toEqual(Array(STEPS).fill(p.wave));
		}
	});

	it('puts its wave on every pattern slot\'s pads, leaving their noise and the slots never used', () => {
		const st = fresh();
		changeEverything(st); // B has its own waves and noise
		const noiseB = (st.patterns.slots.value[1]!.tracks[0] as any).noise;
		applyPreset(st, PRESETS[2]);
		const b = st.patterns.slots.value[1]!.tracks[0] as any;
		expect(b.waveforms).toEqual(Array(STEPS).fill(PRESETS[2].wave));
		expect(b.noise).toEqual(noiseB);
		expect(st.patterns.slots.value[0]).toBeNull();
	});

	it('leaves the pattern, tempo, swing, volume, key and Melody Maker alone', () => {
		const st = fresh();
		changeEverything(st);
		const before = asSaved(st);
		applyPreset(st, PRESETS[3]);
		const after = asSaved(st);
		expect(after.transport).toEqual(before.transport);
		expect(after.melody).toEqual(before.melody);
		expect(after.ui).toEqual(before.ui);
		expect(after.synth.tuning).toEqual(before.synth.tuning);
		expect(after.synth.noise.mask).toEqual(before.synth.noise.mask);
		// The recording isn't part of a preset: it stays for the 'sample' wave
		expect(after.synth.sample).toEqual(before.synth.sample);
		expect(after.synth.sample).not.toBeNull();
		expect(after.synth.sampleLength).toBe(before.synth.sampleLength);
		const withoutWaves = (snap: any) => snap.instruments.map(({ waveforms, ...rest }: any) => rest);
		expect(withoutWaves(after)).toEqual(withoutWaves(before));
	});

	it('sounds the same whatever was set before it', () => {
		for (const p of PRESETS) {
			const fromNew = fresh();
			applyPreset(fromNew, p);
			const fromChanged = fresh();
			changeEverything(fromChanged); // also a different tempo: the delay time follows it
			applyPreset(fromChanged, PRESETS[(PRESETS.indexOf(p) + 1) % PRESETS.length]);
			applyPreset(fromChanged, p);
			expect(soundKey(buildSnapshot(fromChanged)), p.id).toBe(soundKey(buildSnapshot(fromNew)));
		}
	});

	it('keeps the synced delay time at the division and the current tempo', () => {
		const st = fresh();
		st.transport.tempo.value = 120;
		applyPreset(st, PRESETS.find(p => p.id === 'pluck')!);
		expect(st.fx.delay.division.value).toBe('1/8.');
		expect(st.fx.delay.time.value).toBeCloseTo(0.375); // a dotted eighth at 120 BPM
	});

	it('keeps unison within what the device plays', () => {
		const phone = fresh(3);
		applyPreset(phone, PRESETS.find(p => p.id === 'pluck')!);
		expect(phone.synth.unison.voices.value).toBeLessThanOrEqual(3);
	});
});

describe('resetting the sound', () => {
	it('is File → New for the synth and effects, and leaves the rest alone', () => {
		const st = fresh();
		changeEverything(st);
		const before = asSaved(st);
		resetSoundToFactoryDefaults(st);
		const after = asSaved(st);
		const factory = asSaved(fresh());
		expect(after.synth).toEqual({
			...factory.synth,
			noise: { ...factory.synth.noise, mask: before.synth.noise.mask },
			tuning: before.synth.tuning,
			sample: before.synth.sample,
			sampleLength: before.synth.sampleLength,
		});
		// The delay time is the division at this project's tempo (123 BPM)
		// (the pedals the pattern showing plays: C's own, item 73; the song's are as they were)
		// (and Pump, the song's: a sound leaves it as it is)
		expect(showingPedals(before).pump).toEqual({ enabled: true, amount: 0.35 });
		expect(showingPedals(after)).toEqual({ ...factory.fx, pump: showingPedals(before).pump, delay: { ...factory.fx.delay, time: 60 / 123 * 0.75 } });
		expect(after.fx).toEqual(before.fx);
		expect(after.transport).toEqual(before.transport);
		expect(after.instruments).toEqual(before.instruments);
		expect(after.selectedWaveform).toBe(before.selectedWaveform);
	});
});

describe('sound keys', () => {
	it('are equal for the same sound, whatever the pattern, key or tempo', () => {
		const a = fresh();
		applyPreset(a, PRESETS[0]);
		const b = fresh();
		applyPreset(b, PRESETS[0]);
		const lane = b.instruments.value.find(i => i.name === 'synth-voice')!;
		lane.steps = lane.steps.map(() => true);
		lane.pitches = lane.pitches!.map((_, i) => 300 + i);
		b.synth.noise.mask.value = b.synth.noise.mask.value.map(() => false);
		b.synth.tuning.selectedKeyRoot.value = 'D';
		b.transport.tempo.value = 140;
		b.fx.delay.time.value = 0.3214; // synced: follows the tempo
		expect(soundKey(buildSnapshot(b))).toBe(soundKey(buildSnapshot(a)));
		// The store's copy (plain JSON) gives the same key
		expect(soundKey(asSaved(b))).toBe(soundKey(buildSnapshot(a)));
	});

	it('differ when a sound setting or a pad\'s wave changes', () => {
		const st = fresh();
		applyPreset(st, PRESETS[0]);
		const key = soundKey(buildSnapshot(st));
		st.synth.filter.cutoff.value = 4999;
		expect(soundKey(buildSnapshot(st))).not.toBe(key);
		applyPreset(st, PRESETS[0]);
		expect(soundKey(buildSnapshot(st))).toBe(key);
		st.instruments.value.find(i => i.name === 'synth-voice')!.waveforms![5] = 'square';
		expect(soundKey(buildSnapshot(st))).not.toBe(key);
		// With sync off, the delay time is a setting of its own
		applyPreset(st, PRESETS[0]);
		st.fx.delay.sync.value = false;
		const unsynced = soundKey(buildSnapshot(st));
		st.fx.delay.time.value = 0.3;
		expect(soundKey(buildSnapshot(st))).not.toBe(unsynced);
	});

	it('take the pedals of the pattern showing, and with soundKeys the song\'s too (item 73)', () => {
		const st = fresh();
		applyPreset(st, PRESETS[0]);
		const song = buildSnapshot(st);
		expect(soundKeys(song)).toEqual([soundKey(song)]);
		// A showing with pedals of its own: soundKey follows them, soundKeys has the song's too
		const withOwn = JSON.parse(JSON.stringify(song));
		withOwn.patterns.own = [{ pedals: { ...song.fx, reverb: { ...song.fx.reverb, enabled: true, mix: 0.5 } } }];
		expect(soundKey(withOwn)).not.toBe(soundKey(song));
		expect(soundKeys(withOwn)).toEqual([soundKey(withOwn), soundKey(song)]);
		// Another pattern showing: both the song's
		withOwn.patterns.current = 1;
		expect(soundKey(withOwn)).toBe(soundKey(song));
	});

	// The fault (item 87): a rolled song's breakdown plays softer waves and has no Pulse, and a mix of
	// waves moves with its notes, so "Rolled" (or a preset's name) went to "—" as such a pattern showed
	it('name the Synth\'s and Drift\'s sound on every pattern of any song the dice make (soundKeys, driftSoundKeys)', () => {
		const r = seededRandom(87);
		let otherWaves = 0, otherPulse = 0;
		for (let i = 0; i < 120; i++) {
			const st = fresh();
			const lane = st.instruments.value.find((x) => x.name === 'synth-voice')!;
			// A preset, or as the Synth's die leaves it: a wave to each pad
			applyPreset(st, PRESETS[i % PRESETS.length]);
			if (i % 2) lane.waveforms = lane.waveforms!.map(() => WAVE_IDS[Math.floor(r() * WAVE_IDS.length)] as any);
			lane.steps = lane.steps.map((_, k) => k % 3 === 0);
			Object.assign(st.drift, DRIFT_SOUNDS[Math.floor(i / 2) % DRIFT_SOUNDS.length].sound);
			const plan = rollSong('naturalMinor', r, { drifting: true, changing: true });
			const a = slotFromLane(lane, 440, st.bass.lane, st.drums.rows, null, st.drift);
			const song = makeSong(a, plan, { root: 'A', scale: 'naturalMinor', n: STEPS, padRange: [27.5, 1760], drumKinds: ['kick', 'snare', 'perc', 'hat'], drifting: true, bass: bassVoice(st.bass.sound), tempo: 120 });
			const show = (s: number) => {
				st.patterns.slots.value = song;
				st.patterns.current.value = s;
				loadIntoLane(lane, song[s], STEPS, 440);
				Object.assign(st.drift, driftPulseOf(song[s], st.drift.pulseDepth));
				const others = song.filter((slot, k) => k !== s && slotHasSteps(slot)).map((slot) => driftPulseOf(slot, st.drift.pulseDepth));
				return { synth: soundKeys(buildSnapshot(st)), drift: driftSoundKeys(driftVoice(st.drift), others) };
			};
			// Noted on its main pattern, as Roll a song's are
			const main = show(0);
			for (let s = 0; s < song.length; s++) {
				if (!slotHasSteps(song[s])) continue;
				const now = show(s);
				if (now.synth[0] !== main.synth[0]) otherWaves++;
				if (now.drift[0] !== main.drift[0]) otherPulse++;
				expect(now.synth, `song ${i}, ${'ABCDEF'[s]}`).toContain(main.synth[0]);
				expect(now.drift, `song ${i}, ${'ABCDEF'[s]}`).toContain(main.drift[0]);
			}
			// A knob turned is another sound, whichever pattern shows
			st.synth.filter.cutoff.value = 4999;
			st.drift.cutoff = 4999;
			const turned = show(0);
			expect(turned.synth).not.toContain(main.synth[0]);
			expect(turned.drift).not.toContain(main.drift[0]);
		}
		expect(otherWaves).toBeGreaterThan(15); // (where the name used to go)
		expect(otherPulse).toBeGreaterThan(15);
	});

	it('differ once no other pattern plays it: one with no steps on doesn\'t count', () => {
		const st = fresh();
		applyPreset(st, PRESETS[0]);
		const lane = st.instruments.value.find((x) => x.name === 'synth-voice')!;
		lane.steps[0] = true;
		const noted = soundKey(buildSnapshot(st));
		// B looked at, and left empty; then a pad's wave changed in A
		st.patterns.slots.value = st.patterns.slots.value.map((slot, i) => (i === 1 ? { tracks: [emptyRhythm(STEPS, 440, PRESETS[0].wave)] } : slot));
		expect(soundKeys(buildSnapshot(st))).toContain(noted);
		lane.waveforms![0] = 'glass';
		expect(soundKeys(buildSnapshot(st))).not.toContain(noted);
	});

	it('are empty for an empty project', () => {
		expect(soundKeys({})).toEqual([]);
		expect(soundKeys(null)).toEqual([]);
		expect(soundKey({})).toBe('');
		expect(soundKey(null)).toBe('');
	});
});

describe('the dice (a random sound)', () => {
	it('stays within the knobs\' ranges and on their steps, roll after roll', () => {
		ROLLS.forEach((p, i) => expectValid(p, `roll ${i + 1}`));
	});

	it('sets velocity amounts a VEL switch can turn off and on again', () => {
		for (const p of ROLLS) for (const a of Object.values(p.synth?.velocity ?? {})) expect(a).toBe(VELOCITY_SWITCH_AMOUNT);
	});

	it('keeps the level in the presets\' range: resonance up to 10, drive mix up to 0.35', () => {
		for (const p of ROLLS) {
			expect(p.synth?.filter?.resonance ?? 0.5).toBeLessThanOrEqual(10);
			expect(p.fx?.drive?.mix ?? 0).toBeLessThanOrEqual(0.35);
			expect(p.synth?.envelope?.decayMs).toBeGreaterThanOrEqual(80); // never a silent click
		}
	});

	it('never muffles a note with an opening filter envelope', () => {
		const opening = ROLLS.filter(p => (p.synth?.filter?.envAmount ?? 0) < 0);
		expect(opening.length).toBeGreaterThan(20);
		for (const { synth } of opening) {
			// It starts at 150 Hz or above, and has opened before the note fades
			expect(synth!.filter!.cutoff! / 2 ** -synth!.filter!.envAmount!).toBeGreaterThanOrEqual(OPEN_FROM_HZ);
			expect(synth!.filter!.envDecayMs!).toBeLessThanOrEqual(synth!.envelope!.decayMs! * 0.6);
		}
	});

	it('never leaves a note above Cutoff with a slow pitch sweep', () => {
		// A sweep that starts above Cutoff falls back within 30 % of Decay: a slow 33-semitone
		// drop onto a 435 Hz cutoff spent most of the note above it and was nearly silent
		const above = ROLLS.filter(p => p.synth?.pitchEnv && p.synth.pitchEnv.mode !== 'down'
			&& SWEEP_REF_HZ * 2 ** (p.synth.pitchEnv.semitones! / 12) > p.synth.filter!.cutoff!);
		expect(above.length).toBeGreaterThan(20);
		for (const { synth } of above) {
			expect(synth!.pitchEnv!.decayMs!).toBeLessThanOrEqual(Math.max(15, synth!.envelope!.decayMs! * SWEEP_SHARE));
		}
		// Sweeps below Cutoff keep their whole range, up to 300 ms
		expect(Math.max(...ROLLS.map(p => p.synth?.pitchEnv?.decayMs ?? 0))).toBeGreaterThan(250);
	});

	it('lands exactly, with every other sound setting at its default', () => {
		const defaults = soundLeaves(asSaved(fresh()));
		ROLLS.slice(0, 60).forEach((p, i) => {
			const st = fresh();
			changeEverything(st);
			applyPreset(st, p);
			const own = presetLeaves(p);
			for (const [path, v] of Object.entries(soundLeaves(asSaved(st)))) {
				expect(v, `roll ${i + 1}: ${path}`).toBe(path in own ? own[path] : defaults[path]);
			}
			expect(st.instruments.value.find(l => l.name === 'synth-voice')!.waveforms).toEqual(Array(STEPS).fill(p.wave));
		});
	});

	it('varies: every wave comes up, and each part is on in some rolls and off in others', () => {
		expect(new Set(ROLLS.map(p => p.wave))).toEqual(new Set(WAVE_IDS));
		const share = (on: (p: (typeof ROLLS)[number]) => boolean) => ROLLS.filter(on).length / ROLLS.length;
		const parts = {
			pitchEnv: share(p => !!p.synth?.pitchEnv),
			filterEnv: share(p => !!p.synth?.filter?.envAmount),
			noise: share(p => !!p.synth?.noise),
			fm: share(p => !!p.synth?.fm),
			unison: share(p => !!p.synth?.unison),
			lfo: share(p => !!p.synth?.lfo),
			velocity: share(p => !!p.synth?.velocity),
			reverb: share(p => !!p.fx?.reverb),
			delay: share(p => !!p.fx?.delay),
			drive: share(p => !!p.fx?.drive),
			tape: share(p => !!p.fx?.tape),
			reverse: share(p => !!p.fx?.reverb?.reverse),
		};
		for (const [part, s] of Object.entries(parts)) {
			expect(s, part).toBeGreaterThan(0.1);
			expect(s, part).toBeLessThan(0.7);
		}
		expect(new Set(ROLLS.map(p => JSON.stringify(p))).size).toBe(ROLLS.length); // no two alike
	});

	it('is the same roll for the same random numbers, and uses Math.random by default', () => {
		expect(randomPreset(seeded(7))).toEqual(randomPreset(seeded(7)));
		expect(WAVE_IDS).toContain(randomPreset().wave);
	});
});
