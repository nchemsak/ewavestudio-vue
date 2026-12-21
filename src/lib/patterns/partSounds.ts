// src/lib/patterns/partSounds.ts
// A rolled song's parts with pedals and a mix of their own (the plan's item 73): the intro (E,
// and F, a building intro's second step), the breakdown and the build each sound their part,
// worked out from the song's pedals and mix; the other parts play the song's. No dice: the same
// song gets the same, and the song's own rolls are left as they were.
// For the audition (scripts/audition-own-sound): ?roll73=light | bold; none, as before.
import { syncedDelaySeconds } from '../delaySync';
import { copyMix, copyPedals, type OwnSound, type Pedals, type SoundMix } from '../machines/ownSound';
import type { SlotPart } from './song';

export type PartSoundsKind = 'light' | 'bold';
export const PART_SOUNDS_AUDITION: { kind: PartSoundsKind | null } = { kind: null };

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const round = (x: number) => Math.round(x * 100) / 100;

// The delay on, at `division`, or its echoes a little longer while it's on
function delayOn(p: Pedals, tempo: number, division: string, feedback: number, mix: number, pingPong = p.delay.pingPong) {
	if (p.delay.enabled) {
		p.delay.feedback = round(clamp(Math.max(p.delay.feedback, feedback), 0, 0.7));
		p.delay.mix = round(Math.max(p.delay.mix, mix));
		p.delay.pingPong = p.delay.pingPong || pingPong;
		return;
	}
	Object.assign(p.delay, { enabled: true, sync: true, division, time: syncedDelaySeconds(tempo, division), feedback, mix, pingPong });
}

function intro(p: Pedals, m: SoundMix, kind: PartSoundsKind): OwnSound {
	// Light: as from an old tape, a little further away; bold: as from a radio, every machine
	// through it, then the song opens up at A
	if (kind === 'light') {
		p.tape = p.tape.enabled
			? { ...p.tape, age: round(clamp(p.tape.age + 0.25, 0, 1)) }
			: { enabled: true, age: 0.6, wobble: 0.3, mode: 'tape', phone: false };
		m.drums.level = round(m.drums.level * 0.8);
		return { pedals: p, mix: m };
	}
	p.tape = { ...p.tape, enabled: true, phone: true, age: p.tape.enabled ? p.tape.age : 0.35 };
	for (const id of ['rhythm', 'bass', 'drums', 'drift'] as const) m[id].fx = true;
	return { pedals: p, mix: m };
}

function breakdown(p: Pedals, m: SoundMix, kind: PartSoundsKind, tempo: number): OwnSound {
	// A bigger room: the reverb wetter and longer, the pads and the Synth further into it; bold
	// adds echoes going left and right, the bass softer
	const light = kind === 'light';
	p.reverb = {
		...p.reverb, enabled: true,
		mix: round(light ? clamp(Math.max(p.reverb.mix, 0.25) + 0.12, 0, 0.5) : Math.max(p.reverb.mix, 0.45)),
		decay: round(light ? clamp(Math.max(p.reverb.decay, 1.4) + 1.2, 0.2, 4) : Math.max(p.reverb.decay, 3.5)),
	};
	m.drift.pedals = round(light ? clamp(m.drift.pedals + 0.25, 0, 1) : 1);
	m.rhythm.pedals = light ? Math.max(m.rhythm.pedals, 0.9) : 1;
	if (!light) {
		delayOn(p, tempo, '1/8.', 0.5, 0.3, true);
		m.bass.level = round(m.bass.level * 0.7);
	}
	return { pedals: p, mix: m };
}

function build(p: Pedals, m: SoundMix, kind: PartSoundsKind, tempo: number): OwnSound {
	// Light: the echoes come in (or go on longer); bold: the drive on, the drums' roll into it and
	// the echoes, which ring on into the drop
	if (kind === 'light') {
		delayOn(p, tempo, '1/16', 0.35, 0.22);
		return { pedals: p };
	}
	p.drive = { ...p.drive, enabled: true, amount: Math.max(p.drive.amount, 0.55), mix: Math.max(p.drive.mix, 0.5), tone: Math.min(p.drive.tone, 4000) };
	delayOn(p, tempo, '1/16', 0.45, 0.28);
	m.drums.pedals = 1;
	return { pedals: p, mix: m };
}

/** Each slot's own pedals and mix for a rolled song's parts (null: the song's) */
export function partSounds(parts: readonly (SlotPart | null)[], pedals: Pedals, mix: SoundMix, kind: PartSoundsKind, tempo: number): (OwnSound | null)[] {
	return parts.map((part) => {
		const p = copyPedals(pedals), m = copyMix(mix);
		switch (part?.energy) {
			case 'intro': return intro(p, m, kind);
			case 'breakdown': return breakdown(p, m, kind, tempo);
			case 'build': return build(p, m, kind, tempo);
			default: return null;
		}
	});
}
