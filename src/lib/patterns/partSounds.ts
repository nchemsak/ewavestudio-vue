// src/lib/patterns/partSounds.ts
// A rolled song's parts with pedals and a mix of their own (the plan's item 73; docs/patterns.md,
// "Roll a song's own pedals"): Roll a song and the Song dice give the intro (E, and F, a
// building intro's second step), the breakdown and the build a sound of their own, worked out
// from the song's pedals and mix; the other parts play the song's. Picked by ear (item 73's
// audition): the intro none, light (as from an old tape or a record) or bold (as from a radio);
// the breakdown and the build none or light (a bigger room; echoes). The amounts are rolled too,
// so two songs seldom sound their parts alike.
// The levels are kept even: each part's own measured against the song's (item 73's renders), a
// part whose pedals add sound plays its machines a little softer, and the bold intro (a telephone's
// band, which takes the bass and the kick away) only where the Synth or Drift plays in it.
import { syncedDelaySeconds } from '../delaySync';
import { copyMix, copyPedals, type OwnSound, type Pedals, type SoundMix } from '../machines/ownSound';
import type { SlotPart } from './songParts';

/** How each kind of part sounds in a roll (null: the song's) */
export type PartSoundRoll = {
	intro: null | 'tape' | 'vinyl' | 'radio';
	breakdown: null | 'room';
	build: null | 'echoes';
};
/** How often: an intro none, light or bold; a breakdown and a build none or light */
export const PART_SOUND_CHANCE = { introNone: 0.3, introBold: 0.3, breakdown: 0.65, build: 0.6 };

const MACHINES = ['rhythm', 'bass', 'drums', 'drift'] as const;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const round = (x: number) => Math.round(x * 100) / 100;
const between = (r: () => number, lo: number, hi: number) => lo + (hi - lo) * r();

/** Every machine's Level times `k` (a part whose pedals add sound, played a little softer) */
function softer(m: SoundMix, k: number) {
	for (const id of MACHINES) m[id].level = round(m[id].level * k);
}

// The delay on, at `division`, or its echoes a little longer while it's on
function delayOn(p: Pedals, tempo: number, division: string, feedback: number, mix: number, pingPong: boolean) {
	if (p.delay.enabled) {
		p.delay.feedback = round(clamp(Math.max(p.delay.feedback, feedback), 0, 0.7));
		p.delay.mix = round(Math.max(p.delay.mix, mix));
		p.delay.pingPong = p.delay.pingPong || pingPong;
		return;
	}
	Object.assign(p.delay, { enabled: true, sync: true, division, time: syncedDelaySeconds(tempo, division), feedback, mix, pingPong });
}

// Each part's sound, its amounts drawn once a song (the same for E and F, or C and D)
type Shape = (p: Pedals, m: SoundMix) => void;

function introShape(kind: NonNullable<PartSoundRoll['intro']>, r: () => number): Shape {
	const age = between(r, 0.15, 0.3), fresh = between(r, 0.45, 0.72), wobble = round(between(r, 0.2, 0.45));
	const drums = between(r, 0.75, 0.9);
	if (kind === 'radio') {
		// Bold: as from a radio, every machine through it, then the song opens up
		return (p, m) => {
			p.tape = { ...p.tape, enabled: true, phone: true, age: round(p.tape.enabled ? p.tape.age : fresh - 0.15), wobble };
			for (const id of MACHINES) m[id].fx = true;
			softer(m, 0.85);
		};
	}
	// Light: as from an old tape or a record, a little further away (its drums softer)
	return (p, m) => {
		p.tape = p.tape.enabled
			? { ...p.tape, age: round(clamp(p.tape.age + age, 0, 1)) }
			: { enabled: true, age: round(fresh), wobble, mode: kind, phone: false };
		m.drums.level = round(m.drums.level * drums);
	};
}

function breakdownShape(r: () => number): Shape {
	// A bigger room: the reverb wetter and longer, Drift and the Synth further into it
	const wetter = between(r, 0.08, 0.14), longer = between(r, 0.8, 1.5), drift = between(r, 0.15, 0.3), rhythm = between(r, 0.8, 1);
	return (p, m) => {
		const was = p.reverb.enabled ? p.reverb.mix : 0;
		p.reverb = {
			...p.reverb, enabled: true,
			mix: round(clamp(Math.max(p.reverb.mix, 0.25) + wetter, 0, 0.5)),
			decay: round(clamp(Math.max(p.reverb.decay, 1.4) + longer, 0.2, 4)),
		};
		m.drift.pedals = round(clamp(m.drift.pedals + drift, 0, 1));
		m.rhythm.pedals = round(Math.max(m.rhythm.pedals, rhythm));
		// as loud as the song's (+1 to +1.2 LU measured, untrimmed)
		softer(m, 1 - 0.35 * (p.reverb.mix - was));
	};
}

function buildShape(r: () => number, tempo: number): Shape {
	// Echoes coming in (or going on longer) before the drop
	const division = r() < 0.7 ? '1/16' : '1/8', feedback = round(between(r, 0.25, 0.4)), mix = round(between(r, 0.14, 0.2)), pp = r() < 0.4;
	return (p) => delayOn(p, tempo, division, feedback, mix, pp);
}

/** A roll's dice for its parts' sounds: one each, whatever the song has. `bold`: whether the
 * intro may be bold (the Synth or Drift plays in it) */
export function rollPartSounds(r: () => number = Math.random, bold = true): PartSoundRoll {
	const c = PART_SOUND_CHANCE, i = r(), light = r() < 0.6 ? 'tape' : 'vinyl', b = r(), u = r();
	return {
		intro: i < c.introNone ? null : i >= 1 - c.introBold && bold ? 'radio' : light,
		breakdown: b < c.breakdown ? 'room' : null,
		build: u < c.build ? 'echoes' : null,
	};
}

/** Whether every intro slot keeps the Synth or Drift (the bold intro needs them: a telephone's
 * band leaves little of the bass and the drums) */
export function introCarries(parts: readonly (SlotPart | null)[]): boolean {
	const intros = parts.filter((p) => p?.energy === 'intro');
	return intros.length > 0 && intros.every((p) => !!p?.keep?.some((m) => m === 'rhythm' || m === 'drift'));
}

/** Each slot's own pedals and mix for a rolled song's parts (null: the song's), from the song's
 * pedals and mix; `roll` (else rolled with `r`) says which parts have one and how */
export function partSounds(parts: readonly (SlotPart | null)[], pedals: Pedals, mix: SoundMix, tempo: number,
	r: () => number = Math.random, roll: PartSoundRoll = rollPartSounds(r, introCarries(parts))): (OwnSound | null)[] {
	const shapes: Partial<Record<'intro' | 'breakdown' | 'build', Shape>> = {
		intro: roll.intro ? introShape(roll.intro, r) : undefined,
		breakdown: roll.breakdown ? breakdownShape(r) : undefined,
		build: roll.build ? buildShape(r, tempo) : undefined,
	};
	return parts.map((part) => {
		const e = part?.energy, shape = e === 'intro' || e === 'breakdown' || e === 'build' ? shapes[e] : undefined;
		if (!shape) return null;
		const p = copyPedals(pedals), m = copyMix(mix);
		shape(p, m);
		return { pedals: p, mix: m };
	});
}
