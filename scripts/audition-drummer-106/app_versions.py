# app_versions.py ROLLED OUT: after the picks, the same songs for the app's own drummer and sweeps: each kind's two songs as they were and with
# its drummer, and each sweep into its drop. Then render.cjs on the app itself (PORT=...), and solve.py OUT x.json for how loud each is
import json, sys, os
R, OUT = sys.argv[1:3]; sys.argv = ['versions.py', R, '/tmp/versions-unused']
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from versions import load, drop, twice # noqa: E402
os.makedirs(OUT, exist_ok=True); clips = []
STYLES = {'liquid': ('dnb-liquid', 16, 'rolling', 'recorded'), 'jungle': ('dnb-jungle', 16, 'breaks', 'recorded'), 'triphop': ('lofi-triphop', 8, 'dusty', 'recorded'),
    'downtempo': ('lofi-downtempo', 8, 'lazy', 'recorded'), 'dreampop': ('daydream-pop', 8, 'steady', 'made'), 'fuzz': ('daydream-fuzz', 8, 'heavy', 'recorded')}
KNOBS = json.load(open(f'{R}/style-knobs.json')) # {style: {busy, room, grit, behind, parts}}: src/lib/machines/drummer.ts's STYLE_KNOBS, through setDrummerStyle()
def put(id, d): json.dump(d, open(f'{OUT}/{id}.json', 'w')); clips.append(dict(id=id, proj=f'{id}.json', stems=id[0] == 'd', play='chain'))
for k, (song, bars, style, kit) in STYLES.items():
    for n in (1, 2):
        d = twice(load(f'{song}@{n}'), bars); put(f'd-{k}{n}-now', d); d['data']['drums']['drummer'] = dict(KNOBS[style], on=True, kit=kit, style=style); put(f'd-{k}{n}-app', d)
for k, song in {'trance': 'trance-uplifting', 'dubstep': 'club-dubstep-heavy', 'halftime': 'dnb-halftime', 'techno': 'techno-driving'}.items():
    for n in (1, 2):
        d = load(f'{song}@{n}')
        try: b = drop(d, 4)
        except StopIteration: continue # (a song with no build)
        p = d['data']['patterns']; left, at = b, 0
        while left > 0: left -= p['chainRepeats'][at]; at += 1
        put(f's-{k}{n}-now', d)
        for v, s in {'rush': 'wind', 'land': 'boom', 'rushland': 'both'}.items():
            p['chainSweep'] = [i == at for i in range(16)]; p['sweep'] = dict(sound=s, level=1, bars=4); put(f's-{k}{n}-{v}', d)
json.dump(clips, open(f'{OUT}/clips.json', 'w')); print(len(clips))
