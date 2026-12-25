import { describe, expect, it } from 'vitest';
import { AMBIENCE_LEVEL_DEFAULT, AMBIENT_SOUNDS, ambienceFrom, ambienceLevelFrom, ambientGain, ambientList, anyAmbience, evenFrom, noAmbience, toggleAmbient } from './ambience';
import { ambienceGain, ambientSpans } from '../../audio/ambience';
import { makeAmbient } from '../../audio/ambienceSounds';
import { rollAmbience, type AmbientRecipe } from '../patterns/songAmbience';
import { buildSnapshot, applySnapshot } from '../project/snapshot';
import { fresh } from '../project/testState';
import { AMBIENT, flavorById } from '../styles/recipes';
import { ALL_STYLES, flavorsOf } from '../styles/styles';
import type { SlotPart } from '../patterns/song';

describe('ambient sounds: which are on (item 82)', () => {
	it('switches a sound on and off in one pattern, the others untouched', () => {
		const none = noAmbience(6);
		const a = toggleAmbient(toggleAmbient(none, 2, 'thunder'), 2, 'rain');
		expect(a).toEqual([[], [], ['rain', 'thunder'], [], [], []]);
		expect(toggleAmbient(a, 2, 'thunder')[2]).toEqual(['rain']);
		expect(none).toEqual(noAmbience(6));
		expect([anyAmbience(a), anyAmbience(none)]).toEqual([true, false]);
	});

	it('reads saved lists: unknown sounds, doubles and missing slots mended', () => {
		expect(ambientList(['wind', 'rain', 'wind', 'jet'])).toEqual(['rain', 'wind']);
		expect(ambienceFrom([null, ['waves'], 7], 6)).toEqual([[], ['waves'], [], [], [], []]);
		expect(ambienceFrom(undefined, 6)).toEqual(noAmbience(6));
		expect([ambienceLevelFrom(undefined), ambienceLevelFrom('x'), ambienceLevelFrom(4), ambienceLevelFrom(-1), ambienceLevelFrom(0.3)])
			.toEqual([AMBIENCE_LEVEL_DEFAULT, AMBIENCE_LEVEL_DEFAULT, 1, 0, 0.3]);
	});

	it('a project without one says nothing of them; one from before has none on', () => {
		const st = fresh();
		const plain = buildSnapshot(st) as any;
		expect('ambience' in plain).toBe(false);
		expect('ambience' in plain.patterns).toBe(false);
		// Opened over a project that has some: none on, the Level the default
		st.patterns.ambience.value = [['rain'], [], [], [], [], []];
		st.ambience.level = 0.8;
		const some = buildSnapshot(st) as any;
		expect(some.patterns.ambience).toEqual([['rain'], null, null, null, null, null]);
		expect(some.ambience).toEqual({ level: 0.8, even: true });
		applySnapshot(st, JSON.parse(JSON.stringify(plain)));
		expect(st.patterns.ambience.value).toEqual(noAmbience(6));
		expect(st.ambience.level).toBe(AMBIENCE_LEVEL_DEFAULT);
	});

	it('starts at 30 % (item 85; half before): a song saved with a sound on keeps the Level it had', () => {
		expect(AMBIENCE_LEVEL_DEFAULT).toBe(0.3);
		// saved before, the Level never turned: with a sound on it was written down, so it stays at half
		const st = fresh();
		st.patterns.ambience.value = [['rain'], [], [], [], [], []];
		st.ambience.level = 0.5;
		const old = JSON.parse(JSON.stringify(buildSnapshot(st)));
		expect(old.ambience).toEqual({ level: 0.5, even: true });
		const opened = fresh();
		applySnapshot(opened, old);
		expect(opened.ambience.level).toBe(0.5);
		// with none on it said nothing of them: a sound switched on in it starts at the new default
		const plain = JSON.parse(JSON.stringify(buildSnapshot(fresh())));
		applySnapshot(opened, plain);
		expect(opened.ambience.level).toBe(0.3);
	});

	it('the crickets and the thunder are evened (item 87), but in a song saved with a sound on before that', () => {
		const st = fresh();
		expect(st.ambience.even).toBe(true); // every new project's
		// as an older version of the app saved it: no word of it
		st.patterns.ambience.value = [['crickets'], [], [], [], [], []];
		const old = JSON.parse(JSON.stringify(buildSnapshot(st)));
		delete old.ambience.even;
		const opened = fresh();
		applySnapshot(opened, old);
		expect(opened.ambience.even).toBe(false);
		// ...and saved again, it still says nothing: it plays as it always did
		expect((buildSnapshot(opened) as any).ambience).toEqual({ level: 0.3 });
		// one with none on has nothing to keep: a sound switched on in it is evened
		applySnapshot(opened, JSON.parse(JSON.stringify(buildSnapshot(fresh()))));
		expect(opened.ambience.even).toBe(true);
		expect([evenFrom(undefined, [['rain']]), evenFrom({ even: true }, [['rain']]), evenFrom(undefined, [[], null]), evenFrom(undefined, undefined)])
			.toEqual([false, true, true, true]);
		// what it changes: the crickets 4 dB down, the thunder 4 dB up, the other three as they were
		const dB = (x: number) => 20 * Math.log10(x);
		for (const s of AMBIENT_SOUNDS) {
			expect(ambientGain(s, true), s).toBe(1);
			expect(dB(ambientGain(s, false)), s).toBeCloseTo(s === 'crickets' ? 4 : s === 'thunder' ? -4 : 0, 1);
		}
	});
});

describe('ambient sounds: what the engines play', () => {
	it("plays each from its first bar to the first that hasn't it", () => {
		expect(ambientSpans([['rain'], ['rain', 'wind'], ['wind'], [], ['rain']])).toEqual(expect.arrayContaining([
			{ sound: 'rain', from: 0, to: 2 }, { sound: 'wind', from: 1, to: 3 }, { sound: 'rain', from: 4, to: 5 },
		]));
		expect(ambientSpans([['rain'], ['rain', 'wind'], ['wind'], [], ['rain']])).toHaveLength(3);
		expect(ambientSpans([])).toEqual([]);
	});

	it('Level rises from silence', () => {
		expect(ambienceGain(0)).toBe(0);
		expect(ambienceGain(0.5)).toBeLessThan(ambienceGain(1) / 3);
	});

	it.each(AMBIENT_SOUNDS)('%s: a loop that joins its own start, neither silent nor over', (sound) => {
		const make = makeAmbient(sound);
		let r = make.next();
		while (!r.done) r = make.next();
		const { sampleRate, channels } = r.value;
		expect(channels.length).toBeGreaterThan(0);
		for (const c of channels) {
			expect(c.length / sampleRate).toBeGreaterThan(10);
			let peak = 0, sum = 0, step = 0;
			for (let i = 1; i < c.length; i++) {
				peak = Math.max(peak, Math.abs(c[i]!));
				sum += c[i]! ** 2;
				step = Math.max(step, Math.abs(c[i]! - c[i - 1]!));
			}
			expect(peak).toBeLessThan(1);
			expect(Math.sqrt(sum / c.length)).toBeGreaterThan(0.01);
			// From its last sample to its first is no larger a step than those within it
			expect(Math.abs(c[0]! - c[c.length - 1]!)).toBeLessThanOrEqual(step);
		}
	});
});

describe("Roll a song's ambient sounds", () => {
	const part = (energy: string, main = false) => ({ degree: 0, energy, ...(main ? { main: true } : {}) }) as unknown as SlotPart;
	const parts = [part('main', true), part('main'), part('breakdown'), part('build'), part('intro'), null];
	const always: AmbientRecipe = { chance: 1, sounds: [['rain', 'thunder']] };
	const seq = (...v: number[]) => () => v.shift() ?? 0.99;

	it('puts them in the intro and the breakdown, or all through; never in an empty slot', () => {
		expect(rollAmbience(always, true, parts, seq(0, 0, 0.9))).toEqual([[], [], ['rain', 'thunder'], [], ['rain', 'thunder'], []]);
		expect(rollAmbience(always, true, parts, seq(0, 0, 0.1))!.map((l) => l.length)).toEqual([2, 2, 2, 2, 2, 0]);
		// a song with neither: all through
		expect(rollAmbience(always, true, [part('main', true), part('main'), null, null, null, null], seq(0, 0, 0.9))!.map((l) => l.length)).toEqual([2, 2, 0, 0, 0, 0]);
	});

	it('a style without one never has them; without a style, one song in eight', () => {
		expect(rollAmbience(undefined, true, parts, () => 0)).toBeNull();
		let n = 0;
		for (let i = 0; i < 800; i++) if (rollAmbience(null, false, parts, seq((i + 0.5) / 800, 0, 0))) n++;
		expect(n).toBe(100);
	});

	it("names flavours that exist and sounds the app has", () => {
		const ids = ALL_STYLES.flatMap(flavorsOf).map((f) => f.id);
		for (const [id, rc] of Object.entries(AMBIENT)) {
			expect(ids).toContain(id);
			expect(flavorById(id)!.recipe.ambient).toBe(rc);
			expect(rc.chance).toBeLessThan(0.8);
			for (const list of rc.sounds) expect(ambientList(list)).toEqual([...list]);
		}
	});
});
