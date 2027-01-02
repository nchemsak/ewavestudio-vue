import { describe, it, expect } from 'vitest';
import {
	applyDrums, createDrums, deleteKept, drumsSnapshot, hitToSound, keepSound, KEPT_MAX, nextKept, resetDrums,
	slotData, slotSound, soundExists, soundName, soundsOffered, stepSound,
} from './drums';
import { OFFERED_KIT } from '../../audio/drums';
import { decodeSample } from '../../audio/sample';

const sound = (n = 1) => ({ data: 'AAAAAA'.repeat(n), sampleRate: 44100 });

describe('the Drums machine', () => {
	it('starts with the kit in its slots: Kick, Snare, Tom, Hat (PR 135; Metal and the old Hat before); empty rows', () => {
		const d = createDrums(16);
		expect(d.slots.map((s) => s.sound)).toEqual(['kit:kick', 'kit:snare', 'kit:tom', 'kit:closed']);
		expect(d.slots.map((_, k) => soundName(slotSound(d, k), d.kept))).toEqual(['Kick', 'Snare', 'Tom', 'Hat']);
		expect(d.rows).toHaveLength(4);
		expect(d.rows.every((r) => r.steps.length === 16 && !r.steps.some(Boolean))).toBe(true);
		expect(d.kept).toEqual([]);
	});

	it('a slot steps through the kit, then the kept sounds, round the ends', () => {
		const d = createDrums(16);
		keepSound(d, 3, sound());
		const offered = soundsOffered(d.kept);
		expect(offered).toHaveLength(OFFERED_KIT.length + 1);
		expect(offered.slice(0, 2)).toEqual(['kit:kick', 'kit:sub']);
		// Metal and Tin hat aren't offered since item 29, but still play in a project that has them
		expect(offered).not.toContain('kit:metal');
		expect(offered).not.toContain('kit:hat');
		expect(soundExists('kit:metal', d.kept)).toBe(true);
		expect(soundName('kit:hat', d.kept)).toBe('Tin hat');
		expect(soundName('kit:closed', d.kept)).toBe('Hat');
		const lastKit = offered[offered.length - 2];
		expect(stepSound(lastKit, d.kept, 1)).toBe('kept:1');
		// A slot on Metal steps on from the first offered sound
		expect(stepSound('kit:metal', d.kept, 1)).toBe('kit:sub');
		expect(stepSound('kept:1', d.kept, 1)).toBe('kit:kick');
		expect(stepSound('kit:kick', d.kept, -1)).toBe('kept:1');
	});

	it('Keep as drum: a new kept sound, numbered on, in the slot; with eight kept, the oldest one no slot plays makes room', () => {
		const d = createDrums(16);
		const a = keepSound(d, 1, sound());
		expect(a).toMatchObject({ id: 'kept:1', name: 'Kept 1' });
		expect(d.slots[1].sound).toBe('kept:1');
		for (let i = 0; i < KEPT_MAX - 1; i++) keepSound(d, 2, sound());
		expect(d.kept).toHaveLength(KEPT_MAX);
		expect(nextKept(d.kept).id).toBe(`kept:${KEPT_MAX + 1}`);
		// Slot 2 plays kept:1, slot 3 the last one: the next drops kept:2, the oldest unused
		keepSound(d, 0, sound());
		expect(d.kept).toHaveLength(KEPT_MAX);
		expect(d.kept.map((k) => k.id)).not.toContain('kept:2');
		expect(d.kept.map((k) => k.id)).toContain('kept:1');
	});

	it("a file's sound is kept by its name, once however often it's put in a slot (item 118)", () => {
		const d = createDrums(16), file = sound();
		expect(keepSound(d, 0, file, 'Oak door')).toMatchObject({ id: 'kept:1', name: 'Oak door', file: true });
		expect(keepSound(d, 2, { ...file }, 'Oak door').id).toBe('kept:1');
		expect(d.kept).toHaveLength(1);
		expect(d.slots.map((s) => s.sound)).toEqual(['kept:1', 'kit:snare', 'kept:1', 'kit:closed']);
		// a hit of the Synth's is another, with the same data or not
		expect(keepSound(d, 1, { ...file })).toEqual({ ...file, id: 'kept:2', name: 'Kept 2' });
		const other = createDrums(16);
		applyDrums(other, JSON.parse(JSON.stringify(drumsSnapshot(d))), 16);
		expect(other.kept.map((k) => [k.name, k.file])).toEqual([['Oak door', true], ['Kept 2', undefined]]);
	});

	it('a deleted kept sound: its slot goes back to its own kit sound', () => {
		const d = createDrums(16);
		keepSound(d, 2, sound());
		deleteKept(d, 'kept:1');
		expect(d.kept).toEqual([]);
		expect(d.slots[2].sound).toBe('kit:tom');
	});

	it('a slot whose sound is missing (a share link leaves kept sounds out) plays its kit sound', () => {
		const d = createDrums(16);
		d.slots[3] = { ...d.slots[3], sound: 'kept:7' };
		expect(slotSound(d, 3)).toBe('kit:closed');
		const kit = { kick: sound(1), snare: sound(2), tom: sound(3), closed: sound(4) } as any;
		expect(slotData(d, 3, kit)).toBe(kit.closed);
		// A saved project's old Metal and Hat stay theirs
		d.slots[2] = { ...d.slots[2], sound: 'kit:metal' };
		expect(slotSound(d, 2)).toBe('kit:metal');
		expect(slotData(d, 0, null)).toBeNull(); // the kit not loaded yet
	});

	it('saves and loads: every setting, the kept sounds, the rows; damaged values get their defaults', () => {
		const d = createDrums(16);
		keepSound(d, 3, sound(2));
		d.slots = d.slots.map((s, i) => ({ ...s, tune: i - 2, decay: 0.4, level: 0.3, muted: i === 0, snap: i === 1 }));
		d.muted = true; d.level = 0.25; d.pedals = 0.5;
		d.rows = d.rows.map((r, k) => ({ ...r, steps: r.steps.map((_, i) => i === k), velocities: r.velocities.map(() => 0.6), repeats: r.repeats.map((_, i) => (i === k ? 3 : 1)) }));
		const saved = JSON.parse(JSON.stringify(drumsSnapshot(d)));
		const e = createDrums(16);
		applyDrums(e, saved, 16);
		expect(drumsSnapshot(e)).toEqual(saved);

		expect(e.slots.map((s) => s.snap)).toEqual([false, true, false, false]);

		// A project from before Snap (item 68): off; damaged values get their defaults
		applyDrums(e, { slots: [{ sound: 'kept:9', tune: 99, decay: -1, level: 'x' }, { sound: 'kit:crack', snap: 'yes' }], kept: [{ id: 'nope', data: '' }], lane: { rows: [{ steps: [true] }] } }, 16);
		expect(e.slots[0]).toEqual({ sound: 'kit:kick', tune: 12, decay: 0.05, level: 0.9, muted: false, snap: false });
		expect(e.slots[1]).toMatchObject({ sound: 'kit:crack', snap: false });
		expect(e.kept).toEqual([]);
		expect(e.rows[0].steps.slice(0, 2)).toEqual([true, false]);
		expect(e.rows[3].steps).toHaveLength(16);
		resetDrums(e, 16);
		expect(drumsSnapshot(e)).toEqual(drumsSnapshot(createDrums(16)));
	});
});

describe('a hit kept as a drum sound', () => {
	it('is mono, its peak at −1 dBFS, cut where it has faded, with a fade', () => {
		const sr = 8000, n = sr; // a second
		const l = new Float32Array(n), r = new Float32Array(n);
		for (let i = 0; i < n; i++) { const v = 0.4 * Math.exp(-i / 400) * Math.sin(i * 0.3); l[i] = v; r[i] = v; }
		const s = hitToSound([l, r], sr)!;
		expect(s.sampleRate).toBe(sr);
		const x = decodeSample(s.data);
		expect(Math.max(...x.map(Math.abs))).toBeGreaterThan(0.85);
		expect(Math.max(...x.map(Math.abs))).toBeLessThan(0.9);
		expect(x.length).toBeLessThan(n / 2); // the silent rest is cut
		expect(Math.abs(x[x.length - 1])).toBeLessThan(0.01);
	});

	it('is nothing when the hit is silent', () => {
		expect(hitToSound([new Float32Array(100)], 8000)).toBeNull();
	});
});
