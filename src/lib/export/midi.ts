// src/lib/export/midi.ts
// The pattern as a standard MIDI file, for the Export audio dialog: drag it into a DAW to play the
// pattern on any instrument. It's type 1 (since item 86): first a track with the project's name, the
// tempo and 4/4, then a named track for each instrument that plays, which a DAW opens as tracks of
// their own. Each step that's on is a note: its pad's pitch (the nearest note: fine tuning in cents
// isn't carried over), its velocity, and swing and ratchets timed as the audio is (ratchet.ts). A
// note lasts until the next hit or step, less one tick, so repeated notes don't overlap. Every track
// lasts exactly the bars exported.

import { clampRatchet, ratchetPitches, stepSpan } from '../../audio/ratchet';
import { bassBarPlan, type BassPattern } from '../../audio/bass';
import { CRASH_LEVEL, CRASH_NOTE } from '../../audio/crash';
import { drummerBar, type DrummerDrum, type DrummerPlay } from '../../audio/drummer';
import { drummerPart, type SoloBar } from '../machines/drummer';
import { drumHitsForBar, everyPlays, type DrumRow } from '../../audio/drums';
import { feltBass, feltDrums, feltSynth, kickPlays, type FeelKind } from '../../audio/feel';
import { driftNoteRuns, type DriftVoicing } from '../../audio/drift';
import { isGuitarWave, RING_MAX_S } from '../../audio/guitar';
import { DRUM_NOTES, midiNoteOf } from './midiNotes';

export * from './midiNotes';

export const PPQ = 480;              // ticks per quarter note
export const STEP_TICKS = PPQ / 4;   // a 16th, one step

export type MidiPattern = {
	bpm: number;
	swing: number;       // 0..0.5, as the transport's
	feel?: number;       // 0..1, as the transport's (feel.ts): each note's loudness and timing, as the engines play them
	stepsCount: number;
	bars: number;
	active: boolean[];
	velocities: number[]; // 0..1
	pitches: number[];    // Hz
	ratchets?: number[];  // hits per step, 1–4
	repeatNotes?: string[]; // per step: what the hits play (ratchet.ts, ratchetPitches)
	repeatChord?: number[]; // the key's chord, pitch classes
	accents?: boolean[];  // per step: Accent (the plan's item 42), at velocity 127 as Bass's
	waveforms?: string[]; // per step: its wave (a guitar's note is held until the next)
	every?: string[];     // per step: which bars it plays in, as a Drums step's Every (item 75; missing: every bar)
	name?: string;        // the project's name
	// The chain (PR 111): one pattern per bar, bar b playing barPatterns[b % length] (its own
	// steps, velocities, pitches and repeats); without it every bar plays the fields above
	barPatterns?: MidiBarPattern[];
	// The Bass machine (PR 116), on MIDI channel 2: each note as long as it's held (tied or
	// slid into the next steps), a slide's new pitch a new note where it arrives, Accent at
	// velocity 127; with the chain, a pattern per bar as above
	bass?: { pattern: BassPattern; barPatterns?: BassPattern[] };
	// The Drums machine (the plan's item 5), on MIDI channel 10, the General MIDI drums: each
	// slot's note is its sound's (`notes`, from drumNote(); since PR 135), or by its place
	// (DRUM_NOTES: Kick 36, Snare 38, Low tom 45, Closed hi-hat 42), a 16th long; muted slots
	// left out; with the chain, rows per bar as above
	// `crash`: the song's crash marks (item 79), each bar's (bar b: crash[b % length]), a
	// CRASH_NOTE on its first step (Backwards too: the beat it stops on) at velocity 102 (the
	// engines' CRASH_LEVEL) times `crashLevel`, its Level
	// `feel`: what each slot's sound is to Feel (feel.ts, feelKind())
	// `drummer`: how the drummer plays the kick's, the snare's and the hats' rows (item 106), if it's who
	// does: its notes are what it plays, its own hits and its timing with them (DRUMMER_NOTES)
	drums?: { rows: DrumRow[]; barRows?: DrumRow[][]; muted?: boolean[]; notes?: number[]; crash?: boolean[]; crashLevel?: number; feel?: FeelKind[]; drummer?: DrummerPlay & { phrases?: number[]; solos?: (SoloBar | null)[] } };
	// The Drift machine (the plan's item 6), on MIDI channel 3: each plate held through a run of
	// bars one note, from its first bar's start to its last bar's end (driftRuns), velocity 90
	drift?: { chords: boolean[][]; length: number; plateHz: number[]; voicing?: DriftVoicing; octave?: number; strikes?: boolean[]; lifts?: boolean[] };
};

// MIDI channel 1 (0-based 0): the Synth; channel 2 (1): Bass; channel 10 (9): Drums
const BASS_CHANNEL = 1;
const DRUMS_CHANNEL = 9;
// MIDI channel 3 (0-based 2): Drift
const DRIFT_CHANNEL = 2;
export type MidiBarPattern = Pick<MidiPattern, 'active' | 'velocities' | 'pitches' | 'ratchets' | 'repeatNotes' | 'accents' | 'every' | 'waveforms'>;

type Event = { tick: number; order: number; bytes: number[] };

// A step in seconds, for Feel: its lateness is in seconds, a MIDI file's time in ticks
const stepSeconds = (p: MidiPattern) => 15 / Math.max(1, p.bpm);
const lateTicks = (p: MidiPattern, late: number) => (late / stepSeconds(p)) * STEP_TICKS;

// A variable-length quantity, as MIDI files write delta times
function vlq(n: number): number[] {
	const out = [n & 0x7f];
	while ((n >>= 7) > 0) out.unshift((n & 0x7f) | 0x80);
	return out;
}

const u32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
const u16 = (n: number) => [(n >>> 8) & 0xff, n & 0xff];
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));

// Bass's notes (bassBarPlan(), as the engines play them: each step in the bars its Every names), on its own channel
function bassEvents(p: MidiPattern, bars: number, swing: number): Event[] {
	const n = p.stepsCount;
	const tickOf = (step: number) => step * STEP_TICKS + (step % 2 === 1 ? swing * STEP_TICKS : 0);
	const out: Event[] = [];
	for (let bar = 0; bar < bars; bar++) {
		const b = p.bass!.barPatterns?.length ? p.bass!.barPatterns[bar % p.bass!.barPatterns.length] : p.bass!.pattern;
		const kick = p.drums && !p.drums.muted?.[0] ? (p.drums.barRows?.length ? p.drums.barRows[bar % p.drums.barRows.length] : p.drums.rows)[0] : undefined;
		for (const hit of bassBarPlan(b, n, bar)) {
			if (!hit || hit.vel <= 0) continue;
			const first = bar * n + hit.step;
			const felt = feltBass(p.feel ?? 0, bar, hit.step, stepSeconds(p), kickPlays(kick, hit.step, bar)), late = lateTicks(p, felt.late);
			const velocity = hit.accent ? 127 : Math.max(1, Math.min(126, Math.round(hit.vel * felt.gain * 110)));
			// Its pitches in turn: the hit's, then each glide's from the step it arrives on
			const segs = [{ at: 0, hz: hit.freq }, ...hit.glides.map((g) => ({ at: g.at, hz: g.freq }))];
			segs.forEach((seg, k) => {
				const on = Math.max(0, Math.round(tickOf(first + seg.at) + late));
				const stop = k + 1 < segs.length ? tickOf(first + segs[k + 1].at) + late : tickOf(first + hit.steps);
				const off = Math.max(on + 1, Math.round(stop) - 1);
				const note = midiNoteOf(seg.hz);
				out.push({ tick: on, order: 2, bytes: [0x90 | BASS_CHANNEL, note, velocity] });
				out.push({ tick: off, order: 1, bytes: [0x80 | BASS_CHANNEL, note, 0] });
			});
		}
	}
	return out;
}

// General MIDI's drums for the drummer's: a half-open hat is the pedal's
const DRUMMER_NOTES: Record<DrummerDrum, number> = { kick: 36, snare: 38, rimshot: 40, closed: 42, half: 44, open: 46, ride: 51, tom: 43, hitom: 48 };

// Drums' hits, one note per hit, on channel 10: each step's repeats, in the bars its Every and
// Chance play it (item 34; drumHitsForBar(), as the engines), a ghost at its 30 %
function drumsEvents(p: MidiPattern, bars: number, swing: number): Event[] {
	const n = p.stepsCount;
	const out: Event[] = [];
	const muted = Array.from({ length: 4 }, (_, k) => !!p.drums!.muted?.[k]);
	const played: { on: number; note: number; vel: number }[] = []; // the drummer's
	for (let bar = 0; bar < bars; bar++) {
		const rows = p.drums!.barRows?.length ? p.drums!.barRows[bar % p.drums!.barRows.length] : p.drums!.rows;
		const hand = p.drums!.drummer, stepS = stepSeconds(p);
		if (hand) {
			played.push(...drummerBar(rows, muted, n, 0, stepS, swing, bar, hand, hand.phrases?.length ? hand.phrases[bar % hand.phrases.length] : null,
				hand.solos?.length ? hand.solos[bar % hand.solos.length] : null)
				.map((h) => ({ on: Math.max(0, Math.round((bar * n + h.time / stepS) * STEP_TICKS)), note: DRUMMER_NOTES[h.drum], vel: h.vel })));
		}
		// In steps from the bar's start (a step is 1), so ticks are steps × STEP_TICKS
		for (const hit of feltDrums(drumHitsForBar(rows, muted, n, 0, 1, swing, bar), rows,
			{ amount: p.feel ?? 0, kinds: p.drums!.feel ?? [] }, { bar, n, stepS: stepSeconds(p), unit: 1 / stepSeconds(p) })) {
			if (hand && drummerPart(hit.slot) != null) continue;
			const on = Math.round((bar * n + hit.time) * STEP_TICKS);
			const note = p.drums!.notes?.[hit.slot] ?? DRUM_NOTES[hit.slot] ?? 36;
			out.push({ tick: on, order: 2, bytes: [0x90 | DRUMS_CHANNEL, note, Math.max(1, Math.min(127, Math.round(hit.vel * 127)))] });
			// A 16th long, or a repeat's share of its step
			const ticks = (rows[hit.slot]?.repeats?.[hit.step] ?? 1) > 1 ? Math.round(hit.len * STEP_TICKS) : STEP_TICKS;
			out.push({ tick: on + Math.max(1, ticks - 1), order: 1, bytes: [0x80 | DRUMS_CHANNEL, note, 0] });
		}
		const crash = p.drums!.crash, loud = Math.min(127, Math.round(CRASH_LEVEL * (p.drums!.crashLevel ?? 1) * 127));
		if (crash?.length && crash[bar % crash.length] && loud > 0) {
			const on = bar * n * STEP_TICKS;
			out.push({ tick: on, order: 2, bytes: [0x90 | DRUMS_CHANNEL, CRASH_NOTE, loud] });
			out.push({ tick: on + STEP_TICKS - 1, order: 1, bytes: [0x80 | DRUMS_CHANNEL, CRASH_NOTE, 0] });
		}
	}
	// (half a step long, or until the same drum's next, in the next bar too: a drag, a roll)
	played.forEach(({ on, note, vel }, i) => {
		const next = played.slice(i + 1, i + 40).find((x) => x.note === note)?.on ?? Infinity, off = Math.min(on + Math.round(STEP_TICKS / 2), next) - 1;
		if (off <= on) return;
		out.push({ tick: on, order: 2, bytes: [0x90 | DRUMS_CHANNEL, note, Math.max(1, Math.min(127, Math.round(vel * 127)))] });
		out.push({ tick: off, order: 1, bytes: [0x80 | DRUMS_CHANNEL, note, 0] });
	});
	return out;
}

// Drift's held notes, one per run of bars, on its own channel
function driftEvents(p: MidiPattern, bars: number): Event[] {
	const d = p.drift!;
	const barTicks = p.stepsCount * STEP_TICKS;
	const out: Event[] = [];
	for (const run of driftNoteRuns(d.chords, d.length, bars, false, d.plateHz, d.voicing, d.octave, d)) {
		const note = midiNoteOf(run.hz);
		out.push({ tick: run.start * barTicks, order: 2, bytes: [0x90 | DRIFT_CHANNEL, note, 90] });
		out.push({ tick: run.end * barTicks - 1, order: 1, bytes: [0x80 | DRIFT_CHANNEL, note, 0] });
	}
	return out;
}

// The Synth's notes: each step that's on, its repeats, in the bars its Every names. One of the
// guitar's long notes (src/audio/guitar.ts) is held until the next note, as it's heard
function synthEvents(p: MidiPattern, bars: number, swing: number): Event[] {
	const out: Event[] = [];
	const most = Math.round((RING_MAX_S / stepSeconds(p)) * STEP_TICKS);
	let held: { on: number; note: number } | null = null;
	const letGo = (tick: number) => {
		if (held) out.push({ tick: Math.max(held.on + 1, Math.min(held.on + most, tick) - 1), order: 1, bytes: [0x80, held.note, 0] });
		held = null;
	};
	for (let bar = 0; bar < bars; bar++) {
		const b: MidiBarPattern = p.barPatterns?.length ? p.barPatterns[bar % p.barPatterns.length] : p;
		for (let step = 0; step < p.stepsCount; step++) {
			if (!b.active[step] || !everyPlays(b.every?.[step], bar)) continue;
			const vel = Math.max(0, Math.min(1, b.velocities[step] ?? 1));
			if (vel <= 0) continue;
			const hitHz = ratchetPitches(b.pitches[step] || 220, b.ratchets?.[step] ?? 1, b.repeatNotes?.[step], p.repeatChord ?? []);
			// An accented step at 127, as Bass's (the others as before)
			const felt = feltSynth(p.feel ?? 0, bar, step, stepSeconds(p));
			const velocity = b.accents?.[step] ? 127 : Math.max(1, Math.min(127, Math.round(vel * felt.gain * 127)));

			const start = (bar * p.stepsCount + step) * STEP_TICKS + (step % 2 === 1 ? swing * STEP_TICKS : 0) + lateTicks(p, felt.late);
			const span = stepSpan(step, p.stepsCount, STEP_TICKS, swing);
			const hits = clampRatchet(b.ratchets?.[step] ?? 1);
			for (let k = 0; k < hits; k++) {
				const note = midiNoteOf(hitHz[k]);
				const on = Math.round(start + (k * span) / hits);
				const off = Math.max(on + 1, Math.round(start + ((k + 1) * span) / hits) - 1);
				letGo(on);
				out.push({ tick: on, order: 2, bytes: [0x90, note, velocity] });
				if (isGuitarWave(b.waveforms?.[step])) held = { on, note };
				else out.push({ tick: off, order: 1, bytes: [0x80, note, 0] });
			}
		}
	}
	letGo(bars * p.stepsCount * STEP_TICKS);
	return out;
}

// A track: its name, its events in time (note-offs before the note-ons at the same tick), its end
function trackBytes(name: string, events: Event[], end: number): number[] {
	const text = [...new TextEncoder().encode(name)];
	const bytes: number[] = [];
	let last = 0;
	for (const e of [
		{ tick: 0, order: 0, bytes: [0xff, 0x03, ...vlq(text.length), ...text] },
		...[...events].sort((a, b) => a.tick - b.tick || a.order - b.order),
		{ tick: end, order: 3, bytes: [0xff, 0x2f, 0x00] },
	]) {
		bytes.push(...vlq(e.tick - last), ...e.bytes);
		last = e.tick;
	}
	return [...ascii('MTrk'), ...u32(bytes.length), ...bytes];
}

export function patternToMidi(p: MidiPattern): Uint8Array {
	const bars = Math.max(1, Math.round(p.bars));
	const swing = Math.max(0, Math.min(0.5, p.swing || 0));

	// The tempo (microseconds per quarter note) and 4/4 time, on the first track
	const time: Event[] = [
		{ tick: 0, order: 0, bytes: [0xff, 0x51, 0x03, ...u32(Math.round(60_000_000 / p.bpm)).slice(1)] },
		{ tick: 0, order: 0, bytes: [0xff, 0x58, 0x04, 0x04, 0x02, 0x18, 0x08] },
	];
	// Then the instruments that play a note, named as on screen
	const tracks = ([
		['Synth', synthEvents(p, bars, swing)],
		['Bass', p.bass ? bassEvents(p, bars, swing) : []],
		['Drums', p.drums ? drumsEvents(p, bars, swing) : []],
		['Drift', p.drift ? driftEvents(p, bars) : []],
	] as [string, Event[]][]).filter(([, events]) => events.length);

	const end = Math.max(bars * p.stepsCount * STEP_TICKS, ...tracks.flatMap(([, events]) => events.map((e) => e.tick)));
	return new Uint8Array([
		...ascii('MThd'), ...u32(6), ...u16(1), ...u16(1 + tracks.length), ...u16(PPQ),
		...trackBytes(p.name || 'Ephemeral Wave Studio', time, end),
		...tracks.flatMap(([name, events]) => trackBytes(name, events, end)),
	]);
}
