import { describe, it, expect } from 'vitest';
import {
	chordName, chordPlates, drumKind, partName, partPcs, songForms, transposeBy, harmonyScale, isMinorScale, makeSong, moveToChord, nearestPcHz, rollSong,
	songDriftFollow, songLayout, songNames, songPulse, stepHz, SONG_FORMS, SONG_GROOVES, SONG_SPEEDS, SONG_VARIATIONS, type SongContext, type SongPart, type SongPlan,
	partPlates, placeName, remakePart, REPEAT_CELLS, slotParts, slotPartsFrom, slotPartsSaved, songSlot, STYLE_ONLY_FORMS,
	INTROS, INTRO_KEEPS, INTRO_SLOT, INTRO_SLOT_2, introKinds, introPart, type SongHas, fillsOnTheirBars, withDrop,
	keepsChanging, remadeMain, SOON, SWELL_CELLS,
} from './song';
import { letters } from './arrange';
import { SLOT_COUNT, CHAIN_LENGTH, CHAIN_REPEATS, bassOf, chainBarSlots, chainLength, chainText, driftOf, driftTrackFrom, drumRowsOf, rhythmOf, slotFromLane, type DriftPulse, type PatternSlot, type RhythmTrack } from './slots';
import { drumRow } from '../../audio/drums';
import { bassBarPower, bassPlan, type BassVoice } from '../../audio/bass';
import { seededRandom } from '../random';
import { SCALES, freqToMidiExact, midiToFreq } from '../melody/theory';

const N = 16;
const A3 = 220, C4 = midiToFreq(60), D4 = midiToFreq(62), E3 = midiToFreq(52), A2 = 110;
const near = (a: number, b: number) => Math.abs(freqToMidiExact(a) - freqToMidiExact(b)) < 1e-6;
const on = (list: boolean[]) => list.flatMap((x, i) => (x ? [i] : []));

// A pattern: the Synth on every beat (A3, C4, E4, A3), the bass on 1 and 3, a kick, a snare and
// eighth-note hats
function source(): PatternSlot {
	const lane = {
		steps: Array.from({ length: N }, (_, i) => i % 4 === 0),
		velocities: Array(N).fill(1),
		pitches: Array.from({ length: N }, (_, i) => [A3, C4, midiToFreq(64), A3][Math.floor(i / 4)]),
		ratchets: Array(N).fill(1),
		repeatNotes: Array(N).fill('same'),
		waveforms: Array(N).fill('sawtooth'),
	};
	const bass = {
		steps: Array.from({ length: N }, (_, i) => i === 0 || i === 8), velocities: Array(N).fill(0.9), pitches: Array(N).fill(55),
		accents: Array(N).fill(false), slides: Array(N).fill(false), ties: Array(N).fill(false),
	};
	const rows = [
		drumRow(N, Array.from({ length: N }, (_, i) => i === 0 || i === 8)),
		drumRow(N, Array.from({ length: N }, (_, i) => i === 4 || i === 12)),
		drumRow(N),
		drumRow(N, Array.from({ length: N }, (_, i) => i % 2 === 0), Array(N).fill(0.6)),
	];
	return slotFromLane(lane, A3, bass, rows, Array(N).fill(true));
}

const BASS_SOUND: BassVoice = { wave: 'saw', sub: 0.5, cutoff: 320, resonance: 0.55, envAmount: 3, decayMs: 260, accent: 0.6, slideMs: 60 };
const ctx = (root = 'A', scale: any = 'naturalMinor'): SongContext => ({
	root, scale, n: N, padRange: [100, 2000], drumKinds: ['kick', 'snare', 'perc', 'hat'], bass: BASS_SOUND, tempo: 120,
});

function plan(parts: Partial<SongPart>[], loop = parts.map((_, i) => i)): SongPlan {
	const base: SongPart = { degree: 0, energy: 'main', fill: 'none', openHats: false, drumsOut: 'kick', bassHold: false, answerStep: 1 };
	const all = parts.map((p) => ({ ...base, ...p }));
	// one per slot, A–F (item 70): those not given none
	return { form: 'four', minor: true, parts: Array.from({ length: Math.max(SLOT_COUNT, all.length) }, (_, i) => all[i] ?? null), loop, ...songLayout(loop, all) };
}

/** The most bars in a row one slot plays */
function longestRun(p: SongPlan): number {
	const bars = chainBarSlots(p.chain, p.repeats);
	let longest = 0, run = 0;
	bars.forEach((s, i) => { run = i && s === bars[i - 1] ? run + 1 : 1; longest = Math.max(longest, run); });
	return longest;
}

describe('the Song dice: notes', () => {
	it('moves a note along the scale, keeping its fine tuning', () => {
		const am = SCALES.naturalMinor;
		expect(near(stepHz(A3, 2, 9, am), C4)).toBe(true);
		expect(near(stepHz(A3, 3, 9, am), D4)).toBe(true);
		expect(near(stepHz(A3, -3, 9, am), E3)).toBe(true);
		expect(near(stepHz(A3, 7, 9, am), 440)).toBe(true);
		const sharp = A3 * 2 ** (0.2 / 12);
		expect(freqToMidiExact(stepHz(sharp, 2, 9, am)) - 60).toBeCloseTo(0.2, 6);
		// A note off the scale keeps its offset: G#3 in A minor, a step up is A#3
		expect(Math.round(freqToMidiExact(stepHz(midiToFreq(56), 1, 9, am)))).toBe(58);
	});

	it('moves a pattern the nearer way, or the other way when that stays in range', () => {
		const am = SCALES.naturalMinor;
		// V (4 steps up) goes 3 down: A3 → E3
		expect(near(moveToChord([A3], 4, 9, am, 100, 2000)[0], E3)).toBe(true);
		// IV (3 up): A3 → D4
		expect(near(moveToChord([A3], 3, 9, am, 100, 2000)[0], D4)).toBe(true);
		// Near the top, IV goes 4 down instead (A6 → D6: D7 is over 2 kHz)
		expect(near(moveToChord([1760], 3, 9, am, 100, 2000)[0], midiToFreq(86))).toBe(true);
		// Near the bottom, V goes 4 up (A2 → E3: E2 is under 100 Hz)
		expect(near(moveToChord([A2], 4, 9, am, 100, 2000)[0], E3)).toBe(true);
		expect(moveToChord([A3, 300], 0, 9, am, 100, 2000)).toEqual([A3, 300]);
	});

	it('finds a pitch class nearest a note', () => {
		expect(near(nearestPcHz(0, A3, 100, 2000), C4)).toBe(true);    // C: C4 is 3 up, C3 9 down
		expect(near(nearestPcHz(4, A3, 100, 2000), E3)).toBe(true);    // E: E3 is 5 down
		expect(near(nearestPcHz(9, 60, 30, 250), A2 / 2)).toBe(true);  // A: A1 (55 Hz)
	});

	it('names the chords, spelled as the key', () => {
		expect([0, 5, 2, 6].map((d) => chordName(d, 'A', 'naturalMinor'))).toEqual(['Am', 'F', 'C', 'G']);
		expect([0, 4, 5, 3].map((d) => chordName(d, 'C', 'major'))).toEqual(['C', 'G', 'Am', 'F']);
		expect(chordName(5, 'D', 'naturalMinor')).toBe('Bb');
		expect(chordName(6, 'C', 'major')).toBe('B°');
		// A pentatonic scale's chords are its parent scale's
		expect(chordName(3, 'C', 'pentMajor')).toBe('F');
		expect(isMinorScale('pentMinor')).toBe(true);
		expect(isMinorScale('dorian')).toBe(true);
		expect(isMinorScale('none')).toBe(false);
		expect(harmonyScale('pentMinor')).toEqual(SCALES.naturalMinor);
		expect(harmonyScale('lydian')).toEqual(SCALES.lydian);
	});

	it("holds Drift's chords as its plates can: IV and vi as the notes they share", () => {
		// C major's plates: C E G B D F
		expect(chordPlates(0, 'C', 'major')).toEqual([true, true, true, false, false, false]);
		expect(chordPlates(4, 'C', 'major')).toEqual([false, false, true, true, true, false]); // G B D
		expect(chordPlates(3, 'C', 'major')).toEqual([true, false, false, false, false, true]); // F A C: C and F
		expect(chordPlates(5, 'C', 'major')).toEqual([true, true, false, false, false, false]); // A C E: C and E
		// A minor's VI (F A C): A and C
		expect(chordPlates(5, 'A', 'naturalMinor')).toEqual([true, true, false, false, false, false]);
	});

	it("knows a Drums slot's kind from its sound", () => {
		expect(['kit:kick', 'kit:clap', 'kit:tom', 'kit:closed', 'kit:open', 'kit:crash', 'kept:1'].map(drumKind))
			.toEqual(['kick', 'snare', 'perc', 'hat', 'open', 'crash', null]);
	});
});

describe('the Song dice: a roll', () => {
	it('picks every form, a chord and energy per slot, and a chain that starts on A', () => {
		const forms = new Set<string>();
		for (let seed = 1; seed <= 2000; seed++) {
			const minor = seed % 2 === 0;
			const p = rollSong(minor ? 'naturalMinor' : 'major', seededRandom(seed));
			forms.add(p.form);
			expect(p.minor).toBe(minor);
			expect(p.parts).toHaveLength(SLOT_COUNT);
			const parts = p.parts.slice(0, 4);
			expect(p.parts[0]).toMatchObject({ degree: 0, energy: 'main', fill: 'none' });
			expect([4, 8]).toContain(p.loop.length);
			expect(p.loop[0]).toBe(0);
			expect(new Set(p.loop)).toEqual(new Set([0, 1, 2, 3])); // every slot is played
			// The bar before A comes round leads into it: a fill, or a build
			const last = p.parts[p.loop[p.loop.length - 1]];
			expect(last.fill !== 'none' || last.energy === 'build').toBe(true);
			// The song: 16 cells at most, from A (after its intro, item 70), every slot, ending as
			// the loop does
			expect(p.chain).toHaveLength(CHAIN_LENGTH);
			const lead = p.opening ? INTROS[p.opening].length : 0;
			expect(p.chain.slice(0, lead)).toEqual([INTRO_SLOT, INTRO_SLOT_2].slice(0, lead));
			expect(p.repeats.slice(0, lead)).toEqual(Array(lead).fill(4));
			const all = p.chain.filter((c) => c != null) as number[];
			// (F the drop, item 79, A's first bar after a build)
			const drop = p.parts[INTRO_SLOT_2]?.energy === 'drop';
			const cells = all.slice(lead).filter((c) => !(drop && c === INTRO_SLOT_2));
			expect(p.chain[lead]).toBe(0);
			expect(p.chain.slice(all.length).every((c) => c == null)).toBe(true);
			expect(new Set(cells)).toEqual(new Set([0, 1, 2, 3]));
			expect(cells[cells.length - 1]).toBe(p.loop[p.loop.length - 1]);
			p.repeats.forEach((n) => expect(CHAIN_REPEATS).toContain(n));
			const bars = chainLength(p.chain, p.repeats) - lead * 4; // the song after its intro
			expect(bars + lead * 4).toBeGreaterThanOrEqual(40);
			expect(bars).toBeLessThanOrEqual(56);
			// no pattern for longer than 7 bars in one go (item 82; 15 before)
			expect(longestRun(p)).toBeLessThan(8);
			if (p.form === 'four') expect(parts.map((x) => x.degree)).toEqual(minor ? [0, 5, 2, 6] : [0, 4, 5, 3]);
			if (p.form === 'two') expect(parts.map((x) => [x.degree, x.energy === 'breakdown'])).toEqual([[0, false], [3, false], [0, true], [3, true]]);
			if (p.form === 'blues') {
				expect(parts.map((x) => x.degree)).toEqual([0, 3, 4, 4]);
				expect(p.loop).toEqual([0, 0, 1, 0, 2, 1, 0, 3]);
			}
			if (p.form === 'build') {
				expect(parts.map((x) => x.energy).slice(2)).toEqual(['breakdown', 'build']);
				expect(p.loop).toEqual([0, 1, 0, 1, 2, 2, 2, 3]); // the build once, at the end
			}
		}
		// every form but those only a style rolls (Repetitive, item 69)
		expect([...forms].sort()).toEqual(SONG_FORMS.filter((f) => !STYLE_ONLY_FORMS.includes(f)).sort());
	});

	it('rolls only the forms of its mode, and "four" first (the browser test\'s roll of 0)', () => {
		expect(songForms(false)).not.toContain('andalusian');
		expect(songForms(false)).toContain('rock');
		expect(songForms(true)).not.toContain('rock');
		expect(songForms(true)).toContain('minorloop');
		expect(rollSong('major', () => 0).form).toBe('four');
		expect(rollSong('major', () => 0).parts.some((p) => p?.color || p?.push || p?.shift != null)).toBe(false);
		expect(rollSong('major', () => 0).opening).toBeUndefined(); // and no intro
		for (let seed = 1; seed <= 300; seed++) {
			expect(rollSong('major', seededRandom(seed)).form).not.toMatch(/andalusian|minorloop/);
			expect(rollSong('naturalMinor', seededRandom(seed)).form).not.toBe('rock');
		}
	});

	it('builds up only once: a build is one bar, straight into A', () => {
		for (let seed = 1; seed <= 2000; seed++) {
			const p = rollSong(seed % 2 ? 'major' : 'naturalMinor', seededRandom(seed));
			p.loop.slice(0, -1).forEach((c) => expect(p.parts[c].energy).not.toBe('build'));
			const bars = chainBarSlots(p.chain, p.repeats);
			bars.forEach((slot, i) => {
				if (p.parts[slot].energy !== 'build') return;
				// into A (or its drop, F: item 79), or at the song's end round to its intro
				const next = i + 1 < bars.length || !p.opening ? bars[(i + 1) % bars.length] : 0;
				expect(next === 0 || (next === INTRO_SLOT_2 && p.parts[next].energy === 'drop')).toBe(true);
				if (i + 1 === bars.length && p.opening) expect(bars[0]).toBe(INTRO_SLOT);
				expect(p.parts[bars[i - 1]].energy).not.toBe('build');
			});
		}
	});

	it('lays the song out: the form round four times, a chord every 4 bars, 4, 2, then each bar', () => {
		const four = plan([{}, {}, {}, { fill: 'snare' }]);
		expect(chainText(four.chain, four.repeats)).toBe('A×4 B×4 C×4 D×4 A×4 B×4 C×4 D×4 A×2 B×2 C×2 D×2 A B C D');
		expect(chainLength(four.chain, four.repeats)).toBe(44);
		// A loop twice over counts as the loop (Doo-wop)
		expect(songLayout([0, 1, 2, 3, 0, 1, 2, 3], four.parts)).toEqual(songLayout([0, 1, 2, 3], four.parts));
		// An 8-bar form: ×4, then ×2 (16 cells); runs of one slot held as one cell,
		// 4 bars where they'd be 8 or more (item 82)
		const blues = songLayout([0, 0, 1, 0, 2, 1, 0, 3], four.parts);
		expect(chainText(blues.chain, blues.repeats)).toBe('A×4 B×4 A×4 C×4 B×4 A×4 D×4 A×4 B×2 A×2 C×2 B×2 A×2 D×2');
		// The build keeps its one bar; the breakdown before it takes the rest, in cells of 8, 4, 2, 1
		const drop = plan([{}, {}, { energy: 'breakdown' }, { energy: 'build' }], [0, 1, 0, 1, 2, 2, 2, 3]);
		expect(chainText(drop.chain, drop.repeats)).toBe('A×4 B×4 A×4 B×4 C×4 C×2 C D A×2 B×2 A×2 B×2 C×4 C×2 C D');
		// The slowest speeds that fit in 16 cells
		expect(SONG_SPEEDS[0]).toEqual([4, 4, 2, 1]);
	});

	it('colours the chords only while Drift holds a chord', () => {
		let lush = 0;
		for (let seed = 1; seed <= 300; seed++) {
			expect(rollSong('major', seededRandom(seed)).lush).toBeUndefined();
			const p = rollSong('major', seededRandom(seed), { drifting: true });
			if (p.lush) { lush++; expect(p.parts.slice(0, 4).every((x) => x.color || x.shift != null)).toBe(true); }
		}
		expect(lush).toBeGreaterThan(50);
	});

	it('the same seed rolls the same song', () => {
		expect(rollSong('major', seededRandom(42))).toEqual(rollSong('major', seededRandom(42)));
	});

	it("names what it made, and gives Drift's bars A–F the chords of the slots, following the patterns", () => {
		const p = plan([{}, { degree: 5 }, { degree: 2 }, { degree: 6 }]);
		expect(songNames(p, 'A', 'naturalMinor')).toEqual({
			form: 'Four chords', chords: ['Am', 'F', 'C', 'G'],
			chain: 'A×4 B×4 C×4 D×4 A×4 B×4 C×4 D×4 A×2 B×2 C×2 D×2 A B C D', bars: 44,
		});
		const d = songDriftFollow(p, 'A', 'naturalMinor');
		expect(d.length).toBe(SLOT_COUNT);
		expect(d.follow).toBe(true);
		expect(d.chords[0]).toEqual([true, true, true, false, false, false]); // Am
		expect(d.chords[2]).toEqual([false, true, true, true, false, false]); // C
		expect(d.chords[3]).toEqual([false, false, false, true, true, true]); // G
		expect(d.chords.slice(4).every((b) => b.every((x) => !x))).toBe(true);
		// Bar 2 is B's chord, whatever the loop
		const eight = songDriftFollow(plan([{}, { degree: 3 }, {}, {}], [0, 1, 0, 1, 2, 3, 2, 3]), 'A', 'naturalMinor');
		expect(eight.length).toBe(SLOT_COUNT);
		expect(eight.chords[1]).toEqual(chordPlates(3, 'A', 'naturalMinor'));
	});
});

describe('the Song dice: borrowed and coloured chords', () => {
	it('names and spells them', () => {
		const ex = (more: Partial<SongPart>) => ({ degree: 0, ...more });
		expect(partName(ex({ shift: 8, degree: 5, quality: [0, 4, 7] }), 'C', 'major')).toBe('Ab');
		expect(partName(ex({ shift: 10, degree: 6, quality: [0, 4, 7] }), 'C', 'major')).toBe('Bb');
		expect(partName(ex({ shift: 9, degree: 5, quality: [0, 4, 7, 10] }), 'C', 'major')).toBe('A7');
		expect(partName(ex({ shift: 7, degree: 4, quality: [0, 4, 7] }), 'A', 'naturalMinor')).toBe('E');
		expect(partName(ex({ color: 'ninth' }), 'C', 'major')).toBe('Cmaj9');
		expect(partName(ex({ degree: 4, color: 'seventh' }), 'C', 'major')).toBe('G7');
		expect(partName(ex({ degree: 1, color: 'eleventh' }), 'C', 'major')).toBe('Dm11');
		expect(partName(ex({ degree: 4, color: 'sus4' }), 'C', 'major')).toBe('Gsus4');
		// iii's ♭9 makes no named chord: back to its 7th
		expect(partName(ex({ degree: 2, color: 'ninth' }), 'C', 'major')).toBe('Em7');
		expect(partPcs(ex({ shift: 8, degree: 5, quality: [0, 4, 7] }), 'C', 'major')).toEqual([8, 0, 3]);
	});

	it('moves the parts by semitones for a borrowed chord, the nearer way', () => {
		const up = transposeBy([220], 2, 100, 2000)[0];
		expect(Math.round(freqToMidiExact(up))).toBe(59);
		const down = transposeBy([220], 10, 100, 2000)[0]; // ♭VII: two down
		expect(Math.round(freqToMidiExact(down))).toBe(55);
		// The other way when the nearer leaves the range
		expect(Math.round(freqToMidiExact(transposeBy([110], 10, 100, 2000)[0]))).toBe(55);
		const song = makeSong(source(), plan([{}, { degree: 5, shift: 8, quality: [0, 4, 7] }, {}, {}]), ctx('C', 'major'));
		expect(Math.round(freqToMidiExact(rhythmOf(song[1])!.pitches[0]))).toBe(53); // A3 four down: F3
		const d = songDriftFollow(plan([{}, { degree: 5, shift: 8, quality: [0, 4, 7] }, {}, {}]), 'C', 'major');
		expect(d.chords[1].some(Boolean)).toBe(true); // the plates it shares (C, Eb isn't a plate)
	});

	it('pushes the hits on beats 2–4 a sixteenth early', () => {
		const song = makeSong(source(), plan([{}, { push: true }, {}, {}]), ctx());
		expect(on(rhythmOf(song[1])!.steps)).toEqual([0, 3, 7, 11]);
		expect(on(bassOf(song[1])!.steps)).toEqual([0, 7]);
		expect(rhythmOf(song[1])!.pitches[3]).toBe(rhythmOf(song[0])!.pitches[4]);
	});
});

describe('the Song dice: the slots', () => {
	it('keeps A as it is, a copy', () => {
		const a = source();
		const song = makeSong(a, plan([{}, {}, {}, {}]), ctx());
		expect(song).toHaveLength(SLOT_COUNT);
		expect(song.slice(4)).toEqual([null, null]); // no intro: E and F empty
		expect(song[0]).toEqual(a);
		expect(song[0]).not.toBe(a);
		expect(rhythmOf(song[0])!.steps).not.toBe(rhythmOf(a)!.steps);
	});

	it('moves the Synth and the Bass to each chord by steps of the scale', () => {
		const song = makeSong(source(), plan([{}, { degree: 5 }, { degree: 4 }, { degree: 3 }]), ctx());
		// VI: two steps down (A3 → F3); V: three down (A3 → E3); IV: three up (A3 → D4)
		expect(near(rhythmOf(song[1])!.pitches[0], midiToFreq(53))).toBe(true);
		expect(near(rhythmOf(song[2])!.pitches[0], E3)).toBe(true);
		expect(near(rhythmOf(song[3])!.pitches[0], D4)).toBe(true);
		// Bass: A1 → F1 (two down), E1... folded into 30–250 Hz
		expect(near(bassOf(song[1])!.pitches[0], midiToFreq(29))).toBe(true);
		expect(near(bassOf(song[3])!.pitches[0], midiToFreq(38))).toBe(true);
		// The rhythm, the drums and the waves as A's
		expect(rhythmOf(song[1])!.steps).toEqual(rhythmOf(source())!.steps);
		expect(rhythmOf(song[1])!.waveforms).toEqual(Array(N).fill('sawtooth'));
		expect(drumRowsOf(song[1], N)).toEqual(drumRowsOf(source(), N));
	});

	it("an answer: the second half a step away, ending on the chord's root", () => {
		const song = makeSong(source(), plan([{}, { energy: 'answer', answerStep: 1 }, { energy: 'answer', answerStep: -1, degree: 3 }]), ctx());
		const b = rhythmOf(song[1])!;
		expect(b.pitches.slice(0, 8)).toEqual(rhythmOf(source())!.pitches.slice(0, 8));
		expect(near(b.pitches[8], midiToFreq(65))).toBe(true); // E4 a step up: F4
		expect(near(b.pitches[12], A3)).toBe(true);           // the last: the root (A)
		const c = rhythmOf(song[2])!;
		expect(Math.round(freqToMidiExact(c.pitches[12])) % 12).toBe(2); // IV's root: D
		// A pattern with nothing in its second half gets its first half's rhythm there
		const a = source();
		const t = rhythmOf(a)!;
		t.steps = t.steps.map((s, i) => s && i < 8);
		const d = rhythmOf(makeSong(a, plan([{}, { energy: 'answer' }]), ctx())[1])!;
		expect(on(d.steps)).toEqual([0, 4, 8, 12]);
	});

	it('a lift: the Synth an octave up, the hats on the off-beats, a crash on step 1', () => {
		const c = { ...ctx(), drumKinds: ['kick', 'snare', 'crash', 'hat'] as any };
		const song = makeSong(source(), plan([{}, { energy: 'lift' }]), c);
		expect(rhythmOf(song[1])!.pitches[0]).toBeCloseTo(440, 6);
		const rows = drumRowsOf(song[1], N);
		expect(on(rows[3].steps)).toEqual([2, 6, 10, 14]);
		expect(on(rows[2].steps)).toEqual([0]);
		expect(on(rows[0].steps)).toEqual([0, 8]);
		// With an Open hat slot, the open hat takes the off-beats
		const o = makeSong(source(), plan([{}, { energy: 'main', openHats: true }]), { ...ctx(), drumKinds: ['kick', 'snare', 'open', 'hat'] });
		const r2 = drumRowsOf(o[1], N);
		expect(on(r2[2].steps)).toEqual([2, 6, 10, 14]);
		expect(on(r2[3].steps)).toEqual([0, 4, 8, 12]);
	});

	it('a breakdown: the kick (or every drum) out, the bass out or held, the Synth thinner and softer', () => {
		const song = makeSong(source(), plan([{}, { energy: 'breakdown', drumsOut: 'kick', bassHold: true },
			{ energy: 'breakdown', drumsOut: 'all', bassHold: false, degree: 3 }]), ctx());
		const b = drumRowsOf(song[1], N);
		expect(b[0].steps.some(Boolean)).toBe(false);
		expect(on(b[1].steps)).toEqual([4, 12]);
		expect(drumRowsOf(song[2], N).every((r) => !r.steps.some(Boolean))).toBe(true);
		const bass = bassOf(song[1])!;
		const notes = bassPlan(bass, N).filter(Boolean);
		expect(notes).toHaveLength(1);
		expect(notes[0]!.steps).toBe(N); // held all bar
		expect(near(notes[0]!.freq, 55)).toBe(true);
		expect(notes[0]!.vel).toBeLessThan(0.5); // soft: held all bar it would be as loud as a full bass
		expect(bassOf(song[2])!.steps.some(Boolean)).toBe(false);
		const syn = rhythmOf(song[1])!;
		expect(on(syn.steps)).toEqual([0, 8]);
		expect(syn.velocities[0]).toBeCloseTo(0.6, 6);
		expect(syn.waveforms!.every((w) => w === 'triangle')).toBe(true);
	});

	it('a build: a snare roll getting louder, eighths on the root, the Synth louder and louder', () => {
		const song = makeSong(source(), plan([{}, {}, {}, { energy: 'build', degree: 0 }]), ctx());
		const rows = drumRowsOf(song[3], N);
		expect(rows[0].steps.some(Boolean)).toBe(false);
		expect(rows[3].steps.some(Boolean)).toBe(false);
		expect(on(rows[1].steps)).toEqual([0, 2, 4, 6, 8, 9, 10, 11, 12, 13, 14, 15]);
		const vels = on(rows[1].steps).map((i) => rows[1].velocities[i]);
		expect(vels).toEqual([...vels].sort((x, y) => x - y));
		expect(vels[0]).toBeLessThan(0.4);
		expect(vels[vels.length - 1]).toBe(1);
		expect(rows[1].repeats[15]).toBe(2);
		const bass = bassOf(song[3])!;
		expect(on(bass.steps)).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
		expect(bass.pitches.every((hz) => near(hz, 55))).toBe(true);
		const v = on(bass.steps).map((i) => bass.velocities[i]);
		expect(v).toEqual([...v].sort((x, y) => x - y));
		const syn = rhythmOf(song[3])!;
		expect(syn.velocities[0]).toBeLessThan(syn.velocities[12]);
	});

	it("a fill on the last beat: the snare in sixteenths, or two snares and two toms", () => {
		const song = makeSong(source(), plan([{}, { fill: 'snare' }, { fill: 'toms' }]), ctx());
		const s = drumRowsOf(song[1], N);
		expect(on(s[1].steps)).toEqual([4, 12, 13, 14, 15]);
		expect(s[1].repeats[15]).toBe(2);
		expect(s[3].steps.slice(12).some(Boolean)).toBe(false);
		const t = drumRowsOf(song[2], N);
		expect(on(t[1].steps)).toEqual([4, 12, 13]);
		expect(on(t[2].steps)).toEqual([14, 15]);
	});

	it('a fill on its bar (item 76): the groove kept, the fill\'s hits on the free steps, played on the bar its Every names', () => {
		const song = makeSong(source(), plan([{}, { fill: 'snare', fillEvery: '4/4' }, { fill: 'toms', fillEvery: '2/2' }]), ctx());
		const s = drumRowsOf(song[1], N);
		expect(on(s[0].steps)).toEqual([0, 8]); // the kick as it was
		expect(on(s[1].steps)).toEqual([4, 12, 13, 14, 15]);
		expect(s[1].every.slice(12)).toEqual(['all', '4/4', '4/4', '4/4']); // its own snare on 12 every bar
		expect(s[1].repeats[15]).toBe(2);
		expect(on(s[3].steps)).toEqual(on(drumRowsOf(source(), N)[3].steps)); // the hats kept
		const t = drumRowsOf(song[2], N);
		expect(on(t[2].steps)).toEqual([14, 15]);
		expect(t[2].every.slice(14)).toEqual(['2/2', '2/2']);
	});

	it('puts each fill on its cells\' last bar where they line up (item 76: no four fills in a row)', () => {
		const at = (chain: number[], repeats: number[]) => {
			const p = plan([{}, {}, {}, { fill: 'snare' }]);
			return fillsOnTheirBars({ ...p, chain: [...chain, ...Array(CHAIN_LENGTH - chain.length).fill(null)], repeats: [...repeats, ...Array(CHAIN_LENGTH - repeats.length).fill(1)] }).parts[3]!.fillEvery;
		};
		// D ×4 twice: its bars 12–15 and 28–31, the fill on the 4th of 4
		expect(at([0, 1, 2, 3, 0, 1, 2, 3], [4, 4, 4, 4, 4, 4, 4, 4])).toBe('4/4');
		// D ×4, then ×2: both end on a 4th bar (15, 23)
		expect(at([0, 1, 2, 3, 0, 1, 2, 3], [4, 4, 4, 4, 2, 2, 2, 2])).toBe('4/4');
		// ×2 cells ending on the 2nd of 2 (bars 3 and 9, 10 in all)
		expect(at([0, 3, 0, 3], [2, 2, 4, 2])).toBe('2/2');
		// 5 bars in all: a loop would move them, so every bar, as before
		expect(at([0, 3], [4, 1])).toBeUndefined();
		// a part without a fill: none
		expect(fillsOnTheirBars(plan([{}, {}, {}, {}])).parts.every((x) => !x?.fillEvery)).toBe(true);
		// A rolled song: every fill laid out ×2 or more plays on one bar of its cells
		for (let seed = 1; seed <= 40; seed++) {
			const q = rollSong('naturalMinor', seededRandom(seed));
			q.chain.forEach((slot, i) => {
				const p = slot == null ? null : q.parts[slot];
				if (p && p.fill !== 'none' && (q.repeats[i] ?? 1) >= 4 && q.chain.every((x, j) => x !== slot || (q.repeats[j] ?? 1) % 4 === 0)) expect(p.fillEvery, `seed ${seed}`).toBeDefined();
			});
		}
		// saved and loaded with its slot's place
		const placed = slotParts({ ...fillsOnTheirBars(plan([{}, {}, {}, { fill: 'snare' }])), main: 0 });
		expect(placed.some((x) => x?.fillEvery)).toBe(true);
		const back = slotPartsFrom(JSON.parse(JSON.stringify(slotPartsSaved(placed))));
		expect(back.map((x) => x?.fillEvery)).toEqual(placed.map((x) => x?.fillEvery));
		expect(slotPartsFrom([{ degree: 0, energy: 'main', fill: 'snare', fillEvery: '3/3' }])[0]!.fillEvery).toBeUndefined();
	});

	it('a style\'s intros (item 76): how often a song opens with one, and which', () => {
		const has: SongHas = { rhythm: true, bass: true, drums: true, drift: true };
		for (let seed = 1; seed <= 30; seed++) {
			expect(rollSong('naturalMinor', seededRandom(seed), { has, intro: { chance: 0 } }).opening, `seed ${seed}`).toBeUndefined();
			const q = rollSong('naturalMinor', seededRandom(seed), { has, intro: { chance: 1, kinds: ['beat'] } });
			if (q.opening) expect(q.opening).toBe('beat');
		}
		expect(Array.from({ length: 30 }, (_, seed) => rollSong('naturalMinor', seededRandom(seed), { has, intro: { chance: 1, kinds: ['beat'] } }).opening).filter(Boolean).length).toBeGreaterThan(10);
	});

	it('a machine with nothing on in A stays empty', () => {
		const a = source();
		const t = rhythmOf(a)!;
		t.steps = Array(N).fill(false);
		const b = bassOf(a)!;
		b.steps = Array(N).fill(false);
		const song = makeSong(a, plan([{}, { energy: 'build' }, { energy: 'breakdown', bassHold: true }, { energy: 'lift' }]), ctx());
		for (const slot of song.slice(1, 4)) {
			expect(rhythmOf(slot)!.steps.some(Boolean)).toBe(false);
			expect(bassOf(slot)!.steps.some(Boolean)).toBe(false);
		}
		// And a slot without drums: none in the song
		const noDrums = { tracks: source().tracks.filter((x) => x.machine !== 'drums') };
		expect(makeSong(noDrums, plan([{}, { energy: 'build' }]), ctx())[1].tracks.some((x) => x.machine === 'drums')).toBe(false);
	});

	it('every roll keeps the pads in range', () => {
		for (let seed = 1; seed <= 200; seed++) {
			const scale = (['major', 'naturalMinor', 'pentMajor', 'dorian', 'none'] as const)[seed % 5];
			const p = rollSong(scale, seededRandom(seed));
			for (const slot of makeSong(source(), p, ctx('E', scale))) {
				if (!slot) continue; // E without an intro, F without a second step
				const r = rhythmOf(slot), b = bassOf(slot); // an intro keeps some
				if (r) expect(r.pitches.every((hz) => hz >= 100 - 1e-6 && hz <= 2000 + 1e-6)).toBe(true);
				if (b) expect(b.pitches.every((hz) => hz >= 30 - 1e-6 && hz <= 250 + 1e-6)).toBe(true);
			}
		}
	});
});

describe('the Song dice: Drift\'s Pulse (the plan\'s item 40)', () => {
	const off: DriftPulse = { pulseMode: 'off', pulseDepth: 0.6 };
	const withPulse = (p: DriftPulse): PatternSlot => ({ tracks: [...source().tracks, driftTrackFrom(p)] });
	const pulses = (song: (PatternSlot | null)[]) => song.slice(0, 4).map((slot) => {
		const t = driftOf(slot)!;
		return `${t.pulseMode} ${t.pulseDepth}`;
	});
	// Build & drop's parts: A, a variation, a breakdown, a build
	const build = plan([{}, { energy: 'lift' }, { energy: 'breakdown' }, { energy: 'build' }], [0, 1, 0, 1, 2, 2, 3, 3]);

	it('while Drift holds a chord: a breakdown none, a build a 1/16 gate, a drop Duck (A too)', () => {
		const song = makeSong(withPulse(off), build, { ...ctx(), drifting: true });
		expect(pulses(song)).toEqual(['duck 0.6', 'duck 0.6', 'off 0.6', '1/16 0.6']);
		// Each slot one Drift track, A's others kept as they were
		expect(song.slice(0, 4).every((slot) => slot.tracks.filter((t) => t.machine === 'drift').length === 1)).toBe(true);
		expect(rhythmOf(song[0])).toEqual(rhythmOf(source()));
	});

	it('a Pulse A has stays on its full slots; a Depth at 0 gives 70 %', () => {
		expect(pulses(makeSong(withPulse({ pulseMode: '1/8', pulseDepth: 0.4 }), build, { ...ctx(), drifting: true })))
			.toEqual(['1/8 0.4', '1/8 0.4', 'off 0.4', '1/16 0.4']);
		expect(songPulse({ pulseMode: 'off', pulseDepth: 0 }, build, 3, true)).toEqual({ pulseMode: '1/16', pulseDepth: 0.7 });
	});

	it('with Pump on (item 105), a drop has no Duck of Drift\'s own: it would dip twice', () => {
		expect(pulses(makeSong(withPulse(off), build, { ...ctx(), drifting: true, pumping: true }))).toEqual(['off 0.6', 'off 0.6', 'off 0.6', '1/16 0.6']);
	});

	it('a form without a drop keeps A\'s; so does every slot while Drift holds nothing', () => {
		const four = plan([{}, { energy: 'answer' }, { energy: 'lift' }, { fill: 'snare' }]);
		expect(pulses(makeSong(withPulse(off), four, { ...ctx(), drifting: true }))).toEqual(Array(4).fill('off 0.6'));
		expect(pulses(makeSong(withPulse({ pulseMode: 'duck', pulseDepth: 0.5 }), build, ctx()))).toEqual(Array(4).fill('duck 0.5'));
		// A slot without one (a pattern from before item 40): none in the song
		expect(makeSong(source(), build, { ...ctx(), drifting: true }).some((slot) => slot && driftOf(slot))).toBe(false);
	});

	it('every roll\'s breakdowns are Off and builds 1/16', () => {
		for (let seed = 1; seed <= 100; seed++) {
			const p = rollSong('naturalMinor', seededRandom(seed));
			const song = makeSong(withPulse(off), p, { ...ctx(), drifting: true });
			song.forEach((slot, i) => {
				if (!slot) return;
				const t = driftOf(slot)!;
				if (p.parts[i].energy === 'intro') expect(t.pulseMode).toBe('off'); // an intro: A's own
				else if (p.parts[i].energy === 'breakdown') expect(t.pulseMode).toBe('off');
				else if (p.parts[i].energy === 'build') expect(t.pulseMode).toBe('1/16');
				else expect(t.pulseMode).toBe(p.form === 'two' || p.form === 'build' ? 'duck' : 'off');
			});
		}
	});
});

describe('the Song dice: parts that differ (item 63)', () => {
	const pcOf = (hz: number) => ((Math.round(freqToMidiExact(hz)) % 12) + 12) % 12;
	const full = (p: SongPart) => ['main', 'answer', 'lift'].includes(p.energy);

	it('gives every full slot but A a different variation, one a new bass line, another a new groove', () => {
		for (let seed = 1; seed <= 1000; seed++) {
			const p = rollSong(seed % 2 ? 'major' : 'naturalMinor', seededRandom(seed), { drifting: seed % 3 === 0 });
			const parts = p.parts.slice(0, 4);
			expect(parts[0].vary ?? parts[0].bassLine ?? parts[0].groove).toBeUndefined();
			const varied = parts.slice(1).filter(full);
			varied.forEach((x) => expect(SONG_VARIATIONS).toContain(x.vary));
			expect(new Set(varied.map((x) => x.vary)).size).toBe(varied.length);
			parts.slice(1).filter((x) => !full(x)).forEach((x) => expect(x.vary ?? x.bassLine ?? x.groove).toBeUndefined());
			expect(parts.filter((x) => x.bassLine).length).toBe(varied.length ? 1 : 0);
			expect(parts.filter((x) => x.groove).length).toBe(varied.length > 1 ? 1 : 0);
			parts.filter((x) => x.groove).forEach((x) => expect(SONG_GROOVES).toContain(x.groove));
			// an intro is the main pattern stripped, no variation of its own
			p.parts.slice(4).forEach((x) => x && expect(x.vary ?? x.bassLine ?? x.groove).toBeUndefined());
		}
	});

	it('a roll of 0: B a new line, C call and response, D a new rhythm; B\'s bass octaves, C half time', () => {
		const p = rollSong('naturalMinor', () => 0);
		expect(p.parts.map((x) => x?.vary ?? '')).toEqual(['', 'line', 'response', 'rhythm', '', '']);
		expect(p.parts.map((x) => x?.bassLine ?? '')).toEqual(['', 'octaves', '', '', '', '']);
		expect(p.parts.map((x) => x?.groove ?? '')).toEqual(['', '', 'half', '', '', '']);
		const song = makeSong(source(), p, ctx());
		// B: A's rhythm and first note (moved to F), a line ending on F's root
		const b = rhythmOf(song[1])!;
		expect(on(b.steps)).toEqual([0, 4, 8, 12]);
		expect(Math.round(freqToMidiExact(b.pitches[0]))).toBe(53);
		expect(pcOf(b.pitches[12])).toBe(5);
		expect(on(bassOf(song[1])!.steps)).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
		// C half time: the snare on beat 3 alone
		expect(on(drumRowsOf(song[2], N)[1].steps)).toEqual([8]);
	});

	it('a variation that changes nothing (turned over, a pattern of one note) gives way to the next', () => {
		const a = source();
		const r = rhythmOf(a)!;
		r.pitches = r.pitches.map(() => A3);
		const plain = rhythmOf(makeSong(a, plan([{}, { degree: 3 }]), ctx())[1])!;
		const over = rhythmOf(makeSong(a, plan([{}, { degree: 3, vary: 'over', seed: 1 }]), ctx())[1])!;
		const same = on(over.steps).join() === on(plain.steps).join() && on(over.steps).every((i) => Math.abs(over.pitches[i] - plain.pitches[i]) < 1e-6);
		expect(same).toBe(false);
	});

	it('only on the full slots: a breakdown or build keeps its own bass and drums', () => {
		const song = makeSong(source(), plan([{}, { energy: 'breakdown', bassLine: 'octaves', groove: 'busy', vary: 'rhythm', bassHold: false }]), ctx());
		expect(on(bassOf(song[1])!.steps)).toEqual([]);
		expect(on(drumRowsOf(song[1], N)[0].steps)).toEqual([]); // the kick out, as before
		expect(on(drumRowsOf(song[1], N)[3].steps)).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
	});

	it('toms without a Tom, Conga or Wood slot play half time', () => {
		const c = { ...ctx(), drumKinds: ['kick', 'snare', 'hat', 'hat'] as SongContext['drumKinds'] };
		const song = makeSong(source(), plan([{}, { groove: 'toms' }]), c);
		expect(on(drumRowsOf(song[1], N)[1].steps)).toEqual([8]);
	});
});

describe('Roll a song, round 2 (item 69)', () => {
	const repeat = (seed: number) => rollSong('naturalMinor', seededRandom(seed), { forms: ['repeat'] });

	it('rolls a Repetitive song only for a style that asks for one', () => {
		for (let seed = 1; seed <= 300; seed++) {
			expect(rollSong(seed % 2 ? 'major' : 'naturalMinor', seededRandom(seed)).form).not.toBe('repeat');
			expect(repeat(seed).form).toBe('repeat');
		}
	});

	it('a Repetitive song: one chord, the main, the groove, the breakdown and the build, the same lines', () => {
		let intros = 0;
		for (let seed = 1; seed <= 400; seed++) {
			const p = repeat(seed);
			// no intro in E: it opens with its groove; F the drop (item 79)
			expect(p.parts.map((x) => x?.energy)).toEqual(['main', 'groove', 'breakdown', 'build', undefined, 'drop']);
			expect(p.parts.slice(0, 4).every((x) => x.degree === 0 && x.shift == null && !x.vary && !x.bassLine && !x.groove)).toBe(true);
			// 44 bars in cells of 8 and 4, half of them opening with the groove
			expect(chainLength(p.chain, p.repeats)).toBe(44);
			// A's 8 bars after the build: F (the drop) ×1, then A ×4, ×2 and ×1 (item 79)
			const cells = REPEAT_CELLS[p.intro ? 'intro' : 'full'].flatMap((c, i, all) =>
				(i > 0 && all[i - 1][0] === 3 ? [[INTRO_SLOT_2, 1], [0, 4], [0, 2], [0, 1]] as const : [c]));
			expect(cells).toHaveLength(12);
			expect(p.chain.slice(0, cells.length)).toEqual(cells.map(([s]) => s));
			expect(p.repeats.slice(0, cells.length)).toEqual(cells.map(([, n]) => n));
			expect(p.chain.slice(cells.length).every((c) => c == null)).toBe(true);
			if (p.intro) intros++;
		}
		expect(intros).toBeGreaterThan(150);
		expect(intros).toBeLessThan(250);
	});

	it('the groove: the drums and the bass alone, Drift sitting out', () => {
		const p = repeat(3);
		const song = makeSong(source(), p, ctx());
		expect(rhythmOf(song[1])!.steps.some(Boolean)).toBe(false);
		expect(bassOf(song[1])!.steps).toEqual(bassOf(source())!.steps);
		expect(drumRowsOf(song[1], N).map((r) => r.steps)).toEqual(drumRowsOf(source(), N).map((r) => r.steps));
		expect(songDriftFollow(p, 'A', 'naturalMinor').chords[1].some(Boolean)).toBe(false);
		expect(songDriftFollow(p, 'A', 'naturalMinor').chords[0]).toEqual(chordPlates(0, 'A', 'naturalMinor'));
	});

	it('builds around the pattern showing: its slot kept, the others named in the order they\'re heard (item 90)', () => {
		const p = rollSong('major', seededRandom(7));
		const q = letters(p, 2);
		expect(q.main).toBe(2);
		expect(q.parts[2]).toEqual(p.parts[p.main ?? 0]);
		// the same song: each cell's part and bars as they were
		expect(q.chain.map((c) => (c == null ? null : q.parts[c]))).toEqual(p.chain.map((c) => (c == null ? null : p.parts[c])));
		expect(q.loop.map((c) => q.parts[c])).toEqual(p.loop.map((c) => p.parts[c]));
		expect(q.repeats).toEqual(p.repeats);
		// the others take the letters left, as they come
		const others = [...new Set(q.chain.filter((c): c is number => c != null && c !== 2))];
		expect(others).toEqual([0, 1, 3, 4, 5].slice(0, others.length));
		// C is the pattern it was made from; the others as they were, by other names
		const a = source();
		const before = makeSong(a, p, ctx('C', 'major')), after = makeSong(a, q, ctx('C', 'major'));
		expect(rhythmOf(after[2])).toEqual(rhythmOf(a));
		p.chain.forEach((c, i) => { if (c != null) expect(rhythmOf(after[q.chain[i]!])).toEqual(rhythmOf(before[c])); });
		// and Drift's bars follow the slots
		const was = songDriftFollow(p, 'C', 'major').chords, is = songDriftFollow(q, 'C', 'major').chords;
		p.chain.forEach((c, i) => { if (c != null) expect(is[q.chain[i]!]).toEqual(was[c]); });
	});

	it('saves each slot\'s place, its main one marked, and checks what it loads', () => {
		const q = letters(rollSong('major', seededRandom(11), { drifting: true }), 1);
		const places = slotParts(q);
		expect(places.map((x) => !!x?.main)).toEqual([false, true, false, false, false, false]);
		expect(slotPartsFrom(JSON.parse(JSON.stringify(slotPartsSaved(places))))).toEqual(places);
		// saved without what's at its default
		expect(slotPartsSaved([{ degree: 3, energy: 'lift', fill: 'none', openHats: false, drumsOut: 'kick', bassHold: false, answerStep: 1, push: undefined }, null]))
			.toEqual([{ degree: 3, energy: 'lift' }, null]);
		// a project from before, or nothing to read: no places
		for (const v of [undefined, null, 3, 'x', {}, []]) expect(slotPartsFrom(v)).toEqual(Array(SLOT_COUNT).fill(null));
		// six at most (a project's four: E and F none), one main, nothing it doesn't know
		const odd = slotPartsFrom([
			{ degree: 9, energy: 'main', main: true, vary: 'nope', bassLine: 'walk', fill: 'boom', shift: 13.2, seed: 1.5 },
			{ degree: 1, energy: 'lift', main: true },
			{ degree: 1, energy: 'party' },
			{ degree: 'x', energy: 'main' },
			null,
			{ degree: 0, energy: 'intro', keep: ['drums', 'nope', 'bass'] },
			{ degree: 0, energy: 'main' },
		]);
		expect(odd).toHaveLength(SLOT_COUNT);
		expect(odd[0]).toEqual({ degree: 2, energy: 'main', fill: 'none', openHats: false, drumsOut: 'kick', bassHold: false, answerStep: 1, bassLine: 'walk', shift: 1, main: true });
		expect(odd[1]!.main).toBeUndefined();
		expect(odd.slice(2, 5)).toEqual([null, null, null]);
		expect(odd[5]).toMatchObject({ degree: 0, energy: 'intro', keep: ['bass', 'drums'] });
		expect(slotPartsFrom(slotPartsSaved([null, null, null, null, introPart(['drums', 'bass']), null]))[4]).toEqual(introPart(['bass', 'drums']));
	});

	it('the pattern die: a slot\'s place rolled again, its chord kept', () => {
		const chord = (p: SongPart) => [p.degree, p.shift, p.quality, p.color, p.energy];
		const base: SongPart = { degree: 4, energy: 'answer', fill: 'snare', openHats: false, drumsOut: 'kick', bassHold: false, answerStep: 1,
			color: 'seventh', vary: 'line', seed: 5 };
		const lines = new Set<string>();
		for (let seed = 1; seed <= 200; seed++) {
			const p = remakePart(base, seededRandom(seed));
			expect(chord(p)).toEqual(chord(base));
			expect(p.fill).toBe('snare');
			expect(p.vary).not.toBe('line');
			expect(SONG_VARIATIONS).toContain(p.vary);
			expect(p.bassLine && p.groove).toBeFalsy(); // one or the other, or neither
			lines.add(p.bassLine ? 'bass' : p.groove ? 'groove' : 'none');
		}
		expect([...lines].sort()).toEqual(['bass', 'groove', 'none']);
		// A breakdown: other instruments out; in a song of one line, the same lines
		const down: SongPart = { ...base, energy: 'breakdown', vary: undefined, drumsOut: 'kick', bassHold: false };
		for (let seed = 1; seed <= 50; seed++) {
			const p = remakePart(down, seededRandom(seed), { sameLines: true });
			expect([p.drumsOut, p.bassHold]).not.toEqual(['kick', false]);
			expect(p.vary).toBeUndefined();
			expect(remakePart(down, seededRandom(seed)).vary).toBeDefined();
		}
		// A build: another fill; a groove: another groove, never a new bass line
		const build: SongPart = { ...down, energy: 'build', fill: 'none' };
		for (let seed = 1; seed <= 50; seed++) expect(remakePart(build, seededRandom(seed), { sameLines: true }).fill).not.toBe('none');
		const groove: SongPart = { ...down, energy: 'groove', groove: 'half' };
		for (let seed = 1; seed <= 50; seed++) {
			const p = remakePart(groove, seededRandom(seed), { sameLines: true });
			expect(p.groove).not.toBe('half');
			expect(p.bassLine).toBeUndefined();
		}
		// A slot the Song dice didn't make: a variation of the main pattern
		expect(remakePart(null, seededRandom(1))).toMatchObject({ degree: 0, energy: 'main' });
		expect(remakePart(null, seededRandom(1)).vary).toBeDefined();
		// and its place in words
		expect(placeName(null)).toBe('variation');
		expect(placeName({ ...base, main: true })).toBe('main');
		expect(placeName(base)).toBe('variation');
		expect(placeName(groove, true)).toBe('intro');
		expect(placeName(groove)).toBe('groove');
		expect(placeName(down)).toBe('breakdown');
		expect(placeName(build)).toBe('build');
	});

	it('the pattern die makes one slot as the Song dice made it', () => {
		const q = letters(rollSong('major', seededRandom(5)), 3);
		const song = makeSong(source(), q, ctx('C', 'major'));
		for (let s = 0; s < SLOT_COUNT; s++) if (q.parts[s]) expect(songSlot(source(), q.parts, s, 3, ctx('C', 'major'))).toEqual(song[s]);
		// a groove on Drift's plates: none
		expect(partPlates({ ...q.parts[3]!, energy: 'groove' }, 'C', 'major').some(Boolean)).toBe(false);
		expect(partPlates(q.parts[3], 'C', 'major')).toEqual(songDriftFollow(q, 'C', 'major').chords[3]);
	});
});

describe('Patterns E and F: the intro (item 70)', () => {
	const all: SongHas = { rhythm: true, bass: true, drums: true, drift: true };
	// The instruments a slot plays (the Synth's pads all off is the Synth left out)
	const keeps = (slot: PatternSlot | null) => (slot ? slot.tracks
		.filter((t) => t.machine !== 'drift' && (t.machine !== 'rhythm' || (t as RhythmTrack).steps.some(Boolean))).map((t) => t.machine).sort() : null);

	it('opens about half its songs with an intro in E (and F), 4 bars each, the song after it', () => {
		const kinds: Record<string, number> = {};
		let n = 0;
		for (let seed = 1; seed <= 1000; seed++) {
			const drifting = seed % 2 === 0;
			const p = rollSong(seed % 3 ? 'major' : 'naturalMinor', seededRandom(seed), { drifting });
			// (F a drop where it's free, item 79)
			const drop = p.parts[INTRO_SLOT_2]?.energy === 'drop';
			if (!p.opening) { expect(p.parts.slice(4)).toEqual([null, drop ? p.parts[INTRO_SLOT_2] : null]); continue; }
			n++;
			kinds[`${p.opening} ${drifting}`] = (kinds[`${p.opening} ${drifting}`] ?? 0) + 1;
			const steps = INTROS[p.opening];
			expect(p.parts[INTRO_SLOT]).toEqual(introPart(steps[0]));
			expect(p.parts[INTRO_SLOT_2]).toEqual(steps[1] ? introPart(steps[1]) : drop ? p.parts[INTRO_SLOT_2] : null);
			expect(p.chain.slice(0, steps.length)).toEqual(steps.map((_, k) => INTRO_SLOT + k));
			expect(p.chain[steps.length]).toBe(0);
			// E and F nowhere else in the song (but F the drop)
			expect(p.chain.slice(steps.length).every((c) => c == null || c < 4 || (drop && c === INTRO_SLOT_2))).toBe(true);
		}
		expect(n).toBeGreaterThan(350);
		expect(n).toBeLessThan(550);
		// building only while Drift holds a chord (it comes in with the song)
		expect(Object.keys(kinds).sort()).toEqual(['beat false', 'beat true', 'building true', 'tune false', 'tune true']);
	});

	it('an intro leaves out something that plays, and plays something', () => {
		expect(introKinds(all)).toEqual(['beat', 'tune', 'building']);
		expect(introKinds({ ...all, drift: false })).toEqual(['beat', 'tune']);
		expect(introKinds({ ...all, rhythm: false })).toEqual(['beat', 'tune']); // tune: Drift alone
		expect(introKinds({ rhythm: true, bass: false, drums: true, drift: false })).toEqual(['beat', 'tune']);
		expect(introKinds({ rhythm: true, bass: false, drums: false, drift: true })).toEqual([]);
		expect(introKinds({ rhythm: false, bass: false, drums: true, drift: false })).toEqual([]);
		// a song made from a pattern of one instrument opens without one
		for (let seed = 1; seed <= 100; seed++) {
			expect(rollSong('major', seededRandom(seed), { has: { rhythm: false, bass: false, drums: true, drift: false } }).opening).toBeUndefined();
		}
	});

	it('the intro is the main pattern with only what it keeps; F a building intro\'s second step', () => {
		const a = source();
		const beat = { ...plan([{}, { degree: 5 }, { degree: 2 }, { degree: 6 }]) };
		beat.parts = [...beat.parts.slice(0, 4), introPart(['drums', 'bass']), null];
		const song = makeSong(a, beat, ctx());
		expect(keeps(song[4])).toEqual(['bass', 'drums']);
		expect(bassOf(song[4])).toEqual(bassOf(a));
		expect(drumRowsOf(song[4], N)).toEqual(drumRowsOf(a, N));
		// the Synth left out keeps its pads, every one off: their waves are the sound's
		expect(rhythmOf(song[4])).toEqual({ ...rhythmOf(a)!, steps: Array(N).fill(false) });
		expect(song[5]).toBeNull();
		// a slot the song doesn't use is what's kept for it (the Song dice's: a pattern of yours), else empty
		const f = { tracks: [rhythmOf(a)!] } as PatternSlot;
		expect(makeSong(a, beat, ctx(), [null, null, null, null, a, f])[5]).toBe(f);
		expect(makeSong(a, plan([{}, {}, {}, {}]), ctx(), [null, null, null, null, a, f]).slice(4)).toEqual([a, f]);
		expect(makeSong(a, plan([{}, {}, {}, {}]), ctx()).slice(4)).toEqual([null, null]);
		const building = { ...beat, parts: [...beat.parts.slice(0, 4), introPart(['drums', 'bass']), introPart(['drums', 'bass', 'rhythm'])] };
		const b = makeSong(a, building, ctx(), [null, null, null, null, null, f]);
		expect(keeps(b[5])).toEqual(['bass', 'drums', 'rhythm']);
		expect(rhythmOf(b[5])).toEqual(rhythmOf(a));
		// Drift: its chord only in an intro that keeps it, A's (its Pulse A's own)
		const tune = { ...beat, parts: [...beat.parts.slice(0, 4), introPart(['rhythm', 'drift']), null] };
		expect(songDriftFollow(beat, 'A', 'naturalMinor').chords[4].some(Boolean)).toBe(false);
		expect(songDriftFollow(tune, 'A', 'naturalMinor').chords[4]).toEqual(songDriftFollow(tune, 'A', 'naturalMinor').chords[0]);
		expect(songPulse({ pulseMode: '1/8', pulseDepth: 0.4 }, tune, 4, true)).toEqual({ pulseMode: '1/8', pulseDepth: 0.4 });
		expect(songNames(tune, 'A', 'naturalMinor').chords).toEqual(['Am', 'F', 'C', 'G']);
	});

	it('names an intro in the order it\'s heard too (item 90): A and B, or round the pattern of yours', () => {
		let seed = 1;
		let p = rollSong('major', seededRandom(seed), { drifting: true });
		while (p.opening !== 'building') p = rollSong('major', seededRandom(++seed), { drifting: true });
		const all = letters(p), round = letters(p, 0);
		expect(all.chain.slice(0, 3)).toEqual([0, 1, 2]); // the intro's two, then the song's first
		expect(all.main).toBe(2);
		expect(round.chain.slice(0, 3)).toEqual([1, 2, 0]); // A yours, the intro in B and C
		for (const q of [all, round]) expect(q.chain.map((c) => (c == null ? null : q.parts[c]))).toEqual(p.chain.map((c) => (c == null ? null : p.parts[c])));
	});

	it('the pattern die on an intro: other instruments, from those that play', () => {
		const beat = introPart(['drums', 'bass']);
		const seen = new Set<string>();
		for (let seed = 1; seed <= 200; seed++) {
			const p = remakePart(beat, seededRandom(seed));
			expect(p.energy).toBe('intro');
			expect(p.keep).not.toEqual(['drums', 'bass']);
			expect(INTRO_KEEPS.map((k) => k.join())).toContain(p.keep!.join());
			seen.add(p.keep!.join());
			// without Drift: never an intro of Drift alone, nor one with everything that plays
			const q = remakePart(beat, seededRandom(seed), { has: { ...all, drift: false } });
			expect(q.keep!.some((m) => m !== 'drift')).toBe(true);
			expect(q.keep).not.toEqual(['drums', 'bass', 'rhythm']);
		}
		expect(seen.size).toBe(INTRO_KEEPS.length - 1);
		expect(placeName(beat)).toBe('intro');
		expect(partPlates(beat, 'C', 'major').some(Boolean)).toBe(false);
	});
});

describe('the drop (item 79)', () => {
	const repeat = (seed: number) => rollSong('naturalMinor', seededRandom(seed), { forms: ['repeat'] });
	const build = (seed: number) => rollSong('naturalMinor', seededRandom(seed), { forms: ['build'], drifting: true });

	it('after a build the main pattern\'s first bar is F, the drop (two where the cells are full); the build before it thin; the song as long', () => {
		let drops = 0, long = 0;
		for (let seed = 1; seed <= 300; seed++) {
			for (const p of [repeat(seed), build(seed)]) {
				const bars = chainBarSlots(p.chain, p.repeats);
				if (p.opening === 'building') {
					// F holds the intro's second step: no drop
					expect(p.parts[INTRO_SLOT_2]!.energy).toBe('intro');
					continue;
				}
				drops++;
				const drop = p.parts[INTRO_SLOT_2]!;
				expect(drop).toMatchObject({ energy: 'drop', degree: p.parts[0]!.degree, fill: 'none' });
				expect(drop.fillEvery).toBeUndefined();
				// every bar after a build is the drop (but round the song's end), and the drop only there:
				// one bar, or two in a song whose 16 cells can't hold the split (one without an intro)
				p.chain.forEach((c, i) => { if (c === INTRO_SLOT_2) { expect([1, 2]).toContain(p.repeats[i]); if (p.repeats[i] === 2) { long++; expect(p.opening).toBeUndefined(); expect(p.chain).not.toContain(null); } } });
				bars.forEach((slot, i) => {
					if (slot === INTRO_SLOT_2 && bars[i - 1] !== INTRO_SLOT_2) expect(p.parts[bars[i - 1]]!.energy).toBe('build');
					if (p.parts[slot]?.energy === 'build' && i + 1 < bars.length) expect(bars[i + 1]).toBe(INTRO_SLOT_2);
				});
				// bar for bar the song without it, the drop in A's first bar (A ×1: all of it); a song with
				// an intro in E is laid out shorter (rolledSong()), so only those without
				const laid = p.form === 'repeat' ? REPEAT_CELLS[p.intro ? 'intro' : 'full'].flatMap(([slot, n]) => Array(n).fill(slot))
					: p.opening ? null : (() => { const l = songLayout(p.loop, p.parts.slice(0, 4) as SongPart[]); return chainBarSlots(l.chain, l.repeats); })();
				if (laid) expect(bars.map((slot) => (slot === INTRO_SLOT_2 ? 0 : slot))).toEqual(laid);
				expect(p.parts.filter((x) => x?.energy === 'build').every((x) => x!.thin)).toBe(true);
				p.repeats.forEach((n) => expect(CHAIN_REPEATS).toContain(n));
				if (p.form === 'repeat') expect(chainLength(p.chain, p.repeats)).toBe(44);
			}
		}
		expect(drops).toBeGreaterThan(500);
		expect(long).toBeGreaterThan(50);
	});

	it('the song bar for bar as without it, the drop A\'s first bar; no drop without a build', () => {
		const strip = (p: SongPlan) => chainBarSlots(p.chain, p.repeats).map((s) => (s === INTRO_SLOT_2 && p.parts[s]?.energy === 'drop' ? 0 : s));
		for (let seed = 1; seed <= 200; seed++) {
			const p = repeat(seed);
			expect(strip(p)).toEqual(REPEAT_CELLS[p.intro ? 'intro' : 'full'].flatMap(([slot, n]) => Array(n).fill(slot)));
			const any = rollSong('major', seededRandom(seed));
			if (!any.parts.some((x) => x?.energy === 'build')) expect(any.parts[INTRO_SLOT_2]?.energy).not.toBe('drop');
		}
		// A plan with a building intro, or no build: as it is
		const none = plan([{}, {}, {}, { fill: 'snare' }]);
		expect(withDrop(none)).toBe(none);
	});

	it('the drop: one long bass note sliding down on beat 3, the beat half time, the Synth the main\'s; the build without its bass', () => {
		const p = plan([{}, {}, { energy: 'breakdown' }, { energy: 'build', thin: true }, null as any, { energy: 'drop' }]);
		const song = makeSong(source(), p, ctx());
		const b = bassOf(song[INTRO_SLOT_2])!;
		expect(on(b.steps)).toEqual([0, 8]);
		expect(b.accents[0]).toBe(true);
		expect(b.slides[7]).toBe(true);
		expect(on(b.ties)).toEqual(Array.from({ length: N - 1 }, (_, i) => i).filter((i) => i !== 7));
		expect(b.pitches[0]).toBeGreaterThan(b.pitches[8]);
		expect(new Set(b.velocities).size).toBe(1);
		const rows = drumRowsOf(song[INTRO_SLOT_2], N);
		expect(on(rows[0].steps)).toEqual([0]);
		expect(on(rows[1].steps)).toEqual([8]);
		expect(on(rows[3].steps)).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
		expect(rhythmOf(song[INTRO_SLOT_2])!.steps).toEqual(rhythmOf(song[0])!.steps);
		expect(bassOf(song[3])!.steps.some(Boolean)).toBe(false);
		// a build not before a drop keeps its bass
		expect(bassOf(makeSong(source(), plan([{}, {}, {}, { energy: 'build' }]), ctx())[3])!.steps.some(Boolean)).toBe(true);
	});

	it('its bass is as loud as the main pattern\'s, whatever its line and sound (item 88)', () => {
		const db = (x: number) => 10 * Math.log10(x);
		const lines: [string, (i: number) => boolean, number, Partial<BassVoice>][] = [
			['two short notes', (i) => i % 8 === 0, 1, { decayMs: 80 }], ['eighths', (i) => i % 2 === 0, 0.9, { decayMs: 260 }],
			['sixteenths, accented', () => true, 1, { decayMs: 200, accent: 1 }], ['a quiet flavour\'s', (i) => i % 4 === 0, 0.2, { decayMs: 1200 }],
		];
		for (const [name, on16, vel, sound] of lines) for (const tempo of [70, 128, 174]) {
			const a = source();
			const main = bassOf(a)!;
			main.steps = main.steps.map((_, i) => on16(i));
			main.velocities = main.velocities.map(() => vel);
			main.accents = main.accents.map((_, i) => name.includes('accent') && i % 3 === 0);
			const c: SongContext = { ...ctx(), bass: { ...BASS_SOUND, ...sound }, tempo };
			const song = makeSong(a, plan([{}, {}, { energy: 'breakdown' }, { energy: 'build', thin: true }, null as any, { energy: 'drop' }]), c);
			const drop = bassOf(song[INTRO_SLOT_2])!;
			const louder = db(bassBarPower(c.bass, drop, N, 15 / tempo) / bassBarPower(c.bass, main, N, 15 / tempo));
			expect(louder, `${name} at ${tempo}`).toBeGreaterThan(-2);
			expect(louder, `${name} at ${tempo}`).toBeLessThan(0);
			expect(drop.velocities[0]).toBeGreaterThanOrEqual(0.02);
			// (at full velocity it's far over: the fault)
			const full = { ...drop, velocities: drop.velocities.map(() => vel) };
			if (vel === 1) expect(db(bassBarPower(c.bass, full, N, 15 / tempo) / bassBarPower(c.bass, main, N, 15 / tempo))).toBeGreaterThan(0.5);
		}
	});

	it('its place is saved and read back; the pattern die keeps it a drop', () => {
		const p = repeat(2);
		const saved = slotPartsSaved(slotParts(p));
		const back = slotPartsFrom(JSON.parse(JSON.stringify(saved)));
		expect(back[INTRO_SLOT_2]!.energy).toBe('drop');
		expect(back[3]!.thin).toBe(true);
		expect(placeName(back[INTRO_SLOT_2])).toBe('drop');
		expect(remakePart(back[INTRO_SLOT_2], seededRandom(1), { sameLines: true }).energy).toBe('drop');
		expect(remakePart(back[INTRO_SLOT_2], seededRandom(1)).energy).toBe('drop');
	});
});

describe('songs that keep changing (item 82)', () => {
	const changed = (p: SongPlan) => p.parts.some((x) => x?.changes);
	it('changes two of Roll a song\'s songs in three, makes one in six shorter, and leaves the rest and every other roll as they were', () => {
		let changing = 0, shorter = 0, short = 0;
		const n = 3000;
		for (let seed = 1; seed <= n; seed++) {
			const scale = seed % 2 ? 'major' : 'naturalMinor';
			const was = rollSong(scale, seededRandom(seed), { drifting: true });
			expect(changed(was)).toBe(false); // the Song dice's own never do
			const p = rollSong(scale, seededRandom(seed), { drifting: true, changing: true });
			expect([p.form, p.opening]).toEqual([was.form, was.opening]);
			expect(longestRun(p)).toBeLessThan(8);
			const bars = chainLength(p.chain, p.repeats);
			if (changed(p)) {
				changing++;
				expect(chainText(p.chain, p.repeats)).toBe(chainText(was.chain, was.repeats));
				p.parts.forEach((x) => {
					if (!x) return;
					if (['build', 'drop'].includes(x.energy)) expect(x.changes).toBeUndefined();
					else if (['main', 'answer', 'lift'].includes(x.energy)) expect([1, 2]).toContain(x.changes!.length);
					else expect(x.changes ?? ['layer']).toEqual(['layer']);
				});
			} else if (chainText(p.chain, p.repeats) !== chainText(was.chain, was.repeats)) {
				shorter++; short += bars;
				expect(bars).toBeGreaterThanOrEqual(28);
				expect(bars).toBeLessThanOrEqual(40); // (with a building intro's eight)
				expect(bars).toBeLessThan(chainLength(was.chain, was.repeats));
				p.repeats.forEach((k, i) => { if (p.chain[i]! < 4) expect(k).toBeLessThanOrEqual(4); });
			} else expect(p).toEqual(was);
		}
		expect(changing / n).toBeCloseTo(2 / 3, 1);
		expect(shorter / n).toBeCloseTo(1 / 6, 1);
		expect(short / shorter).toBeGreaterThan(29);
		expect(short / shorter).toBeLessThan(34);
	}, 20_000); // 6,000 songs: 3 s here, over Vitest's 5 on a busy computer
	it('leaves a Repetitive song (Club\'s) and a roll of 0 as they are', () => {
		for (let seed = 1; seed <= 200; seed++) {
			expect(rollSong('naturalMinor', seededRandom(seed), { forms: ['repeat'], changing: true })).toEqual(rollSong('naturalMinor', seededRandom(seed), { forms: ['repeat'] }));
		}
		expect(rollSong('major', () => 0, { changing: true })).toEqual(rollSong('major', () => 0));
	});
	it('writes the changes into the slots, saves which kinds a slot has, and the pattern die rolls new ones', () => {
		const a = source();
		const p = Array.from({ length: 50 }, (_, i) => rollSong('naturalMinor', seededRandom(i + 1), { changing: true })).find((x) => changed(x) && x.form === 'four')!;
		const slots = makeSong(a, p, ctx());
		const bare = makeSong(a, { ...p, parts: p.parts.map((x) => (x ? { ...x, changes: undefined } : x)) }, ctx());
		slots.slice(0, 4).forEach((s, i) => expect(s).not.toEqual(bare[i]));
		expect(bare[0]!.tracks.filter((t) => t.machine !== 'drift')).toEqual(a.tracks.filter((t) => t.machine !== 'drift'));
		// saved without the seed, and read back
		const places = slotParts(p);
		const saved = JSON.parse(JSON.stringify(slotPartsSaved(places)));
		expect(JSON.stringify(saved)).not.toContain('changeSeed');
		expect(slotPartsFrom(saved).map((x) => x?.changes)).toEqual(places.map((x) => x?.changes));
		expect(slotPartsFrom([{ degree: 0, energy: 'main', changes: ['beat', 'nothing'] }, { degree: 0, energy: 'main', changes: ['x'] }]).map((x) => x?.changes)).toEqual([['beat'], undefined, undefined, undefined, undefined, undefined]);
		// the die: new changes in a song that has them, none in one that hasn't
		expect(keepsChanging(places)).toBe(true);
		for (let seed = 1; seed <= 40; seed++) {
			expect(remakePart(places[1], seededRandom(seed), { changing: true }).changes!.length).toBeGreaterThan(0);
			expect(remakePart(slotParts(rollSong('major', seededRandom(seed)))[1], seededRandom(seed)).changes).toBeUndefined();
			expect(remadeMain(places[0]!, seededRandom(seed))).toMatchObject({ main: true, energy: 'main' });
		}
	});
});

describe("Roll a song's last round (item 87)", () => {
	const cells = (p: SongPlan) => p.chain.flatMap((s, i) => (s == null ? [] : [[s, p.repeats[i]!] as const]));

	it('a slow song changes chord every two bars, not four, and is no longer for it', () => {
		let two = 0, full = 0;
		for (let seed = 1; seed <= 1500; seed++) {
			const scale = seed % 2 ? 'major' : 'naturalMinor';
			const was = rollSong(scale, seededRandom(seed), { drifting: true, changing: true });
			const p = rollSong(scale, seededRandom(seed), { drifting: true, changing: true, soon: true });
			// the same chords, played sooner
			expect([p.form, p.opening, p.parts.map((x) => x?.degree)]).toEqual([was.form, was.opening, was.parts.map((x) => x?.degree)]);
			const bars = chainLength(p.chain, p.repeats);
			expect(bars).toBeGreaterThanOrEqual(24);
			expect(bars).toBeLessThanOrEqual(40);
			for (const [slot, n] of cells(p)) if (slot < 4) { full++; if (n <= 2) two++; else expect(n).toBe(4); } // (4: a form that stays on a chord, or a breakdown)
		}
		expect(two / full).toBeGreaterThan(0.8);
		const four = rollSong('major', () => 0, { soon: true });
		expect(chainText(four.chain, four.repeats)).toBe('A×2 B×2 C×2 D×2 A×2 B×2 C×2 D×2 A×2 B×2 C×2 D×2 A×2 B×2 C×2 D×2');
		expect(SOON.speeds.flat().every((k) => Math.abs(k) === 2)).toBe(true);
	});

	it("a kind of song's own length: Drag's and Garden's few chords held, whatever the tempo", () => {
		const layout = { speeds: [[4, 4], [4]], bars: [20, 36] as const };
		for (let seed = 1; seed <= 300; seed++) {
			const p = rollSong('naturalMinor', seededRandom(seed), { forms: ['four', 'minorloop'], layout, soon: true });
			const bars = chainLength(p.chain, p.repeats);
			expect(bars).toBeGreaterThanOrEqual(20 - 4);
			expect(bars).toBeLessThanOrEqual(36 + 8); // (an intro's bars on top)
			for (const [slot, n] of cells(p)) if (slot < 4) expect(n).toBe(4);
		}
	});

	it('a Slow swell (Soundtrack\'s): almost nothing, building over its chords to a peak, and back', () => {
		for (let seed = 1; seed <= 200; seed++) {
			expect(rollSong(seed % 2 ? 'major' : 'naturalMinor', seededRandom(seed)).form).not.toBe('swell'); // only a style's
			const p = rollSong('naturalMinor', seededRandom(seed), { forms: ['swell'], drifting: true, changing: true });
			expect(p.form).toBe('swell');
			expect(p.parts.map((x) => x?.energy)).toEqual(['main', 'breakdown', 'breakdown', 'lift', 'intro', undefined]); // no drop, no build
			const chords = p.parts.slice(0, 4).map((x) => x!.degree); // B, C, A, D: each a move from the one before
			expect([chords[0], chords[1] !== chords[2], chords[2] !== 0, chords[3] !== 0]).toEqual([0, true, true, true]);
			expect(cells(p)).toEqual(SWELL_CELLS.map(([s, n]) => [s, n]));
			expect(chainLength(p.chain, p.repeats)).toBe(28);
		}
		// the drums: none, then the low drum alone (the kick), then the lot; at both ends the Synth and Drift alone
		const p = rollSong('naturalMinor', seededRandom(5), { forms: ['swell'], drifting: true });
		const song = makeSong(source(), p, ctx());
		const kicks = song.slice(0, 5).map((s) => on(drumRowsOf(s, N)[0]!.steps).length), hats = song.slice(0, 5).map((s) => on(drumRowsOf(s, N)[3]!.steps).length);
		expect([kicks[1], hats[1], hats[2], kicks[4], hats[4]]).toEqual([0, 0, 0, 0, 0]);
		expect([kicks[2], kicks[0]]).toEqual([2, 2]);
		expect(hats[0]).toBeGreaterThan(0);
		expect(on(bassOf(song[4]!)?.steps ?? [])).toEqual([]);
		expect(on(rhythmOf(song[4]!)!.steps).length).toBeGreaterThan(0);
	});

	it('harmonic minor and Phrygian roll only the forms whose chords suit them', () => {
		const degrees = (scale: 'harmonicMinor' | 'phrygian') => new Set(Array.from({ length: 1500 }, (_, i) =>
			rollSong(scale, seededRandom(i + 1)).parts.flatMap((x) => (x && x.shift == null ? [x.degree] : []))).flat());
		// III and VII, the chords its raised 7th puts out of tune
		for (const d of [2, 6]) expect(degrees('harmonicMinor').has(d), `harmonic minor ${d}`).toBe(false);
		// its V, a diminished chord
		expect(degrees('phrygian').has(4)).toBe(false);
		// and what's left is several, each a form of the minor's
		for (const s of ['harmonicMinor', 'phrygian'] as const) {
			expect(songForms(true, s).length).toBeGreaterThan(5);
			expect(songForms(true).filter((f) => songForms(true, s).includes(f))).toEqual(songForms(true, s));
			expect(isMinorScale(s)).toBe(true);
		}
		expect(songForms(true, 'dorian')).toEqual(songForms(true));
		// spelled and named as the key: A minor's V is E major in harmonic minor
		expect([0, 3, 4, 5].map((d) => chordName(d, 'A', 'harmonicMinor'))).toEqual(['Am', 'Dm', 'E', 'F']);
		expect([0, 1, 2, 6].map((d) => chordName(d, 'E', 'phrygian'))).toEqual(['Em', 'F', 'G', 'Dm']);
	});

	it('a quiet pattern\'s song is as quiet, part for part: its breakdowns, builds, drops and new lines', () => {
		// (a style's trim lowers A's steps: a new bass line or a drop's was at full velocity, 18 dB over Sigil's own)
		const quiet = (slot: PatternSlot): PatternSlot => ({ ...slot, tracks: slot.tracks.map((t) => ('velocities' in t ? { ...t, velocities: t.velocities.map((v) => v * 0.2) } : t)) as PatternSlot['tracks'] });
		const seen = new Set<string>();
		for (let seed = 1; seed <= 400; seed++) {
			const p = rollSong('naturalMinor', seededRandom(seed), { changing: true });
			const full = makeSong(source(), p, ctx()), soft = makeSong(quiet(source()), p, ctx());
			full.forEach((slot, k) => {
				for (const of of [rhythmOf, bassOf]) {
					const f = slot && of(slot), q = soft[k] && of(soft[k]!);
					if (!f || !q) continue;
					expect(on(q.steps), `seed ${seed}, slot ${k}`).toEqual(on(f.steps));
					for (const i of on(f.steps)) expect(Math.abs(q.velocities[i] - f.velocities[i] * 0.2), `seed ${seed}, slot ${k}, step ${i + 1}, ${p.parts[k]?.energy}`).toBeLessThan(0.012);
					if (on(f.steps).length) seen.add(`${of === bassOf ? 'bass' : 'synth'} ${p.parts[k]!.energy}${p.parts[k]!.bassLine ? ' line' : ''}`);
				}
			});
		}
		for (const x of ['synth breakdown', 'synth build', 'synth lift', 'bass breakdown', 'bass drop', 'bass main line']) expect([...seen], x).toContain(x);
	});

	it('a kind of song known by its bass line, its beat or its tune keeps it in every full part', () => {
		const ownsOf = (keeps?: any) => Array.from({ length: 300 }, (_, i) => rollSong('naturalMinor', seededRandom(i + 1), { keeps })).flatMap((p) => p.parts.slice(0, 4).filter((x) => !!x));
		expect(ownsOf().some((x) => x!.bassLine) && ownsOf().some((x) => x!.groove) && ownsOf().some((x) => x!.vary)).toBe(true);
		expect(ownsOf(['bass']).some((x) => x!.bassLine)).toBe(false);
		expect(ownsOf(['beat']).some((x) => x!.groove)).toBe(false);
		expect(ownsOf(['tune']).some((x) => x!.vary)).toBe(false);
		// played: Jersey's kicks on their own steps in a lift too, no open hats laid over them; Drill's bass not pushed
		const kept = makeSong(source(), plan([{}, { energy: 'lift', openHats: true, push: true, keeps: ['beat', 'bass'] }]), ctx())[1]!;
		expect(on(drumRowsOf(kept, N)[0]!.steps)).toEqual([0, 8]);
		expect(on(drumRowsOf(kept, N)[3]!.steps)).toEqual(on(drumRowsOf(source(), N)[3]!.steps));
		expect(on(bassOf(kept)!.steps)).toEqual([0, 8]);
		// saved with the slot, so the pattern die keeps it too
		const places = slotParts(rollSong('naturalMinor', seededRandom(4), { keeps: ['bass', 'beat'] }));
		expect(slotPartsFrom(JSON.parse(JSON.stringify(slotPartsSaved(places)))).map((x) => x?.keeps)).toEqual(places.map((x) => x?.keeps));
		expect(places[1]!.keeps).toEqual(['bass', 'beat']);
		for (let seed = 1; seed <= 100; seed++) {
			const again = remakePart(places[1]!, seededRandom(seed), {});
			expect([again.keeps, again.bassLine, again.groove]).toEqual([['bass', 'beat'], undefined, undefined]);
		}
	});
});
