import { describe, it, expect } from 'vitest';
import { hitSynth, hitVoice, keepRender, madeFrom, madeSaved, MADE_MAX, type MadeHit } from './madeHits';
import { applyDrums, createDrums, drumsSnapshot, projectSounds, resetDrums, slotData, slotSound, soundName, soundsOffered, stepSound } from './drums';
import { applyPreset } from '../presets/presets';
import { buildSnapshot } from '../project/snapshot';
import { fresh } from '../project/testState';
import { RECIPES } from '../styles/recipes';
import { styleMadeHits, styleSynthSound } from '../styles/roll';
import { seededRandom } from '../random';

const thud: MadeHit = { id: 'made:1', name: 'Thud', hz: 80, wave: 'sine', synth: { envelope: { attackMs: 1, decayMs: 300 }, pitchEnv: { semitones: 24, decayMs: 60 } } };
const sound = { data: 'AAAAAAEAAgADAA==', sampleRate: 48000 };

describe("a song's own drum hits, made of the Synth (item 90)", () => {
	it('plays a hit with the voice the Synth has on that sound', () => {
		const recipes = RECIPES['idm-homemade']!.recipe.handmade!;
		expect(recipes).toHaveLength(MADE_MAX);
		for (let seed = 1; seed <= 20; seed++) for (const h of recipes) {
			const s = styleSynthSound(h.sound, seededRandom(seed));
			const st = fresh();
			applyPreset(st, s);
			const voice = buildSnapshot(st).synth as any, mine = hitVoice(hitSynth(s.synth)) as any;
			for (const part of ['envelope', 'filter', 'pitchEnv', 'noise', 'fm', 'unison', 'lfo', 'pulse']) {
				// (a part that's switched off, or an LFO at depth 0, plays nothing: only that)
				if (mine[part].enabled === false) { expect(voice[part].enabled && voice[part].depth !== 0, `${h.name} ${part}`).toBe(false); continue; }
				expect(voice[part], `${h.name} ${part}`).toMatchObject(mine[part]);
			}
		}
	});

	it('rolls four, one a slot: a low one, a middle one, a high one and a hiss, each in its range', () => {
		const rc = RECIPES['idm-homemade']!.recipe.handmade!;
		for (let seed = 1; seed <= 50; seed++) {
			const hits = styleMadeHits(rc, seededRandom(seed));
			expect(hits.map((h) => h.id)).toEqual(['made:1', 'made:2', 'made:3', 'made:4']);
			expect(hits.map((h) => h.name)).toEqual(['Thud', 'Tonk', 'Tick', 'Hiss']);
			hits.forEach((h, k) => { expect(h.hz).toBeGreaterThanOrEqual(rc[k]!.hz[0] * 0.999); expect(h.hz).toBeLessThanOrEqual(rc[k]!.hz[1] * 1.001); });
			// what's saved is read back as it was written
			expect(madeSaved(madeFrom(JSON.parse(JSON.stringify(hits))))).toEqual(hits);
		}
	});

	it('is saved as how it\'s made, not its recording; another song\'s file has no word of it', () => {
		const d = createDrums(16);
		expect(drumsSnapshot(d)).not.toHaveProperty('made');
		d.made = [{ ...thud, sound }];
		d.slots[0] = { ...d.slots[0], sound: 'made:1' };
		const saved = JSON.parse(JSON.stringify(drumsSnapshot(d)));
		expect(saved.made).toEqual([thud]);
		const e = createDrums(16);
		applyDrums(e, saved, 16);
		expect(slotSound(e, 0)).toBe('made:1');
		expect(e.kept).toEqual([]); // not on the shelf of eight
		expect(drumsSnapshot(e)).toEqual(drumsSnapshot(d));
		// a project without: gone, and its slot on its kit sound
		applyDrums(e, { ...saved, made: undefined }, 16);
		expect(e.made).toEqual([]);
		expect(slotSound(e, 0)).toBe('kit:kick');
		e.made = [thud];
		resetDrums(e, 16);
		expect(e.made).toEqual([]);
	});

	it('is silent until it\'s rendered, and a render is kept for the visit (undo makes nothing again)', () => {
		const hit = { ...thud, hz: 81 };
		const d = createDrums(16);
		d.slots[0] = { ...d.slots[0], sound: 'made:1' };
		d.made = madeFrom([hit]);
		expect(slotData(d, 0, null)).toBeNull();
		keepRender(hit, sound);
		d.made = madeFrom([hit]);
		expect(slotData(d, 0, null)).toEqual(sound);
		expect(madeFrom([{ ...hit, hz: 82 }])[0]!.sound).toBeUndefined(); // another hit
	});

	it('is offered after the kit and before the kept sounds, by its name', () => {
		const d = createDrums(16);
		d.made = [thud];
		d.kept = [{ id: 'kept:1', name: 'Kept 1', ...sound }];
		const own = projectSounds(d);
		expect(soundsOffered(own).slice(-2)).toEqual(['made:1', 'kept:1']);
		expect(soundName('made:1', own)).toBe('Thud');
		expect(stepSound('made:1', own, 1)).toBe('kept:1');
	});

	it('checks what it loads: at most four, a number of their own, a wave there is, settings in range', () => {
		expect(madeFrom(undefined)).toEqual([]);
		expect(madeFrom([null, 3, { id: 'made:9', hz: 100, wave: 'sine' }, { id: 'made:1', hz: 'x', wave: 'sine' }, { id: 'made:1', hz: 100, wave: 'sample' }])).toEqual([]);
		const [h] = madeFrom([{ id: 'made:2', hz: 99999, wave: 'square', synth: { filter: { cutoff: 1e9, nope: 1 }, envelope: { decayMs: 'x' }, other: {} } }, { id: 'made:2', hz: 100, wave: 'sine' }]);
		expect(h).toEqual({ id: 'made:2', name: 'Hit 2', hz: 4000, wave: 'square', synth: { filter: { cutoff: 20000 } } });
		expect(madeFrom([1, 2, 3, 4, 1].map((n) => ({ id: `made:${n}`, hz: 100, wave: 'sine' })))).toHaveLength(MADE_MAX);
	});
});
