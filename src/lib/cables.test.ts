import { describe, it, expect } from 'vitest';
import { allBacks, MACHINE_COLOURS, PEDAL_ORDER, type Act, type Back, type Jack, type PatchState } from './cables';
import { cordPath } from './cord';
import { PULSE_MODES } from '../audio/driftPulse';
import { MACHINE_IDS, type MachineId } from './machines/mix';

const names: Record<MachineId, string> = { rhythm: 'Synth', bass: 'Bass', drums: 'Drums', drift: 'Drift' };

/** A new project's settings, more or less */
function state(over: Partial<PatchState> = {}): PatchState {
	return {
		machines: MACHINE_IDS.map((id) => ({ id, name: names[id], fx: true, muted: false })),
		chosen: 'rhythm', mode: 'random', lfo: 'filter', lfoOn: true, pulseInUse: true, fmInUse: false, bassWave: 'saw', pulse: 'off',
		drums: ['Kick', 'Snare', 'Tom', 'Hat'].map((name, k) => ({ name, hue: k * 90, muted: false })),
		pedals: { drive: false, delay: false, reverb: true, tape: false, pump: false }, ...over,
	};
}
/** ...with some instruments set another way */
const withMachines = (its: Partial<Record<MachineId, Partial<PatchState['machines'][number]>>>, over: Partial<PatchState> = {}) =>
	state({ machines: state().machines.map((m) => ({ ...m, ...its[m.id] })), ...over });
const jacks = (b: Back): Jack[] => b.plates.flatMap((p) => p.rows.flat()).flatMap((x) => x.jacks);
const jack = (b: Back, id: string) => jacks(b).find((j) => j.id === id)!;
const cable = (b: Back, id: string) => b.cables.find((c) => c.id === id)!;

/** Settings that show every cable: each instrument picked, muted or past the pedals, everything on or off */
const states: [string, PatchState][] = MACHINE_IDS.flatMap((chosen): [string, PatchState][] => [
	[`${chosen}, a new project`, state({ chosen })],
	[`${chosen}, everything on`, state({ chosen, pulse: 'duck', mode: 'arp', pedals: { drive: true, delay: true, reverb: true, tape: true, pump: true } })],
	[`${chosen}, everything off`, state({
		chosen, lfoOn: false, bassWave: 'square', pedals: { drive: false, delay: false, reverb: false, tape: false, pump: false },
		machines: state().machines.map((m, i) => ({ ...m, fx: i % 2 === 0, muted: true })), drums: state().drums.map((d) => ({ ...d, muted: true })),
	})],
]);
const backs = states.map(([name, s]): [string, Back] => [name, allBacks(s)]);

describe('Flipped, the four backs (items 83, 89 and 119)', () => {
	it('the plates stand in the order the sound travels', () => {
		expect(allBacks(state()).plates.map((p) => p.id)).toEqual(['compose', 'sound', 'fx', 'song']);
	});

	it.each(backs)('%s: every cable ends in sockets there are, and every socket has a name of its own', (_name, b) => {
		const all = jacks(b).map((j) => j.id);
		expect(new Set(all).size).toBe(all.length);
		expect(new Set(b.cables.map((c) => c.id)).size).toBe(b.cables.length);
		for (const c of b.cables) {
			expect(all, c.id).toContain(c.from);
			if (c.to !== 'page') expect(all, c.id).toContain(c.to);
			for (const id of [...(c.a?.fits ?? []), ...(c.b?.fits ?? [])]) expect(all, `${c.id} fits ${id}`).toContain(id);
		}
	});

	it.each(backs)('%s: a plug goes into sockets that do something, where it is among them, and in hand it says where it fits', (_name, b) => {
		for (const c of b.cables) for (const [end, grip] of [[c.from, c.a], [c.to, c.b]] as const) {
			if (!grip) continue;
			expect(grip.says, c.id).toBeTruthy();
			expect(grip.fits, `${c.id} back in ${end}`).toContain(end);
			for (const id of grip.fits) expect(jack(b, id).act, `${c.id} into ${id}`).toBeTruthy();
		}
	});

	it.each(backs)('%s: a socket or a key that\'s a button says what it does, and says so only once', (_name, b) => {
		const buttons = jacks(b).filter((j) => j.act);
		for (const j of buttons) expect(j.says, j.id).toBeTruthy();
		const says = buttons.map((j) => j.says);
		expect(new Set(says).size).toBe(says.length);
	});

	it('a plugged-in socket is where a cable ends, a cable never ends in one that\'s out, and a key needs none', () => {
		for (const [name, b] of backs) for (const j of jacks(b)) {
			if (!j.act || j.key) continue;
			const ends = b.cables.filter((c) => !c.out && (c.from === j.id || c.to === j.id));
			expect(ends.length, `${name}: ${j.id} is ${j.on ? 'on' : 'off'}`).toBe(j.on ? 1 : 0);
		}
	});

	it('a cable says where something goes, a key turns something on: only the pedals and the drums are keys', () => {
		for (const [name, b] of backs) {
			const keys = jacks(b).filter((j) => j.key);
			expect(new Set(keys.map((j) => j.act![0])), name).toEqual(new Set(name.startsWith('drums') ? ['slot', 'pedal'] : ['pedal']));
			// (no cable that can be moved starts or ends at one)
			for (const c of b.cables) if (c.a || c.b) expect(keys.map((j) => j.id), `${name}: ${c.id}`).not.toContain(c.from);
			for (const j of jacks(b)) if (!j.key) expect(['pedal', 'slot'], `${name}: ${j.id}`).not.toContain(j.act?.[0]);
		}
	});

	it('the black cables stay and the others are yours', () => {
		for (const [name, b] of backs) {
			const black = b.cables.filter((c) => c.colour === '#34313c');
			expect(black.map((c) => c.id), name).toEqual(['speakers', 'wet', 'link-delay', 'link-reverb', 'link-tape']);
			for (const c of b.cables) expect(!!(c.a || c.b), `${name}: ${c.id}`).toBe(!black.includes(c));
		}
	});
});

// The maintainer's note 3 after PR 211: "Some of the cables move when I switch in SONG … They don't move to a
// different input, they become different lengths or arranged differently, so it looks strange"
describe('each cable has a length and a hang of its own', () => {
	const hangs = (b: Back) => Object.fromEntries(b.cables.filter((c) => !c.out).map((c) => [c.id, [c.from, c.to, c.hang]]));

	it('a cable that stays where it is hangs the same whatever else is switched', () => {
		const was = hangs(allBacks(state()));
		const others: [string, PatchState][] = [
			['every pedal', state({ pedals: { drive: true, delay: true, reverb: true, tape: true, pump: true } })], ['no LFO', state({ lfoOn: false })],
			['an arpeggio', state({ mode: 'arp' })], ['Bass on the pads', state({ chosen: 'bass' })],
			...MACHINE_IDS.flatMap((id): [string, PatchState][] => [[`${id} unplugged`, withMachines({ [id]: { muted: true } })], [`${id} past the pedals`, withMachines({ [id]: { fx: false } })]]),
		];
		for (const [name, s] of others) {
			const now = hangs(allBacks(s));
			for (const [id, h] of Object.entries(now)) if (was[id] && was[id][1] === h[1]) expect(h, `${name}: ${id}`).toEqual(was[id]);
		}
	});

	it('no two of the instruments\' hang alike, into the pedals or past them, plugged in or loose', () => {
		for (const fx of [true, false]) {
			const its = allBacks(state({ machines: state().machines.map((m) => ({ ...m, fx })) })).cables.filter((c) => c.id.startsWith('i-'));
			const drawn = its.map((c) => cordPath({ x: 0, y: 0, dx: 0, dy: 0 }, { x: 260, y: 0, dx: 0, dy: 0 }, c.hang));
			expect(new Set(drawn).size).toBe(4);
			expect(new Set(its.map((c) => JSON.stringify(c.dangle))).size).toBe(4);
		}
	});
});

describe('the cables that are switches', () => {
	it('an instrument goes into the pedals, past them into the mix, or nowhere (muted)', () => {
		const at = (over: Partial<PatchState['machines'][number]>) => allBacks(withMachines({ bass: over }));
		expect(cable(at({}), 'i-bass')).toMatchObject({ from: 'out-bass', to: 'in-bass', out: false });
		expect(cable(at({ fx: false }), 'i-bass')).toMatchObject({ to: 'mix-bass', out: false });
		expect(cable(at({ muted: true }), 'i-bass').out).toBe(true);
		// Pulled out at either end it's muted; its plug fits the pedals and the mix
		expect(cable(at({}), 'i-bass').a?.pull).toEqual(['mute', 'bass']);
		expect(cable(at({}), 'i-bass').b).toMatchObject({ pull: ['mute', 'bass'], fits: ['in-bass', 'mix-bass'] });
	});

	it('a socket clicked plugs it in there, or pulls it out if it\'s in', () => {
		const acts = (s: PatchState) => ['in-bass', 'mix-bass', 'out-bass'].map((id) => jack(allBacks(s), id).act);
		expect(acts(state())).toEqual([['mute', 'bass'], ['past', 'bass'], ['mute', 'bass']]);
		expect(acts(withMachines({ bass: { fx: false } }))).toEqual([['through', 'bass'], ['mute', 'bass'], ['mute', 'bass']]);
		expect(acts(withMachines({ bass: { muted: true } }))).toEqual([['through', 'bass'], ['past', 'bass'], ['mute', 'bass']]);
	});

	it('the LFO\'s cable goes to what it moves, and hangs loose while it\'s off', () => {
		expect(cable(allBacks(state({ lfo: 'pitch' })), 'lfo')).toMatchObject({ from: 'lfo', to: 'lfo-pitch', out: false });
		expect(cable(allBacks(state({ lfoOn: false })), 'lfo').out).toBe(true);
		expect(cable(allBacks(state()), 'lfo').b?.fits).toEqual(['lfo-pitch', 'lfo-filter', 'lfo-pwm', 'lfo-amp', 'lfo-fm']);
	});

	it('Sound has the bay of the instrument on the pads', () => {
		const first = (chosen: MachineId) => allBacks(state({ chosen })).plates[1].rows[0].map((b) => [b.title, ...b.jacks.map((j) => j.name)]);
		expect(first('rhythm')).toEqual([['The LFO moves', 'LFO', 'Pitch', 'Filter', 'Pulse', 'Level', 'FM']]);
		expect(first('bass')).toEqual([['Bass plays a', 'Wave', 'Saw', 'Square', 'Churn', 'Growl', 'Wobble']]);
		expect(first('drums')).toEqual([['The kit', 'Kick', 'Snare', 'Tom', 'Hat']]);
		expect(first('drift')).toEqual([['Drift pulses in', 'Pulse', '1/4', '1/8', '1/16', '1/32', 'Duck']]);
	});

	it('every beat of Pulse has its socket, and every pedal its key, in the sound\'s order', () => {
		const b = allBacks(state({ chosen: 'drift' }));
		const acts = (kind: string) => jacks(b).filter((j) => j.act?.[0] === kind).map((j) => (j.act as Act)[1]);
		expect(new Set(acts('pulse'))).toEqual(new Set(PULSE_MODES.filter((p) => p !== 'off')));
		// (Pump, item 105, beside them: the sound doesn't go through it in its turn)
		expect(acts('pedal')).toEqual([...PEDAL_ORDER.map((p) => p.id), 'pump']);
		expect(PEDAL_ORDER.map((p) => p.id)).toEqual(['drive', 'delay', 'reverb', 'tape']);
	});

	it('Compose\'s tunes hang loose while Drums or Drift is on the pads, which it doesn\'t write for', () => {
		expect(cable(allBacks(state({ chosen: 'bass' })), 'tunes')).toMatchObject({ to: 'tunes-bass', out: false });
		expect(cable(allBacks(state({ chosen: 'drums' })), 'tunes').out).toBe(true);
		expect(cable(allBacks(state({ chosen: 'drift' })), 'tunes').out).toBe(true);
	});

	it('a tune, Bass\'s wave and who Compose writes for are always in one of theirs: pulled out, they go back', () => {
		for (const [id, s] of [['mode', state()], ['tunes', state()], ['wave', state({ chosen: 'bass' })]] as const) expect(cable(allBacks(s), id).b?.pull, id).toBeUndefined();
	});

	it('a socket that would do nothing now says what\'s missing, as the front\'s switch does', () => {
		// The LFO on Pulse with no pad playing Pulse, or on FM with FM off: dimmed, but it can be plugged in
		const idle = allBacks(state({ pulseInUse: false, fmInUse: false })), used = allBacks(state({ pulseInUse: true, fmInUse: true }));
		expect(['pitch', 'filter', 'pwm', 'amp', 'fm'].filter((t) => jack(idle, `lfo-${t}`).why)).toEqual(['pwm', 'fm']);
		expect(jack(idle, 'lfo-pwm').act).toEqual(['lfo', 'pwm']);
		expect(jacks(used).filter((j) => j.why)).toEqual([]);
	});
});

describe('what a loose plug means, on a label', () => {
	const said = (s: PatchState) => allBacks(s).notes.map((n) => n.text);

	it('nothing loose, no label', () => {
		expect(said(state())).toEqual([]);
	});

	it('one for the instruments, however many', () => {
		expect(said(withMachines({ drift: { muted: true } }))).toEqual(['Drift is unplugged: silent']);
		expect(said(withMachines({ rhythm: { muted: true }, drift: { muted: true } }))).toEqual(['Synth and Drift are unplugged: silent']);
		expect(said(withMachines({ rhythm: { muted: true }, bass: { muted: true }, drift: { muted: true } }))).toEqual(['Synth, Bass and Drift are unplugged: silent']);
		expect(said(state({ machines: state().machines.map((m) => ({ ...m, muted: true })) }))).toEqual(['All four are unplugged: silent']);
	});

	it('the LFO, Drift\'s Pulse, and tunes with nobody to play them', () => {
		expect(said(state({ lfoOn: false }))).toEqual(['The LFO is off']);
		expect(said(state({ chosen: 'drift' }))).toEqual(['Pulse is off', 'Tunes are for the Synth or Bass']);
		expect(said(state({ chosen: 'drums', lfoOn: false }))).toEqual(['Tunes are for the Synth or Bass']);
	});

	it('each is about cables that hang loose', () => {
		for (const [name, b] of backs) {
			expect(new Set(b.notes.flatMap((n) => n.of)), name).toEqual(new Set(b.cables.filter((c) => c.out).map((c) => c.id)));
			for (const c of b.cables) if (c.out) expect(c.dangle, `${name}: ${c.id}`).toBeTruthy();
		}
	});
});

it("the names and lights are in the instruments' colours (_themes.scss)", () => {
	const scss = Object.values(import.meta.glob('../assets/styles/_themes.scss', { query: '?raw', import: 'default', eager: true }))[0] as string;
	const map = /\$machines: \(([^)]*)\)/.exec(scss)![1];
	const colours = Object.fromEntries([...map.matchAll(/(\w+): (#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
	expect(MACHINE_COLOURS).toEqual(colours);
});
