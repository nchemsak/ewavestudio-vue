import { describe, expect, it } from 'vitest';
import { AMBIENCE_LEVEL_DEFAULT, AMBIENT_NAMES, AMBIENT_SOUNDS, ambientKeys, ambienceFrom, ambienceLevelFrom, ambienceSideFrom, breatheWords, distanceWords, ambientGain, ambientList, type AmbientSound, anyAmbience, evenFrom, noAmbience, toggleAmbient } from './ambience';
import { ambienceGain, ambientPlace, ambientSpans, ambientWidth, breatheAt, breatheStep, trainWheel, type BreathState } from '../../audio/ambience';
import { kWeighted } from '../../audio/drums';
import { makeAmbient } from '../../audio/ambienceSounds';
import { rollAmbience, rollWeather, type AmbientRecipe } from '../patterns/songAmbience';
import { buildSnapshot, applySnapshot } from '../project/snapshot';
import { fresh } from '../project/testState';
import { AMBIENT, flavorById } from '../styles/recipes';
import { ALL_STYLES, flavorsOf } from '../styles/styles';
import type { SlotPart } from '../patterns/song';

describe('ambient sounds: Near-Far and Breathe (item 94)', () => {
	it('are saved only away from the middle; a song from before has both there', () => {
		const st = fresh();
		st.patterns.ambience.value = [['rain'], [], [], [], [], []];
		expect((buildSnapshot(st) as any).ambience).toEqual({ level: 0.3, even: true });
		st.ambience.distance = 0.6;
		st.ambience.breathe = -0.25;
		const saved = JSON.parse(JSON.stringify(buildSnapshot(st)));
		expect(saved.ambience).toEqual({ level: 0.3, even: true, distance: 0.6, breathe: -0.25 });
		const other = fresh();
		applySnapshot(other, saved);
		expect([other.ambience.distance, other.ambience.breathe]).toEqual([0.6, -0.25]);
		delete saved.ambience.distance;
		delete saved.ambience.breathe;
		applySnapshot(other, saved);
		expect([other.ambience.distance, other.ambience.breathe]).toEqual([0, 0]);
		expect([undefined, 'x', NaN, 4, -4, 0.2].map(ambienceSideFrom)).toEqual([0, 0, 0, 1, -1, 0.2]);
	});

	it('say where they are in words', () => {
		expect([-1, 0, 0.004, 0.4].map(distanceWords)).toEqual(['Near 100%', 'Middle', 'Middle', 'Far 40%']);
		expect([-0.5, 0, 1].map(breatheWords)).toEqual(['Swell 50%', 'Off', 'Dip 100%']);
	});

	it('Near-Far in the middle changes nothing; to the right the highs go, a little at a time, and to the left they come', () => {
		for (const s of AMBIENT_SOUNDS) {
			expect(ambientPlace(s, 0)).toEqual({ shelfDb: 0, hz: Infinity, gain: 1 });
			const far = [0.25, 0.5, 0.75, 1].map((d) => ambientPlace(s, d));
			for (let i = 1; i < far.length; i++) {
				expect(far[i]!.hz).toBeLessThan(far[i - 1]!.hz);
				expect(far[i]!.shelfDb).toBeLessThan(far[i - 1]!.shelfDb);
			}
			expect(far[3]!.hz).toBeLessThan(3000);
			expect(ambientPlace(s, -1)).toMatchObject({ hz: Infinity, shelfDb: 7.2 });
			// (no jump between two places of the table)
			for (let d = -1; d < 1; d += 0.01) expect(Math.abs(20 * Math.log10(ambientPlace(s, d + 0.01).gain / ambientPlace(s, d).gain))).toBeLessThan(0.35);
		}
		expect([-1, 0, 1].map(ambientWidth)).toEqual([1.7, 1, 0.25]);
	});

	it('Breathe: a swell a bar to the left, a dip on each beat to the right, nothing in the middle', () => {
		for (const p of [0, 0.3, 0.99]) expect(breatheAt(0, p)).toBe(1);
		expect(breatheAt(-1, 0)).toBeCloseTo(0.162, 3);
		expect(breatheAt(-1, 0.5)).toBeCloseTo(1.35, 3);
		for (const beat of [0, 0.25, 0.5, 0.75]) {
			expect(breatheAt(1, beat)).toBeCloseTo(0.162, 3);
			expect(breatheAt(1, beat + 0.24)).toBeCloseTo(1.35, 3);
		}
		expect(breatheAt(0.5, 0)).toBeCloseTo(0.581, 3);
	});

	it('Breathe runs on from step to step with no jump, and lets go when it\'s turned off', () => {
		const lines: { t: number; v: number; set: boolean }[] = [];
		const gain = { setValueAtTime: (v: number, t: number) => { lines.push({ t, v, set: true }); }, linearRampToValueAtTime: (v: number, t: number) => { lines.push({ t, v, set: false }); }, cancelScheduledValues() {} } as unknown as AudioParam;
		let last: BreathState = null;
		const S = 0.125;
		for (let i = 0; i < 48; i++) last = breatheStep(gain, i < 32 ? 1 : 0, i % 16, 16, i * S, S, last);
		// In time order, and a value set is the one the line before had come to
		for (let k = 1; k < lines.length; k++) {
			expect(lines[k]!.t).toBeGreaterThan(lines[k - 1]!.t);
			if (lines[k]!.set) expect(lines[k]!.v).toBeCloseTo(lines[k - 1]!.v, 6);
		}
		// 20 ms into a beat it's down; at its end, up
		expect(lines.find((x) => Math.abs(x.t - 0.52) < 1e-9)!.v).toBeCloseTo(0.162, 3);
		expect(lines.find((x) => Math.abs(x.t - 1) < 1e-9)!.v).toBeCloseTo(1.35, 3);
		// Off: back to 1 within a step, then nothing more
		expect(last).toEqual({ t: 33 * S, v: 1 });
		expect(lines[lines.length - 1]).toEqual({ t: 33 * S, v: 1, set: false });
		// Stopped in a dip, the knob put back in the middle, then Play: full again from its first step, and nothing after it
		lines.length = 0;
		for (let i = 0, was: BreathState = null; i < 8; i++) was = breatheStep(gain, 0, i, 16, 9 + i * S, S, was);
		expect(lines).toEqual([{ t: 9, v: 1, set: true }]);
	});
});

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

describe('ambient sounds: coyotes, a stream, birds and a train, and no thunder (item 118)', () => {
	const made = (sound: AmbientSound) => { const g = makeAmbient(sound); let x = g.next(); while (!x.done) x = g.next(); return x.value; };
	const lufs = (channels: readonly Float32Array[], sr: number) => -0.691 + 10 * Math.log10(channels.reduce((t, c) => t + kWeighted(c, sr).reduce((a, v) => a + v * v, 0) / c.length, 0));

	it('a key for each but thunder, which only a song saved with it has, last', () => {
		const eight = ['Rain', 'Waves', 'Crickets', 'Wind', 'Coyotes', 'Stream', 'Morning birds', 'Train tracks'];
		const names = (lists: any) => ambientKeys(lists).map((s) => AMBIENT_NAMES[s]);
		expect(names(noAmbience(6))).toEqual(eight);
		expect(names([['rain'], ['wind', 'thunder'], [], [], [], []])).toEqual([...eight, 'Thunder']);
		// ...and it's saved and opened as ever
		const st = fresh();
		st.patterns.ambience.value = [['thunder', 'train'], [], [], [], [], []];
		const other = fresh();
		applySnapshot(other, JSON.parse(JSON.stringify(buildSnapshot(st))));
		expect(other.patterns.ambience.value[0]).toEqual(['thunder', 'train']);
		// a rolled song never has it
		for (const style of ALL_STYLES) for (const f of flavorsOf(style)) expect(flavorById(f.id)!.recipe.ambient?.sounds.flat() ?? [], f.id).not.toContain('thunder');
	});

	it("as loud as the first five", () => {
		for (const s of ['coyotes', 'stream', 'birds'] as const) { const m = made(s); expect(lufs(m.channels, m.sampleRate), s).toBeGreaterThan(-26); expect(lufs(m.channels, m.sampleRate), s).toBeLessThan(-22); expect(m.hits).toBeUndefined(); }
	});

	it('the train too, with its wheels on', () => {
		const t = made('train'), sr = t.sampleRate, beat = Math.round((60 / 91) * sr), both = t.channels.map((c) => c.slice());
		expect(t.hits).toHaveLength(16);
		for (let pair = 0; (pair * 2 + 4) * beat < both[0]!.length; pair++) [0, 0.25, 0.75, 1].forEach((at, w) => {
			t.hits![(pair * 4 + w) % 16]!.forEach((hit, c) => hit.forEach((v, i) => { both[c]![Math.round((pair * 2 + at) * beat) + i]! += v; }));
		});
		expect(lufs(both, sr)).toBeGreaterThan(-24);
		expect(lufs(both, sr)).toBeLessThan(-22);
		expect(lufs(t.channels, sr)).toBeLessThan(-25); // (the rumble under them)
		// each wheel dies away by itself, the first of a pair the hardest
		const energy = (k: number) => t.hits![k]!.reduce((a, h) => a + h.reduce((e, v) => e + v * v, 0), 0);
		for (let k = 0; k < 16; k++) {
			for (const h of t.hits![k]!) expect(Math.max(...h.slice(-200).map(Math.abs))).toBeLessThan(0.002);
			if (k % 4) expect(energy(k)).toBeLessThan(energy(k - (k % 4)) * 1.25);
		}
	});

	it("the train keeps the song's time: da-dum, da-dum every two beats, and over the whole bar in a fast song", () => {
		const steps = (bpm: number, n = 16) => Array.from({ length: n }, (_, i) => i).filter((i) => trainWheel(i, bpm));
		expect(steps(91)).toEqual([0, 1, 3, 4, 8, 9, 11, 12]);
		expect(steps(130)).toEqual(steps(60));
		expect(steps(174)).toEqual([0, 2, 6, 8]);
		expect(steps(91, 12)).toEqual([0, 1, 3, 4, 8, 9, 11]); // (a shorter bar starts it again)
		expect([0, 1, 3, 4, 8].map((i) => trainWheel(i, 91))).toEqual([[0, 0], [1, 0], [2, 0], [3, 0], [0, 1]].map(([wheel, pair]) => ({ wheel, pair, pairs: 2 })));
		expect(trainWheel(8, 174)).toEqual({ wheel: 3, pair: 0, pairs: 1 });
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

	it('far away, or in and out with the bar, where a kind asks for it (item 101); else both in the middle', () => {
		const lofi: AmbientRecipe = { ...always, distance: [0.65, 0.85], moved: { of: 'rain', chance: 0.6 } }, on = [['rain' as const], [], [], [], [], []];
		expect(rollWeather(lofi, on, seq(0.5, 0))).toEqual({ distance: 0.65, breathe: 0 });
		expect(rollWeather(lofi, on, seq(0.5, 1))).toEqual({ distance: 0.85, breathe: 0 });
		expect(rollWeather(lofi, on, seq(0.7, 0))).toEqual({ distance: 0, breathe: 0 }); // the other songs
		expect(rollWeather(lofi, [['crickets'], []], seq(0, 0))).toEqual({ distance: 0, breathe: 0 }); // the rain's alone
		expect(rollWeather({ ...always, distance: [0.2, 0.2], breathe: [-0.8, -0.6] }, on, seq(0, 0.5))).toEqual({ distance: 0.2, breathe: -0.7 });
		// a kind without it, no kind, or a song with no sound on: the middle, so a song rolled before leaves nothing behind
		for (const [rc, under] of [[always, on], [undefined, on], [lofi, [[], []]]] as const) expect(rollWeather(rc, under as any, () => 0)).toEqual({ distance: 0, breathe: 0 });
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
