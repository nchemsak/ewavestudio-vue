import { describe, it, expect } from 'vitest';
import {
	DRUM_KITS, DRUM_PATTERNS, drumKitKey, drumRowsFrom, drumRowsKey, followBass, kitSlots, randomDrumKit, randomDrumPattern,
	DICE_CRASH, DICE_HAT_ROLL, DICE_SNARE_ROLL, type DrumHit, type DrumSlotKind,
} from './drumPresets';
import { BASS_PATTERNS, bassPatternFrom } from './bassPresets';
import { createDrums } from './drums';
import { DRUM_RANGES, FACTORY_KIT, KIT_IDS } from '../../audio/drums';
import { seededRandom } from '../random';

describe('the Drums machine\'s kits', () => {
	it('are six, labels short enough for the buttons, each slot\'s values within the knobs\' ranges', () => {
		expect(DRUM_KITS).toHaveLength(6);
		for (const p of DRUM_KITS) {
			expect(p.label.length).toBeLessThanOrEqual(8);
			expect(p.slots).toHaveLength(4);
			for (const s of p.slots) {
				expect(KIT_IDS).toContain(s.sound);
				expect(s.tune).toBeGreaterThanOrEqual(DRUM_RANGES.tune[0]);
				expect(s.tune).toBeLessThanOrEqual(DRUM_RANGES.tune[1]);
				expect(s.decay).toBeGreaterThanOrEqual(DRUM_RANGES.decay[0]);
				expect(s.decay).toBeLessThanOrEqual(1);
				expect(s.level).toBeGreaterThan(0);
				expect(s.level).toBeLessThanOrEqual(1);
			}
		}
	});

	it('"Kit" is the factory kit, so a fresh page lights it', () => {
		const d = createDrums(16);
		expect(drumKitKey(kitSlots(DRUM_KITS[0], d.slots))).toBe(drumKitKey(d.slots));
	});

	it('a kit sets the sounds, Tune, Decay and Level, Snap off, and keeps each slot\'s mute', () => {
		const d = createDrums(16);
		d.slots[2].muted = true;
		d.slots[1].snap = true;
		const s = kitSlots(DRUM_KITS.find((p) => p.id === 'deep')!, d.slots);
		expect(s[0]).toEqual({ sound: 'kit:kick', tune: -5, decay: 1, level: 1, muted: false, snap: false });
		expect(s[1].snap).toBe(false);
		expect(s[2].muted).toBe(true);
		// Snap on is another sound: the kit's key no longer matches, so its button isn't lit
		expect(drumKitKey(d.slots)).not.toBe(drumKitKey(d.slots.map((x) => ({ ...x, snap: false }))));
		// Each kit is a different sound
		expect(new Set(DRUM_KITS.map((p) => drumKitKey(kitSlots(p, d.slots)))).size).toBe(6);
	});
});

describe('the Drums machine\'s patterns', () => {
	it('are six, each with a kick on step 1, four rows of 16', () => {
		expect(DRUM_PATTERNS).toHaveLength(6);
		for (const p of DRUM_PATTERNS) {
			expect(p.label.length).toBeLessThanOrEqual(8);
			const rows = drumRowsFrom(p.rows);
			expect(rows).toHaveLength(4);
			expect(rows.every((r) => r.steps.length === 16 && r.velocities.length === 16)).toBe(true);
			expect(rows[0].steps[0]).toBe(true);
			expect(rows.some((r, k) => k > 0 && r.steps.some(Boolean))).toBe(true);
		}
		expect(new Set(DRUM_PATTERNS.map((p) => drumRowsKey(drumRowsFrom(p.rows)))).size).toBe(6);
	});

	it('use the variations (item 49): hat rolls before a beat, snare rolls ending a bar, Ghost snares; never a Chance', () => {
		const rows = (id: string) => drumRowsFrom(DRUM_PATTERNS.find((p) => p.id === id)!.rows);
		const marked = (r: ReturnType<typeof drumRowsFrom>[number], f: (i: number) => boolean) => r.steps.map((on, i) => (on && f(i) ? i : -1)).filter((i) => i >= 0);
		// Backbeat: ghosts before the backbeats, and a roll ending every 4th bar (its last a ×2)
		const backbeat = rows('backbeat');
		expect(marked(backbeat[1], (i) => backbeat[1].ghosts[i])).toEqual([7, 11]);
		expect(marked(backbeat[1], (i) => backbeat[1].every[i] === '4/4')).toEqual([13, 14, 15]);
		expect(backbeat[1].repeats[15]).toBe(2);
		expect(marked(backbeat[1], (i) => backbeat[1].every[i] === 'all' && !backbeat[1].ghosts[i])).toEqual([4, 12]);
		// Halftime: hat rolls, ×2 before beat 3's snare and ×3 into the next bar
		const halftime = rows('halftime');
		expect(marked(halftime[3], (i) => halftime[3].repeats[i] > 1)).toEqual([7, 15]);
		expect([halftime[3].repeats[7], halftime[3].repeats[15]]).toEqual([2, 3]);
		// Breaks: its soft snares are Ghost snares
		const breaks = rows('breaks');
		expect(marked(breaks[1], (i) => breaks[1].ghosts[i])).toEqual([7, 15]);
		// Electro: a ×2 hat into the next bar, a snare roll every 2nd bar
		const electro = rows('electro');
		expect(electro[3].repeats[15]).toBe(2);
		expect(marked(electro[1], (i) => electro[1].every[i] === '2/2')).toEqual([14, 15]);
		// Four and Follow stay plain; a roll is always on the 16th before a beat or ends the bar
		for (const id of ['four', 'follow']) for (const r of rows(id)) expect(r.steps.some((on, i) => on && (r.repeats[i] > 1 || r.ghosts[i] || r.every[i] !== 'all')), id).toBe(false);
		for (const p of DRUM_PATTERNS) for (const r of drumRowsFrom(p.rows)) {
			expect(r.chances.every((c) => c === 100), p.id).toBe(true);
			r.steps.forEach((on, i) => { if (on && r.repeats[i] > 1) expect(i % 4, `${p.id}: a roll on step ${i + 1}`).toBe(3); });
		}
		// A preset with variations still lights once applied (its key is its own)
		expect(drumRowsKey(drumRowsFrom(DRUM_PATTERNS[1].rows))).toBe(drumRowsKey(backbeat));
	});

	it('a step off has full velocity; the key compares the hits only', () => {
		const rows = drumRowsFrom([[[0, 0.5]], [], [], []]);
		expect(rows[0].velocities[0]).toBe(0.5);
		expect(rows[0].velocities[1]).toBe(1);
		const other = drumRowsFrom([[[0, 0.5]], [], [], []]);
		other[0].velocities[5] = 0.2; // a step that's off: not part of the pattern
		expect(drumRowsKey(other)).toBe(drumRowsKey(rows));
	});
});

describe('Follow (a beat from the Bass machine\'s pattern)', () => {
	const follow = (id: string) => followBass(bassPatternFrom(BASS_PATTERNS.find((b) => b.id === id)!.steps, 55));
	const on = (row: DrumHit[]) => row.map(([s]) => s);

	it('puts the kick with the bass on 1 and 3, the snare on 2 and 4, the hat in the gaps', () => {
		const rows = follow('root');
		expect(on(rows[0])).toEqual([0, 8]);
		expect(on(rows[1])).toEqual([4, 12]);
		expect(rows[2]).toEqual([]);
		// The hat on every eighth the kick leaves
		expect(on(rows[3])).toEqual([2, 4, 6, 10, 12, 14]);
	});

	it('plays four on the floor under a bass that leaves the beats empty', () => {
		expect(on(follow('rolling')[0])).toEqual([0, 4, 8, 12]);
		expect(on(follow('offbeat')[0])).toEqual([0, 4, 8, 12]);
		// A loud hat where an accented note pushes off the beat
		expect(follow('offbeat')[3].filter(([, v]) => v === 1).map(([s]) => s)).toEqual([6, 14]);
	});

	it('follows a held note off the beat, and keeps a busy line from filling every step', () => {
		expect(on(follow('walk')[0])).toEqual([0, 8, 14]);
		const squelch = follow('squelch')[0];
		expect(squelch.length).toBeLessThanOrEqual(5);
		expect(on(squelch)[0]).toBe(0);
	});

	it('gives every bass pattern a beat with the kick on step 1, and an empty Bass the preset\'s rows', () => {
		for (const b of BASS_PATTERNS) expect(follow(b.id)[0][0][0]).toBe(0);
		const empty = bassPatternFrom([], 55);
		empty.steps = empty.steps.map(() => false);
		expect(followBass(empty)).toEqual(DRUM_PATTERNS.find((p) => p.id === 'follow')!.rows);
	});
});

describe('the Drums machine\'s dice', () => {
	it('500 random kits: values on the knobs\' steps, within their ranges, each slot\'s own sound about half the time, else one of its kind, varied', () => {
		const r = seededRandom(7);
		const keys = new Set<string>();
		let own = 0;
		const seen = new Set<string>();
		for (let i = 0; i < 500; i++) {
			const kit = randomDrumKit(r);
			kit.forEach((s, k) => {
				if (s.sound === FACTORY_KIT[k]) own++;
				seen.add(s.sound);
				// Never the old Metal or Tin hat, and a kick only in slot 1
				expect(['metal', 'hat']).not.toContain(s.sound);
				expect(['kick', 'sub', 'subclick', 'round'].includes(s.sound)).toBe(k === 0);
				expect(Number.isInteger(s.tune)).toBe(true);
				expect(s.tune).toBeGreaterThanOrEqual(-12);
				expect(s.tune).toBeLessThanOrEqual(12);
				expect(s.decay).toBeGreaterThanOrEqual(0.25);
				expect(s.decay).toBeLessThanOrEqual(1);
				expect(Math.round(s.decay * 100)).toBeCloseTo(s.decay * 100, 6);
				expect(s.level).toBeGreaterThanOrEqual(0.4);
				expect(s.level).toBeLessThanOrEqual(1);
			});
			keys.add(drumKitKey(kitSlots({ id: '', label: '', description: '', slots: kit }, createDrums(16).slots)));
		}
		expect(own / 2000).toBeGreaterThan(0.5);
		expect(own / 2000).toBeLessThan(0.75);
		// Every new sound turns up (not the cymbals of items 29 and 79: a crash on every hat step would be loud)
		for (const id of KIT_IDS) if (!['metal', 'hat', 'crash', 'china', 'pang', 'sizzle'].includes(id)) expect(seen).toContain(id);
		expect(keys.size).toBeGreaterThan(450);
	});

	it('500 random patterns: a kick on step 1, a snare, a hat, velocities in range, varied', () => {
		const r = seededRandom(11);
		const keys = new Set<string>();
		for (let i = 0; i < 500; i++) {
			const rows = drumRowsFrom(randomDrumPattern(r));
			expect(rows[0].steps[0]).toBe(true);
			expect(rows[1].steps.some(Boolean)).toBe(true);
			expect(rows[3].steps.filter(Boolean).length).toBeGreaterThanOrEqual(4);
			for (const row of rows) for (const v of row.velocities) { expect(v).toBeGreaterThan(0); expect(v).toBeLessThanOrEqual(1); }
			keys.add(drumRowsKey(rows));
		}
		expect(keys.size).toBeGreaterThan(200);
	});

	it('500 random patterns (item 49): hat rolls before a beat, snare rolls ending the bar, Ghost snares, a crash on bar 1 of 4 only on a cymbal; never a Chance', () => {
		const roll = (kinds: DrumSlotKind[], seed: number) => {
			const r = seededRandom(seed);
			return Array.from({ length: 500 }, () => drumRowsFrom(randomDrumPattern(r, kinds)));
		};
		const kit = roll(['kick', 'snare', 'perc', 'hat'], 21);
		let hatRolls = 0, snareRolls = 0, ghosts = 0, fourth = 0;
		for (const rows of kit) {
			for (const r of rows) expect(r.chances.every((c) => c === 100)).toBe(true);
			// Hat rolls: ×2 or ×3, on the 16th before a beat
			const hr = rows[3].steps.map((on, i) => (on && rows[3].repeats[i] > 1 ? i : -1)).filter((i) => i >= 0);
			for (const i of hr) { expect(i % 4).toBe(3); expect([2, 3]).toContain(rows[3].repeats[i]); }
			if (hr.length) hatRolls++;
			// Snare rolls: the bar's last three 16ths, on one set of bars, the last a ×2 or ×3
			const sr = [13, 14, 15].filter((i) => rows[1].steps[i] && !rows[1].ghosts[i] && rows[1].velocities[i] >= 0.55 && (rows[1].every[i] !== 'all' || rows[1].repeats[15] > 1));
			if (sr.length === 3) {
				snareRolls++;
				expect(new Set(sr.map((i) => rows[1].every[i])).size).toBe(1);
				expect([2, 3]).toContain(rows[1].repeats[15]);
				if (rows[1].every[15] === '4/4') fourth++;
			}
			// Ghosts only on the snare; the kick never rolls; no crash without a cymbal
			if (rows[1].ghosts.some(Boolean)) ghosts++;
			for (const k of [0, 2, 3]) expect(rows[k].ghosts.some(Boolean)).toBe(false);
			expect(rows[0].repeats.every((x) => x === 1)).toBe(true);
			expect(rows[2].every.every((e) => e === 'all')).toBe(true);
		}
		expect(hatRolls).toBeGreaterThan(500 * DICE_HAT_ROLL * 0.8);
		expect(hatRolls).toBeLessThan(500 * DICE_HAT_ROLL * 1.2);
		expect(snareRolls).toBeGreaterThan(500 * DICE_SNARE_ROLL * 0.8);
		expect(snareRolls).toBeLessThan(500 * DICE_SNARE_ROLL * 1.2);
		expect(fourth).toBeGreaterThan(snareRolls * 0.35); // most often the 4th bar of 4
		expect(ghosts).toBeGreaterThan(150);
		// A Crash in slot 3: a crash on bar 1 of 4 now and then, and nothing else on that slot
		const crash = roll(['kick', 'snare', 'crash', 'hat'], 22);
		const crashed = crash.filter((rows) => rows[2].steps[0] && rows[2].every[0] === '1/4');
		expect(crashed.length).toBeGreaterThan(500 * DICE_CRASH * 0.8);
		expect(crashed.length).toBeLessThan(500 * DICE_CRASH * 1.2);
		for (const rows of crash) expect(rows[2].steps.filter(Boolean).length).toBeLessThanOrEqual(1);
		// An Open hat there: its off-beat hits, and the crash now and then
		const open = roll(['kick', 'snare', 'open', 'hat'], 23);
		expect(open.filter((rows) => rows[2].every[0] === '1/4' && rows[2].steps[0]).length).toBeGreaterThan(100);
		expect(open.filter((rows) => rows[2].steps.some((on, i) => on && i > 0)).length).toBeGreaterThan(100);
		// Unknown sounds (none given): no crash
		for (const rows of roll([], 24)) expect(rows[2].every.every((e) => e === 'all')).toBe(true);
	});
});
