// src/lib/cables.ts
// What's on the backs of the Full view's four parts, "All cables" (the plan's items 83 and 89), as plain
// data: a plate has rows of bays, a bay has sockets and keys, and cables join the sockets.
// CableBacks.vue draws it, and DrumSequencer's `patch` does what a socket does: always one of the front's
// own switches. docs/cables.md. The rules (the maintainer's note 3 after PR 211):
//   - A key with a lamp turns something on (a pedal, a drum). A cable says where something goes.
//   - The coloured cables are yours to move. The black ones stay: they show the way the sound goes.
//   - The plates stand in the order the sound travels: a tune is written, an instrument plays it, it goes
//     through the pedals and into the mix, and out to the speakers.
//   - Each cable has a length and a hang of its own, whatever else is plugged in.
import { BASS_TILES, type BassTile } from './bassTiles';
import { PULSE_MODES, PULSE_NAMES, type PulseMode } from '../audio/driftPulse';
import type { LfoTarget } from '../audio/lfo';
import { SAND, type Hang } from './cord';
import type { MachineId } from './machines/mix';

export type PartId = 'song' | 'compose' | 'sound' | 'fx';
export type PedalId = 'drive' | 'delay' | 'reverb' | 'tape' | 'pump';

/** What a socket or a key does, and to what: the front's own switches */
export type Act =
    | ['mute' | 'choose' | 'through' | 'past', MachineId]
    | ['pedal', PedalId]
    | ['lfo', LfoTarget]
    | ['wave', BassTile]
    | ['pulse', PulseMode]
    | ['slot', number]
    | ['mode', 'random' | 'arp'];

/** A socket. With `act` it's a button, down while it's `on`, named by `says`, which is true then ("The LFO
    moves Pitch"). `key`: a key with a lamp instead. `why`: what's missing for it to do anything now, so
    it's dimmed, as the front's switch is */
export type Jack = { id: string; name: string; colour?: string; on?: boolean; act?: Act; says?: string; key?: boolean; why?: string };
/** `size`: its share of the row; `px`: a width of its own instead, at the row's right */
export type Bay = { title: string; jacks: Jack[]; size?: number; px?: number };
export type Plate = { id: PartId; name: string; rows: Bay[][] };

/** An end you can take in hand: the sockets it fits, what's said meanwhile, and what pulling it out does
    (nothing: it's always in one of them, so it swings back) */
export type Grip = { fits: string[]; says: string; pull?: Act };
/** Pulled out: where its plug hangs from the socket it's still in, and how it's turned (0: straight down) */
export type Dangle = { x: number; y: number; turn: number };
/** `to` may be 'page': out at the page's side. `link`: a short one between two keys' sides. `out`: pulled
    out, so it hangs from one end. `by`: the instruments whose notes push on the sand in it, `after` ms from
    the note */
export type Cable = {
    id: string; colour: string; from: string; to: string; hang: Hang; width?: number; link?: boolean;
    out?: boolean; dangle?: Dangle; a?: Grip; b?: Grip; by?: MachineId[]; after?: number;
};
/** What the loose plugs of some cables mean, on a paper label: under them, or `beside` one that lies in its bay */
export type Note = { text: string; of: string[]; beside?: boolean };
export type Back = { plates: Plate[]; cables: Cable[]; notes: Note[] };

/** What the backs show: the front's settings */
export type PatchState = {
    machines: { id: MachineId; name: string; fx: boolean; muted: boolean }[];
    chosen: MachineId;
    lfo: LfoTarget;
    lfoOn: boolean;
    /** Something plays the Pulse wave; notes have FM: what the LFO needs to move them */
    pulseInUse: boolean;
    fmInUse: boolean;
    /** What Bass's tiles have lit: a wave, or one that moves (item 105) */
    bassWave: BassTile;
    drums: { name: string; hue: number; muted: boolean }[];
    pulse: PulseMode;
    pedals: Record<PedalId, boolean>;
    mode: 'random' | 'arp';
};

// THE COLOURS START
/** The instruments' colours (_themes.scss's --mc: a test compares them), for a socket's name... */
export const MACHINE_COLOURS: Record<MachineId, string> = { rhythm: '#7cc8ff', bass: '#ffd257', drums: '#ff8f7a', drift: '#6fe0b4' };
/** ...and their cords', in rubber: deeper */
const CORDS: Record<MachineId, string> = { rhythm: '#2f7fc4', bass: '#e0a91f', drums: '#cf4a34', drift: '#2f9a6c' };
const PEDAL_COLOURS: Record<PedalId, string> = { drive: 'var(--pedal-drive)', delay: 'var(--pedal-delay)', reverb: 'var(--pedal-reverb)', tape: 'var(--pedal-tape)', pump: 'var(--pedal-pump)' };
const LFO = 'var(--lfo-mod, #ffc53d)', LFO_CORD = 'var(--cord-lfo)', TUNE = 'hsl(var(--pt-accent) 82% 62%)', TUNE_CORD = 'hsl(var(--pt-accent) 70% 51%)';
/** A cable that stays, and the name of a socket it's in */
const BLACK = '#34313c', PLAIN = '#e4dfd6';
/** The sand in a cable that carries something (item 100), pale in a black one; none in one that's pulled out,
    or that no note goes through */
export const sandIn = (c: Cable) => (c.out || !c.by?.length ? undefined : c.colour === BLACK ? 'rgba(233, 220, 192, .7)' : SAND);
// THE COLOURS END

/** The pedals in the sound's order (docs/engine.md) */
export const PEDAL_ORDER: readonly { id: PedalId; name: string; says: string }[] = [
    { id: 'drive', name: 'Drive', says: 'Overdrive is on' }, { id: 'delay', name: 'Delay', says: 'Delay is on' },
    { id: 'reverb', name: 'Reverb', says: 'Reverb is on' }, { id: 'tape', name: 'Lo-fi', says: 'Lo-fi is on' },
];

/** Pump (item 105) isn't one the sound goes through in its turn: it dips what the instruments play and what
    comes back from the pedals, on each kick. So a key of its own, with no cable */
export const PUMP = { id: 'pump', name: 'Pump', says: 'Pump is on' } as const;

// EACH CABLE'S OWN HANG START: fixed, so none moves when another is switched, and no two alike
const hang = (sag: number, leanA: number, leanB: number): Hang => ({ sagA: sag, sagB: sag, leanA, leanB });
/** An instrument's: into the pedals, next door, or past them into the mix, one plate further */
const INTO: Record<MachineId, [pedals: Hang, mix: Hang]> = {
    rhythm: [hang(120, .1, -.12), hang(208, .07, -.06)],
    bass: [hang(92, -.12, .1), hang(236, .05, -.05)],
    drums: [hang(152, -.08, .1), hang(262, -.04, .05)],
    drift: [hang(176, .06, -.05), hang(284, .03, -.07)],
};
const DANGLE: Record<MachineId | 'tunes' | 'short', Dangle> = {
    rhythm: { x: -10, y: 98, turn: 6 }, bass: { x: 7, y: 116, turn: -4 }, drums: { x: 14, y: 93, turn: 5 }, drift: { x: 31, y: 112, turn: -7 },
    tunes: { x: -22, y: 104, turn: 8 },
    short: { x: 26, y: 36, turn: -72 }, // (over the sockets under it: it lies in the gap between)
};
// EACH CABLE'S OWN HANG END

const tuned = (id: MachineId) => id === 'rhythm' || id === 'bass';
/** Synth, Bass and Drums */
const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

export function allBacks(s: PatchState): Back {
    const each = (prefix: string, more: (m: PatchState['machines'][number]) => Partial<Jack>): Jack[] =>
        s.machines.map((m) => ({ id: `${prefix}-${m.id}`, name: m.name, colour: MACHINE_COLOURS[m.id], ...more(m) }));
    const heard = s.machines.filter((m) => !m.muted), silent = s.machines.filter((m) => m.muted);
    const own = voice(s);
    const pedalKey = (p: { id: PedalId; name: string; says: string }): Jack => ({ id: p.id, name: p.name, colour: PEDAL_COLOURS[p.id], on: s.pedals[p.id], act: ['pedal', p.id], says: p.says, key: true });
    const plates: Plate[] = [
        {
            id: 'compose', name: 'Compose', rows: [
                [{ title: 'It writes a', jacks: [
                    { id: 'notes', name: 'Generate', colour: TUNE, on: true },
                    { id: 'mode-random', name: 'Melody', colour: TUNE, on: s.mode !== 'arp', act: ['mode', 'random'], says: 'It writes a melody' },
                    { id: 'mode-arp', name: 'Arpeggio', colour: TUNE, on: s.mode === 'arp', act: ['mode', 'arp'], says: 'It writes an arpeggio' },
                ] }],
                [{ title: 'Out', px: 88, jacks: [{ id: 'tunes', name: 'Tunes', colour: TUNE, on: tuned(s.chosen) }] }],
            ],
        },
        {
            id: 'sound', name: 'Sound', rows: [
                [own.bay],
                [
                    { title: 'Tunes in', size: 2, jacks: s.machines.filter((m) => tuned(m.id)).map((m) => ({ id: `tunes-${m.id}`, name: m.name, colour: TUNE, on: s.chosen === m.id, act: ['choose', m.id], says: `It writes for ${m.name}` })) },
                    { title: 'Sound out', size: 4, jacks: each('out', (m) => ({ on: !m.muted, act: ['mute', m.id], says: `${m.name} is plugged in` })) },
                ],
            ],
        },
        {
            id: 'fx', name: 'Pedals', rows: [
                [{ title: 'The pedals, in order', size: 4, jacks: PEDAL_ORDER.map(pedalKey) }, { title: 'Kick', size: 1, jacks: [PUMP].map(pedalKey) }],
                // (a socket that's in, clicked, comes out, as any other does)
                [{ title: 'Into the pedals', jacks: [...each('in', (m) => plugged(m, m.fx, ['through', m.id], `${m.name} goes through the pedals`)), { id: 'wet', name: 'Out', colour: PLAIN, on: true }] }],
            ],
        },
        {
            id: 'song', name: 'Song', rows: [
                [{ title: 'Out', px: 100, jacks: [{ id: 'speakers', name: 'Speakers', colour: PLAIN, on: true }] }],
                [{ title: 'Into the mix', jacks: [{ id: 'mix-wet', name: 'Pedals', colour: PLAIN, on: true }, ...each('mix', (m) => plugged(m, !m.fx, ['past', m.id], `${m.name} goes past the pedals`))] }],
            ],
        },
    ];
    const cables: Cable[] = [
        // The black ones: the sound's way out
        { id: 'speakers', colour: BLACK, from: 'speakers', to: 'page', width: 9.5, hang: { sagA: 62, sagB: 10 }, by: heard.map((m) => m.id), after: 420 },
        { id: 'wet', colour: BLACK, from: 'wet', to: 'mix-wet', hang: hang(92, -.1, .12), by: heard.filter((m) => m.fx).map((m) => m.id), after: 300 },
        ...PEDAL_ORDER.slice(1).map((p, i): Cable => ({ id: `link-${p.id}`, colour: BLACK, from: PEDAL_ORDER[i].id, to: p.id, width: 6, link: true, hang: hang(15, 0, 0) })),
        // Yours
        {
            id: 'mode', colour: TUNE_CORD, from: 'notes', to: s.mode === 'arp' ? 'mode-arp' : 'mode-random', hang: hang(58, .1, .12),
            b: { fits: ['mode-random', 'mode-arp'], says: 'Generate writes one of these' },
        },
        {
            id: 'tunes', colour: TUNE_CORD, from: 'tunes', to: `tunes-${tuned(s.chosen) ? s.chosen : 'rhythm'}`, hang: hang(98, -.12, .1),
            out: !tuned(s.chosen), dangle: DANGLE.tunes, b: { fits: ['tunes-rhythm', 'tunes-bass'], says: 'Tunes fit here: the Synth or Bass' }, by: tuned(s.chosen) ? [s.chosen] : [],
        },
        ...(own.cable ? [own.cable] : []),
        ...s.machines.map((m): Cable => ({
            id: `i-${m.id}`, colour: CORDS[m.id], from: `out-${m.id}`, to: `${m.fx ? 'in' : 'mix'}-${m.id}`, hang: INTO[m.id][m.fx ? 0 : 1],
            out: m.muted, dangle: DANGLE[m.id], by: [m.id],
            a: { fits: [`out-${m.id}`], says: `${m.name} comes out here`, pull: ['mute', m.id] },
            b: { fits: [`in-${m.id}`, `mix-${m.id}`], says: `${m.name} fits here: the pedals, or straight to the mix`, pull: ['mute', m.id] },
        })),
    ];
    const notes: Note[] = [...(own.note ? [own.note] : [])];
    if (!tuned(s.chosen)) notes.push({ text: 'Tunes are for the Synth or Bass', of: ['tunes'] });
    if (silent.length) notes.push({ text: silent.length === s.machines.length ? 'All four are unplugged: silent' : `${list(silent.map((m) => m.name))} ${silent.length > 1 ? 'are' : 'is'} unplugged: silent`, of: silent.map((m) => `i-${m.id}`) });
    return { plates, cables, notes };
}

/** An instrument's socket in the pedals or the mix */
const plugged = (m: PatchState['machines'][number], here: boolean, act: Act, says: string): Partial<Jack> => ({ on: here && !m.muted, act: here && !m.muted ? ['mute', m.id] : act, says });

/** The bay of the instrument on the pads, with its cable: what its LFO moves, its wave, its beat; the kit's
    drums are keys */
function voice(s: PatchState): { bay: Bay; cable?: Cable; note?: Note } {
    switch (s.chosen) {
        case 'bass': return {
            bay: { title: 'Bass plays a', jacks: [
                { id: 'wave', name: 'Wave', colour: MACHINE_COLOURS.bass, on: true },
                ...BASS_TILES.map(({ id: w, name }): Jack => ({ id: `wave-${w}`, name, colour: MACHINE_COLOURS.bass, on: s.bassWave === w, act: ['wave', w], says: `Bass plays a ${w}${w === 'saw' || w === 'square' ? ' wave' : ''}` })),
            ] },
            cable: { id: 'wave', colour: CORDS.bass, from: 'wave', to: `wave-${s.bassWave}`, hang: hang(56, -.08, .13), b: { fits: BASS_TILES.map((t) => `wave-${t.id}`), says: 'Bass plays one of these' }, by: ['bass'] },
        };
        // (a drum's name is in its pads' colour)
        case 'drums': return { bay: { title: 'The kit', jacks: s.drums.map((d, k): Jack => ({ id: `drum-${k}`, name: d.name, colour: `hsl(${d.hue} 88% 68%)`, on: !d.muted, act: ['slot', k], says: `${d.name} is on`, key: true })) } };
        case 'drift': {
            const beats = PULSE_MODES.filter((p) => p !== 'off'), on = s.pulse !== 'off', pull: Act = ['pulse', 'off'];
            return {
                bay: { title: 'Drift pulses in', jacks: [
                    { id: 'pulse', name: 'Pulse', colour: MACHINE_COLOURS.drift, on, act: on ? pull : ['pulse', '1/8'], says: 'Pulse is on' },
                    ...beats.map((p): Jack => ({ id: `pulse-${p}`, name: PULSE_NAMES[p], colour: MACHINE_COLOURS.drift, on: s.pulse === p, act: ['pulse', p], says: p === 'duck' ? 'Drift ducks under the kick' : `Drift pulses in ${p}` })),
                ] },
                cable: {
                    id: 'pulse', colour: CORDS.drift, from: 'pulse', to: `pulse-${on ? s.pulse : '1/8'}`, hang: hang(60, .1, -.09), out: !on, dangle: DANGLE.short,
                    a: { fits: ['pulse'], says: 'Pulse comes out here', pull }, b: { fits: beats.map((p) => `pulse-${p}`), says: 'Pulse fits here: a beat, or the kick', pull }, by: ['drift'],
                },
                note: on ? undefined : { text: 'Pulse is off', of: ['pulse'], beside: true },
            };
        }
        default: {
            const missing: Partial<Record<LfoTarget, string | false>> = {
                pwm: !s.pulseInUse && 'Only affects pads playing Pulse. None do right now.', // (the LFO card's words)
                fm: !s.fmInUse && 'Only affects notes while FM is on. It is off now.',
            };
            const target = (id: LfoTarget, name: string, moves = name): Jack => ({ id: `lfo-${id}`, name, colour: LFO, on: s.lfoOn && s.lfo === id, act: ['lfo', id], says: `The LFO moves ${moves}`, why: missing[id] || undefined });
            const targets = [target('pitch', 'Pitch'), target('filter', 'Filter'), target('pwm', 'Pulse', "the pulse's width"), target('amp', 'Level'), target('fm', 'FM')];
            const pull: Act = ['lfo', s.lfo];
            return {
                bay: { title: 'The LFO moves', jacks: [{ id: 'lfo', name: 'LFO', colour: LFO, on: s.lfoOn, act: pull, says: 'The LFO is on' }, ...targets] },
                cable: {
                    id: 'lfo', colour: LFO_CORD, from: 'lfo', to: `lfo-${s.lfo}`, hang: hang(62, .12, -.1), out: !s.lfoOn, dangle: DANGLE.short,
                    a: { fits: ['lfo'], says: 'The LFO comes out here', pull }, b: { fits: targets.map((t) => t.id), says: 'The LFO fits here: what it should move', pull }, by: ['rhythm'],
                },
                note: s.lfoOn ? undefined : { text: 'The LFO is off', of: ['lfo'], beside: true },
            };
        }
    }
}
