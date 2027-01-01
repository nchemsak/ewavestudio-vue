// src/lib/machines/ownSound.ts
// A pattern's own pedals and mix (the plan's item 73): opt-in, each pattern A–F may keep the
// pedals (on or off, and every setting of the delay, overdrive, reverb, lo-fi and Pump) and the mix
// (each machine's Level, Pedals and FX) of its own; a pattern without plays the song's. Never
// the instruments' sounds (a sound per pattern was turned down: docs/plan.md, item 45), nor
// Chop (the song's, with its own marks on the chain's cells: item 75), Mute or Solo.
// Saved as the snapshot's `patterns.own`, one entry per slot (null: the song's), beside the
// slots rather than in them, so the code that copies slots doesn't change. A project from
// before has none (every pattern the song's). Pure: the app keeps them (DrumSequencer.vue),
// the engines play them (both build a pedalboard per set: docs/effects.md).
import { DEFAULT_DELAY_DIVISION, divisionForTime, isDelayDivision, syncedDelaySeconds } from '../delaySync';
import { DEFAULT_SWELL, isSwell } from '../../audio/reverb/reverse';
import { clampTapeMode, type TapeMode } from '../../audio/tape';
import type { Pump } from '../../audio/pump';
import { SLOT_COUNT } from '../patterns/slots';
import { MACHINE_IDS, type MachineId } from './mix';

/** The pedals' settings, as the snapshot's `fx` group saves them */
export type Pedals = {
	delay: {
		enabled: boolean; sync: boolean; division: string; time: number; feedback: number; mix: number;
		toneEnabled: boolean; toneHz: number; toneType: 'lowpass' | 'highpass'; pingPong: boolean;
	};
	drive: { enabled: boolean; type: string; amount: number; tone: number; mix: number; crush: boolean };
	reverb: { enabled: boolean; mix: number; decay: number; tone: number; reverse: boolean; swell: string };
	tape: { enabled: boolean; age: number; wobble: number; mode: TapeMode; phone: boolean };
	pump: Pump; // (item 105: everything but the drums dips on the kick; src/audio/pump.ts)
};

/** A machine's part of the mix: its Level, its Pedals (how much goes through the pedals) and
 * its FX cap (off: dry, round every pedal) */
export type MachineMixSettings = { level: number; pedals: number; fx: boolean };
export type SoundMix = Record<MachineId, MachineMixSettings>;

/** A pattern's own: its pedals, its mix, or both (either missing: the song's) */
export type OwnSound = { pedals?: Pedals; mix?: SoundMix };
export type OwnSounds = (OwnSound | null)[];

export function noOwnSounds(): OwnSounds {
	return Array.from({ length: SLOT_COUNT }, () => null);
}

const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
type Limits = readonly [number, number];
/** A saved number held within limits, else `d` */
export const within = (x: unknown, d: number, [lo, hi]: Limits) => (num(x) ? Math.min(hi, Math.max(lo, x)) : d);
const unit = (x: unknown, d: number) => within(x, d, [0, 1]);

/** What a pedal's saved numbers may be: what the app can play, its knobs' ranges and more, so
 * nothing the app saved changes as it opens (item 86; snapshot.ts holds the rest) */
export const PEDAL_LIMITS = {
	delay: { time: [0, 5], feedback: [0, 0.95], mix: [0, 1], toneHz: [20, 20000] },
	drive: { amount: [0, 1], tone: [20, 20000], mix: [0, 1] },
	reverb: { mix: [0, 1], decay: [0.05, 10], tone: [0, 1] },
} as const satisfies Record<string, Record<string, Limits>>;

export function copyPedals(p: Pedals): Pedals {
	return { delay: { ...p.delay }, drive: { ...p.drive }, reverb: { ...p.reverb }, tape: { ...p.tape }, pump: { ...p.pump } };
}

export function copyMix(m: SoundMix): SoundMix {
	return Object.fromEntries(MACHINE_IDS.map((id) => [id, { ...m[id] }])) as SoundMix;
}

/** Saved pedals onto `base`, as a project's `fx` group loads: each pedal's group read when it's
 * there (else `base`'s), each field checked; a synced delay's time the division's at `tempo` */
export function pedalsFrom(saved: unknown, base: Pedals, tempo: number): Pedals {
	const s = (saved && typeof saved === 'object' ? saved : {}) as Record<string, any>;
	const { delay: DELAY, drive: DRIVE, reverb: REVERB } = PEDAL_LIMITS;
	const p = copyPedals(base);
	const d = s.delay;
	if (d && typeof d === 'object') {
		p.delay.enabled = !!d.enabled;
		p.delay.sync = !!d.sync;
		p.delay.time = within(d.time, p.delay.time, DELAY.time);
		p.delay.division = isDelayDivision(d.division) ? d.division : (divisionForTime(p.delay.time, tempo) ?? DEFAULT_DELAY_DIVISION);
		if (p.delay.sync) p.delay.time = syncedDelaySeconds(tempo, p.delay.division);
		p.delay.feedback = within(d.feedback, p.delay.feedback, DELAY.feedback);
		p.delay.mix = within(d.mix, p.delay.mix, DELAY.mix);
		p.delay.toneEnabled = !!d.toneEnabled;
		p.delay.toneHz = within(d.toneHz, p.delay.toneHz, DELAY.toneHz);
		if (d.toneType === 'lowpass' || d.toneType === 'highpass') p.delay.toneType = d.toneType;
		p.delay.pingPong = d.pingPong === true;
	}
	const v = s.drive;
	if (v && typeof v === 'object') {
		p.drive.enabled = !!v.enabled;
		if (typeof v.type === 'string' && v.type) p.drive.type = v.type;
		p.drive.amount = within(v.amount, p.drive.amount, DRIVE.amount);
		p.drive.tone = within(v.tone, p.drive.tone, DRIVE.tone);
		p.drive.mix = within(v.mix, p.drive.mix, DRIVE.mix);
		p.drive.crush = v.crush === true;
	}
	const r = s.reverb;
	if (r && typeof r === 'object') {
		p.reverb.enabled = !!r.enabled;
		p.reverb.mix = within(r.mix, p.reverb.mix, REVERB.mix);
		p.reverb.decay = within(r.decay, p.reverb.decay, REVERB.decay);
		p.reverb.tone = within(r.tone, p.reverb.tone, REVERB.tone);
		p.reverb.reverse = r.reverse === true;
		p.reverb.swell = isSwell(r.swell) ? r.swell : DEFAULT_SWELL;
	}
	const t = s.tape;
	if (t && typeof t === 'object') {
		p.tape.enabled = t.enabled === true;
		p.tape.age = unit(t.age, p.tape.age);
		p.tape.wobble = unit(t.wobble, p.tape.wobble);
		p.tape.mode = clampTapeMode(t.mode);
		p.tape.phone = t.phone === true;
	}
	const u = s.pump;
	if (u && typeof u === 'object') p.pump = { enabled: u.enabled === true, amount: unit(u.amount, p.pump.amount) };
	return p;
}

/** A saved mix onto `base`: each machine's Level and Pedals 0..1, its FX a boolean */
export function mixFrom(saved: unknown, base: SoundMix): SoundMix {
	const s = (saved && typeof saved === 'object' ? saved : {}) as Record<string, any>;
	const m = copyMix(base);
	for (const id of MACHINE_IDS) {
		const x = s[id];
		if (!x || typeof x !== 'object') continue;
		m[id].level = unit(x.level, m[id].level);
		m[id].pedals = unit(x.pedals, m[id].pedals);
		if (typeof x.fx === 'boolean') m[id].fx = x.fx;
	}
	return m;
}

/** A project's saved `patterns.own`, checked: one per slot, each null (the song's) or its own
 * pedals and mix, read onto the song's (`pedals`, `mix`), so a field missing plays as the song
 * does. An entry with neither is null. */
export function ownSoundsFrom(saved: unknown, pedals: Pedals, mix: SoundMix, tempo: number): OwnSounds {
	const a = Array.isArray(saved) ? saved : [];
	return Array.from({ length: SLOT_COUNT }, (_, i) => {
		const o = a[i];
		if (!o || typeof o !== 'object') return null;
		const own: OwnSound = {
			...(o.pedals && typeof o.pedals === 'object' ? { pedals: pedalsFrom(o.pedals, pedals, tempo) } : {}),
			...(o.mix && typeof o.mix === 'object' ? { mix: mixFrom(o.mix, mix) } : {}),
		};
		return own.pedals || own.mix ? own : null;
	});
}

/** For the snapshot: each slot's own, copied (null: the song's) */
export function ownSoundsSnapshot(own: OwnSounds): OwnSounds {
	return Array.from({ length: SLOT_COUNT }, (_, i) => {
		const o = own[i];
		if (!o || (!o.pedals && !o.mix)) return null;
		return { ...(o.pedals ? { pedals: copyPedals(o.pedals) } : {}), ...(o.mix ? { mix: copyMix(o.mix) } : {}) };
	});
}

/** Whether any pattern has pedals or a mix of its own */
export function anyOwn(own: OwnSounds): boolean {
	return own.some((o) => !!o && (!!o.pedals || !!o.mix));
}

/** The pedals a slot plays: its own, else the song's */
export function pedalsOf(own: OwnSounds, slot: number, song: Pedals): Pedals {
	return own[slot]?.pedals ?? song;
}

/** The mix a slot plays: its own, else the song's */
export function mixOf(own: OwnSounds, slot: number, song: SoundMix): SoundMix {
	return own[slot]?.mix ?? song;
}

/** In a snapshot, the pedals the pattern showing plays (what the Pedals show): its own,
 * else the song's `fx` */
export function showingPedals(snap: any): any {
	const p = snap?.patterns;
	return (p && Array.isArray(p.own) ? p.own[p.current]?.pedals : null) ?? snap?.fx;
}

/** The pedals that aren't as the song's (item 102): on in one and off in the other, or on in both and
 * set otherwise (off in both, their knobs change nothing) */
export function pedalsThatDiffer(a: Pedals, b: Pedals): (keyof Pedals)[] {
	return (Object.keys(b) as (keyof Pedals)[]).filter((k) => (a[k].enabled || b[k].enabled) && JSON.stringify(Object.entries(a[k]).sort()) !== JSON.stringify(Object.entries(b[k]).sort()));
}

/** A key for a set of pedals, the same for the same settings (the engines build one pedalboard
 * per set the song plays) */
export function pedalsKey(p: Pedals): string {
	return JSON.stringify([p.delay, p.drive, p.reverb, p.tape, p.pump]);
}
