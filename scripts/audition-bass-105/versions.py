# versions.py ROLLED OUT [levels.json]: the page's versions of the rolled songs (ROLLED/proj/ID.json), each a project
# in OUT, and OUT/clips.json for render.sh. `levels.json`: each version's Bass level, once solve.py has worked it out
import json, copy, sys, os
R, OUT = sys.argv[1:3]; LV = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else {}
os.makedirs(OUT, exist_ok=True)
move = lambda m, s, d=1, **k: dict(move=m, moveSpeed=s, moveDepth=d, **k)
BASS = { # kind: (song, a, b)
    'liquid': ('dnb-liquid@2', move('churn', '2/1', .9), move('wobble', '1/4', .6, resonance=.35)),
    'jungle': ('dnb-jungle@1', move('churn', '1/1', 1, cutoff=200), move('wobble', '1/2', .8, resonance=.4)),
    'halftime': ('dnb-halftime@2', move('growl', '1/8', 1, decayMs=420), move('talk', '1/4', 1, decayMs=420)),
    'minimal': ('dnb-minimal@2', move('wobble', 'note', .7, resonance=.35), move('churn', '1/1', .8)),
    'dubstep': ('club-dubstep@1', move('wobble', 'mix', 1, resonance=.5), move('growl', '1/4', .8)),
    'heavy': ('club-dubstep-heavy@2', move('growl', 'mix'), move('talk', 'mix')),
    'garage': ('club-garage-night@2', move('wobble', '1/4T', .8, resonance=.45), move('churn', '1/1', .8)),
    'trap': ('trap-trap@2', move('growl', 'note', .8), move('churn', 'note', 1)),
}
PUMP = { # kind: song (and its bass, moving already)
    'trance': 'trance-uplifting@1', 'deep': 'house-deep@1', 'driving': 'techno-driving@2', 'slowrave': 'trap-slowrave@2', 'dream': 'daydream-pop@2', 'loud': 'club-dubstep-heavy@2',
}
clips = []
def put(id, song, bass=None, pump=None, shape='pump'):
    d = json.load(open(f'{R}/proj/{song}.json')); x = d['data']
    if bass: x['bass']['sound'].update({a: b for a, b in bass.items() if a != 'level'}); x['bass']['level'] = bass.get('level', x['bass']['level'])
    if pump:
        x['mixer'].update(pump=pump, pumpShape=shape)
        # (Pump in place of Drift's own Duck, not both)
        if x['drift']['sound'].get('pulseMode') == 'duck': x['drift']['sound']['pulseMode'] = 'off'
    if id in LV: x['bass']['level'] = LV[id]
    json.dump(d, open(f'{OUT}/{id}.json', 'w')); clips.append(dict(id=id, proj=f'{id}.json', play='pattern', bars=8 if x['transport']['tempo'] > 100 else 4, stems=True))
for k, (song, a, b) in BASS.items():
    put(f'b-{k}-now', song); put(f'b-{k}-a', song, a); put(f'b-{k}-b', song, b)
for k, m, lv in (('churn', move('churn', '1/1'), .84), ('growl', move('growl', 'mix'), .66), ('talk', move('talk', '1/2'), .69), ('wobble', move('wobble', '1/4'), .85)):
    LV.setdefault(f's-{k}', lv); put(f's-{k}', BASS['heavy'][0], m) # (the four sounds in one song)
for k, song in PUMP.items():
    bass = BASS['heavy'][1] if k == 'loud' else None
    if bass and 'b-heavy-a' in LV: bass = dict(bass, level=LV['b-heavy-a'])
    put(f'p-{k}-now', song, bass)
    if k == 'trance':
        for s in ('pump', 'swoop', 'tight'): put(f'p-{k}-{s}', song, bass, .85, s)
    else: put(f'p-{k}-little', song, bass, .45); put(f'p-{k}-lot', song, bass, .85)
json.dump(clips, open(f'{OUT}/clips.json', 'w')); print(len(clips))
