import { describe, it, expect } from 'vitest';
import { allBacks, MACHINE_COLOURS, partBack, pedalCables, type Act, type Back, type Jack, type PartId, type PatchState, type PedalId } from './cables';
import { PULSE_MODES } from '../audio/driftPulse';
import { AMBIENT_SOUNDS } from './machines/ambience';
import { MACHINE_IDS, type MachineId } from './machines/mix';

const PARTS: PartId[] = ['song', 'compose', 'sound', 'fx'];
const names: Record<MachineId, string> = { rhythm: 'Synth', bass: 'Bass', drums: 'Drums', drift: 'Drift' };

/** A new project's settings, more or less */
function state(over: Partial<PatchState> = {}): PatchState {
	return {
		machines: MACHINE_IDS.map((id) => ({ id, name: names[id], fx: true, muted: false })),
		chosen: 'rhythm', slot: 'A', lfo: 'filter', lfoOn: true, pulseInUse: true, fmInUse: false, fm: false, unison: false, noise: false, bassWave: 'saw',
		drums: ['Kick', 'Snare', 'Tom', 'Hat'].map((name, k) => ({ name, hue: k * 90, muted: false, snap: false })),
		pulse: 'off', pedals: { drive: false, delay: false, reverb: true, tape: false }, chain: false, chainUsable: true, chop: false, master: false,
		ambience: [], mode: 'random', wide: false, key: 'A', keyWaits: false, ...over,
	};
}
const jacks = (b: Back): Jack[] => b.plates.flatMap((p) => [...p.rows.flat(), ...(p.corner ? [p.corner] : [])]).flatMap((x) => x.jacks);
/** Every hole's id: a pair and a pedal's In and Out have two */
const holes = (b: Back) => jacks(b).flatMap((j) => (j.pair || j.ends ? [j.id, `${j.id}-b`] : [j.id]));
const cable = (b: Back, id: string) => b.cables.find((c) => c.id.replace(/^\w+:/, '') === id)!;

/** Settings that show every cable: each instrument picked, muted or past the pedals, everything on or off */
const states: [string, PatchState][] = MACHINE_IDS.flatMap((chosen): [string, PatchState][] => [
	[`${chosen}, a new project`, state({ chosen })],
	[`${chosen}, everything on`, state({
		chosen, fm: true, unison: true, noise: true, pulse: 'duck', chain: true, chop: true, master: true, mode: 'arp', wide: true, ambience: AMBIENT_SOUNDS,
		pedals: { drive: true, delay: true, reverb: true, tape: true }, drums: state().drums.map((d) => ({ ...d, snap: true })),
	})],
	[`${chosen}, everything off`, state({
		chosen, lfoOn: false, bassWave: 'square', pedals: { drive: false, delay: false, reverb: false, tape: false },
		machines: state().machines.map((m, i) => ({ ...m, fx: i % 2 === 0, muted: true })), drums: state().drums.map((d) => ({ ...d, muted: true })),
	})],
]);
const backs = states.flatMap(([name, s]): [string, Back][] => [[`all four: ${name}`, allBacks(s)], ...PARTS.map((p): [string, Back] => [`${p}: ${name}`, partBack(p, s)])]);

describe('the backs of the four parts (item 83)', () => {
	it.each(backs)('%s: every cable ends in sockets there are, and every socket has a name of its own', (_name, b) => {
		const all = holes(b);
		expect(new Set(all).size).toBe(all.length);
		expect(new Set(b.cables.map((c) => c.id)).size).toBe(b.cables.length);
		for (const c of b.cables) {
			expect(all, c.id).toContain(c.from);
			if (c.to !== 'page') expect(all, c.id).toContain(c.to);
			for (const id of [...(c.a?.fits ?? []), ...(c.b?.fits ?? [])]) expect(all, `${c.id} fits ${id}`).toContain(id);
		}
	});

	it.each(backs)('%s: a plug that can be moved goes into sockets that do something, and one pulled out can go back', (_name, b) => {
		const act = new Map(jacks(b).flatMap((j) => (j.pair || j.ends ? [[j.id, j.act], [`${j.id}-b`, j.act]] : [[j.id, j.act]]) as [string, Act | undefined][]));
		for (const c of b.cables) for (const [end, grip] of [[c.from, c.a], [c.to, c.b]] as const) {
			if (!grip) continue;
			// Anywhere else it fits is a socket with a switch
			for (const id of grip.fits.filter((x) => x !== end && x !== `${end}-b`)) expect(act.get(id), `${c.id} into ${id}`).toBeTruthy();
			// Where it is, too, when pulling it out turns something off
			if (grip.pull && !c.from.startsWith('c-')) expect(act.get(end) ?? act.get(end.replace(/-b$/, '')), `${c.id} back in ${end}`).toBeTruthy();
		}
	});

	it.each(backs)('%s: a socket that\'s a button says what it does, and says so only once', (_name, b) => {
		const buttons = jacks(b).filter((j) => j.act && !j.also);
		for (const j of buttons) expect(j.says, j.id).toBeTruthy();
		// (each part's own back; all four at once show an instrument's way both out and in)
		const says = buttons.map((j) => j.says);
		expect(new Set(says).size).toBe(says.length);
	});

	it('a plugged-in socket is where a cable ends, and a cable never ends in one that\'s out', () => {
		for (const [name, b] of backs) for (const j of jacks(b)) {
			if (!j.act || j.also) continue;
			const ends = b.cables.filter((c) => !c.out && [c.from, c.to].some((e) => e === j.id || e === `${j.id}-b`));
			// (Pulse's Beat and the LFO's own socket on all four: their cable shows only while it's on)
			if (j.on) expect(ends.length, `${name}: ${j.id} is on`).toBeGreaterThan(0);
			else expect(ends.length, `${name}: ${j.id} is off`).toBe(0);
		}
	});
});

describe('the cables that are switches', () => {
	it('an instrument goes into the pedals, past them into the mix, or nowhere (muted)', () => {
		const at = (over: Partial<PatchState['machines'][number]>) => allBacks(state({ machines: state().machines.map((m) => (m.id === 'bass' ? { ...m, ...over } : m)) }));
		expect(cable(at({}), 'i-bass')).toMatchObject({ from: 'in-bass', to: 'out-bass', out: false });
		expect(cable(at({ fx: false }), 'i-bass')).toMatchObject({ from: 'mix-bass', out: false });
		expect(cable(at({ muted: true }), 'i-bass').out).toBe(true);
		// Pulled out at either end it's muted
		expect(cable(at({}), 'i-bass').a?.pull).toEqual(['mute', 'bass']);
		expect(cable(at({}), 'i-bass').b?.pull).toEqual(['mute', 'bass']);
	});

	it('the LFO\'s cable goes to what it moves, and hangs loose while it\'s off', () => {
		expect(cable(partBack('sound', state({ lfo: 'pitch' })), 'lfo')).toMatchObject({ from: 'lfo', to: 'lfo-pitch', out: false });
		expect(cable(partBack('sound', state({ lfoOn: false })), 'lfo').out).toBe(true);
		expect(cable(allBacks(state()), 'lfo').b?.fits).toEqual(['lfo-pitch', 'lfo-filter', 'lfo-pwm', 'lfo-amp', 'lfo-fm']);
	});

	it('the Sound back is the inside of the instrument on the pads', () => {
		const titles = (chosen: MachineId) => partBack('sound', state({ chosen })).plates[0].rows[0].map((b) => b.title);
		expect(titles('rhythm')).toEqual(['LFO', 'FM', 'Unison', 'Waves', 'Filter', 'Envelope', 'Noise', 'Synth']);
		expect(titles('bass')).toEqual(['Waves', 'Sub', 'Filter', 'Envelope', 'Bass']);
		expect(titles('drums')).toEqual(['Kick', 'Snare', 'Tom', 'Hat', 'Into the kit']);
		expect(titles('drift')).toEqual(['Swarm', 'Filter', 'Pulse', 'Drift']);
	});

	it('every choice of the front has its socket: the LFO\'s targets, Pulse\'s beats, the ambient sounds, the keys', () => {
		const acts = (b: Back, kind: string) => jacks(b).filter((j) => j.act?.[0] === kind).map((j) => j.act![1]);
		expect(new Set(acts(partBack('sound', state()), 'lfo'))).toEqual(new Set(['pitch', 'filter', 'pwm', 'amp', 'fm']));
		expect(new Set(acts(partBack('sound', state({ chosen: 'drift' })), 'pulse'))).toEqual(new Set(PULSE_MODES.filter((p) => p !== 'off')));
		expect(acts(partBack('song', state()), 'ambient')).toEqual([...AMBIENT_SOUNDS]);
		expect(acts(partBack('compose', state()), 'key')).toHaveLength(12);
	});

	it('Compose\'s tunes hang loose while Drums or Drift is on the pads, which it doesn\'t write for', () => {
		expect(cable(allBacks(state({ chosen: 'bass' })), 'tunes')).toMatchObject({ to: 'tunes-bass', out: false });
		expect(cable(allBacks(state({ chosen: 'drums' })), 'tunes').out).toBe(true);
		expect(cable(allBacks(state({ chosen: 'drift' })), 'tunes').out).toBe(true);
	});

	it('a socket that would do nothing now says what\'s missing, as the front\'s switch does', () => {
		const at = (b: Back, id: string) => jacks(b).find((j) => j.id === id)!;
		for (const back of [allBacks, (s: PatchState) => partBack('song', s)]) {
			expect(at(back(state({ chainUsable: false })), 'chain')).toMatchObject({ why: 'Chain (fill a cell first)' });
			expect(at(back(state({ chainUsable: false })), 'chain').act).toBeUndefined(); // (greyed out on the front)
			expect(at(back(state()), 'chain')).toMatchObject({ act: ['chain'] });
			expect(at(back(state()), 'chain').why).toBeUndefined();
		}
		for (const back of [allBacks, (s: PatchState) => partBack('sound', s)]) {
			// The LFO on Pulse with no pad playing Pulse, or on FM with FM off: dimmed, but it can be plugged in
			const idle = back(state({ pulseInUse: false, fmInUse: false })), used = back(state({ pulseInUse: true, fmInUse: true }));
			expect(['pitch', 'filter', 'pwm', 'amp', 'fm'].filter((t) => at(idle, `lfo-${t}`).why)).toEqual(['pwm', 'fm']);
			expect(at(idle, 'lfo-pwm').act).toEqual(['lfo', 'pwm']);
			expect(jacks(used).filter((j) => j.why)).toEqual([]);
		}
	});

	it('each part\'s cables have names of their own, so one back\'s never fly over to another\'s', () => {
		const ids = [...PARTS.filter((p) => p !== 'sound').map((p) => partBack(p, state())), ...MACHINE_IDS.map((chosen) => partBack('sound', state({ chosen })))].flatMap((b) => b.cables.map((c) => c.id));
		expect(new Set(ids).size).toBe(ids.length);
	});
});

describe('the pedals\' cables', () => {
	const on = (...ids: PedalId[]) => ({ drive: false, delay: false, reverb: false, tape: false, ...Object.fromEntries(ids.map((id) => [id, true])) }) as Record<PedalId, boolean>;

	it('go through the pedals that are on, in the sound\'s order, and past those that are off', () => {
		expect(pedalCables(on())).toEqual([['send', 'mix']]);
		expect(pedalCables(on('reverb'))).toEqual([['send', 'reverb'], ['reverb', 'mix']]);
		expect(pedalCables(on('drive', 'tape'))).toEqual([['send', 'drive'], ['drive', 'tape'], ['tape', 'mix']]);
	});

	it('the delay and the reverb are side by side, both fed by the overdrive, both into the lo-fi', () => {
		expect(pedalCables(on('drive', 'delay', 'reverb', 'tape'))).toEqual([
			['send', 'drive'], ['drive', 'delay'], ['drive', 'reverb'], ['delay', 'tape'], ['reverb', 'tape'], ['tape', 'mix'],
		]);
	});

	it('a plug taken out of one pedal and put in another\'s In turns the one off and the other on', () => {
		const c = cable(partBack('fx', state({ pedals: on('delay') })), 'c-send-delay');
		expect(c.b).toMatchObject({ pull: ['pedal', 'delay'], leaves: true });
		expect(c.b!.fits.sort()).toEqual(['delay', 'drive', 'reverb', 'tape']);
	});
});

it("the cables are in the instruments' colours (_themes.scss)", () => {
	const scss = Object.values(import.meta.glob('../assets/styles/_themes.scss', { query: '?raw', import: 'default', eager: true }))[0] as string;
	const map = /\$machines: \(([^)]*)\)/.exec(scss)![1];
	const colours = Object.fromEntries([...map.matchAll(/(\w+): (#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
	expect(MACHINE_COLOURS).toEqual(colours);
});
