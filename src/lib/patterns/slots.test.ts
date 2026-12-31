import { describe, it, expect } from 'vitest';
import { driftOf, driftPulseOf, driftTrackFrom, setSlotPulse, bassOf, emptyBass, loadBassIntoLane, chainBarAt, chainBarSlots, chainCells, chainChopFrom, chainCrashFrom, chainFrom, chopSongBar, chopSongBars, crashSongBar, crashSongBars, emptyChainChop, emptyChainCrash, chainLength, chainText, comparableProject, cycleCell, cycleRepeat, emptyChain, emptyRepeats, nextChainPos, jumpChainPos, repeatsFrom, emptyRhythm, emptySlots, loadIntoLane, mapSlotPitches, nextChainCell, rhythmOf, slotFromLane, slotHasSteps, slotIndexFrom, slotsFrom, setSlotWaves, SLOT_COUNT, drumRowsOf, drumsTrackFrom, emptyDrumRows, type RhythmTrack } from './slots';
import { applySnapshot, buildSnapshot } from '../project/snapshot';
import { swapOwnSound } from '../project/ownSoundState';
import { STEPS, asSaved, changeEverything, fresh } from '../project/testState';
import { makeSong, rollSong, slotParts } from './song';
import { bassVoice } from '../machines/bass';
import { seededRandom } from '../random';

const lane = () => ({
	steps: Array.from({ length: 16 }, (_, i) => i % 4 === 0),
	velocities: Array.from({ length: 16 }, (_, i) => i / 16),
	pitches: Array.from({ length: 16 }, (_, i) => 200 + i),
	ratchets: Array.from({ length: 16 }, (_, i) => (i % 4) + 1),
	repeatNotes: Array.from({ length: 16 }, (_, i) => ['same', 'up', 'down'][i % 3]),
	waveforms: Array(16).fill('square'),
});

describe('pattern slots', () => {
	it('a slot is a copy of the lane, as a list of tracks', () => {
		const l = lane();
		const noise = Array.from({ length: 16 }, (_, i) => i % 2 === 0);
		const slot = slotFromLane(l, 220, null, null, noise);
		expect(slot.tracks).toHaveLength(1);
		expect(slot.tracks[0]).toEqual({
			machine: 'rhythm', steps: l.steps, velocities: l.velocities, pitches: l.pitches,
			ratchets: l.ratchets, repeatNotes: l.repeatNotes, waveforms: l.waveforms, noise,
			accents: Array(16).fill(false), slides: Array(16).fill(false),
		});
		noise[0] = false;
		expect((slot.tracks[0] as RhythmTrack).noise![0]).toBe(true);
		l.steps[1] = true; // editing the lane later leaves the slot alone
		expect((slot.tracks[0] as RhythmTrack).steps[1]).toBe(false);
		expect(slotHasSteps(slot)).toBe(true);
	});

	it('loads a slot into the lane with its waves and noise, and an unused slot as an empty pattern on the main wave', () => {
		const l = lane();
		const noise = Array.from({ length: 16 }, (_, i) => i % 3 === 0);
		const saved = slotFromLane({ ...lane(), waveforms: Array.from({ length: 16 }, (_, i) => (i % 2 ? 'glass' : 'saw')) }, 220, null, null, noise);
		const mask = loadIntoLane(l, null, 16, 330, 'organ');
		expect(l.steps.every(s => !s)).toBe(true);
		expect(l.pitches.every(p => p === 330)).toBe(true);
		expect(l.ratchets.every(r => r === 1)).toBe(true);
		expect(l.repeatNotes.every(n => n === 'same')).toBe(true);
		expect(l.waveforms.every(w => w === 'organ')).toBe(true);
		expect(mask).toEqual(Array(16).fill(true));
		expect(loadIntoLane(l, saved, 16, 330)).toEqual(noise);
		expect(l.steps).toEqual(lane().steps);
		expect(l.pitches).toEqual(lane().pitches);
		expect(l.waveforms[1]).toBe('glass');
		// A slot saved without waves (none given to slotsFrom) leaves the lane's
		const old = { tracks: [{ ...rhythmOf(saved)!, waveforms: undefined, noise: undefined }] };
		l.waveforms = Array(16).fill('pulse');
		expect(loadIntoLane(l, old, 16, 330)).toBeNull();
		expect(l.waveforms[1]).toBe('pulse');
	});

	it('a sound preset puts every used slot on its wave; unused slots stay unused', () => {
		const slots = [slotFromLane(lane(), 220), null, { tracks: [emptyBass(16, 55)] }, slotFromLane(lane(), 220)];
		const out = setSlotWaves(slots, 'hollow', 16);
		expect(rhythmOf(out[0])!.waveforms).toEqual(Array(16).fill('hollow'));
		expect(rhythmOf(out[3])!.waveforms).toEqual(Array(16).fill('hollow'));
		expect(out[1]).toBeNull();
		expect(out[2]).toEqual(slots[2]);
		expect(rhythmOf(slots[0])!.waveforms![0]).toBe('square'); // a copy
	});

	it('a slot saved before slots kept their waves and noise gets the project\'s', () => {
		const old = { tracks: [{ machine: 'rhythm', steps: [true, false, true, false] }] };
		const own = { tracks: [{ machine: 'rhythm', steps: [true], waveforms: ['glass', 7], noise: [false] }] };
		const shared = { waveforms: ['saw', 'square', 'saw', 'square'], noise: [true, false, false, true] };
		const slots = slotsFrom([old, own], 4, 220, 55, shared);
		expect(rhythmOf(slots[0])!.waveforms).toEqual(shared.waveforms);
		expect(rhythmOf(slots[0])!.noise).toEqual(shared.noise);
		expect(rhythmOf(slots[1])!.waveforms).toEqual(['glass', 'sine', 'sine', 'sine']);
		expect(rhythmOf(slots[1])!.noise).toEqual([false, true, true, true]);
	});

	it('moves a slot\'s pitches (a key change), leaving null slots null', () => {
		const s = mapSlotPitches(slotFromLane(lane(), 220), (p) => p.map(x => x * 2));
		expect(rhythmOf(s)!.pitches[0]).toBe(400);
		expect(mapSlotPitches(null, (p) => p)).toBeNull();
	});

	it('checks saved slots: damaged ones dropped, lists fitted to the bar', () => {
		const good = { tracks: [{ machine: 'rhythm', steps: [true, 'x'], velocities: [2], pitches: [-5, 300], ratchets: [9], repeatNotes: ['up', 'sideways'] }] };
		// six at most (a seventh dropped)
		const slots = slotsFrom([good, { tracks: 'no' }, 7, { tracks: [{ machine: 'bass' }] }, null, null, good], 4, 220);
		expect(slots).toHaveLength(SLOT_COUNT);
		expect(slots[0]!.tracks[0]).toEqual({
			machine: 'rhythm', steps: [true, false, false, false], velocities: [1, 1, 1, 1],
			pitches: [220, 300, 220, 220], ratchets: [4, 1, 1, 1], repeatNotes: ['up', 'same', 'same', 'same'],
			// Accent and Slide (item 42): a slot saved before has none
			accents: [false, false, false, false], slides: [false, false, false, false],
		});
		expect(slots.slice(1)).toEqual([null, null, null, null, null]);
		expect(slotsFrom(undefined, 16, 220)).toEqual(emptySlots());
		// saved with four (before item 70): E and F empty
		expect(slotsFrom([good, good, good, good], 4, 220).map(Boolean)).toEqual([true, true, true, true, false, false]);
		expect([slotIndexFrom(3), slotIndexFrom(5), slotIndexFrom(6), slotIndexFrom('1'), slotIndexFrom(1.5)]).toEqual([3, 5, 0, 0, 0]);
	});
});

describe('pattern slots in a project', () => {
	it('File → New: six empty slots, A playing', () => {
		expect(asSaved(fresh()).patterns).toEqual({ current: 0, slots: [{ tracks: [emptyRhythm(STEPS, 220, 'sine'), emptyBass(STEPS, 55), drumsTrackFrom(emptyDrumRows(STEPS)),
			driftTrackFrom({ pulseMode: 'off', pulseDepth: 0.7 })] }, null, null, null, null, null], chain: emptyChain(), chainRepeats: emptyRepeats(), chainOn: false,
			style: 'any', styleFlavor: '' }); // Roll a song's style (item 64): Any, no flavour yet; no slot's place in a song (item 69)
	});

	it('a project saved with four patterns (before item 70) opens with E and F empty, Drift a bar for each of six', () => {
		const a = fresh();
		changeEverything(a);
		const old = JSON.parse(JSON.stringify(asSaved(a)));
		old.patterns.slots = old.patterns.slots.slice(0, 4);
		old.patterns.songParts = old.patterns.songParts.slice(0, 4);
		old.patterns.chain = old.patterns.chain.map((c: number | null) => (c != null && c > 3 ? null : c));
		old.drift.length = 4;
		const b = fresh();
		applySnapshot(b, old);
		expect(b.patterns.slots.value).toHaveLength(SLOT_COUNT);
		expect(asSaved(b).patterns.slots.slice(0, 4)).toEqual(old.patterns.slots);
		expect(b.patterns.slots.value.slice(4)).toEqual([null, null]);
		expect(b.patterns.songParts.value.slice(4)).toEqual([null, null]);
		expect(b.drift.length).toBe(6);
		expect(b.drift.chords).toEqual(a.drift.chords); // its bars as they were
		// and compares as the project it was
		expect(comparableProject(asSaved(b)).patterns).toEqual(comparableProject(old).patterns);
	});

	it('the saved current slot is the lane as it is now', () => {
		const st = fresh();
		changeEverything(st);
		const snap = asSaved(st);
		const synth = snap.instruments.find((i: any) => i.name === 'synth-voice');
		expect(snap.patterns.current).toBe(2);
		expect(snap.patterns.slots[2].tracks[0].steps).toEqual(synth.steps);
		expect(snap.patterns.slots[2].tracks[0].pitches).toEqual(synth.pitches);
		expect(snap.patterns.slots[1].tracks[0].pitches[1]).toBe(210);
		// Its waves and noise mask too (the plan's item 13)
		expect(snap.patterns.slots[2].tracks[0].waveforms).toEqual(synth.waveforms);
		expect(snap.patterns.slots[2].tracks[0].noise).toEqual(snap.synth.noise.mask);
	});

	it('round trip, and a project saved before them gets empty slots with A playing', () => {
		const a = fresh();
		changeEverything(a);
		const saved = asSaved(a);
		const b = fresh();
		applySnapshot(b, saved);
		expect(asSaved(b).patterns).toEqual(saved.patterns);

		const old = JSON.parse(JSON.stringify(saved));
		delete old.patterns;
		applySnapshot(b, old);
		expect(b.patterns.current.value).toBe(0);
		expect(b.patterns.chain.value).toEqual(emptyChain());
		expect(b.patterns.repeats.value).toEqual(emptyRepeats());
		expect(b.patterns.chainOn.value).toBe(false);
		expect(b.patterns.slots.value).toEqual(emptySlots());
		// its pattern is in A, as the lane
		expect(buildSnapshot(b).patterns.slots[0]!.tracks[0].steps).toEqual(saved.instruments.find((i: any) => i.name === 'synth-voice').steps);
	});
});

describe('the chain', () => {
	it('checks a saved chain: 16 cells, each a slot or empty; a project\'s eight as the first eight', () => {
		const empty8 = Array(8).fill(null);
		expect(chainFrom([0, 3, 6, -1, 'A', 1.5, null, 2])).toEqual([0, 3, null, null, null, null, null, 2, ...empty8]);
		expect(chainFrom([4, 5])).toEqual([4, 5, ...Array(14).fill(null)]); // E and F (item 70)
		expect(chainFrom([...Array(15).fill(1), 2, 3])).toEqual([...Array(15).fill(1), 2]);
		expect(chainFrom(undefined)).toEqual(emptyChain());
		expect(emptyChain()).toHaveLength(16);
	});

	it('checks saved repeats: 1, 2, 4 or 8, anything else and a project from before them ×1', () => {
		expect(repeatsFrom([2, 4, 8, 3, 0, '2', null, 16])).toEqual([2, 4, 8, ...Array(13).fill(1)]);
		expect(repeatsFrom(undefined)).toEqual(emptyRepeats());
		expect(emptyRepeats()).toEqual(Array(16).fill(1));
	});

	it('a ×N cell plays N bars before the next; the song is every cell\'s bars', () => {
		const chain = [0, null, 1, 2, ...Array(12).fill(null)];
		const repeats = [4, 8, 1, 2, ...Array(12).fill(1)];
		const walk = [];
		let pos = { cell: -1, rep: 0 };
		for (let i = 0; i < 9; i++) { pos = nextChainPos(chain, repeats, pos)!; walk.push(`${pos.cell}.${pos.rep}`); }
		expect(walk).toEqual(['0.0', '0.1', '0.2', '0.3', '2.0', '3.0', '3.1', '0.0', '0.1']);
		expect(chainBarSlots(chain, repeats)).toEqual([0, 0, 0, 0, 1, 2, 2]);
		expect(chainLength(chain, repeats)).toBe(7); // the empty cell's ×8 counts for nothing
		expect(chainBarAt(chain, repeats, { cell: 3, rep: 1 })).toBe(6);
		expect(chainBarAt(chain, repeats, { cell: 0, rep: 2 })).toBe(2);
		expect(chainBarAt(chain, repeats, { cell: -1, rep: 0 })).toBe(-1);
		expect(nextChainPos(emptyChain(), emptyRepeats(), { cell: -1, rep: 0 })).toBeNull();
		expect(chainText(chain, repeats)).toBe('A×4 B C×2');
		// Sixteen cells ×8: 128 bars
		expect(chainLength(Array(16).fill(0), Array(16).fill(8))).toBe(128);
	});

	it('a jump (item 80) takes the next bar to its cell\'s first bar, then the song goes on from there', () => {
		const chain = [0, null, 1, 2, ...Array(12).fill(null)];
		const repeats = [4, 8, 1, 2, ...Array(12).fill(1)];
		// From the middle of A×4 to the second cell filled (C×2), not A's next repeat
		expect(jumpChainPos(chain, repeats, { cell: 0, rep: 1 }, 3)).toEqual({ cell: 3, rep: 0 });
		// Stopped (cell −1): Play starts there
		expect(jumpChainPos(chain, repeats, { cell: -1, rep: 0 }, 2)).toEqual({ cell: 2, rep: 0 });
		// To the cell playing: it starts again
		expect(jumpChainPos(chain, repeats, { cell: 3, rep: 1 }, 3)).toEqual({ cell: 3, rep: 0 });
		// None, or an empty cell (emptied since): the bar after, as always
		expect(jumpChainPos(chain, repeats, { cell: 0, rep: 1 }, null)).toEqual({ cell: 0, rep: 2 });
		expect(jumpChainPos(chain, repeats, { cell: 0, rep: 3 }, 1)).toEqual({ cell: 2, rep: 0 });
	});

	it('a repeat clicked steps ×1 → ×2 → ×4 → ×8, Shift+click the other way', () => {
		const seq = [1];
		for (let i = 0; i < 4; i++) seq.push(cycleRepeat(seq[seq.length - 1]));
		expect(seq).toEqual([1, 2, 4, 8, 1]);
		expect(cycleRepeat(1, true)).toBe(8);
		expect(cycleRepeat(2, true)).toBe(1);
	});

	it('plays the filled cells in order, round again after the last', () => {
		const chain = [null, 0, null, 1, 1, null, null, 2, ...Array(7).fill(null), 3];
		expect(chainCells(chain)).toEqual([1, 3, 4, 7, 15]);
		expect(nextChainCell(chain, -1)).toBe(1);
		expect(nextChainCell(chain, 1)).toBe(3);
		expect(nextChainCell(chain, 4)).toBe(7);
		expect(nextChainCell(chain, 7)).toBe(15);
		expect(nextChainCell(chain, 15)).toBe(1);
		expect(nextChainCell(emptyChain(), -1)).toBeNull();
	});

	it('a click steps a cell through — A B C D E F, Shift+click the other way', () => {
		const seq = [null];
		for (let i = 0; i < 7; i++) seq.push(cycleCell(seq[seq.length - 1]));
		expect(seq).toEqual([null, 0, 1, 2, 3, 4, 5, null]);
		expect(cycleCell(null, true)).toBe(5);
		expect(cycleCell(0, true)).toBeNull();
	});

	it('the chain is saved, and round-trips', () => {
		const a = fresh();
		changeEverything(a);
		const saved = asSaved(a);
		expect(saved.patterns.chain).toEqual([4, 2, 1, 2, null, 3, null, null, null, 5, 0, null, null, null, null, 1]);
		expect(saved.patterns.chainRepeats).toEqual([1, 2, 1, 4, 1, 8, 1, 1, 1, 1, 2, 1, 1, 1, 1, 4]);
		expect(saved.patterns.chainOn).toBe(true);
		// A project saved with eight cells and no repeats: its cells first, ×1
		const old = JSON.parse(JSON.stringify(saved));
		old.patterns.chain = [2, 2, 1, 2, null, 3, null, null];
		delete old.patterns.chainRepeats;
		const b = fresh();
		applySnapshot(b, old);
		expect(b.patterns.chain.value).toEqual([2, 2, 1, 2, null, 3, ...Array(10).fill(null)]);
		expect(b.patterns.repeats.value).toEqual(emptyRepeats());
	});
});

describe('Chop in the song (item 75)', () => {
	// A×4 A B C×2 (cells 0, 2, 3, 5), cell 1 empty
	const chain = [0, null, 0, 1, null, 2, ...Array(10).fill(null)];
	const repeats = [4, 8, 1, 1, 1, 2, ...Array(10).fill(1)];
	const none = emptyChainChop();

	it('checks saved marks: 16 booleans, a project from before them none', () => {
		expect(chainChopFrom([true, 1, 'yes', true])).toEqual([true, false, false, true, ...Array(12).fill(false)]);
		expect(chainChopFrom(undefined)).toEqual(none);
		expect(none).toHaveLength(16);
	});

	it('with no cell marked Chop plays everywhere; with some, only in those, each time round', () => {
		expect(chopSongBars(chain, repeats, none).map((b) => b.on)).toEqual(Array(8).fill(true));
		const marks = none.map((_, i) => i === 3 || i === 0);
		expect(chopSongBars(chain, repeats, marks).map((b) => b.on)).toEqual([true, true, true, true, false, true, false, false]);
		// a mark on an empty cell counts for nothing: Chop still everywhere
		expect(chopSongBars(chain, repeats, none.map((_, i) => i === 1)).every((b) => b.on)).toBe(true);
	});

	it('a change: the last bar before another pattern, and the song\'s last; A×4 then A again none', () => {
		// bars: A A A A | A | B | C C
		expect(chopSongBars(chain, repeats, none).map((b) => b.change)).toEqual([false, false, false, false, true, true, false, true]);
		// one cell ×4: only its last bar (the song's last, round again)
		const one = [3, ...Array(15).fill(null)];
		expect(chopSongBars(one, [4, ...Array(15).fill(1)], none).map((b) => b.change)).toEqual([false, false, false, true]);
		expect(chopSongBar(chain, repeats, none, { cell: -1, rep: 0 })).toBeNull();
		expect(chopSongBar(chain, repeats, none, { cell: 3, rep: 0 })).toEqual({ on: true, change: true });
	});

	it('the marks are saved only once one is, and load', () => {
		const a = fresh();
		expect(asSaved(a).patterns.chainChop).toBeUndefined();
		changeEverything(a);
		const saved = asSaved(a);
		expect(saved.patterns.chainChop).toEqual(none.map((_, i) => i === 1 || i === 9));
		const b = fresh();
		applySnapshot(b, saved);
		expect(b.patterns.chainChop.value).toEqual(saved.patterns.chainChop);
		// a project from before them: none
		delete saved.patterns.chainChop;
		applySnapshot(b, saved);
		expect(b.patterns.chainChop.value).toEqual(none);
	});
});

describe('the song\'s crash (item 79)', () => {
	// bars: A A A A | A | B | C C (as Chop's above)
	const chain = [0, null, 0, 1, null, 2, ...Array(10).fill(null)];
	const repeats = [4, 8, 1, 1, 1, 2, ...Array(10).fill(1)];
	const none = emptyChainCrash();

	it('a marked cell starts with it: its first bar only, each time round; an empty cell\'s mark nothing', () => {
		expect(crashSongBars(chain, repeats, none)).toEqual(Array(8).fill(false));
		const marks = none.map((_, i) => i === 0 || i === 5 || i === 1);
		expect(crashSongBars(chain, repeats, marks)).toEqual([true, false, false, false, false, false, true, false]);
		expect(crashSongBar(chain, marks, { cell: 0, rep: 0 })).toBe(true);
		expect(crashSongBar(chain, marks, { cell: 0, rep: 1 })).toBe(false);
		expect(crashSongBar(chain, marks, { cell: -1, rep: 0 })).toBe(false);
		expect(crashSongBar(chain, marks, { cell: 1, rep: 0 })).toBe(false);
	});

	it('the marks are saved only once one is, and load; a project from before them has none', () => {
		const a = fresh();
		expect(asSaved(a).patterns.chainCrash).toBeUndefined();
		changeEverything(a);
		const saved = asSaved(a);
		expect(saved.patterns.chainCrash).toEqual(none.map((_, i) => i === 4 || i === 12));
		const b = fresh();
		applySnapshot(b, saved);
		expect(b.patterns.chainCrash.value).toEqual(saved.patterns.chainCrash);
		delete saved.patterns.chainCrash;
		applySnapshot(b, saved);
		expect(b.patterns.chainCrash.value).toEqual(none);
		expect(chainCrashFrom([true, 1, 'yes'])).toEqual([true, ...Array(15).fill(false)]);
	});

	it('which crash, its Level and Tune (item 104) are saved only once changed, and load; a project from before them has the Sizzle as it was', () => {
		const a = fresh();
		expect(asSaved(a).patterns.crash).toBeUndefined();
		a.patterns.crash.sound = 'backwards';
		const saved = asSaved(a);
		expect(saved.patterns.crash).toEqual({ sound: 'backwards', level: 1, tune: 0 });
		const b = fresh();
		applySnapshot(b, saved);
		expect(b.patterns.crash).toEqual({ sound: 'backwards', level: 1, tune: 0 });
		delete saved.patterns.crash;
		applySnapshot(b, saved);
		expect(b.patterns.crash).toEqual({ sound: 'sizzle', level: 1, tune: 0 });
	});
});

describe('which slot is showing is not a change', () => {
	it('two snapshots that differ only in the slot showing compare the same; an edit does not', () => {
		const st = fresh();
		changeEverything(st);
		const before = asSaved(st);
		// Switch to B as the app does: the lane into C, B into the lane
		const lane = st.instruments.value.find(i => i.name === 'synth-voice')!;
		const slots = [...st.patterns.slots.value];
		slots[2] = slotFromLane(lane, 220, st.bass.lane, st.drums.rows, st.synth.noise.mask.value, st.drift);
		st.synth.noise.mask.value = loadIntoLane(lane, slots[1], STEPS, 220) ?? Array(STEPS).fill(true);
		loadBassIntoLane(st.bass.lane, slots[1], STEPS, 55);
		st.drums.rows = drumRowsOf(slots[1], STEPS);
		Object.assign(st.drift, driftPulseOf(slots[1], st.drift.pulseDepth));
		expect(st.drift.pulseMode).toBe('duck'); // B's own Pulse (the plan's item 40), C's was 1/8
		st.patterns.slots.value = slots;
		swapOwnSound(st, 2, 1); // C's own pedals put away (item 73)
		st.patterns.current.value = 1;
		const after = asSaved(st);
		expect(JSON.stringify(after)).not.toBe(JSON.stringify(before));
		expect(comparableProject(after)).toEqual(comparableProject(before));
		lane.steps = lane.steps.map(s => !s);
		expect(comparableProject(asSaved(st))).not.toEqual(comparableProject(before));
	});

	it('a rolled song that has only played, or been saved and opened again, is not an edit, compared as text (as undo and the dot do)', () => {
		// A pattern is written back from the lanes once it has shown, its fields in another order than
		// the roll's: a song's changes add Every last (so half the rolled songs lit the dot by playing).
		// And a song's places are read back tidied (an intro's instruments in one order), as they're saved
		const text = (st: ReturnType<typeof fresh>) => JSON.stringify(comparableProject(asSaved(st)));
		const show = (st: ReturnType<typeof fresh>, to: number) => {
			const l = st.instruments.value.find(i => i.name === 'synth-voice')!;
			const slots = [...st.patterns.slots.value];
			slots[st.patterns.current.value] = slotFromLane(l, 220, st.bass.lane, st.drums.rows, st.synth.noise.mask.value, st.drift);
			st.synth.noise.mask.value = loadIntoLane(l, slots[to], STEPS, 220) ?? Array(STEPS).fill(true);
			loadBassIntoLane(st.bass.lane, slots[to], STEPS, 55);
			st.drums.rows = drumRowsOf(slots[to], STEPS);
			Object.assign(st.drift, driftPulseOf(slots[to], st.drift.pulseDepth));
			st.patterns.slots.value = slots;
			swapOwnSound(st, st.patterns.current.value, to);
			st.patterns.current.value = to;
		};
		let everys = 0;
		for (let seed = 1; seed <= 40; seed++) {
			const st = fresh();
			changeEverything(st);
			const l = st.instruments.value.find(i => i.name === 'synth-voice')!;
			const all = { rhythm: true, bass: true, drums: true, drift: true };
			const plan = rollSong('naturalMinor', seededRandom(seed), { drifting: true, has: all, changing: true });
			const a = slotFromLane(l, 220, st.bass.lane, st.drums.rows, st.synth.noise.mask.value, st.drift);
			swapOwnSound(st, st.patterns.current.value, 0);
			st.patterns.current.value = 0;
			st.patterns.slots.value = makeSong(a, plan, { root: 'A', scale: 'naturalMinor', n: STEPS, padRange: [100, 2000], drumKinds: ['kick', 'snare', 'perc', 'hat'], drifting: true, bass: bassVoice(st.bass.sound), tempo: 120 });
			st.patterns.songParts.value = slotParts(plan);
			show(st, 0);
			const before = text(st);
			const again = fresh();
			applySnapshot(again, asSaved(st));
			expect(text(again)).toBe(before);
			everys += st.patterns.slots.value.filter((s) => rhythmOf(s)?.every).length;
			for (const to of [4, 1, 2, 5, 3, 0]) {
				show(st, to);
				expect(text(st)).toBe(before);
			}
			l.velocities = l.velocities.map((v, i) => (i === 3 ? 0.33 : v));
			expect(text(st)).not.toBe(before);
		}
		expect(everys).toBeGreaterThan(40); // (they do have changes in some bars)
	});

	it('the slot showing\'s waves and noise are edits', () => {
		const st = fresh();
		changeEverything(st);
		const before = comparableProject(asSaved(st));
		const lane = st.instruments.value.find(i => i.name === 'synth-voice')! as any;
		lane.waveforms = [...lane.waveforms]; lane.waveforms[3] = lane.waveforms[3] === 'saw' ? 'organ' : 'saw';
		expect(comparableProject(asSaved(st))).not.toEqual(before);
		const st2 = fresh();
		changeEverything(st2);
		st2.synth.noise.mask.value = st2.synth.noise.mask.value.map((x) => !x);
		expect(comparableProject(asSaved(st2))).not.toEqual(before);
	});

	it('an empty pattern compares the same as a slot never used', () => {
		const st = fresh();
		const a = asSaved(st);
		st.patterns.slots.value = [null, { tracks: [emptyRhythm(STEPS, 220)] }, null, null];
		expect(comparableProject(asSaved(st))).toEqual(comparableProject(a));
		// as it loads: every pad on one wave, with noise
		st.patterns.slots.value = [null, { tracks: [emptyRhythm(STEPS, 220, 'glass')] }, null, null];
		expect(comparableProject(asSaved(st))).toEqual(comparableProject(a));
		// Mixed waves or a pad without noise are something to keep
		const mixed = emptyRhythm(STEPS, 220, 'glass');
		mixed.waveforms![2] = 'saw';
		st.patterns.slots.value = [null, { tracks: [mixed] }, null, null];
		expect(comparableProject(asSaved(st))).not.toEqual(comparableProject(a));
	});

	it('Every written as every bar on each step compares as none: a rolled song\'s break has it until it has shown (item 90\'s; the dot lit by playing)', () => {
		const st = fresh();
		changeEverything(st);
		const with_ = (every?: string[]) => {
			const snap = asSaved(st);
			for (const t of snap.patterns.slots[1].tracks) if (t.machine !== 'drums') { delete t.every; if (every) t.every = every; }
			return comparableProject(snap);
		};
		expect(asSaved(st).patterns.slots[1].tracks[0].machine).toBe('rhythm');
		expect(with_(Array(STEPS).fill('all'))).toEqual(with_());
		// One step that waits for its bar is an edit
		expect(with_(Array.from({ length: STEPS }, (_, i) => (i === 3 ? '2/2' : 'all')))).not.toEqual(with_());
	});

	it('an intro without the Synth, played: its empty Synth track compares as none (item 70)', () => {
		// E holds Bass and the drums alone, as a rolled song's intro does; the chain shows it, then
		// moves on: E is written back from the lanes, with an empty Synth track
		const st = fresh();
		changeEverything(st);
		const lane = st.instruments.value.find(i => i.name === 'synth-voice')!;
		const slots = [...st.patterns.slots.value];
		const bassAndDrums = slotFromLane(lane, 220, st.bass.lane, st.drums.rows, null, null);
		slots[4] = { tracks: bassAndDrums.tracks.filter((t) => t.machine !== 'rhythm') };
		st.patterns.slots.value = slots;
		const before = asSaved(st);
		const played = JSON.parse(JSON.stringify(before));
		const empty = emptyRhythm(STEPS, 220, 'sine');
		played.patterns.slots[4] = { tracks: [empty, ...slots[4]!.tracks] };
		expect(comparableProject(played)).toEqual(comparableProject(before));
		// A Synth pad turned on in it is an edit
		played.patterns.slots[4].tracks[0] = { ...empty, steps: empty.steps.map((_, i) => i === 0) };
		expect(comparableProject(played)).not.toEqual(comparableProject(before));
	});
});

describe('the Bass machine in the slots', () => {
	it('a slot keeps a Bass track beside the Rhythm one, saved and loaded', () => {
		const st = fresh();
		changeEverything(st);
		const snap = asSaved(st);
		const bass = bassOf(snap.patterns.slots[2]);
		expect(bass?.steps).toEqual(st.bass.lane.steps);
		expect(bass?.accents).toEqual(st.bass.lane.accents);
		expect(bass?.ties).toEqual(st.bass.lane.ties);
		const back = slotsFrom(snap.patterns.slots, STEPS, 220, 55);
		expect(bassOf(back[2])).toEqual(bass);
	});

	it('a slot from before Bass loads an empty Bass pattern into the lane', () => {
		const lane = { ...emptyBass(STEPS, 70), steps: Array(STEPS).fill(true) };
		loadBassIntoLane(lane, { tracks: [emptyRhythm(STEPS, 220)] }, STEPS, 55);
		expect(lane.steps.some(Boolean)).toBe(false);
		expect(lane.pitches).toEqual(Array(STEPS).fill(55));
	});

	it('a key change moves the Bass track with its own function', () => {
		const slot = { tracks: [emptyRhythm(4, 220), emptyBass(4, 55)] };
		const moved = mapSlotPitches(slot, (p) => p.map((x) => x * 2), (p) => p.map((x) => x + 1))!;
		expect(rhythmOf(moved)!.pitches).toEqual([440, 440, 440, 440]);
		expect(bassOf(moved)!.pitches).toEqual([56, 56, 56, 56]);
	});

	it('a slot with only Bass steps on counts as filled', () => {
		const b = emptyBass(4, 55);
		b.steps[2] = true;
		expect(slotHasSteps({ tracks: [emptyRhythm(4, 220), b] })).toBe(true);
	});
});

describe('the Drums machine in the slots', () => {
	const rows = () => emptyDrumRows(STEPS).map((r, k) => ({ ...r, steps: r.steps.map((_, i) => i === k * 2), velocities: r.velocities.map(() => 0.7) }));
	const lane = { steps: Array(STEPS).fill(false), velocities: Array(STEPS).fill(1) };

	it('a slot keeps a Drums track: four rows, copied', () => {
		const r = rows();
		const slot = slotFromLane(lane, 220, null, r);
		r[0].steps[0] = false; // editing the rows later leaves the slot alone
		expect(drumRowsOf(slot, STEPS)[0].steps[0]).toBe(true);
		expect(drumRowsOf(slot, STEPS)[3].steps[6]).toBe(true);
		expect(slotHasSteps(slot)).toBe(true);
		expect(drumRowsOf(null, STEPS)).toEqual(emptyDrumRows(STEPS));
	});

	it('a saved Drums track loads, fitted to the bar; a damaged one is dropped', () => {
		const saved = JSON.parse(JSON.stringify([{ tracks: [{ machine: 'drums', rows: [{ steps: [true], velocities: [2] }] }] },
			{ tracks: [{ machine: 'drums', rows: 'no' }] }]));
		const slots = slotsFrom(saved, STEPS, 220);
		const r = drumRowsOf(slots[0], STEPS);
		expect(r).toHaveLength(4);
		expect(r[0].steps).toHaveLength(STEPS);
		expect(r[0].steps[0]).toBe(true);
		expect(r[0].velocities[0]).toBe(1);
		expect(slots[1]).toBeNull();
	});

	it('an empty Drums track is the same as none (a slot from before Drums isn\'t an edit)', () => {
		const st = fresh();
		const before = asSaved(st);
		const withEmpty = JSON.parse(JSON.stringify(before));
		withEmpty.patterns.slots[0].tracks = withEmpty.patterns.slots[0].tracks.filter((t: any) => t.machine !== 'drums');
		expect(comparableProject(withEmpty)).toEqual(comparableProject(before));
		st.drums.rows = rows();
		expect(comparableProject(asSaved(st))).not.toEqual(comparableProject(before));
	});
});

describe('Drift\'s Pulse per pattern (the plan\'s item 40)', () => {
	const lane = () => ({ steps: [true, false, false, false], velocities: [1, 1, 1, 1] });
	const gate = { pulseMode: '1/8' as const, pulseDepth: 0.4 };

	it('a slot keeps a Pulse; a slot without one plays Off, the Depth left as it is', () => {
		const slot = slotFromLane(lane(), 220, null, null, null, { ...gate, voices: 5 } as any);
		expect(driftOf(slot)).toEqual({ machine: 'drift', pulseMode: '1/8', pulseDepth: 0.4 });
		expect(driftPulseOf(slot, 0.9)).toEqual(gate);
		expect(driftPulseOf(null, 0.9)).toEqual({ pulseMode: 'off', pulseDepth: 0.9 });
		expect(driftPulseOf(slotFromLane(lane(), 220), 0.9)).toEqual({ pulseMode: 'off', pulseDepth: 0.9 });
	});

	it('a Drift sound sets every slot\'s; a slot never used gets one unless it\'s Off', () => {
		const slots = setSlotPulse([slotFromLane(lane(), 220, null, null, null, gate), null, slotFromLane(lane(), 220), null, null, null], { pulseMode: 'duck', pulseDepth: 0.5 });
		expect(slots.map((slot) => driftPulseOf(slot, 0)?.pulseMode)).toEqual(Array(6).fill('duck'));
		expect(slots.every((slot) => slot!.tracks.filter((t) => t.machine === 'drift').length === 1)).toBe(true);
		// A slot that only holds a Pulse is still empty (its letter dim)
		expect(slotHasSteps(slots[1])).toBe(false);
		expect(rhythmOf(slots[0])!.steps).toEqual([true, false, false, false]);
		expect(setSlotPulse(emptySlots(), { pulseMode: 'off', pulseDepth: 0.2 })).toEqual(emptySlots());
	});

	it('a project saved before gives every slot its Pulse; one saved since keeps each slot\'s', () => {
		const rhythm = { machine: 'rhythm', steps: [true, false, false, false] };
		const old = slotsFrom([{ tracks: [rhythm] }, null, { tracks: [rhythm] }, null], 4, 220, 55, { pulse: { pulseMode: 'duck', pulseDepth: 0.5 } });
		expect(old.map((slot) => driftOf(slot)?.pulseMode)).toEqual(Array(6).fill('duck')); // E and F too
		const offBefore = slotsFrom([{ tracks: [rhythm] }, null, null, null], 4, 220, 55, { pulse: { pulseMode: 'off', pulseDepth: 0.5 } });
		expect(offBefore[1]).toBeNull();
		const since = slotsFrom([
			{ tracks: [rhythm, { machine: 'drift', pulseMode: '1/16', pulseDepth: 0.3 }] }, null,
			{ tracks: [rhythm, { machine: 'drift', pulseMode: 'what', pulseDepth: 7 }] }, { tracks: [rhythm] },
		], 4, 220, 55, { pulse: { pulseMode: 'duck', pulseDepth: 0.5 } });
		expect(since.map((slot) => driftOf(slot) && `${driftOf(slot)!.pulseMode} ${driftOf(slot)!.pulseDepth}`)).toEqual(['1/16 0.3', null, 'off 1', null, null, null]);
	});

	it('the Pulse showing isn\'t compared on its own (it\'s in its slot); a slot\'s is an edit; Off is as none', () => {
		const st = fresh();
		changeEverything(st);
		const before = comparableProject(asSaved(st));
		st.drift.pulseMode = 'duck';
		expect(comparableProject(asSaved(st))).not.toEqual(before);
		st.drift.pulseMode = '1/8';
		expect(comparableProject(asSaved(st))).toEqual(before);
		const slots = [...st.patterns.slots.value];
		slots[1] = { tracks: slots[1]!.tracks.map((t) => (t.machine === 'drift' ? { ...t, pulseDepth: 0.9 } : t)) };
		st.patterns.slots.value = slots;
		expect(comparableProject(asSaved(st))).not.toEqual(before);
		// A slot whose only track is Pulse Off is a slot never used
		const a = comparableProject(asSaved(fresh()));
		const f = fresh();
		f.patterns.slots.value = [null, { tracks: [driftTrackFrom({ pulseMode: 'off', pulseDepth: 0.2 })] }, null, null];
		expect(comparableProject(asSaved(f))).toEqual(a);
	});
});
