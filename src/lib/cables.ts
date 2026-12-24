// src/lib/cables.ts
// What's on the backs of the Full view's four parts (the plan's item 83), as plain data. A plate has
// rows of bays, a bay has sockets, and cables join the sockets. A cable stands for a switch the front
// has, along the sound's real way (docs/engine.md): plugged in is on, pulled out is off. A few only
// show the sound's way, and can't be moved. CableBacks.vue draws it, and DrumSequencer's `patch` does
// what a socket does. docs/cables.md.
//   partBack(): one part's own back, the page's width. Sound's is the inside of the instrument on the
//     pads, as a small modular synth.
//   allBacks(): the four at once, smaller, with the cables between them: Compose's tunes to the Synth
//     or Bass, each instrument into the pedals, or past them into the mix, the pedals' way back, and
//     the speakers'.
import type { BassWave } from '../audio/bass';
import { PULSE_MODES, PULSE_NAMES, type PulseMode } from '../audio/driftPulse';
import type { LfoTarget } from '../audio/lfo';
import { AMBIENT_NAMES, AMBIENT_SOUNDS, type AmbientSound } from './machines/ambience';
import type { MachineId } from './machines/mix';
import { ROOTS, type KeyRoot } from './melody/theory';

export type PartId = 'song' | 'compose' | 'sound' | 'fx';
/** Which backs show: none, the open part's, or all four */
export type CablesView = 'off' | 'part' | 'all';
export type PedalId = 'drive' | 'delay' | 'reverb' | 'tape';

/** What a socket does, and to what: the front's own switches */
export type Act =
    | ['mute' | 'choose' | 'through' | 'past', MachineId]
    | ['pedal', PedalId]
    | ['lfo', LfoTarget]
    | ['wave', BassWave]
    | ['pulse', PulseMode]
    | ['snap' | 'slot', number]
    | ['ambient', AmbientSound]
    | ['mode', 'random' | 'arp']
    | ['range', 'mid' | 'wide']
    | ['key', KeyRoot]
    | ['fm' | 'unison' | 'noise' | 'chain' | 'chop' | 'master'];

/** A socket. With `act` it's a button, down while it's `on`, named by `says`, which is true then
    ("The LFO moves Pitch"). `also`: another socket is the same switch, so this one is for the mouse
    only. `pair`: two holes, a short cord between them while it's on. `ends`: two holes with a word
    each, a pedal's In and Out. A second hole's id is the socket's with -b. `waits`: at the next bar.
    `why`: what's missing for it to do anything now, so it's dimmed, as the front's switch is */
export type Jack = { id: string; name: string; colour?: string; on?: boolean; act?: Act; says?: string; also?: boolean; pair?: boolean; ends?: [string, string]; waits?: boolean; why?: string };
/** `size`: its share of the row; `px`: a width of its own instead, at the row's right. A pedal's is its colour (`tone`), its light on while `lit` */
export type Bay = { title: string; jacks: Jack[]; size?: number; px?: number; tone?: string; lit?: boolean };
/** `corner`: a bay down in the plate's corner */
export type Plate = { id: PartId; name: string; rows: Bay[][]; corner?: Bay };
/** An end you can take in hand: the holes it fits, and what pulling it out does (nothing: it goes back
    in). `leaves`: put in another hole, it pulls it out of its own too (a pedal's: that one goes off) */
export type Grip = { fits: string[]; pull?: Act; leaves?: boolean };
/** `to` may be 'page': out at the page's side. `out`: pulled out, so it hangs from one end. `by`: the
    instruments whose notes run along it as lights, `after` ms from the note. `hang`: how far it sags */
export type Cable = { id: string; colour: string; from: string; to: string; out?: boolean; a?: Grip; b?: Grip; by?: MachineId[]; after?: number; width?: number; hang?: number };
export type Back = { plates: Plate[]; cables: Cable[] };

/** What the backs show: the front's settings */
export type PatchState = {
    machines: { id: MachineId; name: string; fx: boolean; muted: boolean }[];
    chosen: MachineId;
    /** The pattern showing: A */
    slot: string;
    lfo: LfoTarget;
    lfoOn: boolean;
    /** Something plays the Pulse wave; notes have FM: what the LFO needs to move them */
    pulseInUse: boolean;
    fmInUse: boolean;
    fm: boolean;
    unison: boolean;
    noise: boolean;
    bassWave: BassWave;
    drums: { name: string; hue: number; muted: boolean; snap: boolean }[];
    pulse: PulseMode;
    pedals: Record<PedalId, boolean>;
    chain: boolean;
    /** A cell of the chain is filled: without one it can't be on */
    chainUsable: boolean;
    chop: boolean;
    master: boolean;
    ambience: readonly AmbientSound[];
    mode: 'random' | 'arp';
    wide: boolean;
    key: KeyRoot;
    /** The key picked waits for the next bar */
    keyWaits: boolean;
};

const PART_NAMES: Record<PartId, string> = { song: 'Song', compose: 'Compose', sound: 'Sound', fx: 'Pedals' };
/** The instruments' colours (_themes.scss's --mc: a test compares them), and the pedals' */
export const MACHINE_COLOURS: Record<MachineId, string> = { rhythm: '#7cc8ff', bass: '#ffd257', drums: '#ff8f7a', drift: '#6fe0b4' };
const PEDAL_COLOURS: Record<PedalId, string> = { drive: '#ecc561', delay: '#f2857c', reverb: '#b9a2e4', tape: '#6cc9bd' };
const PEDAL_NAMES: Record<PedalId, string> = { drive: 'Overdrive', delay: 'Delay', reverb: 'Reverb', tape: 'Lo-fi' };
const LED = 'var(--hw-led)', LFO = 'var(--lfo-mod, #ffc53d)', TUNE = 'hsl(var(--pt-accent) 82% 62%)';
const WET = '#d9c8ff', SKY = '#9fd4e8', FM = '#8f9bff', UNISON = '#e58bff', NOISE = '#f0efe9', SPEAKER = '#4a4658';

/** The pedals in the sound's order (docs/engine.md): the delay and the reverb side by side, both fed by the overdrive */
export const PEDAL_STAGES: readonly PedalId[][] = [['drive'], ['delay', 'reverb'], ['tape']];
type Stop = PedalId | 'send' | 'mix';
/** The pedals' cables: from the send to each pedal that's on in the first stage with any, from those
    to the next stage's, and at last into the mix. A pedal that's off is passed by */
export function pedalCables(on: Record<PedalId, boolean>): [from: Stop, to: Stop][] {
    const stages: Stop[][] = [['send'], ...PEDAL_STAGES.map((s) => s.filter((p) => on[p])), ['mix']].filter((s) => s.length) as Stop[][];
    return stages.slice(1).flatMap((next, i) => stages[i].flatMap((from) => next.map((to): [Stop, Stop] => [from, to])));
}
/** How far into the pedals each is, for its light */
const STAGE_MS = 150;

// SHARED BY BOTH START
const tuned = (id: MachineId) => id === 'rhythm' || id === 'bass';
/** A drum's cable is in its pads' colour */
const drumColour = (d: { hue: number }) => `hsl(${d.hue} 88% 68%)`;

function parts(s: PatchState) {
    const each = (prefix: string, more: (m: PatchState['machines'][number]) => Partial<Jack>): Jack[] =>
        s.machines.map((m) => ({ id: `${prefix}-${m.id}`, name: m.name, colour: MACHINE_COLOURS[m.id], ...more(m) }));
    const missing: Partial<Record<LfoTarget, string | false>> = {
        pwm: !s.pulseInUse && 'Only affects pads playing Pulse. None do right now.', // (the LFO card's words)
        fm: !s.fmInUse && 'Only affects notes while FM is on. It is off now.',
    };
    const target = (id: LfoTarget, name: string, moves = name): Jack => ({ id: `lfo-${id}`, name, colour: LFO, on: s.lfoOn && s.lfo === id, act: ['lfo', id], says: `The LFO moves ${moves}`, why: missing[id] || undefined });
    const targets = [target('pitch', 'Pitch'), target('filter', 'Filter'), target('pwm', 'Pulse', "the pulse's width"), target('amp', 'Level'), target('fm', 'FM')];
    const pulses = PULSE_MODES.filter((p) => p !== 'off').map((p): Jack => ({ id: `pulse-${p}`, name: PULSE_NAMES[p], colour: MACHINE_COLOURS.drift, on: s.pulse === p, act: ['pulse', p], says: p === 'duck' ? 'Drift ducks under the kick' : `Drift pulses in ${p}` }));
    const waves = (['saw', 'square'] as const).map((w): Jack => ({ id: `wave-${w}`, name: w === 'saw' ? 'Saw' : 'Square', colour: MACHINE_COLOURS.bass, on: s.bassWave === w, act: ['wave', w], says: `Bass plays a ${w} wave` }));
    const pair = (id: string, name: string, on: boolean, colour: string, act: Act, says = `${name} is on`): Jack => ({ id, name, on, colour, act, says, pair: true });
    const tunes = s.machines.filter((m) => tuned(m.id)).map((m): Jack => ({ id: `tunes-${m.id}`, name: m.name, colour: TUNE, on: s.chosen === m.id, act: ['choose', m.id], says: `It writes for ${m.name}` }));
    const heard = s.machines.filter((m) => !m.muted);
    return {
        each, targets, target, pulses, waves, pair, tunes, heard,
        wet: heard.filter((m) => m.fx).map((m) => m.id),
        /** The song's switch (Chain in the code), Chop and Master */
        song: [s.chainUsable ? pair('chain', 'Song', s.chain, LED, ['chain']) : { id: 'chain', name: 'Song', pair: true, why: 'Song (fill a cell first)' }, pair('chop', 'Chop', s.chop, LED, ['chop']), pair('master', 'Master', s.master, LED, ['master'])],
        mode: [
            { id: 'notes', name: 'Generate', colour: TUNE, on: true },
            { id: 'mode-random', name: 'Melody', colour: TUNE, on: s.mode !== 'arp', act: ['mode', 'random'], says: 'It writes a melody' },
            { id: 'mode-arp', name: 'Arpeggio', colour: TUNE, on: s.mode === 'arp', act: ['mode', 'arp'], says: 'It writes an arpeggio' },
        ] as Jack[],
        muting: (m: PatchState['machines'][number]): Partial<Jack> => ({ on: !m.muted, act: ['mute', m.id], says: `${m.name} is plugged in` }),
        through: (m: PatchState['machines'][number]): Partial<Jack> => ({ on: m.fx && !m.muted, act: ['through', m.id], says: `${m.name} goes through the pedals` }),
        past: (m: PatchState['machines'][number]): Partial<Jack> => ({ on: !m.fx && !m.muted, act: ['past', m.id], says: `${m.name} goes past the pedals` }),
        /** The short cords of the pairs that are on */
        short: (bays: Bay[], hang: number): Cable[] => bays.flatMap((b) => b.jacks).filter((j) => j.pair && j.on).map((j) => ({
            id: `p-${j.id}`, colour: j.colour!, from: j.id, to: `${j.id}-b`, width: 7, hang, a: { fits: [j.id], pull: j.act }, b: { fits: [`${j.id}-b`], pull: j.act },
        })),
        lfoCable: { id: 'lfo', colour: LFO, from: 'lfo', to: `lfo-${s.lfo}`, out: !s.lfoOn, a: { fits: ['lfo'], pull: ['lfo', s.lfo] }, b: { fits: targets.map((t) => t.id), pull: ['lfo', s.lfo] }, by: ['rhythm'] } as Cable,
        pulseCable: { id: 'pulse', colour: LED, from: 'pulse', to: `pulse-${s.pulse === 'off' ? '1/8' : s.pulse}`, out: s.pulse === 'off', a: { fits: ['pulse'], pull: ['pulse', 'off'] }, b: { fits: pulses.map((p) => p.id), pull: ['pulse', 'off'] } } as Cable,
        modeCable: { id: 'mode', colour: TUNE, from: 'notes', to: s.mode === 'arp' ? 'mode-arp' : 'mode-random', b: { fits: ['mode-random', 'mode-arp'] } } as Cable,
        tunesCable: { id: 'tunes', colour: TUNE, from: 'tunes', to: `tunes-${tuned(s.chosen) ? s.chosen : 'rhythm'}`, out: !tuned(s.chosen), b: { fits: tunes.map((t) => t.id) }, by: tuned(s.chosen) ? [s.chosen] : [] } as Cable,
        /** An instrument's own cable, from where it goes to where it comes out; pulled out at either end, it's muted */
        own: (m: PatchState['machines'][number], from: string, to: string, fits: string[]): Cable => ({
            id: `i-${m.id}`, colour: MACHINE_COLOURS[m.id], from, to, out: m.muted, a: { fits, pull: ['mute', m.id] }, b: { fits: [to], pull: ['mute', m.id] }, by: [m.id],
        }),
    };
}
// SHARED BY BOTH END

// ALL FOUR AT ONCE START
export function allBacks(s: PatchState): Back {
    const p = parts(s), SMALL = 34, WIDE = 56;
    const voice: Record<MachineId, { bay: Bay; cable?: Cable }> = {
        rhythm: { bay: { title: 'The LFO moves', jacks: [{ id: 'lfo', name: 'LFO', colour: LFO, on: s.lfoOn, act: ['lfo', s.lfo], says: 'The LFO is on' }, ...p.targets] }, cable: s.lfoOn ? p.lfoCable : undefined },
        bass: { bay: { title: 'Bass plays a', jacks: [{ id: 'wave', name: 'Wave', colour: MACHINE_COLOURS.bass, on: true }, ...p.waves] }, cable: { id: 'wave', colour: MACHINE_COLOURS.bass, from: 'wave', to: `wave-${s.bassWave}`, b: { fits: p.waves.map((w) => w.id) }, by: ['bass'] } },
        drums: { bay: { title: 'Snap: a harder hit', jacks: s.drums.map((d, k) => p.pair(`snap-${k}`, d.name, d.snap, drumColour(d), ['snap', k], `Snap is on for ${d.name}`)) } },
        drift: { bay: { title: 'Drift pulses in', jacks: [{ id: 'pulse', name: 'Pulse', colour: MACHINE_COLOURS.drift, on: s.pulse !== 'off', act: ['pulse', s.pulse === 'off' ? '1/8' : 'off'], says: 'Pulse is on' }, ...p.pulses] }, cable: s.pulse !== 'off' ? p.pulseCable : undefined },
    };
    const own = voice[s.chosen];
    const plates: Plate[] = [
        {
            id: 'song', name: PART_NAMES.song, corner: { title: 'Out', jacks: [{ id: 'speakers', name: 'Speakers' }] },
            rows: [[{ title: 'Plugged in is on', jacks: p.song }], [{ title: 'Into the mix', jacks: [{ id: 'mix-wet', name: 'Pedals', colour: WET, on: true }, ...p.each('mix', p.past)] }]],
        },
        { id: 'compose', name: PART_NAMES.compose, rows: [[{ title: 'It writes a', jacks: p.mode }], [{ title: 'Out', px: 88, jacks: [{ id: 'tunes', name: 'Tunes', colour: TUNE, on: tuned(s.chosen) }] }]] },
        { id: 'sound', name: PART_NAMES.sound, rows: [[own.bay], [{ title: 'Tunes in', size: 2, jacks: p.tunes }, { title: 'Sound out', size: 4, jacks: p.each('out', p.muting) }]] },
        {
            id: 'fx', name: PART_NAMES.fx, rows: [
                [{ title: 'Plugged in is on', jacks: PEDAL_STAGES.flat().map((id) => p.pair(id, id === 'drive' ? 'Drive' : PEDAL_NAMES[id], s.pedals[id], PEDAL_COLOURS[id], ['pedal', id], `${PEDAL_NAMES[id]} is on`)) }],
                [{ title: 'Into the pedals', jacks: [...p.each('in', p.through), { id: 'wet', name: 'Out', colour: WET, on: true }] }],
            ],
        },
    ];
    return {
        plates,
        cables: [
            ...plates.flatMap((plate) => p.short(plate.rows[0], SMALL)),
            { ...p.modeCable, hang: WIDE },
            p.tunesCable,
            ...(own.cable ? [{ ...own.cable, hang: WIDE }] : []),
            { id: 'out', colour: SPEAKER, from: 'speakers', to: 'page', width: 11, by: p.heard.map((m) => m.id), after: 420 },
            { id: 'wet', colour: WET, from: 'wet', to: 'mix-wet', by: p.wet, after: 300 },
            ...s.machines.map((m) => p.own(m, `${m.fx ? 'in' : 'mix'}-${m.id}`, `out-${m.id}`, [`in-${m.id}`, `mix-${m.id}`])),
        ],
    };
}
// ALL FOUR AT ONCE END

// A PART'S OWN BACK START
export function partBack(part: PartId, s: PatchState): Back {
    const back = { song: songBack, compose: composeBack, sound: soundBack, fx: pedalsBack }[part](s);
    // (each back's cables have names of its own, so another back's never fly over to it)
    const whose = part === 'sound' ? s.chosen : part;
    return { plates: [{ id: part, name: PART_NAMES[part], rows: [back.bays] }], cables: back.cables.map((c) => ({ ...c, id: `${whose}:${c.id}` })) };
}
type One = { bays: Bay[]; cables: Cable[] };
const SHORT = 44;

function songBack(s: PatchState): One {
    const p = parts(s);
    const sky: Bay = { title: `Ambience in ${s.slot}`, size: 6.2, jacks: AMBIENT_SOUNDS.map((a) => p.pair(`sky-${a}`, AMBIENT_NAMES[a], s.ambience.includes(a), SKY, ['ambient', a], `${AMBIENT_NAMES[a]} is on in ${s.slot}`)) };
    const song: Bay = { title: 'Plugged in is on', size: 3.6, jacks: p.song };
    return {
        bays: [
            { title: 'Instruments', size: 4.2, jacks: p.each('so', p.muting) },
            { title: 'Into the mix', size: 4.2, jacks: p.each('mi', (m) => ({ on: !m.muted, act: ['mute', m.id], also: true })) },
            sky, song,
            { title: 'Out', size: 1.3, jacks: [{ id: 'speakers', name: 'Speakers' }] },
        ],
        cables: [
            ...p.short([sky, song], SHORT),
            ...s.machines.map((m) => p.own(m, `mi-${m.id}`, `so-${m.id}`, [`mi-${m.id}`])),
            { id: 'out', colour: SPEAKER, from: 'speakers', to: 'page', width: 13, by: p.heard.map((m) => m.id), after: 300 },
        ],
    };
}

function composeBack(s: PatchState): One {
    const p = parts(s);
    const range = s.wide ? 'range-wide' : 'range-mid';
    return {
        bays: [
            { title: 'The key', size: 12.4, jacks: [{ id: 'key', name: 'Key', colour: LED, on: true }, ...ROOTS.map((n): Jack => ({ id: `key-${n}`, name: n, colour: LED, on: s.key === n, waits: s.key === n && s.keyWaits, act: ['key', n], says: `The key is ${n}` }))] },
            { title: 'It writes a', size: 4.6, jacks: p.mode },
            { title: 'Range', size: 3.2, jacks: [
                { id: 'range', name: 'Notes', colour: TUNE, on: true },
                { id: 'range-mid', name: 'Narrow', colour: TUNE, on: !s.wide, act: ['range', 'mid'], says: 'The notes keep close together' },
                { id: 'range-wide', name: 'Wide', colour: TUNE, on: s.wide, act: ['range', 'wide'], says: 'The notes spread wide' },
            ] },
            { title: 'It writes for', size: 3.2, jacks: [{ id: 'tunes', name: 'Tunes', colour: TUNE, on: tuned(s.chosen) }, ...p.tunes] },
        ],
        cables: [
            { id: 'key', colour: LED, from: 'key', to: `key-${s.key}`, b: { fits: ROOTS.map((n) => `key-${n}`) }, by: p.heard.filter((m) => m.id !== 'drums').map((m) => m.id) },
            p.modeCable,
            { id: 'range', colour: TUNE, from: 'range', to: range, b: { fits: ['range-mid', 'range-wide'] } },
            p.tunesCable,
        ],
    };
}

function pedalsBack(s: PatchState): One {
    const p = parts(s), order = PEDAL_STAGES.flat();
    const isPedal = (id: Stop): id is PedalId => id !== 'send' && id !== 'mix';
    const stage = (id: Stop) => (isPedal(id) ? 1 + PEDAL_STAGES.findIndex((g) => g.includes(id)) : 0);
    return {
        bays: [
            { title: 'Instruments', size: 4.2, jacks: p.each('po', p.muting) },
            { title: 'Through the pedals', size: 5.2, jacks: [...p.each('pi', p.through), { id: 'send', name: 'Send', colour: WET, on: true }] },
            ...order.map((id): Bay => ({ title: PEDAL_NAMES[id], size: 2.2, tone: PEDAL_COLOURS[id], lit: s.pedals[id], jacks: [{ id, name: PEDAL_NAMES[id], colour: PEDAL_COLOURS[id], on: s.pedals[id], act: ['pedal', id], says: `${PEDAL_NAMES[id]} is on`, ends: ['In', 'Out'] }] })),
            { title: 'Into the mix', size: 5.2, jacks: [{ id: 'mix', name: 'Pedals', colour: WET, on: true }, ...p.each('pp', p.past)] },
        ],
        cables: [
            ...s.machines.map((m) => p.own(m, `${m.fx ? 'pi' : 'pp'}-${m.id}`, `po-${m.id}`, [`pi-${m.id}`, `pp-${m.id}`])),
            // Out of a pedal at either end, that pedal's off; put in another's In, that one's on instead
            ...pedalCables(s.pedals).map(([from, to]): Cable => ({
                id: `c-${from}-${to}`, colour: isPedal(from) ? PEDAL_COLOURS[from] : WET, from: isPedal(from) ? `${from}-b` : from, to,
                a: isPedal(from) ? { fits: [`${from}-b`], pull: ['pedal', from] } : undefined,
                b: isPedal(to) ? { fits: [to, ...order.filter((q) => !s.pedals[q])], pull: ['pedal', to], leaves: true } : undefined,
                by: p.wet, after: STAGE_MS * (1 + stage(from)),
            })),
        ],
    };
}

/** The inside of the instrument on the pads */
function soundBack(s: PatchState): One {
    const p = parts(s), colour = MACHINE_COLOURS[s.chosen];
    /** The sound's own way through it: only to look at */
    const line = (id: string, from: string, to: string, after = 0): Cable => ({ id, from, to, colour, by: [s.chosen], after });
    const box = (id: string, title: string, size: number, more: Jack[] = []): Bay => ({ title, size, jacks: [{ id: `${id}-in`, name: 'In' }, ...more, { id: `${id}-out`, name: 'Out' }] });
    const end: Bay = { title: { rhythm: 'Synth', bass: 'Bass', drums: 'Drums', drift: 'Drift' }[s.chosen], size: 1.4, jacks: [{ id: 'end', name: 'Out', colour, on: true }] };

    if (s.chosen === 'bass') return {
        bays: [
            { title: 'Waves', size: 2.4, jacks: p.waves },
            { title: 'Sub', size: 1.3, jacks: [{ id: 'sub', name: 'Out' }] },
            { title: 'Filter', size: 3.4, jacks: [{ id: 'filter-in', name: 'Wave' }, { id: 'filter-sub', name: 'Sub' }, { id: 'filter-out', name: 'Out' }] },
            box('env', 'Envelope', 2.4), end,
        ],
        cables: [{ ...line('wave', 'filter-in', `wave-${s.bassWave}`), b: { fits: p.waves.map((w) => w.id) } }, line('sub', 'sub', 'filter-sub'), line('filter', 'filter-out', 'env-in', 150), line('env', 'env-out', 'end', 300)],
    };

    if (s.chosen === 'drums') {
        const slots = s.drums.map((d, k): Bay => ({ title: d.name, size: 2.5, jacks: [
            p.pair(`snap-${k}`, 'Snap', d.snap, LED, ['snap', k], `Snap is on for ${d.name}`),
            { id: `hit-${k}`, name: 'Out', colour: drumColour(d), on: !d.muted, act: ['slot', k], says: `${d.name} is plugged in` },
        ] }));
        return {
            bays: [...slots, { title: 'Into the kit', size: 4.4, jacks: s.drums.map((d, k) => ({ id: `kit-${k}`, name: d.name, colour: drumColour(d), on: !d.muted, act: ['slot', k], also: true })) }],
            cables: [...p.short(slots, SHORT), ...s.drums.map((d, k): Cable => ({ ...line(`hit-${k}`, `kit-${k}`, `hit-${k}`), colour: drumColour(d), out: d.muted, a: { fits: [`kit-${k}`], pull: ['slot', k] }, b: { fits: [`hit-${k}`], pull: ['slot', k] } }))],
        };
    }

    if (s.chosen === 'drift') return {
        bays: [
            { title: 'Swarm', size: 1.3, jacks: [{ id: 'swarm', name: 'Out' }] },
            box('filter', 'Filter', 2.4),
            box('pulsed', 'Pulse', 7.4, [{ id: 'pulse', name: 'Beat', colour: LED, on: s.pulse !== 'off', act: ['pulse', s.pulse === 'off' ? '1/8' : 'off'], says: 'Pulse is on' }, ...p.pulses]), end,
        ],
        cables: [line('swarm', 'swarm', 'filter-in'), line('filter', 'filter-out', 'pulsed-in', 150), p.pulseCable, line('pulsed', 'pulsed-out', 'end', 300)],
    };

    /** A cord that's a switch: in at both ends, or hanging from its own box */
    const plug = (id: string, to: string, on: boolean, its: string, act: Act): Cable => ({ id, colour: its, from: id, to, out: !on, a: { fits: [id], pull: act }, b: { fits: [to], pull: act }, by: ['rhythm'] });
    const source = (id: string, name: string, on: boolean, its: string, act: Act): Jack => ({ id, name: 'Out', colour: its, on, act, says: `${name} is on` });
    const into = (id: string, name: string, on: boolean, its: string, act: Act): Jack => ({ id, name, colour: its, on, act, also: true });
    return {
        bays: [
            { title: 'LFO', size: 1.3, jacks: [source('lfo', 'The LFO', s.lfoOn, LFO, ['lfo', s.lfo])] },
            { title: 'FM', size: 2.4, jacks: [p.target('fm', 'Amount', "FM's amount"), source('fm', 'FM', s.fm, FM, ['fm'])] },
            { title: 'Unison', size: 1.3, jacks: [source('unison', 'Unison', s.unison, UNISON, ['unison'])] },
            { title: 'Waves', size: 5, jacks: [into('wave-fm', 'FM', s.fm, FM, ['fm']), into('wave-unison', 'Unison', s.unison, UNISON, ['unison']), p.target('pitch', 'Pitch'), p.target('pwm', 'Pulse', "the pulse's width"), { id: 'wave-out', name: 'Out' }] },
            box('filter', 'Filter', 3, [p.target('filter', 'Cutoff', "the filter's cutoff")]),
            box('env', 'Envelope', 3, [p.target('amp', 'Level')]),
            { title: 'Noise', size: 1.3, jacks: [source('noise', 'Noise', s.noise, NOISE, ['noise'])] },
            { title: 'Synth', size: 2.3, jacks: [end.jacks[0], into('end-noise', 'Noise', s.noise, NOISE, ['noise'])] },
        ],
        cables: [
            line('wave', 'wave-out', 'filter-in', 120), line('filter', 'filter-out', 'env-in', 240), line('env', 'env-out', 'end', 360),
            plug('fm', 'wave-fm', s.fm, FM, ['fm']), plug('unison', 'wave-unison', s.unison, UNISON, ['unison']), plug('noise', 'end-noise', s.noise, NOISE, ['noise']), p.lfoCable,
        ],
    };
}
// A PART'S OWN BACK END
