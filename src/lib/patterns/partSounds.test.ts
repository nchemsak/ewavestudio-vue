import { describe, it, expect } from 'vitest';
import { fresh } from '../project/testState';
import { readMix, readPedals } from '../project/ownSoundState';
import { introCarries, partSounds, rollPartSounds, type PartSoundRoll } from './partSounds';
import type { SlotPart } from './song';

// A seeded random (mulberry32), so a run is the same each time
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
const part = (energy: SlotPart['energy'], more: Partial<SlotPart> = {}): SlotPart =>
	({ degree: 0, energy, fill: 'none', openHats: false, drumsOut: 'kick', bassHold: false, answerStep: 1, ...more });
// A song with them all: A the main, B a breakdown, C a build, D a lift, E and F a building intro
const SONG: (SlotPart | null)[] = [
	part('main', { main: true }), part('breakdown'), part('build'), part('lift'),
	part('intro', { keep: ['drums', 'bass'] }), part('intro', { keep: ['drums', 'bass', 'rhythm'] }),
];
const TUNE_INTRO: (SlotPart | null)[] = [part('main', { main: true }), null, null, null, part('intro', { keep: ['rhythm', 'drift'] }), null];
const ALL: PartSoundRoll = { intro: 'tape', breakdown: 'room', build: 'echoes' };

describe("Roll a song's own pedals and mix (item 73)", () => {
	it('gives the intro, the breakdown and the build their own; the other parts the song\'s', () => {
		const st = fresh(), pedals = readPedals(st), mix = readMix(st);
		const own = partSounds(SONG, pedals, mix, 120, seeded(1), ALL);
		expect(own[0]).toBeNull();
		expect(own[3]).toBeNull();
		for (const i of [1, 2, 4, 5]) {
			expect(own[i]?.pedals).toBeTruthy();
			expect(own[i]?.mix).toBeTruthy(); // both, so JUST E is one switch
		}
		// the intro's on tape, E and F alike (one intro); the build's echoes; the breakdown's room
		expect(own[4]!.pedals!.tape.enabled).toBe(true);
		expect(own[5]).toEqual(own[4]);
		expect(own[2]!.pedals!.delay.enabled).toBe(true);
		expect(own[1]!.pedals!.reverb.enabled).toBe(true);
		expect(own[1]!.pedals!.reverb.decay).toBeGreaterThan(pedals.reverb.decay);
		// worked out from the song's, which is left as it was
		expect(readPedals(st)).toEqual(pedals);
		expect(readMix(st)).toEqual(mix);
	});

	it('keeps the levels even: a wetter breakdown plays its machines softer', () => {
		const st = fresh(), mix = readMix(st);
		const own = partSounds(SONG, readPedals(st), mix, 120, seeded(2), ALL);
		const m = own[1]!.mix!;
		for (const id of ['rhythm', 'bass', 'drums', 'drift'] as const) {
			expect(m[id].level).toBeLessThan(mix[id].level);
			expect(m[id].level).toBeGreaterThan(mix[id].level * 0.8); // a touch, not a drop
		}
		// the build's echoes leave the levels as they were (its own mix the song's)
		expect(own[2]!.mix).toEqual(mix);
	});

	it('rolls a bold intro only where the Synth or Drift plays in it', () => {
		expect(introCarries(SONG)).toBe(false); // E is drums and bass
		expect(introCarries(TUNE_INTRO)).toBe(true);
		expect(introCarries([part('main', { main: true })])).toBe(false);
		for (let s = 0; s < 400; s++) expect(rollPartSounds(seeded(s), false).intro).not.toBe('radio');
		const st = fresh();
		const own = partSounds(TUNE_INTRO, readPedals(st), readMix(st), 120, seeded(3), { ...ALL, intro: 'radio' });
		expect(own[4]!.pedals!.tape).toMatchObject({ enabled: true, phone: true });
		for (const id of ['rhythm', 'bass', 'drums', 'drift'] as const) expect(own[4]!.mix![id].fx).toBe(true);
	});

	it('varies: none, light and bold intros, breakdowns and builds with and without, amounts that differ', () => {
		const n = 2000, seen = { none: 0, tape: 0, vinyl: 0, radio: 0, breakdown: 0, build: 0 };
		for (let s = 0; s < n; s++) {
			const r = rollPartSounds(seeded(s), true);
			seen[r.intro ?? 'none']++;
			if (r.breakdown) seen.breakdown++;
			if (r.build) seen.build++;
		}
		// about 30 % none, 40 % light (tape or vinyl), 30 % bold
		expect(seen.none / n).toBeGreaterThan(0.25);
		expect(seen.none / n).toBeLessThan(0.35);
		expect((seen.tape + seen.vinyl) / n).toBeGreaterThan(0.35);
		expect(seen.vinyl).toBeGreaterThan(n * 0.1);
		expect(seen.radio / n).toBeGreaterThan(0.25);
		expect(seen.breakdown / n).toBeGreaterThan(0.55);
		expect(seen.breakdown / n).toBeLessThan(0.75);
		expect(seen.build / n).toBeGreaterThan(0.5);
		expect(seen.build / n).toBeLessThan(0.7);
		// two songs' breakdowns seldom alike
		const st = fresh(), pedals = readPedals(st), mix = readMix(st);
		const rooms = new Set(Array.from({ length: 20 }, (_, s) => JSON.stringify(partSounds(SONG, pedals, mix, 120, seeded(s), ALL)[1]!.pedals!.reverb)));
		expect(rooms.size).toBeGreaterThan(15);
	});

	it('a song whose tape is on already gets an older tape in its intro, its mode kept', () => {
		const st = fresh();
		st.fx.tape.enabled.value = true;
		st.fx.tape.mode.value = 'vinyl';
		st.fx.tape.age.value = 0.4;
		const own = partSounds(SONG, readPedals(st), readMix(st), 120, seeded(4), { ...ALL, intro: 'tape' });
		expect(own[4]!.pedals!.tape.mode).toBe('vinyl');
		expect(own[4]!.pedals!.tape.age).toBeGreaterThan(0.5);
	});
});
