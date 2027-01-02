import { describe, it, expect } from 'vitest';
import { barFrames, foldLoop, trimTail, peakOf, normalizeGain, applyGain, subtract, fadeOut, NORMALIZE_PEAK } from './audio';
import { patternToMidi, midiNoteOf, notesInRange, midiToHz, PPQ, STEP_TICKS, drumNote } from './midi';
import { zipFiles, crc32 } from './zip';
import { safeName, keyLabel, exportNames } from './names';
import { seededRandom } from '../random';
import { drumRow } from '../../audio/drums';

const ch = (...v: number[]) => Float32Array.from(v);

// --- Reading back what was written ---------------------------------------------------------

// A MIDI file's header, tempo, tracks' names, and notes as { on, off, note, velocity, channel, track }
// (ticks; track 0 has the tempo, and no notes). Every track ends where the others do
function readMidi(bytes: Uint8Array) {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const text = (at: number, n: number) => new TextDecoder().decode(bytes.slice(at, at + n));
	expect(text(0, 4)).toBe('MThd');
	const header = { format: view.getUint16(8), tracks: view.getUint16(10), ppq: view.getUint16(12) };
	let at = 14, tempo = 0;
	const names: string[] = [], ends: number[] = [];
	const notes: { on: number; off: number; note: number; velocity: number; channel: number; track: number }[] = [];
	const vlq = () => { let n = 0, b; do { b = bytes[at++]; n = (n << 7) | (b & 0x7f); } while (b & 0x80); return n; };
	for (let track = 0; track < header.tracks; track++) {
		expect(text(at, 4)).toBe('MTrk');
		const end = at + 8 + view.getUint32(at + 4);
		at += 8;
		let tick = 0;
		const open = new Map<number, { on: number; velocity: number }>();
		while (at < end) {
			tick += vlq();
			const status = bytes[at++];
			if (status === 0xff) {
				const type = bytes[at++];
				const len = vlq();
				if (type === 0x03) names.push(text(at, len));
				if (type === 0x51) { expect(track).toBe(0); tempo = (bytes[at] << 16) | (bytes[at + 1] << 8) | bytes[at + 2]; }
				if (type === 0x2f) ends.push(tick);
				at += len;
			} else if ((status & 0xf0) === 0x90) {
				open.set((status & 0x0f) * 128 + bytes[at], { on: tick, velocity: bytes[at + 1] });
				at += 2;
			} else if ((status & 0xf0) === 0x80) {
				const key = (status & 0x0f) * 128 + bytes[at];
				const o = open.get(key)!;
				notes.push({ on: o.on, off: tick, note: bytes[at], velocity: o.velocity, channel: status & 0x0f, track });
				open.delete(key);
				at += 2;
			} else throw new Error(`unexpected status ${status}`);
		}
		expect(open.size).toBe(0); // every note ends
		expect(at).toBe(end);
	}
	expect(at).toBe(bytes.length);
	expect(names).toHaveLength(header.tracks);
	expect(new Set(ends).size).toBe(1);
	return { ...header, tempo, names, endTick: ends[0], notes: notes.sort((a, b) => a.on - b.on) };
}

// A stored (uncompressed) zip's files, read through its central directory
function readZip(bytes: Uint8Array) {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const eocd = bytes.length - 22;
	expect(view.getUint32(eocd, true)).toBe(0x06054b50);
	const count = view.getUint16(eocd + 10, true);
	let at = view.getUint32(eocd + 16, true);
	const files: { name: string; data: Uint8Array; crc: number }[] = [];
	for (let i = 0; i < count; i++) {
		expect(view.getUint32(at, true)).toBe(0x02014b50);
		const crc = view.getUint32(at + 16, true);
		const size = view.getUint32(at + 24, true);
		const nameLen = view.getUint16(at + 28, true);
		const local = view.getUint32(at + 42, true);
		const name = new TextDecoder().decode(bytes.slice(at + 46, at + 46 + nameLen));
		expect(view.getUint32(local, true)).toBe(0x04034b50);
		expect(view.getUint16(local + 8, true)).toBe(0); // stored
		const dataAt = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
		files.push({ name, data: bytes.slice(dataAt, dataAt + size), crc });
		at += 46 + nameLen;
	}
	return files;
}

// --- Audio ---------------------------------------------------------------------------------

describe('export audio helpers', () => {
	it('measure bars in samples', () => {
		expect(barFrames(1, 80, 48000)).toBe(144000); // 3 s
		expect(barFrames(4, 120, 44100)).toBe(352800); // 8 s
		expect(barFrames(1, 133, 48000)).toBe(Math.round((4 * 60 / 133) * 48000));
	});

	it('fold what rings past a loop onto its start, however long it rings', () => {
		const [out] = foldLoop([ch(1, 2, 3, 4, 10, 20, 100)], 4);
		expect([...out]).toEqual([11, 22, 103, 4]);
		// A tail longer than the loop wraps round again
		expect([...foldLoop([ch(1, 0, 0, 2, 0, 0, 3)], 3)[0]]).toEqual([6, 0, 0]);
		// Nothing past the end: unchanged
		expect([...foldLoop([ch(1, 2, 3)], 3)[0]]).toEqual([1, 2, 3]);
		// Shorter than the loop: padded with silence
		expect([...foldLoop([ch(1)], 3)[0]]).toEqual([1, 0, 0]);
	});

	it('trim a tail after it fades, keeping the bars and a margin', () => {
		const sound = [ch(0.5, 0.2, 0.01, 0, 0, 0, 0, 0), ch(0, 0.3, 0, 0.001, 0, 0, 0, 0)];
		expect(trimTail(sound, 2).map(c => c.length)).toEqual([4, 4]); // the last sound is at 3
		expect(trimTail(sound, 2, 2)[0].length).toBe(6);
		expect(trimTail(sound, 7)[0].length).toBe(7); // never shorter than the bars
		expect(trimTail(sound, 2, 99)[0].length).toBe(8); // nor longer than the sound
		expect(trimTail([ch(0, 0, 0)], 1)[0].length).toBe(1);
	});

	it('normalize to −1 dBFS with one gain', () => {
		expect(NORMALIZE_PEAK).toBeCloseTo(0.891, 3);
		const a = [ch(0.2, -0.4)], b = [ch(0.1)];
		const g = normalizeGain(peakOf(a, b));
		expect(g).toBeCloseTo(NORMALIZE_PEAK / 0.4);
		expect([...applyGain(a, g)[0]]).toEqual([0.2 * g, -0.4 * g].map(v => expect.closeTo(v, 6)));
		expect(normalizeGain(0)).toBe(1); // silence stays silent
	});

	it('take one sound from another, and fade an ending out', () => {
		// The mix less the tape's noise is the sound under it
		expect([...subtract([ch(1, 0.5, 0.25)], [ch(0.5, 0.5)])[0]]).toEqual([0.5, 0, 0.25]);
		const [faded] = fadeOut([ch(1, 1, 1, 1, 1, 1)], 4);
		expect([...faded]).toEqual([1, 1, 0.75, 0.5, 0.25, 0]);
		// A fade longer than the sound fades all of it; the sound given is left as it was
		const short = [ch(1, 1)];
		expect([...fadeOut(short, 10)[0]]).toEqual([0.5, 0]);
		expect([...short[0]]).toEqual([1, 1]);
	});

	it('repeat random numbers for the same seed', () => {
		const a = seededRandom(42), b = seededRandom(42), c = seededRandom(43);
		const take = (r: () => number) => Array.from({ length: 5 }, r);
		const first = take(a);
		expect(take(b)).toEqual(first);
		expect(take(c)).not.toEqual(first);
		for (const x of take(seededRandom(1))) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThan(1); }
	});
});

// --- MIDI ----------------------------------------------------------------------------------

describe('the MIDI file', () => {
	const steps = (on: number[]) => Array.from({ length: 16 }, (_, i) => on.includes(i));
	const base = {
		bpm: 120, swing: 0, stepsCount: 16, bars: 1,
		velocities: Array(16).fill(1), pitches: Array(16).fill(220), ratchets: Array(16).fill(1),
	};

	it('has the tempo, 4/4 and exactly the bars exported', () => {
		const m = readMidi(patternToMidi({ ...base, active: steps([0]), bars: 4 }));
		expect(m).toMatchObject({ format: 1, tracks: 2, ppq: PPQ, tempo: 500000 }); // 120 BPM
		expect(m.endTick).toBe(4 * 16 * STEP_TICKS);
		expect(m.notes.map(n => n.on)).toEqual([0, 1, 2, 3].map(b => b * 16 * STEP_TICKS));
	});

	it('a track for each instrument that plays, named, after the one with the project\'s name and tempo (item 86)', () => {
		const row = (on: number[]) => drumRow(16, steps(on), Array(16).fill(1));
		const none = Array(16).fill(false);
		const all = {
			...base, name: 'Café at 4', active: steps([0, 4]), bars: 2,
			bass: { pattern: { steps: steps([0]), velocities: base.velocities, pitches: Array(16).fill(55), accents: none, slides: none, ties: none } },
			drums: { rows: [row([0]), row([4]), row([]), row([])] },
			drift: { chords: Array.from({ length: 4 }, () => [true, false, false, false, false, false]), length: 4, plateHz: [220, 262, 330, 392, 494, 587] },
		};
		const m = readMidi(patternToMidi(all));
		expect(m).toMatchObject({ format: 1, tracks: 5, names: ['Café at 4', 'Synth', 'Bass', 'Drums', 'Drift'], endTick: 2 * 16 * STEP_TICKS });
		// Each has its own notes alone, on the channel it always had
		const channels = [1, 2, 3, 4].map((t) => [...new Set(m.notes.filter((n) => n.track === t).map((n) => n.channel))]);
		expect(channels).toEqual([[0], [1], [9], [2]]);
		expect(m.notes.filter((n) => n.track === 0)).toEqual([]);
		// No empty tracks: an instrument with nothing on has none
		expect(readMidi(patternToMidi({ ...all, active: steps([]), drift: undefined })).names).toEqual(['Café at 4', 'Bass', 'Drums']);
		expect(readMidi(patternToMidi({ ...base, active: steps([]) }))).toMatchObject({ tracks: 1, names: ['Ephemeral Wave Studio'], endTick: 16 * STEP_TICKS });
	});

	it('Bass on channel 2: held while tied or slid, a slide arriving as a new note, Accent at 127', () => {
		const flags = (on: number[]) => steps(on);
		const pattern = {
			steps: steps([0, 1, 4, 8]), velocities: Array(16).fill(0.5), pitches: Array.from({ length: 16 }, (_, i) => (i === 1 ? 110 : 55)),
			accents: flags([8]), slides: flags([0]), ties: flags([4]),
		};
		const m = readMidi(patternToMidi({ ...base, active: steps([0]), bass: { pattern } }));
		const bass = m.notes.filter((n) => n.channel === 1).map((n) => [n.on / STEP_TICKS, Math.round((n.off + 1) / STEP_TICKS), n.note, n.velocity]);
		// A1 slides into A2 on step 2; step 5 tied through step 6; step 9 accented
		expect(bass).toEqual([[0, 1, 33, 55], [1, 2, 45, 55], [4, 6, 33, 55], [8, 9, 33, 127]]);
		expect(m.notes.filter((n) => n.channel === 0)).toHaveLength(1);
	});

	it('Every on the Synth\'s and Bass\'s steps (item 75): only in the bars it names, counted from the first', () => {
		const every = Array.from({ length: 16 }, (_, i) => (i === 4 ? '2/2' : i === 8 ? '4/4' : 'all'));
		const m = readMidi(patternToMidi({ ...base, active: steps([0, 4, 8]), bars: 4, every }));
		// step 1 every bar, step 5 in bars 2 and 4, step 9 in bar 4
		expect(m.notes.filter((n) => n.channel === 0).map((n) => n.on / STEP_TICKS))
			.toEqual([0, 16, 20, 32, 48, 52, 56]);
		const pattern = {
			steps: steps([0, 12]), velocities: Array(16).fill(0.5), pitches: Array(16).fill(55),
			accents: steps([]), slides: steps([]), ties: steps([]), every: Array.from({ length: 16 }, (_, i) => (i === 12 ? '4/4' : 'all')) as any,
		};
		const b = readMidi(patternToMidi({ ...base, active: steps([]), bars: 4, bass: { pattern } }));
		// a turn on the 4th bar only
		expect(b.notes.filter((n) => n.channel === 1).map((n) => n.on / STEP_TICKS)).toEqual([0, 16, 32, 48, 60]);
	});

	it('Feel (item 87): the loudness and the timing the engines play; at Tight the file is as it was', () => {
		const row = (on: number[]) => drumRow(16, steps(on), Array(16).fill(0.7));
		const none = Array(16).fill(false);
		const all = {
			...base, active: steps([0, 3, 7, 10]), velocities: Array(16).fill(0.7), bars: 4,
			bass: { pattern: { steps: steps([0, 5, 8, 11]), velocities: Array(16).fill(0.7), pitches: Array(16).fill(55), accents: none, slides: none, ties: none } },
			drums: { rows: [row([0, 8]), row([4, 12]), row([]), row([0, 2, 4, 6, 8, 10, 12, 14])], feel: ['kick', 'snare', 'tom', 'hat'] as any },
		};
		const plain = patternToMidi(all);
		expect(patternToMidi({ ...all, feel: 0 })).toEqual(plain);
		const loose = patternToMidi({ ...all, feel: 1 });
		expect(patternToMidi({ ...all, feel: 1 })).toEqual(loose); // the same file every time
		const a = readMidi(plain), b = readMidi(loose);
		expect([b.notes.length, b.endTick]).toEqual([a.notes.length, a.endTick]);
		const of = (m: typeof a, channel: number, note?: number) => m.notes.filter((n) => n.channel === channel && (note === undefined || n.note === note));
		const late = (channel: number, note?: number) => of(b, channel, note).map((n, i) => n.on - of(a, channel, note)[i]!.on);
		// the kick on the beat, the snare a touch late (11 to 14 ms: 2 to 3 ticks at 120 BPM... a step's 8 % at most)
		expect(new Set(late(9, 36))).toEqual(new Set([0]));
		for (const x of late(9, 38)) { expect(x).toBeGreaterThan(0); expect(x).toBeLessThanOrEqual(Math.ceil(0.08 * STEP_TICKS)); }
		// the Bass with the kick on 1 and 9; nothing before the start
		expect(of(b, 1).filter((n, i) => [0, 2].includes(i % 4) && n.on !== of(a, 1)[i]!.on)).toEqual([]);
		expect(Math.min(...b.notes.map((n) => n.on))).toBe(0);
		// and no longer one loudness: the hats' off-beats softer
		for (const [channel, note] of [[0, undefined], [1, undefined], [9, 38], [9, 42]] as const) {
			expect(new Set(of(a, channel, note).map((n) => n.velocity)).size).toBe(1);
			expect(new Set(of(b, channel, note).map((n) => n.velocity)).size).toBeGreaterThan(2);
		}
	});

	it('Drums on channel 10: General MIDI notes per sound (by place for a kept one), a 16th long, swung, muted slots left out, a row per bar with the chain', () => {
		const row = (on: number[], v = 1) => drumRow(16, steps(on), Array(16).fill(v));
		const rows = [row([0, 8]), row([4, 12], 0.5), row([2]), row([1, 3])];
		const m = readMidi(patternToMidi({ ...base, active: steps([]), swing: 0.5, drums: { rows, muted: [false, false, false, true] } }));
		const drums = m.notes.filter((n) => n.channel === 9).map((n) => [n.on, n.off - n.on + 1, n.note, n.velocity]);
		const T = STEP_TICKS;
		expect(drums).toEqual([[0, T, 36, 127], [2 * T, T, 45, 127], [4 * T, T, 38, 64], [8 * T, T, 36, 127], [12 * T, T, 38, 64]]);
		// Each slot's own sound's note: a sub kick 35, a clap 39, a wood block 76
		const m3 = readMidi(patternToMidi({ ...base, active: steps([]), drums: { rows, notes: [drumNote('kit:sub', 0), drumNote('kit:clap', 1), drumNote('kit:wood', 2), drumNote('kept:1', 3)] } }));
		expect(m3.notes.filter((n) => n.channel === 9).map((n) => [n.on / T, n.note])).toEqual([[0, 35], [1, 42], [2, 76], [3, 42], [4, 39], [8, 35], [12, 39]]);
		// The cymbals of item 29: a crash 49, a china 52, the Pang a splash 55; item 79's Sizzle 57
		expect([drumNote('kit:crash', 3), drumNote('kit:china', 3), drumNote('kit:pang', 1), drumNote('kit:sizzle', 3)]).toEqual([49, 52, 55, 57]);
		// The song's crash (item 79): a marked bar's first step, CRASH_NOTE at 102, a 16th long
		const mc = readMidi(patternToMidi({ ...base, active: steps([]), bars: 3, drums: { rows: [row([]), row([]), row([]), row([])], crash: [false, true, true] } }));
		expect(mc.notes.filter((n) => n.channel === 9).map((n) => [n.on / T, n.off - n.on + 1, n.note, n.velocity])).toEqual([[16, T, 57, 102], [32, T, 57, 102]]);
		// Its Level (item 104): softer, louder up to a note's most, and none at 0
		const vel = (crashLevel: number) => readMidi(patternToMidi({ ...base, active: steps([]), bars: 1, drums: { rows: [row([]), row([]), row([]), row([])], crash: [true], crashLevel } }))
			.notes.filter((n) => n.channel === 9).map((n) => n.velocity);
		expect([vel(1), vel(0.5), vel(2), vel(0)]).toEqual([[102], [51], [127], []]);
		// The chain: bar 2 plays the second set of rows
		// A drummer (item 106): its notes are what it plays, its own between the pattern's; slot 3's are still the slot's
		const hand = { style: 'breaks' as const, busy: 1, room: 0, grit: 0, behind: 0, parts: [] };
		const md = (muted?: boolean[]) => readMidi(patternToMidi({ ...base, active: steps([]), bars: 4, drums: { rows: [row([0, 10]), row([4, 12]), row([3]), row([0, 2, 4, 6, 8, 10, 12, 14])], muted, drummer: hand } })).notes.filter((n) => n.channel === 9).map((n) => n.note);
		expect(md().filter((n) => n === 45)).toHaveLength(4);
		expect(md().filter((n) => n === 38 || n === 40).length).toBeGreaterThan(8);
		expect(md([false, true, false, false]).filter((n) => n === 38 || n === 40)).toEqual([]);
		// A drum solo (item 113) in bar 2 alone: its toms, slot 3's note still there
		const solo = readMidi(patternToMidi({ ...base, active: steps([]), bars: 2, drums: { rows: [row([0, 10]), row([4, 12]), row([3]), row([0, 2, 4, 6, 8, 10, 12, 14])], drummer: { ...hand, solos: [null, { way: 'round', bar: 2 }] } } }))
			.notes.filter((n) => n.channel === 9).map((n) => ({ bar: Math.floor((n.on + T / 2) / (16 * T)), note: n.note }));
		const toms = (b: number) => solo.filter((n) => n.bar === b && [41, 43, 47, 48, 50].includes(n.note)).length;
		expect([toms(0), toms(1)]).toEqual([0, 9]);
		expect(solo.filter((n) => n.note === 45)).toHaveLength(2);
		const m2 = readMidi(patternToMidi({ ...base, active: steps([]), bars: 2, drums: { rows, barRows: [[row([0]), row([]), row([]), row([])], [row([]), row([]), row([]), row([15])]] } }));
		expect(m2.notes.filter((n) => n.channel === 9).map((n) => [n.on / T, n.note])).toEqual([[0, 36], [31, 42]]);
		// Item 34: a step's repeats, each its share of the step; bar 2 of 2; a ghost at 30 %
		const v = [row([0]), row([4]), row([]), row([8])];
		v[0].every[0] = '2/2';
		v[1].ghosts[4] = true;
		v[3].repeats[8] = 4;
		const m4 = readMidi(patternToMidi({ ...base, active: steps([]), bars: 2, drums: { rows: v } }));
		const d4 = m4.notes.filter((n) => n.channel === 9);
		expect(d4.filter((n) => n.note === 36).map((n) => n.on / T)).toEqual([16]);
		expect(d4.filter((n) => n.note === 42).map((n) => [n.on, n.off - n.on + 1])).toEqual(
			[0, 1].flatMap((b) => [0, 1, 2, 3].map((h) => [(b * 16 + 8) * T + h * T / 4, T / 4])));
		expect(d4.filter((n) => n.note === 38).every((n) => n.velocity === Math.round(0.3 * 127))).toBe(true);
	});

	it('the chain: each bar plays its own pattern, round again', () => {
		const a = { active: steps([0]), velocities: base.velocities, pitches: Array(16).fill(220), ratchets: base.ratchets };
		const b = { active: steps([4, 8]), velocities: base.velocities, pitches: Array(16).fill(440), ratchets: base.ratchets };
		const m = readMidi(patternToMidi({ ...base, active: steps([]), bars: 3, barPatterns: [a, b] }));
		expect(m.endTick).toBe(3 * 16 * STEP_TICKS);
		expect(m.notes.map(n => [n.on / STEP_TICKS, n.note])).toEqual([[0, 57], [20, 69], [24, 69], [32, 57]]);
	});

	it("plays each step that's on at its pad's nearest note and velocity", () => {
		const pitches = [...base.pitches];
		pitches[4] = 261.63; pitches[8] = 445; // middle C; 445 Hz is nearest A4
		const velocities = [...base.velocities];
		velocities[8] = 0.5;
		const m = readMidi(patternToMidi({ ...base, active: steps([0, 4, 8]), pitches, velocities }));
		expect(m.notes.map(n => [n.on, n.note, n.velocity])).toEqual([
			[0, 57, 127], [4 * STEP_TICKS, 60, 127], [8 * STEP_TICKS, 69, 64],
		]);
		// Each lasts until the next step, less a tick
		expect(m.notes[0].off).toBe(STEP_TICKS - 1);
	});

	it('times swing and ratchets as the audio does', () => {
		const ratchets = [...base.ratchets];
		ratchets[0] = 3;
		const m = readMidi(patternToMidi({ ...base, swing: 0.5, active: steps([0, 1]), ratchets }));
		// Step 1 (on-beat) lasts 1.5 steps with swing at 50%: three hits 60 ticks apart; step 2
		// starts half a step late
		expect(m.notes.map(n => n.on)).toEqual([0, 60, 120, 180]);
		expect(m.notes.map(n => n.off)).toEqual([59, 119, 179, 239]);
	});

	it("writes repeats that step up or down the key's chord as their own notes", () => {
		const ratchets = [...base.ratchets];
		ratchets[0] = 4; ratchets[4] = 3;
		const repeatNotes = Array(16).fill('same');
		repeatNotes[0] = 'up'; repeatNotes[4] = 'down';
		const m = readMidi(patternToMidi({
			...base, active: steps([0, 4]), ratchets, repeatNotes,
			repeatChord: [9, 0, 4], // A minor: A C E
		}));
		// A3 up: A3 C4 E4 A4; A3 down: A3 E3 C3
		expect(m.notes.map(n => n.note)).toEqual([57, 60, 64, 69, 57, 52, 48]);
	});

	it('skips silent steps, and keeps pitches within MIDI', () => {
		const velocities = [...base.velocities];
		velocities[2] = 0;
		expect(readMidi(patternToMidi({ ...base, active: steps([2]), velocities })).notes).toEqual([]);
		expect(midiNoteOf(440)).toBe(69);
		expect(midiNoteOf(1)).toBe(0);
		expect(midiNoteOf(99999)).toBe(127);
	});

	it('Drift on channel 3: a note per run of bars, started again at a struck bar, an octave up in a lifted one (item 43)', () => {
		const held = (on: number[]) => Array.from({ length: 6 }, (_, k) => on.includes(k));
		const chords = Array.from({ length: 8 }, (_, b) => held(b < 4 ? [0] : []));
		const drift = { chords, length: 4, plateHz: [220, 261.63, 329.63, 392, 493.88, 587.33] };
		const bar = 16 * STEP_TICKS;
		const notesOf = (d: object) => readMidi(patternToMidi({ ...base, active: steps([]), bars: 4, drift: { ...drift, ...d } })).notes
			.filter((n) => n.channel === 2).map((n) => [n.on / bar, Math.round((n.off + 1) / bar), n.note]);
		expect(notesOf({})).toEqual([[0, 4, 57]]);
		const marks = (on: number[]) => Array.from({ length: 8 }, (_, b) => on.includes(b));
		expect(notesOf({ strikes: marks([2]) })).toEqual([[0, 2, 57], [2, 4, 57]]);
		expect(notesOf({ lifts: marks([3]) })).toEqual([[0, 3, 57], [3, 4, 69]]);
	});

	it("lists the pads' notes for the one-shot", () => {
		const notes = notesInRange(100, 2000);
		expect(notes[0]).toBe(44); // G#2, 103.8 Hz (G2 is 98 Hz)
		expect(notes.at(-1)).toBe(95); // B6, 1975.5 Hz
		expect(midiToHz(57)).toBeCloseTo(220);
	});
});

// --- Zip -----------------------------------------------------------------------------------

describe('the zip file', () => {
	it('computes the standard CRC-32', () => {
		expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
		expect(crc32(new Uint8Array())).toBe(0);
	});

	it('stores every file whole, with its name', () => {
		const files = [
			{ name: 'My Beat_80bpm_1bar_mix.wav', data: Uint8Array.from({ length: 1000 }, (_, i) => i % 251) },
			{ name: 'Ünïcode name.mid', data: new TextEncoder().encode('MThd') },
			{ name: 'empty.txt', data: new Uint8Array() },
		];
		const back = readZip(zipFiles(files, new Date(2026, 10, 6, 12, 30, 10)));
		expect(back.map(f => f.name)).toEqual(files.map(f => f.name));
		back.forEach((f, i) => {
			expect([...f.data]).toEqual([...files[i].data]);
			expect(f.crc).toBe(crc32(files[i].data));
		});
	});
});

// --- Names ---------------------------------------------------------------------------------

describe('export file names', () => {
	it("a chain's files say so", () => {
		const n = exportNames({ project: 'Beat', bpm: 120, key: 'Amin', bars: 3, ending: 'loop', chain: true });
		expect(n.wav('mix')).toBe('Beat_120bpm_Amin_song-3bars_mix.wav');
		expect(exportNames({ project: 'Beat', bpm: 120, key: '', bars: 1, ending: 'tail', chain: true }).midi).toBe('Beat_120bpm_song-1bar-tail.mid');
	});

	it('are safe on every system', () => {
		expect(safeName('My: "Beat"/2?')).toBe('My- -Beat--2-');
		expect(safeName('  lots   of\tspace ')).toBe('lots of space');
		expect(safeName('')).toBe('Untitled');
		expect(safeName('x'.repeat(100))).toHaveLength(60);
	});

	it('say the project, tempo, key, length and part', () => {
		expect(keyLabel('A', 'naturalMinor')).toBe('Amin');
		expect(keyLabel('C#', 'major')).toBe('C#maj');
		expect([keyLabel('A', 'harmonicMinor'), keyLabel('E', 'phrygian')]).toEqual(['Aharmmin', 'Ephrygian']); // item 87's scales
		expect(keyLabel('A', 'none')).toBe(''); // no scale chosen: no key in the name
		const loop = exportNames({ project: 'My Beat', bpm: 80, key: 'Amin', bars: 4, ending: 'loop' });
		expect(loop.wav('mix')).toBe('My Beat_80bpm_Amin_4bars_mix.wav');
		expect(loop.midi).toBe('My Beat_80bpm_Amin_4bars.mid');
		expect(loop.zip).toBe('My Beat_80bpm_Amin_4bars.zip');
		expect(loop.oneShot('A3')).toBe('My Beat_oneshot_A3.wav');
		const tail = exportNames({ project: 'Untitled', bpm: 120.4, key: '', bars: 1, ending: 'tail' });
		expect(tail.wav('dry')).toBe('Untitled_120bpm_1bar-tail_dry.wav');
	});
});
