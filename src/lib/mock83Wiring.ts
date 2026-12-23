// Item 83's mockups G and H (no PR): what's on the backs, as plain data. A plate has rows of bays, a
// bay has sockets, and the cables join them. Each cable stands for a switch the front has, along the
// sound's real way (docs/engine.md): a cable that's in is on, one that's out is off.
//   g: four small plates at once. Each one's top row is its own switches; its bottom row is what goes in
//      and out: Compose's tunes to the Synth or Bass, each instrument out of Sound into the pedals, or
//      past them into the mix, the pedals' way back, and the speakers.
//   h: one wide plate, the part's own: Sound's is the instrument's insides as a small modular.

type Act = [kind: string, id: string];
/** `act`: what a click does, and to what (DrumSequencer's mock83Patch). `pair`: two sockets, and a short cord between them when it's on */
export type Jack = { id: string; name: string; colour?: string; on?: boolean; act?: Act; pair?: boolean; say?: string };
/** `px`: a width of its own, at the row's right */
export type Bay = { title: string; jacks: Jack[]; flex?: number; px?: number; tone?: string; lit?: boolean };
/** `corner`: a bay down in the plate's corner */
export type Plate = { id: string; name: string; rows: Bay[][]; corner?: Bay };
/** From the end that stays to the end that's pulled. `out`: pulled out, it hangs loose from `from`.
    `a`, `b`: the sockets each end may be put in; `pull`: what pulling it out does. `by`: the instruments
    whose notes run along it, `after` ms from the note */
export type Cable = { id: string; colour: string; from: string; to: string; out?: boolean; width?: number; hang?: number; a?: string[]; b?: string[]; pull?: Act; by?: string[]; after?: number };
export type Wiring = { plates: Plate[]; cables: Cable[] };

export type PatchState = {
    machines: { id: string; name: string; fx: boolean; muted: boolean }[];
    chosen: string;
    slot: string;
    lfo: string;
    lfoOn: boolean;
    fm: boolean;
    unison: boolean;
    noise: boolean;
    bassWave: string;
    drums: { name: string; hue: number; muted: boolean; snap: boolean }[];
    pulse: string;
    /** In the sound's order: overdrive, delay, reverb, lo-fi */
    pedals: { id: string; name: string; on: boolean }[];
    chop: boolean;
    chain: boolean;
    master: boolean;
    ambience: readonly string[];
    mode: string;
    wide: boolean;
    /** The key's note */
    root: string;
};

export const MC: Record<string, string> = { rhythm: '#7cc8ff', bass: '#ffd257', drums: '#ff8f7a', drift: '#6fe0b4' };
const PC: Record<string, string> = { delay: '#f2857c', drive: '#ecc561', reverb: '#b9a2e4', tape: '#6cc9bd' };
const PINK = 'hsl(var(--pt-accent) 82% 62%)', LED = 'var(--hw-led)', LFO = 'var(--lfo-mod, #ffc53d)', WET = '#d9c8ff', SKY = '#9fd4e8';
const FM = '#8f9bff', UNI = '#e58bff', NOISE = '#f0efe9';

const TARGETS = [['pitch', 'Pitch'], ['filter', 'Filter'], ['pwm', 'Pulse'], ['amp', 'Level'], ['fm', 'FM']];
const PULSES = ['1/4', '1/8', '1/16', '1/32', 'duck'];
const NOTES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const AMBIENT = [['rain', 'Rain'], ['waves', 'Waves'], ['crickets', 'Crickets'], ['wind', 'Wind'], ['thunder', 'Thunder']];

/** A drum's cable is in its pads' colour */
const drumColour = (d: { hue: number }) => `hsl(${d.hue} 88% 68%)`;

const pair = (id: string, name: string, on: boolean, colour: string, act: Act): Jack => ({ id, name, on, colour, act, pair: true, say: `${name} ${on ? 'on' : 'off'}` });

export function wiring(look: 'g' | 'h', s: PatchState): Wiring {
    const each = (prefix: string, more: (m: PatchState['machines'][number]) => Partial<Jack>): Jack[] =>
        s.machines.map((m) => ({ id: `${prefix}-${m.id}`, name: m.name, colour: MC[m.id], ...more(m) }));
    const pairs = (bays: Bay[], more: (j: Jack) => Partial<Cable> = () => ({})): Cable[] => bays.flatMap((b) => b.jacks).filter((j) => j.pair && j.on)
        .map((j) => ({ id: `p-${j.id}`, colour: j.colour!, from: j.id, to: `${j.id}-b`, b: [`${j.id}-b`], pull: j.act, width: 7, hang: look === 'g' ? 34 : 44, ...more(j) }));
    const wet = s.machines.filter((m) => m.fx && !m.muted).map((m) => m.id), all = s.machines.filter((m) => !m.muted).map((m) => m.id);

    const targets: Jack[] = TARGETS.map(([id, name]) => ({ id: `lfo-${id}`, name, colour: LFO, on: s.lfoOn && s.lfo === id, act: ['lfo', id], say: `The LFO moves ${name}` }));
    const target = (id: string, name?: string): Jack => { const t = targets.find((x) => x.id === `lfo-${id}`)!; return { ...t, name: name ?? t.name }; };
    const lfoCable: Cable = { id: 'lfo', hang: look === 'g' ? 56 : undefined, colour: LFO, from: 'lfo', to: `lfo-${s.lfo}`, out: !s.lfoOn, b: targets.map((t) => t.id), pull: ['lfo', s.lfo], by: ['rhythm'] };
    const pulses: Jack[] = PULSES.map((p) => ({ id: `pulse-${p}`, name: p === 'duck' ? 'Duck' : p, colour: MC.drift, on: s.pulse === p, act: ['pulse', p], say: `Drift pulses: ${p}` }));
    const pulseCable: Cable = { id: 'pulse', hang: look === 'g' ? 56 : undefined, colour: LED, from: 'pulse', to: `pulse-${s.pulse === 'off' ? '1/8' : s.pulse}`, out: s.pulse === 'off', b: pulses.map((p) => p.id), pull: ['pulse', 'off'] };
    const saws: Jack[] = [['saw', 'Saw'], ['square', 'Square']].map(([w, name]) => ({ id: `wave-${w}`, name, colour: MC.bass, on: s.bassWave === w, act: ['wave', w], say: `Bass plays a ${name.toLowerCase()} wave` }));
    const songs = [pair('chain', 'Chain', s.chain, LED, ['chain', '']), pair('chop', 'Chop', s.chop, LED, ['chop', '']), pair('master', 'Master', s.master, LED, ['master', ''])];
    const mode: Jack[] = [{ id: 'notes', name: 'Generate', colour: PINK, on: true }, { id: 'mode-random', name: 'Melody', colour: PINK, on: s.mode !== 'arp', act: ['mode', 'random'] }, { id: 'mode-arp', name: 'Arpeggio', colour: PINK, on: s.mode === 'arp', act: ['mode', 'arp'] }];
    const range: Jack[] = [{ id: 'range', name: 'Notes', colour: PINK, on: true }, { id: 'range-mid', name: 'Narrow', colour: PINK, on: !s.wide, act: ['range', 'mid'] }, { id: 'range-wide', name: 'Wide', colour: PINK, on: s.wide, act: ['range', 'wide'] }];
    const tuned = ['rhythm', 'bass'].includes(s.chosen);
    const tunes: Jack[] = s.machines.filter((m) => ['rhythm', 'bass'].includes(m.id)).map((m) => ({ id: `tunes-${m.id}`, name: m.name, colour: PINK, on: s.chosen === m.id, act: ['choose', m.id], say: `Tunes for ${m.name}` }));
    const tunesCable: Cable = { id: 'tunes', colour: PINK, from: 'tunes', to: `tunes-${tuned ? s.chosen : 'rhythm'}`, out: !tuned, b: tunes.map((t) => t.id), by: tuned ? [s.chosen] : [] };
    const small = look === 'g' ? 54 : undefined;
    const compose: Cable[] = [
        { id: 'mode', hang: small, colour: PINK, from: 'notes', to: s.mode === 'arp' ? 'mode-arp' : 'mode-random', b: ['mode-random', 'mode-arp'] },
        { id: 'range', hang: small, colour: PINK, from: 'range', to: s.wide ? 'range-wide' : 'range-mid', b: ['range-mid', 'range-wide'] },
    ];
    const heardOut = (m: PatchState['machines'][number]): Partial<Jack> => ({ on: !m.muted, act: ['mute', m.id], say: `${m.name} ${m.muted ? 'unplugged' : 'plugged in'}` });
    const through = (m: PatchState['machines'][number]): Partial<Jack> => ({ on: m.fx && !m.muted, act: ['through', m.id], say: `${m.name} through the pedals` });
    const past = (m: PatchState['machines'][number]): Partial<Jack> => ({ on: !m.fx && !m.muted, act: ['past', m.id], say: `${m.name} past the pedals` });

    if (look === 'g') {
        const voice: Bay = s.chosen === 'bass' ? { title: 'Bass plays a', jacks: [{ id: 'wave', name: 'Wave', colour: MC.bass, on: true }, ...saws] }
            : s.chosen === 'drums' ? { title: 'Snap: a harder hit', jacks: s.drums.map((d, k) => pair(`snap-${k}`, d.name, d.snap, drumColour(d), ['snap', String(k)])) }
                : s.chosen === 'drift' ? { title: 'Drift pulses in', jacks: [{ id: 'pulse', name: 'Pulse', colour: MC.drift, on: s.pulse !== 'off' }, ...pulses] }
                    : { title: 'The LFO moves', jacks: [{ id: 'lfo', name: 'LFO', colour: LFO, on: s.lfoOn }, ...targets] };
        const plates: Plate[] = [
            { id: 'song', name: 'Song', corner: { title: 'Out', jacks: [{ id: 'speakers', name: 'Speakers' }] },
                rows: [[{ title: 'Plugged in is on', jacks: songs }], [{ title: 'Into the mix', jacks: [{ id: 'mix-wet', name: 'Pedals', colour: WET, on: true }, ...each('mix', past)] }]] },
            { id: 'compose', name: 'Compose', rows: [[{ title: 'It writes a', jacks: mode }], [{ title: 'Out', px: 88, jacks: [{ id: 'tunes', name: 'Tunes', colour: PINK, on: tuned }] }]] },
            { id: 'sound', name: 'Sound', rows: [[voice], [{ title: 'Tunes in', flex: 2, jacks: tunes }, { title: 'Sound out', flex: 4, jacks: each('out', heardOut) }]] },
            { id: 'fx', name: 'Pedals', rows: [
                [{ title: 'Plugged in is on', jacks: s.pedals.map((p) => pair(p.id, p.id === 'drive' ? 'Drive' : p.name, p.on, PC[p.id], ['pedal', p.id])) }],
                [{ title: 'Into the pedals', jacks: [...each('in', through), { id: 'wet', name: 'Out', colour: WET, on: true }] }],
            ] },
        ];
        return { plates, cables: [
            ...plates.flatMap((p) => pairs(p.rows[0])),
            compose[0], tunesCable,
            ...(s.chosen === 'rhythm' && s.lfoOn ? [lfoCable] : s.chosen === 'drift' && s.pulse !== 'off' ? [pulseCable]
                : s.chosen === 'bass' ? [{ id: 'wave', hang: 54, colour: MC.bass, from: 'wave', to: `wave-${s.bassWave}`, b: saws.map((w) => w.id), by: ['bass'] }] : []),
            { id: 'out', colour: '#4a4658', from: 'speakers', to: 'page', width: 11 },
            { id: 'wet', colour: WET, from: 'wet', to: 'mix-wet', by: wet, after: 300 },
            ...s.machines.map((m): Cable => ({ id: `i-${m.id}`, colour: MC[m.id], from: `${m.fx ? 'in' : 'mix'}-${m.id}`, to: `out-${m.id}`, out: m.muted, a: [`in-${m.id}`, `mix-${m.id}`], b: [`out-${m.id}`], pull: ['mute', m.id], by: [m.id] })),
        ] };
    }

    // H: each part's back, one row of bays the page's width
    const inOut = (title: string, more: Jack[], flex: number): Bay => ({ title, flex, jacks: [{ id: 'x-in', name: 'In' }, ...more, { id: 'x-out', name: 'Out' }] });
    const named = (b: Bay, id: string): Bay => ({ ...b, jacks: b.jacks.map((j) => (j.id.startsWith('x-') ? { ...j, id: j.id.replace('x', id) } : j)) });
    const ends = (id: string, name: string): Bay => ({ title: name, flex: 1.4, jacks: [{ id: 'o-in', name: 'Out', colour: MC[id], on: true }] });
    const sound: Bay[] = s.chosen === 'bass' ? [
        { title: 'Waves', flex: 2.4, jacks: saws },
        { title: 'Sub', flex: 1.3, jacks: [{ id: 'sub', name: 'Out' }] },
        { title: 'Filter', flex: 3.4, jacks: [{ id: 'f-in', name: 'Wave' }, { id: 'f-sub', name: 'Sub' }, { id: 'f-out', name: 'Out' }] },
        named(inOut('Envelope', [], 2.4), 'e'), ends('bass', 'Bass'),
    ] : s.chosen === 'drums' ? [
        ...s.drums.map((d, k): Bay => ({ title: d.name, flex: 2.5, jacks: [pair(`snap-${k}`, 'Snap', d.snap, LED, ['snap', String(k)]), { id: `hit-${k}`, name: 'Out', colour: drumColour(d), on: !d.muted, act: ['slot', String(k)], say: `${d.name} ${d.muted ? 'unplugged' : 'plugged in'}` }] })),
        { title: 'Into the kit', flex: 4.4, jacks: s.drums.map((d, k) => ({ id: `kit-${k}`, name: d.name, colour: drumColour(d), on: !d.muted })) },
    ] : s.chosen === 'drift' ? [
        { title: 'Swarm', flex: 1.3, jacks: [{ id: 'swarm', name: 'Out' }] },
        named(inOut('Filter', [], 2.4), 'f'),
        named(inOut('Pulse', [{ id: 'pulse', name: 'Beat', colour: LED, on: s.pulse !== 'off' }, ...pulses], 7.4), 'u'), ends('drift', 'Drift'),
    ] : [
        { title: 'LFO', flex: 1.3, jacks: [{ id: 'lfo', name: 'Out', colour: LFO, on: s.lfoOn, act: ['lfo', s.lfo], say: `The LFO ${s.lfoOn ? 'on' : 'off'}` }] },
        { title: 'FM', flex: 2.4, jacks: [target('fm', 'Amount'), { id: 'fm', name: 'Out', colour: FM, on: s.fm, act: ['fm', ''], say: `FM ${s.fm ? 'on' : 'off'}` }] },
        { title: 'Unison', flex: 1.3, jacks: [{ id: 'uni', name: 'Out', colour: UNI, on: s.unison, act: ['unison', ''], say: `Unison ${s.unison ? 'on' : 'off'}` }] },
        { title: 'Waves', flex: 5, jacks: [{ id: 'w-fm', name: 'FM', colour: FM, on: s.fm, act: ['fm', ''] }, { id: 'w-uni', name: 'Unison', colour: UNI, on: s.unison, act: ['unison', ''] }, target('pitch'), target('pwm'), { id: 'w-out', name: 'Out' }] },
        named(inOut('Filter', [target('filter', 'Cutoff')], 3), 'f'),
        named(inOut('Envelope', [target('amp')], 3), 'e'),
        { title: 'Noise', flex: 1.3, jacks: [{ id: 'noi', name: 'Out', colour: NOISE, on: s.noise, act: ['noise', ''], say: `Noise ${s.noise ? 'on' : 'off'}` }] },
        { title: 'Synth', flex: 2.3, jacks: [{ id: 'o-in', name: 'Out', colour: MC.rhythm, on: true }, { id: 'o-noi', name: 'Noise', colour: NOISE, on: s.noise, act: ['noise', ''] }] },
    ];
    const plates: Plate[] = [
        { id: 'song', name: 'Song', rows: [[
            { title: 'Instruments', flex: 4.2, jacks: each('so', heardOut) },
            { title: 'Into the mix', flex: 4.2, jacks: each('mi', () => ({})) },
            { title: `Ambience in ${s.slot}`, flex: 6.2, jacks: AMBIENT.map(([id, name]) => pair(`sky-${id}`, name, s.ambience.includes(id), SKY, ['ambient', id])) },
            { title: 'Plugged in is on', flex: 3.6, jacks: songs },
            { title: 'Out', flex: 1.3, jacks: [{ id: 'speakers', name: 'Speakers' }] },
        ]] },
        { id: 'compose', name: 'Compose', rows: [[
            { title: 'The key', flex: 12.4, jacks: [{ id: 'key', name: 'Key', colour: LED, on: true }, ...NOTES.map((n): Jack => ({ id: `key-${n}`, name: n, colour: LED, on: s.root === n, act: ['key', n], say: `The key of ${n}` }))] },
            { title: 'It writes a', flex: 4.6, jacks: mode },
            { title: 'Range', flex: 3.2, jacks: range },
            { title: 'It writes for', flex: 3.2, jacks: [{ id: 'tunes', name: 'Tunes', colour: PINK, on: tuned }, ...tunes] },
        ]] },
        { id: 'sound', name: 'Sound', rows: [sound] },
        { id: 'fx', name: 'Pedals', rows: [[
            { title: 'Instruments', flex: 4.2, jacks: each('po', heardOut) },
            { title: 'Through the pedals', flex: 5.2, jacks: [...each('pi', through), { id: 'send', name: 'Send', colour: WET, on: true }] },
            ...s.pedals.map((p): Bay => ({ title: p.name, flex: 2.2, tone: PC[p.id], lit: p.on, jacks: ['In', 'Out'].map((n) => ({ id: `${p.id}-${n.toLowerCase()}`, name: n, act: ['pedal', p.id], say: `${p.name} ${p.on ? 'on' : 'off'}` })) })),
            { title: 'Into the mix', flex: 5.2, jacks: [{ id: 'mx', name: 'Pedals', colour: WET, on: true }, ...each('pp', past)] },
        ]] },
    ];
    const line = (id: string, from: string, to: string, after = 0, colour = MC[s.chosen]): Cable => ({ id, from, to, colour, by: [s.chosen], after });
    /** A cord that's a switch: in at both ends, or hanging from its own box */
    const plug = (id: string, to: string, on: boolean, colour: string, kind: string): Cable => ({ id, colour, from: id, to, out: !on, b: [to], pull: [kind, ''], by: ['rhythm'] });
    const chain = ['send', ...s.pedals.filter((p) => p.on).map((p) => p.id)];
    const cablesOf: Record<string, Cable[]> = {
        song: [
            ...pairs(plates[0].rows[0]),
            ...s.machines.map((m): Cable => ({ id: `i-${m.id}`, colour: MC[m.id], from: `mi-${m.id}`, to: `so-${m.id}`, out: m.muted, b: [`so-${m.id}`], pull: ['mute', m.id], by: [m.id] })),
            { id: 'out', colour: '#4a4658', from: 'speakers', to: 'page', width: 13, by: all, after: 300 },
        ],
        compose: [{ id: 'key', colour: LED, from: 'key', to: `key-${s.root}`, b: NOTES.map((n) => `key-${n}`), by: ['rhythm', 'bass', 'drift'].filter((id) => all.includes(id)) }, ...compose, tunesCable],
        sound: s.chosen === 'bass' ? [{ ...line('m1', 'f-in', `wave-${s.bassWave}`), b: saws.map((w) => w.id) }, line('m2', 'sub', 'f-sub'), line('m3', 'f-out', 'e-in', 150), line('m4', 'e-out', 'o-in', 300)]
            : s.chosen === 'drums' ? [...pairs(plates[2].rows[0]), ...s.drums.map((d, k): Cable => ({ ...line(`k${k}`, `kit-${k}`, `hit-${k}`, 0, drumColour(d)), out: d.muted, b: [`hit-${k}`], pull: ['slot', String(k)] }))]
                : s.chosen === 'drift' ? [line('m1', 'swarm', 'f-in'), line('m2', 'f-out', 'u-in', 150), pulseCable, line('m3', 'u-out', 'o-in', 300)]
                    : [line('m1', 'w-out', 'f-in', 120), line('m2', 'f-out', 'e-in', 240), line('m3', 'e-out', 'o-in', 360), plug('fm', 'w-fm', s.fm, FM, 'fm'), plug('uni', 'w-uni', s.unison, UNI, 'unison'), plug('noi', 'o-noi', s.noise, NOISE, 'noise'), lfoCable],
        fx: [
            ...s.machines.map((m): Cable => ({ id: `i-${m.id}`, colour: MC[m.id], from: `${m.fx ? 'pi' : 'pp'}-${m.id}`, to: `po-${m.id}`, out: m.muted, a: [`pi-${m.id}`, `pp-${m.id}`], b: [`po-${m.id}`], pull: ['mute', m.id], by: [m.id] })),
            // The pedals that are on, one after the other; an off one is passed by
            ...chain.map((p, i): Cable => ({ id: `c-${p}`, colour: i ? PC[p] : WET, from: i ? `${p}-out` : 'send', to: chain[i + 1] ? `${chain[i + 1]}-in` : 'mx', by: wet, after: 150 * (i + 1) })),
        ],
    };
    return { plates, cables: Object.entries(cablesOf).flatMap(([part, list]) => list.map((c) => ({ ...c, id: `${part}:${c.id}` }))) };
}
