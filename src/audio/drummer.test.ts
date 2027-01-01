import { describe, expect, it } from 'vitest';
import { drumRow, type DrumRow } from './drums';
import { DRUMMER_HOW, drummerBar, heardDrum, type DrummerHit, type DrummerPlay } from './drummer';
import { MADE_TAKES, RECORDED_TAKES } from './drummerTakes';
import { DRUMMER_STYLES, drummerChanged, drummerDefaults, drummerFrom, drummerPart, knobsOf, rolledDrummer, setDrummerStyle, type DrummerStyle } from '../lib/machines/drummer';
import { createDrums } from '../lib/machines/drums';

const row = (on: number[], vel = 1): DrumRow => { const r = drumRow(16); for (const i of on) { r.steps[i] = true; r.velocities[i] = vel; } return r; };
const BEAT = [row([0, 10]), row([4, 12]), row([3]), row([0, 2, 4, 6, 8, 10, 12, 14], .7)];
const NONE = [false, false, false, false];
const as = (style: DrummerStyle): DrummerPlay => { const d = drummerDefaults(); setDrummerStyle(d, style); return d; };
const S = .125; // a sixteenth at 120 BPM
const bar = (b: number, play: DrummerPlay = as('breaks'), rows = BEAT, place: number | null = null, muted = NONE) => drummerBar(rows, muted, 16, b * 16 * S, S, 0, b, play, place);
const steps = (hits: DrummerHit[], ...drums: string[]) => hits.filter((h) => drums.includes(h.drum)).map((h) => h.step);

// The drummer (item 106)
describe('What the drummer plays', () => {
	it('plays the same bar the same way each time, and another bar another way', () => {
		for (const s of DRUMMER_STYLES) expect(bar(5, as(s))).toEqual(bar(5, as(s)));
		const of = (b: number) => bar(b).map((h) => `${h.drum}${h.step}`).join(' ');
		expect(new Set([0, 1, 2, 3, 4, 5, 6, 7].map(of)).size).toBeGreaterThan(5);
	});
	it("plays the pattern's own kick and snare in every bar that isn't a fill or the fourth's late snare", () => {
		for (const s of DRUMMER_STYLES) for (const b of [0, 1, 2, 4, 5, 6]) {
			const own = bar(b, as(s)).filter((h) => !h.added);
			expect(steps(own, 'kick')).toEqual([0, 10]);
			expect(steps(own, 'snare', 'rimshot')).toEqual([4, 12]);
		}
	});
	it('adds more the busier it is, and none of it loud', () => {
		const added = (busy: number) => Array.from({ length: 24 }, (_, b) => bar(b, { ...as('breaks'), busy }).filter((h) => h.added && b % 8 !== 7)).flat();
		expect(added(1).length).toBeGreaterThan(2 * added(.2).length);
		expect(added(1).filter((h) => h.drum === 'snare' && ![14, 15].includes(h.step)).every((h) => h.vel < .45)).toBe(true);
	});
	it('fills the eighth bar of a loop, and the bar a song asks for', () => {
		const loud = (b: number, s: DrummerStyle, place: number | null = null) => bar(b, as(s), BEAT, place).filter((h) => h.added && h.vel > .5 && h.step >= 8 && !['closed', 'half', 'open', 'ride'].includes(h.drum)).length;
		for (const s of DRUMMER_STYLES) {
			expect(loud(7, s), s).toBeGreaterThan(1);
			expect(loud(2, s, 7), s).toBeGreaterThan(1);
			expect(loud(7, s, 0), s).toBeLessThan(2);
		}
	});
	it("plays only what's written where there's no beat: no kick, no snare, or a build's snare roll", () => {
		const roll = row(Array.from({ length: 16 }, (_, i) => i));
		for (const rows of [[row([]), BEAT[1], BEAT[2], BEAT[3]], [BEAT[0], row([]), BEAT[2], BEAT[3]], [BEAT[0], roll, BEAT[2], BEAT[3]], [row([]), row([]), row([]), row([])]] as DrumRow[][])
			for (let b = 0; b < 8; b++) expect(bar(b, as('breaks'), rows).filter((h) => h.added)).toEqual([]);
	});
	it("leaves the third row to the machine, and a muted slot's drum out", () => {
		const b = bar(0, as('steady'), [row([]), row([]), row([0, 5]), row([])]);
		expect(b).toEqual([]);
		expect(steps(bar(7, as('breaks'), BEAT, null, [true, false, false, false]), 'kick')).toEqual([]);
		expect(steps(bar(7, as('breaks'), BEAT, null, [false, true, false, false]), 'snare', 'rimshot', 'tom', 'hitom')).toEqual([]);
		expect(steps(bar(0, as('breaks'), BEAT, null, [false, false, false, true]), 'closed', 'half', 'open', 'ride')).toEqual([]);
	});
	it('stays close to the beat: the snare as late as Behind says, nothing before the bar', () => {
		const late = { ...as('dusty'), behind: 20 };
		for (let b = 0; b < 16; b++) for (const h of bar(b, late)) {
			expect(h.time).toBeGreaterThanOrEqual(b * 16 * S - .0021);
			const off = (h.time - (b * 16 + h.step) * S) * 1000;
			expect(Math.abs(off - (h.drum === 'snare' || h.drum === 'rimshot' ? 20 : ['closed', 'half', 'open', 'ride'].includes(h.drum) ? 7 : 0))).toBeLessThan(13);
		}
	});
	it('comes back in time order, no louder than 1', () => {
		for (const s of DRUMMER_STYLES) for (let b = 0; b < 16; b++) {
			const x = bar(b, as(s));
			expect(x.map((h) => h.time)).toEqual(x.map((h) => h.time).sort((a, c) => a - c));
			expect(x.every((h) => h.vel > 0 && h.vel <= 1)).toBe(true);
		}
	});
	it("is heard as the slot's own drum", () => {
		expect([0, 1, 3].map((k) => heardDrum(k, 'steady'))).toEqual(['kick', 'snare', 'closed']);
		expect(heardDrum(3, 'dusty')).toBe('half');
	});
});

describe("The drummer's takes", () => {
	it('has every drum its styles can play, in both kits, one after another in the file', () => {
		for (const list of [RECORDED_TAKES, MADE_TAKES]) {
			const drums = Object.keys(list.drums ?? list);
			for (const d of ['kick', 'snare', 'rimshot', 'closed', 'half', 'open', 'ride', 'tom', 'hitom']) expect(drums).toContain(d);
		}
		expect(Object.keys(DRUMMER_HOW)).toEqual([...DRUMMER_STYLES]);
	});
});

describe("The drummer's settings", () => {
	it('starts off, and is saved only once it isn\'t as it started', () => {
		expect(drummerDefaults().on).toBe(false);
		expect(drummerChanged(drummerDefaults())).toBe(false);
		expect(drummerChanged({ ...drummerDefaults(), on: true })).toBe(true);
		expect(drummerChanged({ ...drummerDefaults(), parts: [{ tune: 1, decay: 1, level: .7 }, ...drummerDefaults().parts.slice(1)] })).toBe(true);
	});
	it('checks a saved one', () => {
		for (const none of [undefined, null, 'x', {}, { kit: 'gold', style: 'jazz', busy: 'very', parts: 3 }]) expect(drummerFrom(none)).toEqual(drummerDefaults());
		const d = drummerFrom({ on: true, kit: 'made', style: 'heavy', busy: 9, room: -1, grit: .5, behind: 99, parts: [{ tune: 1.3, decay: 0, level: 4 }] });
		expect(d).toMatchObject({ on: true, kit: 'made', style: 'heavy', busy: 1, room: 0, grit: .5, behind: 25 });
		expect(d.parts[0]).toEqual({ tune: 1.5, decay: .05, level: 1 });
		expect(d.parts[1]).toEqual(drummerDefaults().parts[1]);
	});
	it("a style sets its knobs and tuning, and leaves the kit and each drum's Decay and Level", () => {
		const d = { ...drummerDefaults(), kit: 'made' as const };
		d.parts[1]!.level = .3;
		setDrummerStyle(d, 'dusty');
		expect(d).toMatchObject({ kit: 'made', style: 'dusty', behind: 14 });
		expect(d.parts[1]).toEqual({ tune: -3, decay: 1, level: .3 });
		expect(rolledDrummer(null)).toEqual(drummerDefaults());
		expect(rolledDrummer({ style: 'heavy', kit: 'recorded' })).toMatchObject({ on: true, kit: 'recorded', style: 'heavy' });
	});
	it("its drums have their own Tune, Decay and Level: slots 1, 2 and 4's, while it's on", () => {
		const d = createDrums(16);
		expect([0, 1, 2, 3].map(drummerPart)).toEqual([0, 1, null, 2]);
		expect([0, 1, 2, 3].map((k) => knobsOf(d, k))).toEqual(d.slots);
		d.drummer.on = true;
		expect(knobsOf(d, 0)).toBe(d.drummer.parts[0]);
		expect(knobsOf(d, 2)).toBe(d.slots[2]);
		expect(knobsOf(d, 3)).toBe(d.drummer.parts[2]);
	});
});
