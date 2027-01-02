# versions.py ROLLED OUT [levels.json]: item 113's clips: passages of rolled songs (ROLLED/proj/KIND@n.json), each as it is today and with
# the new thing, as projects in OUT, and OUT/clips.json for render.sh. ROLLED/presets.json: Drift's sounds (presets.sh).
# levels.json (from solve.py): the drummer's, the moving bass's and the new chords' level, as loud as what they play instead of
import json, re, sys, os
R, OUT = sys.argv[1:3]; AGAIN = os.environ.get('AGAIN'); LV = json.load(open(sys.argv[3])) if len(sys.argv) > 3 and os.path.exists(sys.argv[3]) else {}
os.makedirs(OUT, exist_ok=True); clips = []; P = json.load(open(f'{R}/presets.json'))
def song(name, cells, crash=()): # the song cut to these cells: (a pattern's letter, its bars)
    d = json.load(open(f'{R}/proj/{name}.json')); p = d['data']['patterns']; n = 16 - len(cells)
    p.update(chain=['ABCDEF'.index(c[0]) for c in cells] + [None] * n, chainRepeats=[int(c[1:]) for c in cells] + [1] * n, chainCrash=[i in crash for i in range(16)], chainOn=True)
    p.pop('chainChop', None); p.pop('chainSweep', None); d['data']['chop']['enabled'] = False; return d
def put(id, d, **k):
    if AGAIN and not re.search(AGAIN, id): return # (only some of them, once their levels are known)
    json.dump(d, open(f'{OUT}/{id}.json', 'w')); clips.append(dict(id=id, proj=f'{id}.json', play='chain', stems=id[0] not in ('psbc' if AGAIN else 'ps'), **k)) # (where nothing's left to measure: the mix alone)
def drift_pulses(x): return [x['drift']['sound']] + [t for s in x['patterns']['slots'] if s for t in s['tracks'] if t['machine'] == 'drift']
def levels(x, machine, to): # a machine's Level, in every pattern that keeps its own mix too
    was = x[machine].get('level', .6); x[machine]['level'] = to
    for o in x['patterns'].get('own') or []:
        m = ((o or {}).get('mix') or {}).get(machine)
        if m: m['level'] = round(m['level'] * to / was, 3)
# The drummer: a style as the app sets it, its three drums' Level from levels.json
KNOBS = {'steady': (.25, .6, .1, 4, 0), 'breaks': (1, .5, .7, -1, 4), 'rolling': (.75, .3, .25, 0, 2), 'dusty': (.6, .4, .5, 14, -3), 'lazy': (.5, .3, .35, 12, -1.5), 'heavy': (.15, .9, .3, 8, -2)}
for k, (name, cells, ways) in {'noir': ('lofi-noir@2', 'B2 C2 D2 E2', {'dusty': 'recorded', 'lazy': 'recorded'}), 'gaze': ('daydream-gaze@1', 'C4 D4', {'steady': 'recorded', 'heavy': 'recorded'}),
        'chase': ('horror-chase-hide@1', 'B4 C4', {'steady': 'recorded', 'heavy': 'recorded'})}.items():
    put(f'd-{k}-now', song(name, cells.split()))
    for style, kit in ways.items():
        d = song(name, cells.split()); b, r, g, late, tune = KNOBS[style]; id = f'd-{k}-{style}'
        d['data']['drums']['drummer'] = dict(on=True, kit=kit, style=style, busy=b, room=r, grit=g, behind=late, parts=[dict(tune=tune, decay=1, level=LV.get(id, .7)) for _ in range(3)]); put(id, d)
# Pump (Drift's own Duck off under it, as a rolled song has it)
for k, (name, cells, amount) in {'progressive': ('trance-progressive@1', 'B4 C4', .7), 'night': ('synthwave-night@3', 'A4 B2', .6), 'sunset': ('synthwave-sunset@2', 'A2 B2 C2', .5), 'synthpop': ('pop-synthpop@2', 'C2 D2 E2 F2', .6),
        'hyperpop': ('pop-hyperpop@2', 'A4 B4', .75), 'afro': ('club-afro@1', 'A4 C4', .5)}.items():
    put(f'p-{k}-now', song(name, cells.split())); d = song(name, cells.split()); x = d['data']; pump = dict(enabled=True, amount=amount); x['fx']['pump'] = pump
    for o in x['patterns'].get('own') or []:
        if o and 'pedals' in o: o['pedals']['pump'] = dict(pump)
    for s in drift_pulses(x):
        if s.get('pulseMode') == 'duck': s['pulseMode'] = 'off'
    put(f'p-{k}-pump', d)
# A sweep: four bars before the song comes back, and four after (Jersey is a quieter song: at full level they'd stand out 3 dB more there)
for k, (name, cells, at, crash) in {'progressive': ('trance-progressive@2', 'D2 D1 E1 F1 C2 C1', 3, (3,)), 'outrun': ('synthwave-outrun@3', 'F4 A4', 1, ()), 'jersey': ('club-jersey@1', 'F4 C2 D2', 1, ()),
        'final': ('game-final@1', 'C2 C1 D1 E1 A2 A1', 3, (3,)), 'jungle': ('dnb-jungle@3', 'F4 B2 C2', 1, ())}.items():
    put(f's-{k}-now', song(name, cells.split(), crash))
    for s in ('wind', 'boom', 'both'):
        d = song(name, cells.split(), crash); d['data']['patterns'].update(chainSweep=[i == at for i in range(16)], sweep=dict(sound=s, level=.7 if k == 'jersey' else 1, bars=4)); put(f's-{k}-{s}', d)
# A bass that moves
move = lambda m, s, d, **k: dict(move=m, moveSpeed=s, moveDepth=d, wave='saw', **k)
for k, (name, cells, ways) in {'boss': ('game-boss@2', 'A4 B4', {'growl': move('growl', 'note', .9, decayMs=220), 'churn': move('churn', '1/1', .9, decayMs=220)}),
        'final': ('game-final@2', 'C4 D4', {'growl': move('growl', 'mix', .95, decayMs=420), 'churn': move('churn', '1/1', .9, decayMs=420)}),
        'hyperpop': ('pop-hyperpop@3', 'B4 C4', {'growl': move('growl', 'mix', .9), 'wobble': move('wobble', '1/4T', .85, resonance=.4)})}.items():
    put(f'b-{k}-now', song(name, cells.split()))
    for w, sound in ways.items():
        d = song(name, cells.split()); id = f'b-{k}-{w}'; d['data']['bass']['sound'].update(sound); levels(d['data'], 'bass', LV.get(id, .45)); put(id, d)
# Drift's rarer sounds, as a rolled song would have them: the sound's own Motion, Octave and Voicing, the kind's Pulse over it
for k, (name, cells, ways) in {'gaze': ('daydream-gaze@3', 'A4 B2', ('shimmer', 'strum')), 'slipstream': ('idm-slipstream-jet@1', 'C4 D4', ('shimmer',)), 'cinematic': ('ambient-cinematic@1', 'D4 E2', ('shimmer',)),
        'haunted': ('horror-haunted@1', 'A2 B2 C2', ('reverse',)), 'witch': ('trap-witch@1', 'A2 B2 C2', ('reverse',)), 'triphop': ('lofi-triphop@2', 'A2 B2 C2', ('strum', 'reverse')),
        'night': ('synthwave-night@1', 'B4 C2', ('strum', 'trance')), 'liquid': ('dnb-liquid@2', 'A4 B4 C4', ('trance',))}.items():
    put(f'c-{k}-now', song(name, cells.split()))
    for w in ways:
        d = song(name, cells.split()); x = d['data']; id = f'c-{k}-{w}'; new = dict(P[w])
        for t in drift_pulses(x)[1:]:
            if t.get('pulseMode', 'off') != 'duck': t.update(pulseMode=new['pulseMode'], pulseDepth=new['pulseDepth'])
        x['drift']['sound'] = new; levels(x, 'drift', LV.get(id, round(x['drift']['level'] * .8, 3))); put(id, d)
# The two solos (A: the groove opens up, the bass stays; C: round the kit, alone): mix.py brings the band out and back
for k, (name, cells, at) in {'jungle': ('dnb-jungle@1', 'A4 A4 B4', 4), 'liquid': ('dnb-liquid@1', 'A4 A4 B4', 4), 'triphop': ('lofi-triphop@1', 'A2 A4 B2', 2), 'fuzz': ('daydream-fuzz@1', 'A2 A4 B2', 2)}.items():
    for w in 'AC': put(f'o-{k}-{w}', song(name, cells.split(), (2,)), aud={'way': w, 'from': at})
json.dump(clips, open(f'{OUT}/clips.json', 'w')); print(len(clips), 'clips')
