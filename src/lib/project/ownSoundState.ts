// src/lib/project/ownSoundState.ts
// A pattern's own pedals and mix (the plan's item 73, src/lib/machines/ownSound.ts) in the app's
// settings. As the lanes are the pattern showing, the pedals' and the mix's settings (the
// Pedals part, the rail's Level, Pedals and FX) are what the pattern showing plays: its own
// while it has them, else the song's. The song's are kept aside (`patterns.songSound`) while a
// pattern with its own shows, and each pattern's own in `patterns.own`, the one showing's as it
// was when another was picked (its settings are the refs). A pattern switch, a pattern's own
// turned on or off, a project opened and File → New go through here.
import { syncedDelaySeconds } from '../delaySync';
import { MACHINE_IDS, type MachineId } from '../machines/mix';
import {
	copyMix, copyPedals, noOwnSounds, ownSoundsFrom, pedalsThatDiffer, type OwnSound, type OwnSounds, type Pedals, type SoundMix,
} from '../machines/ownSound';
import type { ProjectState } from './snapshot';

/** The song's pedals and mix, kept while the pattern showing has its own (either missing: the
 * pattern showing plays the song's, so the settings are the song's) */
export type SongSound = { pedals?: Pedals; mix?: SoundMix };

export type OwnPart = 'pedals' | 'mix';

/** The pedals as the settings have them, in the snapshot's order */
export function readPedals(st: ProjectState): Pedals {
	const { delay: d, drive: v, reverb: r, tape: t, pump: u } = st.fx;
	return {
		delay: {
			enabled: d.enabled.value, sync: d.sync.value, division: d.division.value, time: d.time.value,
			feedback: d.feedback.value, mix: d.mix.value, toneEnabled: d.toneEnabled.value, toneHz: d.toneHz.value,
			toneType: d.toneType.value, pingPong: d.pingPong.value,
		},
		drive: { enabled: v.enabled.value, type: v.type.value, amount: v.amount.value, tone: v.tone.value, mix: v.mix.value, crush: v.crush.value },
		reverb: { enabled: r.enabled.value, mix: r.mix.value, decay: r.decay.value, tone: r.tone.value, reverse: r.reverse.value, swell: r.swell.value },
		tape: { enabled: t.enabled.value, age: t.age.value, wobble: t.wobble.value, mode: t.mode.value, phone: t.phone.value },
		pump: { enabled: u.enabled.value, amount: u.amount.value },
	};
}

/** Pedals into the settings; a synced delay's time the division's at the tempo now */
export function writePedals(st: ProjectState, p: Pedals) {
	const { delay: d, drive: v, reverb: r, tape: t, pump: u } = st.fx;
	d.enabled.value = p.delay.enabled;
	d.sync.value = p.delay.sync;
	d.division.value = p.delay.division;
	d.time.value = p.delay.sync ? syncedDelaySeconds(st.transport.tempo.value, p.delay.division) : p.delay.time;
	d.feedback.value = p.delay.feedback;
	d.mix.value = p.delay.mix;
	d.toneEnabled.value = p.delay.toneEnabled;
	d.toneHz.value = p.delay.toneHz;
	d.toneType.value = p.delay.toneType;
	d.pingPong.value = p.delay.pingPong;
	v.enabled.value = p.drive.enabled;
	v.type.value = p.drive.type;
	v.amount.value = p.drive.amount;
	v.tone.value = p.drive.tone;
	v.mix.value = p.drive.mix;
	v.crush.value = p.drive.crush;
	r.enabled.value = p.reverb.enabled;
	r.mix.value = p.reverb.mix;
	r.decay.value = p.reverb.decay;
	r.tone.value = p.reverb.tone;
	r.reverse.value = p.reverb.reverse;
	r.swell.value = p.reverb.swell;
	t.enabled.value = p.tape.enabled;
	t.age.value = p.tape.age;
	t.wobble.value = p.tape.wobble;
	t.mode.value = p.tape.mode;
	t.phone.value = p.tape.phone;
	u.enabled.value = p.pump.enabled;
	u.amount.value = p.pump.amount;
}

const synthLane = (st: ProjectState) => st.instruments.value.find((i) => i.type === 'synth');

/** The mix as the settings have it: each machine's Level, Pedals and FX */
export function readMix(st: ProjectState): SoundMix {
	const fx = (id: MachineId) => st.mixer.mix.fx[id] !== false;
	return {
		rhythm: { level: synthLane(st)?.channelVolume ?? 0.5, pedals: st.mixer.rhythmPedals.value, fx: fx('rhythm') },
		bass: { level: st.bass.lane.level, pedals: st.bass.lane.pedals, fx: fx('bass') },
		drums: { level: st.drums.level, pedals: st.drums.pedals, fx: fx('drums') },
		drift: { level: st.drift.level, pedals: st.drift.pedals, fx: fx('drift') },
	};
}

/** A mix into the settings */
export function writeMix(st: ProjectState, m: SoundMix) {
	const lane = synthLane(st);
	if (lane) lane.channelVolume = m.rhythm.level;
	st.mixer.rhythmPedals.value = m.rhythm.pedals;
	st.bass.lane.level = m.bass.level;
	st.bass.lane.pedals = m.bass.pedals;
	st.drums.level = m.drums.level;
	st.drums.pedals = m.drums.pedals;
	st.drift.level = m.drift.level;
	st.drift.pedals = m.drift.pedals;
	for (const id of MACHINE_IDS) st.mixer.mix.fx[id] = m[id].fx;
}

const has = (o: OwnSound | null | undefined, part: OwnPart) => !!o?.[part];
const copyOwn = (o: OwnSound): OwnSound => ({ ...(o.pedals ? { pedals: copyPedals(o.pedals) } : {}), ...(o.mix ? { mix: copyMix(o.mix) } : {}) });
const putAside = (st: ProjectState, slot: number, o: OwnSound | null) => {
	if (o || st.patterns.ownAside.value[slot]) st.patterns.ownAside.value = st.patterns.ownAside.value.map((x, i) => (i === slot ? o : x));
};

/** Whether the pattern showing has pedals (or a mix) of its own */
export function showsOwn(st: ProjectState, part: OwnPart): boolean {
	return has(st.patterns.own.value[st.patterns.current.value], part);
}

/** The song's pedals: kept aside while the pattern showing has its own, else the settings */
export function songPedals(st: ProjectState): Pedals {
	return showsOwn(st, 'pedals') && st.patterns.songSound.pedals ? copyPedals(st.patterns.songSound.pedals) : readPedals(st);
}

/** The song's mix: kept aside while the pattern showing has its own, else the settings */
export function songMix(st: ProjectState): SoundMix {
	return showsOwn(st, 'mix') && st.patterns.songSound.mix ? copyMix(st.patterns.songSound.mix) : readMix(st);
}

/** Each pattern's own, the one showing's from the settings */
export function ownNow(st: ProjectState): OwnSounds {
	const cur = st.patterns.current.value;
	return st.patterns.own.value.map((o, i) => {
		if (!o || i !== cur) return o;
		return { ...(o.pedals ? { pedals: readPedals(st) } : {}), ...(o.mix ? { mix: readMix(st) } : {}) };
	});
}

/** What a pattern plays: its own pedals and mix, else the song's; a synced delay's time at the
 * tempo now */
export function patternSound(st: ProjectState, slot: number): { pedals: Pedals; mix: SoundMix } {
	const cur = st.patterns.current.value;
	const own = st.patterns.own.value[slot];
	const pedals = slot === cur && own?.pedals ? readPedals(st) : own?.pedals ? copyPedals(own.pedals) : songPedals(st);
	const mix = slot === cur && own?.mix ? readMix(st) : own?.mix ? copyMix(own.mix) : songMix(st);
	if (pedals.delay.sync) pedals.delay.time = syncedDelaySeconds(st.transport.tempo.value, pedals.delay.division);
	return { pedals, mix };
}

// One part of a pattern switch: the pattern leaving keeps the settings as its own (if it has
// its own), and the one coming shows its own or the song's
function swapPart(st: ProjectState, own: OwnSounds, from: number, to: number, part: OwnPart) {
	const read = part === 'pedals' ? () => readPedals(st) : () => readMix(st);
	const write = part === 'pedals' ? (x: any) => writePedals(st, x) : (x: any) => writeMix(st, x);
	const copy = part === 'pedals' ? (x: any) => copyPedals(x) : (x: any) => copyMix(x);
	const song = st.patterns.songSound;
	const fromOwn = has(own[from], part), toOwn = has(own[to], part);
	if (fromOwn) own[from] = { ...own[from], [part]: read() };
	if (!fromOwn && !toOwn) return;
	const songNow = fromOwn ? song[part] ?? read() : read();
	if (toOwn) {
		song[part] = copy(songNow) as any;
		write(copy(own[to]![part]));
	} else {
		write(copy(songNow));
		delete song[part];
	}
}

/** The pattern showing changes from `from` to `to` (before `patterns.current` does): the
 * settings become the pedals and mix `to` plays */
export function swapOwnSound(st: ProjectState, from: number, to: number) {
	if (from === to) return;
	const own = [...st.patterns.own.value];
	if (!own[from] && !own[to]) return;
	swapPart(st, own, from, to, 'pedals');
	swapPart(st, own, from, to, 'mix');
	st.patterns.own.value = own;
}

/** Copy or Evolve (the pattern showing `from` into `to`): `to` gets `from`'s own pedals and mix
 * (none: the song's), so it sounds the same. The settings are unchanged: they're `from`'s. */
export function copyOwnSound(st: ProjectState, from: number, to: number) {
	if (from === to) return;
	const own = ownNow(st);
	const o = own[from];
	own[to] = o ? copyOwn(o) : null;
	st.patterns.own.value = own;
	const aside = st.patterns.ownAside.value[from];
	putAside(st, to, aside ? copyOwn(aside) : null);
}

/** The pattern showing's own pedals (or mix) on: it starts as the song's, so nothing changes
 * until they're turned; off: it plays the song's again */
export function setOwn(st: ProjectState, part: OwnPart, on: boolean) {
	const cur = st.patterns.current.value;
	const own = [...st.patterns.own.value];
	if (has(own[cur], part) === on) return;
	const song = st.patterns.songSound;
	if (on) {
		const now = part === 'pedals' ? readPedals(st) : readMix(st);
		song[part] = now as any;
		own[cur] = { ...own[cur], [part]: part === 'pedals' ? copyPedals(now as Pedals) : copyMix(now as SoundMix) };
	} else {
		const back = song[part];
		if (back) part === 'pedals' ? writePedals(st, back as Pedals) : writeMix(st, back as SoundMix);
		delete song[part];
		const rest = { ...own[cur] };
		delete rest[part];
		own[cur] = rest.pedals || rest.mix ? rest : null;
	}
	st.patterns.own.value = own;
}

/** SONG'S | JUST B (item 102), for the pattern showing. The song's: its own are put aside
 * (`patterns.ownAside`; not when they're as the song's), for when it's Just B again. Until then
 * they were gone, so the two couldn't be told apart by switching back and forth. */
export function chooseOwn(st: ProjectState, on: boolean) {
	const cur = st.patterns.current.value, aside = st.patterns.ownAside.value[cur];
	if (on) {
		if (aside) putOwnSound(st, cur, aside);
		else { setOwn(st, 'pedals', true); setOwn(st, 'mix', true); }
		return;
	}
	const own = ownNow(st)[cur];
	setOwn(st, 'pedals', false);
	setOwn(st, 'mix', false);
	const same = !own || (!own.pedals || !pedalsThatDiffer(own.pedals, readPedals(st)).length) && (!own.mix || JSON.stringify(own.mix) === JSON.stringify(readMix(st)));
	putAside(st, cur, same ? null : own);
}

/** Every pattern plays the song's again: the settings back to the song's, none kept */
export function clearOwnSounds(st: ProjectState) {
	const song = st.patterns.songSound;
	if (showsOwn(st, 'pedals') && song.pedals) writePedals(st, song.pedals);
	if (showsOwn(st, 'mix') && song.mix) writeMix(st, song.mix);
	delete song.pedals;
	delete song.mix;
	st.patterns.own.value = noOwnSounds();
	st.patterns.ownAside.value = noOwnSounds();
}

/** A project's saved `patterns.own`, once the rest is loaded (the settings the song's): each
 * pattern's own, read onto the song's, and the pattern showing's into the settings */
export function loadOwnSounds(st: ProjectState, saved: unknown, aside?: unknown) {
	const pedals = readPedals(st), mix = readMix(st);
	const own = ownSoundsFrom(saved, pedals, mix, st.transport.tempo.value);
	const song = st.patterns.songSound;
	delete song.pedals;
	delete song.mix;
	const o = own[st.patterns.current.value];
	if (o?.pedals) {
		song.pedals = pedals;
		writePedals(st, copyPedals(o.pedals));
	}
	if (o?.mix) {
		song.mix = mix;
		writeMix(st, copyMix(o.mix));
	}
	st.patterns.own.value = own;
	st.patterns.ownAside.value = ownSoundsFrom(aside, pedals, mix, st.transport.tempo.value).map((x, i) => (own[i] ? null : x));
}

/** A pattern's own, set from outside (Roll a song): `sound` null for the song's. The pattern
 * showing's goes into the settings. */
export function putOwnSound(st: ProjectState, slot: number, sound: OwnSound | null) {
	const cur = st.patterns.current.value;
	putAside(st, slot, null);
	if (slot === cur) {
		setOwn(st, 'pedals', false);
		setOwn(st, 'mix', false);
		if (sound?.pedals) { setOwn(st, 'pedals', true); writePedals(st, copyPedals(sound.pedals)); }
		if (sound?.mix) { setOwn(st, 'mix', true); writeMix(st, copyMix(sound.mix)); }
		return;
	}
	const own = [...st.patterns.own.value];
	own[slot] = sound && (sound.pedals || sound.mix) ? copyOwn(sound) : null;
	st.patterns.own.value = own;
}

/** The snapshot's mix fields set to the song's (`m`), where buildSnapshot wrote the settings
 * (the pattern showing's own) */
export function songMixIntoSnapshot(snap: any, m: SoundMix) {
	const lane = (snap.instruments as any[] | undefined)?.find((i) => i.type === 'synth');
	if (lane) lane.channelVolume = m.rhythm.level;
	snap.mixer.rhythm.pedals = m.rhythm.pedals;
	snap.bass.level = m.bass.level;
	snap.bass.pedals = m.bass.pedals;
	snap.drums.level = m.drums.level;
	snap.drums.pedals = m.drums.pedals;
	snap.drift.level = m.drift.level;
	snap.drift.pedals = m.drift.pedals;
	for (const id of MACHINE_IDS) snap.mixer.fx[id] = m[id].fx;
}
