// src/lib/presets/random.ts
// The Presets panel's dice: a new sound from random settings. It's built as a preset and
// applied like one (applyPreset in presets.ts: from the factory sound up), so it sets the
// sound only, never the pattern, and one roll is one undo step.
//
// Random over every knob would mostly give noise, mud or silence, so this is a recipe for a
// percussion voice in the spirit of the synth: always a short, plucked amp envelope and a
// filter; then, some of the time, a pitch sweep, a filter envelope, noise, FM, unison, the
// LFO, velocity routing and each effect (the tape pedal too). The ranges keep every roll usable and the level in
// the presets' range: resonance up to 10, drive mix up to 0.35 (the drive saturates to near
// full scale, so its mix sets the level). A browser test renders rolls and checks none is
// silent or clipping.
//
// Values sit on the knobs' own steps (whole ms, Hz and percent; 0.1 for resonance, FM amount
// and the filter's Env Amt), so the panels show them without rounding them.

import type { PresetFx, PresetSynth, SynthPreset } from './presets';
import { WAVE_IDS } from '../../audio/waves';
import { VELOCITY_DESTINATIONS, VELOCITY_SWITCH_AMOUNT } from '../../audio/velocity';

// 0 ≤ x < 1, like Math.random (the tests pass a seeded one)
export type Rng = () => number;

// The lowest cutoff an opening filter envelope starts from
export const OPEN_FROM_HZ = 150;

// A sweep that starts above Cutoff (from the pads' default note, A3) falls back within this
// share of the amp envelope's Decay, or most of the note is filtered away
export const SWEEP_REF_HZ = 220;
export const SWEEP_SHARE = 0.3;

// The Sounds dice's share of rolls that also give the pads a mix of waves (item 59: the Random
// tile's roll, from the waves ticked; DrumSequencer.vue's rollRandomSound())
export const MIXED_WAVES_CHANCE = 0.25;

export function randomPreset(rng: Rng = Math.random): SynthPreset {
	const chance = (p: number) => rng() < p;
	const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)];
	// Evenly between lo and hi, on a step such as 10, 1, 0.1, 0.05 or 0.01
	const between = (lo: number, hi: number, step = 1) => {
		const decimals = step >= 1 ? 0 : Math.ceil(-Math.log10(step) - 1e-9);
		return Number((Math.round((lo + rng() * (hi - lo)) / step) * step).toFixed(decimals));
	};
	// Between lo and hi on a log scale (as times and frequencies are heard), whole numbers
	const logBetween = (lo: number, hi: number) => Math.round(lo * (hi / lo) ** rng());

	const wave = pick(WAVE_IDS);
	const decayMs = logBetween(80, 1200);
	const cutoff = logBetween(400, 9000);
	const synth: PresetSynth = {
		envelope: { attackMs: chance(0.8) ? between(1, 5) : between(5, 40), decayMs },
		filter: { cutoff, resonance: chance(0.7) ? between(0.5, 3, 0.1) : between(3, 10, 0.1) },
	};
	const fx: PresetFx = {};

	if (wave === 'pulse') synth.pulse = { width: between(10, 50) };

	// A drum-style pitch sweep, mostly dropping into the note. One that starts above Cutoff
	// falls back quickly: a slow 33-semitone drop onto a 435 Hz cutoff spent most of the note
	// above it and was nearly silent (it failed the browser test's check now and then)
	if (chance(0.55)) {
		const semitones = between(3, 36);
		let sweepMs = logBetween(15, 300);
		const mode = chance(0.8) ? 'up' : pick(['down', 'random'] as const);
		if (mode !== 'down' && SWEEP_REF_HZ * 2 ** (semitones / 12) > cutoff) {
			sweepMs = Math.max(15, Math.min(sweepMs, Math.floor(decayMs * SWEEP_SHARE)));
		}
		synth.pitchEnv = { semitones, decayMs: sweepMs, mode };
	}

	// The filter's envelope, mostly closing (a pluck). An opening one starts below Cutoff: it
	// starts at 150 Hz or above and has opened before the note has faded, or most of the note
	// is muffled (a roll that did neither was nearly silent)
	if (chance(0.5)) {
		const amount = between(1, 4.5, 0.1);
		const envDecayMs = logBetween(30, 600);
		if (chance(0.75)) {
			synth.filter.envAmount = amount;
			synth.filter.envDecayMs = envDecayMs;
		} else {
			synth.filter.envAmount = -Math.min(amount, Math.floor(Math.log2(cutoff / OPEN_FROM_HZ) * 10) / 10);
			synth.filter.envDecayMs = Math.min(envDecayMs, Math.floor(decayMs * 0.6));
		}
	}

	if (chance(0.3)) {
		synth.noise = {
			enabled: true,
			attackBurst: true, // the Noise panel turns it on with the noise
			amount: between(0.15, 0.6, 0.01),
			color: between(0, 1, 0.01),
			burstMs: between(20, 200),
		};
	}

	// FM at one of the panel's ratios: Lock, Metal or Bell
	if (chance(0.3)) synth.fm = { enabled: true, ratio: pick([1, 1.5, 2]), index: between(0.5, 8, 0.1) };

	// Three voices at most, as phones play
	if (chance(0.2)) {
		synth.unison = { enabled: true, voices: pick([2, 3]), detuneCents: between(4, 25), stereoSpread: between(30, 80) };
	}

	if (chance(0.2)) {
		const target = wave === 'pulse' && chance(0.5) ? 'pwm' : chance(0.6) ? 'filter' : 'pitch';
		synth.lfo = {
			target,
			depth: target === 'filter' ? between(200, 1500, 10) : target === 'pwm' ? between(5, 30) : between(5, 60),
			division: pick(['1/1', '1/2', '1/4', '1/8', '1/16']),
		};
	}

	// Velocity shapes the cutoff (most audible with Humanize's shapes), by the amount the Filter
	// card's VEL switch sets, so the switch shows it and turns it off and on again. Only the
	// cutoff has a switch since PR 67; the dice still draws two destinations as it did before,
	// so the rest of every seeded roll stays the same, and uses the cutoff when either is it.
	if (chance(0.4)) {
		const first = pick(VELOCITY_DESTINATIONS);
		const second = chance(0.5) ? pick(VELOCITY_DESTINATIONS) : first;
		if (first === 'cutoff' || second === 'cutoff') synth.velocity = { cutoff: VELOCITY_SWITCH_AMOUNT };
	}

	if (chance(0.35)) fx.reverb = { enabled: true, mix: between(0.1, 0.35, 0.01), decay: between(0.6, 3, 0.05), tone: between(0.3, 0.8, 0.01) };
	if (chance(0.25)) fx.delay = { enabled: true, division: pick(['1/16', '1/8', '1/8.', '1/4']), mix: between(0.15, 0.3, 0.01), pingPong: chance(0.4) };
	if (chance(0.2)) fx.drive = { enabled: true, amount: between(0.1, 0.45, 0.01), tone: between(1500, 6000, 10), mix: between(0.15, 0.35, 0.01), crush: chance(0.3) };

	// The tape pedal, now and then, mostly as tape. Drawn last, so every roll from before the
	// pedal is the same sound, with or without it.
	if (chance(0.25)) fx.tape = { enabled: true, age: between(0.15, 0.7, 0.01), wobble: between(0.1, 0.6, 0.01), mode: chance(0.7) ? 'tape' : 'vinyl' };

	// Where the reverb's pre-delay was drawn (PR 103; PRE went in PR 126): the draws stay, unused,
	// so every roll after them (REV's) is the same sound as before
	if (fx.reverb && chance(0.4)) pick(['1/64', '1/32', '1/16T', '1/16']);

	// REV, now and then with the reverb: the reverb backwards, mostly swelling into the next hit.
	// Drawn last, so every roll from before it stays the same.
	if (fx.reverb && chance(0.4)) {
		fx.reverb.reverse = true;
		fx.reverb.swell = pick(['next', 'next', '1/8', '1/4']);
	}

	return { id: 'random', label: 'Random', description: 'A random sound', wave, synth, fx };
}
