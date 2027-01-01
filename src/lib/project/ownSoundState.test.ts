import { describe, it, expect } from 'vitest';
import { applySnapshot, buildSnapshot, resetToFactoryDefaults } from './snapshot';
import { asSaved, fresh } from './testState';
import {
	chooseOwn, clearOwnSounds, copyOwnSound, patternSound, putOwnSound, readMix, readPedals, setOwn, showsOwn, songMix, songPedals, swapOwnSound,
} from './ownSoundState';
import { anyOwn, ownSoundsFrom, pedalsKey, pedalsOf, pedalsThatDiffer } from '../machines/ownSound';
import type { ProjectState } from './snapshot';

// The pattern showing changes, as switchToSlot() does it
function show(st: ProjectState, to: number) {
	swapOwnSound(st, st.patterns.current.value, to);
	st.patterns.current.value = to;
}

describe("a pattern's own pedals and mix (item 73)", () => {
	it('starts as the song\'s, so turning it on changes nothing; off, the song\'s again', () => {
		const st = fresh();
		st.fx.reverb.enabled.value = true;
		st.fx.reverb.mix.value = 0.3;
		show(st, 1);
		setOwn(st, 'pedals', true);
		expect(showsOwn(st, 'pedals')).toBe(true);
		expect(readPedals(st).reverb).toMatchObject({ enabled: true, mix: 0.3 });
		// B's own: a longer, wetter reverb, the delay on
		st.fx.reverb.mix.value = 0.7;
		st.fx.delay.enabled.value = true;
		expect(songPedals(st).reverb.mix).toBe(0.3);
		expect(songPedals(st).delay.enabled).toBe(false);
		setOwn(st, 'pedals', false);
		expect(readPedals(st).reverb.mix).toBe(0.3);
		expect(readPedals(st).delay.enabled).toBe(false);
		expect(anyOwn(st.patterns.own.value)).toBe(false);
	});

	it('swaps in with the pattern showing, and keeps each pattern\'s edits', () => {
		const st = fresh();
		st.drums.level = 0.8;
		show(st, 2);
		setOwn(st, 'mix', true);
		st.drums.level = 0.2; // C's own: the drums down
		st.mixer.mix.fx.bass = false; // and Bass dry
		show(st, 0); // A: the song's
		expect(readMix(st).drums.level).toBe(0.8);
		expect(st.mixer.mix.fx.bass).toBe(true);
		st.drums.level = 0.7; // the song's, edited in A
		show(st, 2);
		expect(readMix(st).drums.level).toBe(0.2);
		expect(st.mixer.mix.fx.bass).toBe(false);
		expect(songMix(st).drums.level).toBe(0.7);
		// From one with its own to another with its own: the song's stays kept aside
		show(st, 0);
		show(st, 4);
		setOwn(st, 'mix', true);
		st.drums.level = 0.5;
		show(st, 2);
		expect(st.drums.level).toBe(0.2);
		show(st, 4);
		expect(st.drums.level).toBe(0.5);
		show(st, 1);
		expect(st.drums.level).toBe(0.7);
	});

	it('pedals and mix are each a pattern\'s own or the song\'s apart', () => {
		const st = fresh();
		show(st, 1);
		setOwn(st, 'pedals', true);
		st.fx.tape.enabled.value = true;
		st.bass.lane.level = 0.1; // the song's mix: B has no mix of its own
		show(st, 0);
		expect(st.fx.tape.enabled.value).toBe(false);
		expect(st.bass.lane.level).toBe(0.1);
	});

	it('what each pattern plays, for the export: its own, else the song\'s; a synced delay at the tempo', () => {
		const st = fresh();
		st.transport.tempo.value = 100;
		show(st, 4);
		setOwn(st, 'pedals', true);
		st.fx.delay.enabled.value = true;
		st.fx.delay.division.value = '1/4';
		show(st, 0);
		st.transport.tempo.value = 120;
		expect(patternSound(st, 4).pedals.delay).toMatchObject({ enabled: true, sync: true, division: '1/4', time: 0.5 });
		expect(patternSound(st, 0).pedals.delay.enabled).toBe(false);
		expect(patternSound(st, 3).pedals).toEqual(patternSound(st, 0).pedals);
		expect(pedalsKey(patternSound(st, 4).pedals)).not.toBe(pedalsKey(patternSound(st, 0).pedals));
		// Showing E, its own are the settings
		show(st, 4);
		st.fx.delay.feedback.value = 0.7;
		expect(patternSound(st, 4).pedals.delay.feedback).toBe(0.7);
		expect(patternSound(st, 0).pedals.delay.enabled).toBe(false);
	});

	it('saves the song\'s in `fx` and the mix\'s places, and each pattern\'s own in `patterns.own`', () => {
		const st = fresh();
		expect(buildSnapshot(st).patterns).not.toHaveProperty('own'); // none: as before
		st.fx.reverb.mix.value = 0.25;
		st.instruments.value[0].channelVolume = 0.6;
		show(st, 3);
		setOwn(st, 'pedals', true);
		setOwn(st, 'mix', true);
		st.fx.reverb.mix.value = 0.8;
		st.instruments.value[0].channelVolume = 0.3;
		const snap = asSaved(st) as any;
		expect(snap.fx.reverb.mix).toBe(0.25);
		expect(snap.instruments[0].channelVolume).toBe(0.6);
		expect(snap.patterns.own[3].pedals.reverb.mix).toBe(0.8);
		expect(snap.patterns.own[3].mix.rhythm.level).toBe(0.3);
		expect(snap.patterns.own.filter(Boolean).length).toBe(1);
		// and back, D showing its own
		const loaded = fresh();
		applySnapshot(loaded, snap);
		expect(loaded.patterns.current.value).toBe(3);
		expect(loaded.fx.reverb.mix.value).toBe(0.8);
		expect(loaded.instruments.value[0].channelVolume).toBe(0.3);
		expect(songPedals(loaded).reverb.mix).toBe(0.25);
		show(loaded, 0);
		expect(loaded.fx.reverb.mix.value).toBe(0.25);
		expect(loaded.instruments.value[0].channelVolume).toBe(0.6);
		const again = asSaved(loaded) as any;
		expect(again.patterns.own).toEqual(snap.patterns.own);
		expect(again.fx).toEqual(snap.fx);
		expect(again.instruments).toEqual(snap.instruments);
	});

	it('a project from before has none; a pattern\'s own missing a field plays the song\'s there', () => {
		const st = fresh();
		show(st, 2);
		setOwn(st, 'pedals', true);
		st.fx.drive.enabled.value = true;
		const old = asSaved(fresh()) as any;
		old.fx.delay.enabled = true;
		applySnapshot(st, old);
		expect(anyOwn(st.patterns.own.value)).toBe(false);
		expect(st.fx.drive.enabled.value).toBe(false);
		expect(st.fx.delay.enabled.value).toBe(true);
		// B's own reverb only (a hand-written file, say): the rest is the song's
		applySnapshot(st, { ...old, patterns: { ...old.patterns, current: 1, own: [null, { pedals: { reverb: { enabled: true, mix: 2, decay: 'long' } } }, 'x', 7] } });
		expect(readPedals(st).reverb.enabled).toBe(true);
		expect(readPedals(st).reverb.decay).toBe(1.4); // not a number: the song's
		expect(readPedals(st).delay.enabled).toBe(true); // the song's
		expect(st.patterns.own.value.map(Boolean)).toEqual([false, true, false, false, false, false]);
	});

	it('Pump (item 105): saved once it\'s been used, in the song\'s and in a pattern\'s own; a project from before has it off', () => {
		const st = fresh();
		expect((asSaved(st) as any).fx).not.toHaveProperty('pump'); // as projects were before it
		st.fx.pump.enabled.value = true; st.fx.pump.amount.value = 0.85;
		show(st, 2);
		setOwn(st, 'pedals', true);
		st.fx.pump.enabled.value = false;
		const saved = asSaved(st) as any;
		expect(saved.fx.pump).toEqual({ enabled: true, amount: 0.85 });
		const back = fresh();
		applySnapshot(back, saved);
		expect(back.fx.pump.enabled.value).toBe(false); // C's own
		show(back, 0);
		expect([back.fx.pump.enabled.value, back.fx.pump.amount.value]).toEqual([true, 0.85]);
		applySnapshot(back, asSaved(fresh()));
		expect([back.fx.pump.enabled.value, back.fx.pump.amount.value]).toEqual([false, 0.6]);
	});

	it('a part of a project (a preset\'s pedals) changes what the pattern showing plays', () => {
		const st = fresh();
		show(st, 1);
		setOwn(st, 'pedals', true);
		applySnapshot(st, { fx: { reverb: { enabled: true, mix: 0.5 } } });
		expect(readPedals(st).reverb.mix).toBe(0.5);
		expect(songPedals(st).reverb.enabled).toBe(false);
		expect(showsOwn(st, 'pedals')).toBe(true);
	});

	it('Copy and Evolve take the pattern\'s own with it; Roll a song can set any pattern\'s', () => {
		const st = fresh();
		show(st, 0);
		setOwn(st, 'pedals', true);
		st.fx.tape.phone.value = true;
		copyOwnSound(st, 0, 5);
		st.patterns.current.value = 5; // Copy: the lane already holds the copy
		expect(st.fx.tape.phone.value).toBe(true);
		show(st, 1);
		expect(st.fx.tape.phone.value).toBe(false);
		show(st, 5);
		expect(st.fx.tape.phone.value).toBe(true);
		// The song's copied: none of its own
		show(st, 1);
		copyOwnSound(st, 1, 0);
		expect(st.patterns.own.value[0]).toBe(null);
		// Roll a song: E an intro through the lo-fi, and the pattern showing's own too
		const p = readPedals(st);
		putOwnSound(st, 4, { pedals: { ...p, tape: { ...p.tape, enabled: true } } });
		expect(pedalsOf(st.patterns.own.value, 4, p).tape.enabled).toBe(true);
		putOwnSound(st, 1, { mix: { ...readMix(st), drums: { level: 0, pedals: 1, fx: true } } });
		expect(st.drums.level).toBe(0);
		putOwnSound(st, 1, null);
		expect(st.drums.level).toBe(readMix(fresh()).drums.level);
		clearOwnSounds(st);
		expect(anyOwn(st.patterns.own.value)).toBe(false);
	});

	it('File → New: every pattern the song\'s, at the factory values', () => {
		const st = fresh();
		show(st, 2);
		setOwn(st, 'mix', true);
		st.drift.level = 0.05;
		resetToFactoryDefaults(st);
		expect(anyOwn(st.patterns.own.value)).toBe(false);
		expect(asSaved(st)).toEqual(asSaved(fresh()));
	});

	it('reads a saved list as six, each its own or null', () => {
		const p = readPedals(fresh()), m = readMix(fresh());
		expect(ownSoundsFrom(null, p, m, 120)).toEqual([null, null, null, null, null, null]);
		const own = ownSoundsFrom([{ mix: { drums: { level: 9, pedals: -1, fx: 'no' } } }, {}, { pedals: 3 }], p, m, 120);
		expect(own[0]!.mix!.drums).toEqual({ level: 1, pedals: 0, fx: m.drums.fx });
		expect(own.slice(1)).toEqual([null, null, null, null, null]);
	});
});

describe("the song's or just the pattern's, back and forth (item 102)", () => {
	const showB = () => {
		const st = fresh();
		st.fx.reverb.enabled.value = true;
		st.fx.reverb.mix.value = 0.3;
		show(st, 1);
		chooseOwn(st, true);
		st.fx.reverb.mix.value = 0.7;
		st.drums.level = 0.2;
		return st;
	};
	it("the song's, then B's own again: it comes back as it was, the song's edits kept", () => {
		const st = showB();
		chooseOwn(st, false);
		expect(readPedals(st).reverb.mix).toBe(0.3);
		expect(readMix(st).drums.level).not.toBe(0.2);
		expect(st.patterns.own.value[1]).toBe(null); // (what the engines go by)
		expect(st.patterns.ownAside.value[1]?.pedals?.reverb.mix).toBe(0.7);
		st.fx.reverb.mix.value = 0.4; // the song's, turned while B plays it
		chooseOwn(st, true);
		expect(readPedals(st).reverb.mix).toBe(0.7);
		expect(readMix(st).drums.level).toBe(0.2);
		expect(st.patterns.ownAside.value[1]).toBe(null);
		chooseOwn(st, false);
		expect(readPedals(st).reverb.mix).toBe(0.4);
	});
	it("one with pedals alone (a rolled song's) comes back with pedals alone; one as the song's isn't kept", () => {
		const st = fresh();
		putOwnSound(st, 0, { pedals: { ...readPedals(st), reverb: { ...readPedals(st).reverb, enabled: true } } });
		chooseOwn(st, false);
		chooseOwn(st, true);
		expect(st.patterns.own.value[0]).toMatchObject({ pedals: expect.any(Object) });
		expect(st.patterns.own.value[0]?.mix).toBeUndefined();
		show(st, 2);
		chooseOwn(st, true);
		chooseOwn(st, false);
		expect(st.patterns.ownAside.value[2]).toBe(null);
	});
	it('is saved with the project, copied with the pattern, and gone with a new or a rolled one', () => {
		const st = showB();
		chooseOwn(st, false);
		const saved = asSaved(st);
		expect(saved.patterns.own).toBeUndefined();
		expect(saved.patterns.ownAside[1].pedals.reverb.mix).toBe(0.7);
		const st2 = fresh();
		applySnapshot(st2, saved);
		expect(asSaved(st2)).toEqual(saved);
		chooseOwn(st2, true);
		expect(readPedals(st2).reverb.mix).toBe(0.7);
		copyOwnSound(st, 1, 3);
		show(st, 3);
		chooseOwn(st, true);
		expect(readPedals(st).reverb.mix).toBe(0.7);
		putOwnSound(st, 1, null);
		expect(st.patterns.ownAside.value[1]).toBe(null);
		resetToFactoryDefaults(st2);
		expect(asSaved(st2).patterns.ownAside).toBeUndefined();
	});
	it("names the pedals that aren't the song's: on in one only, or set otherwise while on", () => {
		const st = showB();
		expect(pedalsThatDiffer(readPedals(st), songPedals(st))).toEqual(['reverb']);
		st.fx.drive.amount.value = 0.9; // (off: nothing to hear)
		st.fx.tape.enabled.value = true;
		expect(pedalsThatDiffer(readPedals(st), songPedals(st))).toEqual(['reverb', 'tape']);
	});
});
